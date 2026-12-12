import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {componentCohort} from '../cohort.js';
import {MAX_SECTION_ITEMS, placeSectionCards, SECTION_COLUMNS, sectionsState, sectionsViewState,
  type SectionCardTransferRequest, type SectionCreateRequest, type SectionItem, type SectionsViewItem,
  type SectionsReorderRequest, type SectionsState, type SectionsViewPanel, type SectionsViewPanelChange, type SectionsViewState} from '../sections-contracts.js';
import {SectionsOrder, sectionsOrderStyles, snapshotSectionSlots} from './sections-order.js';
import type {SectionPointer} from './sections-autoscroll.js';
export {HaSectionSizePicker, registerSectionSizePicker, type SectionSizeEvent} from './section-size-picker.js';
export {HaSectionCardEditor, registerSectionCardEditor, type SectionCardEditorEvent} from './section-card-editor.js';
import {markComponent, registerComponent} from './registration.js';

export type SectionCardsReorderEvent = CustomEvent<SectionsReorderRequest<SectionItem>>;
export type SectionsReorderEvent = CustomEvent<SectionsReorderRequest<SectionsViewItem>>;
export type SectionCardTransferEvent = CustomEvent<SectionCardTransferRequest>;
export type SectionCreateEvent = CustomEvent<SectionCreateRequest>;
export type SectionsViewPanelChangeEvent = CustomEvent<SectionsViewPanelChange>;
// Compatible package copies can independently register the view and its sections.
const sectionOrder = Symbol.for('@vypdev/ha-ui/section-order/' + componentCohort.fingerprint);
const sectionTransferPreview = Symbol.for('@vypdev/ha-ui/section-transfer-preview/' + componentCohort.fingerprint);

interface IncomingCard {
  item: SectionItem;
  height: number;
  beforeCardId: string | null;
}

function cardSize(item: SectionItem) {
  return {'--columns': String(item.columns), '--compact-columns': String(item.compactColumns), '--rows': String(item.rows)};
}

export class HaSections extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [sectionsOrderStyles, css`
    :host {display: block; min-inline-size: 0; container-type: inline-size;}
    :host([hidden]) {display: none;}
    .sections {
      position: relative;
      display: grid;
      --width-tracks: var(--section-tracks);
      --view-tracks: var(--_sections-view-track-limit, var(--section-tracks));
      --tracks: min(var(--width-tracks), var(--view-tracks));
      grid-template-columns: repeat(var(--tracks), minmax(0, 1fr));
      grid-auto-rows: minmax(0, auto);
      grid-auto-flow: row;
      align-items: start;
      row-gap: var(--ha-section-grid-row-gap, 8px);
      column-gap: var(--ha-section-grid-column-gap, 8px);
      --_tile-fixed-info-gap: initial;
      --_tile-fixed-info-primary-min-height: initial;
      --_tile-fixed-info-min-height: initial;
    }
    .cell {
      --span: var(--columns);
      box-sizing: border-box;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      min-inline-size: 0;
      --minimum-card-height: max(0px, calc(var(--rows) *
        (var(--ha-section-grid-row-height, 56px) + var(--ha-section-grid-row-gap, 8px)) -
        var(--ha-section-grid-row-gap, 8px)));
      min-block-size: var(--minimum-card-height);
      grid-column: span min(var(--span), var(--tracks));
      grid-row: span max(1, var(--rows));
      overflow-wrap: anywhere;
    }
    .cell[hidden] {display: none;}
    .transfer-placeholder {
      min-block-size: max(var(--minimum-card-height), var(--incoming-card-height));
      border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px));
      outline: none;
      box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
      background: color-mix(in srgb, var(--primary-color, #03a9f4) 25%, transparent);
      opacity: .4;
      pointer-events: none;
    }
    .sections:not([data-masonry]) .cell[data-sized] {
      --_tile-fixed-info-gap: 2px;
      --_tile-fixed-info-primary-min-height: var(--ha-space-8, 32px);
      --_tile-fixed-info-min-height: var(--ha-space-12, 48px);
    }
    @container (max-width: 430px) {
      .sections {--width-tracks: 12;}
      .cell {--span: var(--compact-columns);}
    }
    .sections[data-masonry] {display: block; block-size: var(--masonry-height);}
    .row-gap {
      position: absolute;
      inline-size: 0;
      block-size: var(--ha-section-grid-row-gap, 8px);
    }
    .sections[data-masonry] .cell {
      --track-space: calc(100% + var(--ha-section-grid-column-gap, 8px));
      position: absolute;
      inset-block-start: var(--masonry-top, 0px);
      inset-inline-start: calc(var(--track-space) * var(--masonry-column, 0) / var(--tracks));
      inline-size: max(0px, calc(var(--track-space) * min(var(--span), var(--tracks)) / var(--tracks) - var(--ha-section-grid-column-gap, 8px)));
    }
    /* Keep the captured handle and projected card mounted while removing the origin cell from layout. */
    .sections .cell[data-order-transfer] {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
      inline-size: 0;
      block-size: 0;
      min-block-size: 0;
    }
    .cell[data-order-transfer] > .order-content:not(:popover-open) {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  `];

  #state = sectionsState({});
  readonly [sectionOrder] = new SectionsOrder(this, () => this.state.items, 'ha-section-cards-reorder-request');
  #observer: ResizeObserver | undefined;
  #placementFrame = 0;
  #incoming: IncomingCard | null = null;

  [sectionTransferPreview](incoming: IncomingCard | null): void {
    this[sectionOrder].layoutWillChange();
    this.#incoming = incoming;
    this.requestUpdate();
  }

  get state(): SectionsState {return this.#state;}

  set state(raw: SectionsState) {
    const previous = this.#state;
    const next = sectionsState(raw);
    this[sectionOrder].stateWillChange();
    this.#state = next;
    this.requestUpdate('state', previous);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#stopObserving();
    super.disconnectedCallback();
  }

  protected updated(): void {
    this.#stopObserving();
    if (!this.isConnected || this.state.layout !== 'masonry') return;

    const surface = this.renderRoot.querySelector<HTMLElement>('.sections')!;
    const gap = surface.querySelector<HTMLElement>('.row-gap')!;
    const cells = Array.from(surface.querySelectorAll<HTMLElement>('.cell:not([hidden], [data-order-transfer])'))
      .sort((a, b) => Number(a.style.order) - Number(b.style.order));
    this.#observer = new ResizeObserver(() => {
      // Placing cards changes the measured surface height. Write after observer delivery.
      cancelAnimationFrame(this.#placementFrame);
      this.#placementFrame = requestAnimationFrame(() => this.#place(surface, gap, cells));
    });
    this.#observer.observe(surface);
    this.#observer.observe(gap);
    for (const cell of cells) this.#observer.observe(cell);
    this.#place(surface, gap, cells);
  }

  #stopObserving() {
    this.#observer?.disconnect();
    this.#observer = undefined;
    cancelAnimationFrame(this.#placementFrame);
  }

  #place(surface: HTMLElement, gapProbe: HTMLElement, cells: HTMLElement[]) {
    const gap = Number.parseFloat(getComputedStyle(gapProbe).blockSize) || 0;
    const surfaceStyle = getComputedStyle(surface);
    const tracks = Math.min(Number(surfaceStyle.getPropertyValue('--width-tracks')), Number(surfaceStyle.getPropertyValue('--view-tracks')));
    const cards = cells.map(cell => {
      const style = getComputedStyle(cell);
      return {columns: Math.min(tracks, Number(style.getPropertyValue('--span'))), height: Number.parseFloat(style.blockSize) || 0};
    });
    const {positions, height} = placeSectionCards(cards, gap, tracks);
    for (const [index, cell] of cells.entries()) {
      const {column, top} = positions[index];
      cell.style.setProperty('--masonry-column', String(column));
      cell.style.setProperty('--masonry-top', `${top}px`);
    }
    surface.style.setProperty('--masonry-height', `${height}px`);
  }

  protected render() {
    const {items, layout, label, columns = SECTION_COLUMNS, reorderInstructions} = this.state;
    const order = this[sectionOrder];
    const editable = order.enabled, destination = order.targetId;
    const previewPositions = order.previewPositions, dragged = order.draggedId;
    const incoming = this.#incoming;
    const insertion = items.findIndex(item => item.id === incoming?.beforeCardId);
    return html`
      ${editable ? order.assistance(reorderInstructions) : nothing}
      <div class="sections" part="sections" role=${label ? 'region' : nothing}
        aria-label=${label || nothing} ?data-masonry=${layout === 'masonry'} style=${styleMap({'--section-tracks': String(columns)})}>
        ${layout === 'masonry' ? html`<span aria-hidden="true" class="row-gap"></span>` : nothing}
        ${repeat(items, item => item.id, (item, index) => html`
          <div class="cell" part="card" ?hidden=${item.hidden} ?data-sized=${item.rows > 0}
            data-order-id=${editable && item.reorderLabel && !item.hidden ? item.id : nothing} ?data-order-target=${item.id === destination}
            data-order-position ?data-order-dragged=${item.id === dragged}
            style=${styleMap({...cardSize(item),
            order: incoming && insertion >= 0 && index >= insertion ? '2' : previewPositions?.get(item.id),
          })}><div class="order-content">${editable ? order.handle(item) : nothing}<slot name=${item.id}></slot></div></div>
        `)}
        ${incoming ? html`<div class="cell transfer-placeholder" data-transfer-target aria-hidden="true"
          style=${styleMap({...cardSize(incoming.item), order: '1', '--incoming-card-height': `${incoming.height}px`})}></div>` : nothing}
      </div>
    `;
  }
}
markComponent(HaSections, 'vyp-ha-sections');

interface TransferSection {
  id: string;
  section: HaSections;
  panel: HTMLElement;
}

function projectedSections(element: Element): HaSections[] {
  if (element.hasAttribute('hidden') || element.localName === 'vyp-ha-sections-view') return [];
  if (sectionOrder in element) return [element as HaSections];
  return Array.from(element.children).flatMap(projectedSections);
}

function cardHandle(section: HaSections, id: string) {
  return section.shadowRoot?.querySelector<HTMLButtonElement>(`[data-order-id="${id}"] > .order-content > .reorder-controls > button`);
}

export class HaSectionsView extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [sectionsOrderStyles, css`
    :host {display: block; position: relative; min-inline-size: 0; container-type: inline-size;}
    :host([hidden]) {display: none;}
    :is(.view, .metrics) {--_column-gap: var(--ha-view-sections-column-gap, 32px);}
    @container (max-width: 600px) {
      :is(.view, .metrics) {--_column-gap: var(--ha-view-sections-narrow-column-gap, 8px);}
    }
    .view {
      --_row-gap: var(--ha-view-sections-row-gap, 24px);
      box-sizing: content-box;
      max-inline-size: calc(var(--columns) * var(--ha-view-sections-column-max-width, 500px) + (var(--columns) - 1) * var(--_column-gap));
      margin-inline: auto;
      padding-inline: var(--_column-gap);
    }
    .view > slot {display: block;}
    .grid {
      display: grid; align-items: start;
      grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
      gap: var(--_row-gap) var(--_column-gap);
      padding-block: var(--_row-gap);
    }
    .grid[data-dense] {grid-auto-flow: row dense;}
    .layout {display: contents;}
    .view[data-sidebar] {display: flex; flex-direction: column; min-block-size: inherit;}
    .view[data-sidebar] .layout {
      display: grid; flex: 1 0 auto; align-items: start; gap: var(--_row-gap) var(--_column-gap);
      grid-template-columns: minmax(0, 1fr); padding-block: var(--_row-gap);
    }
    .view[data-sidebar] .layout[data-docked] {grid-template-columns: repeat(var(--columns), minmax(0, 1fr));}
    .layout[data-docked] .grid {grid-column: span var(--main-columns); min-inline-size: 0;}
    .view[data-sidebar] .grid {padding-block: 0;}
    .sidebar {min-inline-size: 0; --_sections-view-track-limit: 12;}
    .grid[hidden], .sidebar[hidden] {display: none;}
    .view[data-panel-switch] :is(.grid, .sidebar):not([hidden]) {
      padding-block-end: calc(68px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
    }
    .panel-switch {
      position: fixed; z-index: 1; bottom: calc(12px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
      left: 50%; transform: translateX(-50%); box-sizing: border-box;
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding: 6px;
      inline-size: min(280px, 90vw); block-size: 56px;
      border-radius: var(--ha-border-radius-pill, 9999px); background: var(--card-background-color, #fff);
      box-shadow: 0 4px 10px rgb(0 0 0 / 30%);
    }
    .panel-option {
      min-inline-size: 0; border: 0; padding: 0 12px; border-radius: inherit;
      background: transparent; color: var(--primary-text-color, #141414); cursor: pointer;
      font: var(--ha-font-weight-medium, 500) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.5)
        var(--ha-font-family-body, Roboto, sans-serif);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .panel-option[aria-checked=true] {
      background: var(--ha-sections-view-switch-selected-background, var(--ha-color-fill-primary-loud-resting, var(--primary-color, #009ac7)));
      color: var(--ha-sections-view-switch-selected-color, var(--ha-color-on-primary-loud, var(--text-primary-color, #fff)));
    }
    .panel-option:focus-visible {outline: 2px solid var(--ha-color-focus, #989898); outline-offset: -2px;}
    .panel {grid-column: span var(--span); grid-row: span var(--rows); min-inline-size: 0;}
    .panel[data-order-dragged] {border-radius: var(--ha-section-border-radius, var(--ha-border-radius-xl, 24px));}
    .panel[hidden] {display: none;}
    .panel[data-transfer-panel] {min-block-size: 36px;}
    .transfer-destination {
      display: block; inline-size: 100%; min-block-size: 36px; margin-block-start: 4px; padding: 4px 8px;
      border: 1px dashed var(--primary-color, #03a9f4); border-radius: var(--ha-border-radius-sm, 8px);
      background: var(--secondary-background-color, #f5f5f5); color: var(--primary-text-color, #141414);
      font: inherit; overflow-wrap: anywhere; cursor: pointer;
    }
    .transfer-destination:focus-visible {outline: 2px solid var(--ha-color-focus, #989898); outline-offset: -2px;}
    .create-section {
      appearance: none; box-sizing: border-box; display: grid; place-items: center;
      inline-size: 100%; min-inline-size: 0; margin-block-start: 36px;
      min-block-size: calc(var(--ha-view-sections-row-height, 56px) + 2 * (var(--_row-gap) + 2px));
      padding: 8px; border: 2px dashed var(--primary-color, #03a9f4);
      border-radius: var(--ha-section-border-radius, var(--ha-border-radius-xl, 24px));
      background: transparent; color: var(--primary-color, #03a9f4);
      font: inherit; overflow-wrap: anywhere; cursor: pointer;
    }
    .create-section:hover {background: var(--ha-color-fill-primary-quiet-hover, #03a9f40a);}
    .create-section:focus {border-style: solid; outline: none;}
    .create-section[data-transfer-target] {outline: none; background: transparent;}
    .create-section svg {inline-size: 24px; block-size: 24px; fill: currentColor;}
    .create-section span {
      display: none; color: var(--primary-text-color, #141414); font-size: var(--ha-font-size-l, 16px);
      font-weight: var(--ha-font-weight-normal, 400);
      line-height: var(--ha-line-height-normal, 1.5); text-align: center;
    }
    .create-section:is([data-transfer-target], [data-create-card]) svg {display: none;}
    .create-section:is([data-transfer-target], [data-create-card]) span {display: block;}
    .measurement {position: absolute; inset: 0; overflow: hidden; visibility: hidden;}
    .metrics {inline-size: var(--ha-view-sections-column-min-width, 320px); block-size: var(--_column-gap);}
  `];

  #state = sectionsViewState({});
  readonly #order = new SectionsOrder(this, () => this.state.items, 'ha-sections-reorder-request');
  #observer?: ResizeObserver;
  #availableColumns = 1;
  #focusedRegion: HTMLElement | null = null;
  #resizeFrame = 0;
  #projection?: MutationObserver;
  #transferSections = new Map<string, TransferSection>();
  #selectedCard: {group: TransferSection; id: string; dragging: boolean} | null = null;
  #transferSlots = new Map<TransferSection, ReturnType<typeof snapshotSectionSlots>>();
  #incoming: {group: TransferSection; beforeCardId: string | null} | null = null;
  #transferMarker: HTMLElement | null = null;
  #transferPoint: SectionPointer | null = null;

  get #creationLabels() {
    return this.state.items.length < MAX_SECTION_ITEMS ? this.state.createSection : undefined;
  }

  get state(): SectionsViewState {return this.#state;}

  set state(raw: SectionsViewState) {
    const previous = this.#state;
    const next = sectionsViewState(raw);
    this.#order.stateWillChange();
    this.#cancelTransfer();
    this.#state = next;
    this.requestUpdate('state', previous);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#observer?.disconnect();
    this.#observer = undefined;
    cancelAnimationFrame(this.#resizeFrame);
    this.#projection?.disconnect();
    this.#projection = undefined;
    this.#syncTransferSections();
    super.disconnectedCallback();
  }

  protected willUpdate(): void {
    this.#focusedRegion = null;
    const root = this.shadowRoot!;
    const active = root.activeElement ?? (this.getRootNode() as Document | ShadowRoot).activeElement;
    if (!active) return;
    for (const region of root.querySelectorAll<HTMLElement>('.grid, .sidebar, .panel-switch')) {
      if (region.contains(active) || [...region.querySelectorAll('slot')].some(slot =>
        slot.assignedElements({flatten: true}).some(projected => projected.contains(active)))) {
        this.#focusedRegion = region;
        break;
      }
    }
  }

  protected updated(): void {
    this.#restorePanelFocus();
    this.#syncTransferSections();
    if (!this.isConnected || this.#observer) return;
    const metrics = this.renderRoot.querySelector<HTMLElement>('.metrics')!;
    let width = 0;
    this.#observer = new ResizeObserver(entries => {
      const observedWidth = entries.find(entry => entry.target === this)?.contentBoxSize[0].inlineSize;
      width = observedWidth ?? width;
      const style = getComputedStyle(metrics);
      const gap = Number.parseFloat(style.blockSize);
      const minimum = Number.parseFloat(style.inlineSize);
      const columns = Math.max(1, Math.floor((width - gap) / Math.max(1, minimum + gap)) || 1);
      cancelAnimationFrame(this.#resizeFrame);
      if (columns === this.#availableColumns) return;
      // Reflow changes the measured host height, so write after observer delivery.
      this.#resizeFrame = requestAnimationFrame(() => {
        this.#availableColumns = columns;
        this.requestUpdate();
      });
    });
    this.#observer.observe(this);
    this.#observer.observe(metrics);
  }

  #restorePanelFocus(): void {
    const region = this.#focusedRegion;
    if (!region || (region.isConnected && !region.hidden)) return;
    this.renderRoot.querySelector<HTMLElement>('.panel-option[aria-checked=true], .layout > .grid:not([hidden]), .layout > .sidebar:not([hidden])')!
      .focus({preventScroll: true});
  }

  #requestPanel(panel: SectionsViewPanel): void {
    const sidebar = this.state.sidebar;
    if (!sidebar || sidebar.hidden || sidebar.activePanel === panel) return;
    const detail: SectionsViewPanelChange = Object.freeze({panel});
    this.dispatchEvent(new CustomEvent('ha-sections-view-panel-change', {detail, bubbles: true, composed: true}));
  }

  #movePanelFocus(event: KeyboardEvent): void {
    if (event.isComposing) return;
    const buttons = [...(event.currentTarget as HTMLElement).querySelectorAll('button')];
    let next: HTMLButtonElement;
    switch (event.key) {
      case 'Home': next = buttons[0]; break;
      case 'End': next = buttons[1]; break;
      case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown':
        next = buttons.find(button => button !== event.target)!;
        break;
      default: return;
    }
    event.preventDefault();
    next.focus();
  }

  #setPanelTabStop(group: HTMLElement, target: EventTarget | null): void {
    for (const button of group.querySelectorAll('button')) button.tabIndex = button === target ? 0 : -1;
  }

  #resetPanelTabStop(event: FocusEvent): void {
    const group = event.currentTarget as HTMLElement;
    if (group.contains(event.relatedTarget as Node | null)) return;
    this.#setPanelTabStop(group, group.querySelector('[aria-checked=true]'));
  }

  #panelOption(panel: SectionsViewPanel, label: string, activePanel: SectionsViewPanel) {
    const active = panel === activePanel;
    return html`<button class="panel-option" part="panel-option" type="button" role="radio"
      aria-controls=${`sections-${panel}`} aria-checked=${String(active)} tabindex=${active ? 0 : -1}
      @click=${() => this.#requestPanel(panel)}>${label}</button>`;
  }

  #syncTransferSections = (): void => {
    const panels = this.isConnected ? [...this.renderRoot.querySelectorAll<HTMLElement>('[data-transfer-panel]')] : [];
    const minimum = this.#creationLabels ? 1 : 2;
    if (panels.length >= minimum && !this.#projection) {
      this.#projection = new MutationObserver(this.#syncTransferSections);
      this.#projection.observe(this, {subtree: true, childList: true, attributes: true, attributeFilter: ['slot', 'hidden']});
    } else if (panels.length < minimum && this.#projection) {
      this.#projection.disconnect();
      this.#projection = undefined;
    }
    const next = new Map<string, TransferSection>();
    for (const panel of panels) {
      const id = panel.dataset.transferPanel!;
      const elements = panel.querySelector('slot')!.assignedElements({flatten: true}).flatMap(projectedSections);
      if (elements.length !== 1) continue;
      const [section] = elements;
      const previous = this.#transferSections.get(id);
      next.set(id, previous?.section === section && previous.panel === panel ? previous : {id, section, panel});
    }
    if (next.size < minimum) next.clear();
    if (next.size === this.#transferSections.size && [...next.values()].every(group => this.#transferSections.get(group.id) === group)) return;
    this.#cancelTransfer();
    const previous = this.#transferSections;
    this.#transferSections = next;
    for (const group of previous.values()) {
      if (next.get(group.id) !== group) group.section[sectionOrder].unsetTransfer(group);
    }
    for (const group of next.values()) {
      if (previous.get(group.id) === group) continue;
      group.section[sectionOrder].setTransfer({
        owner: group,
        scrollScope: this,
        reset: this.#cancelTransfer,
        select: (id, dragging) => {
          if (this.#selectedCard?.group !== group) this.#cancelTransfer();
          this.#order.cancel();
          this.#selectedCard = {group, id, dragging};
          this.requestUpdate();
        },
        activate: id => this.#requestTransfer(group, id),
        point: (event, commit) => this.#pointTransfer(event, commit),
        clear: () => this.#clearTransfer(),
      });
    }
  };

  #cancelTransfer = (): void => {
    this.#selectedCard?.group.section[sectionOrder].cancel();
  };

  #clearTransfer(): void {
    this.#selectedCard = null;
    this.#clearPointerDestination();
    this.#transferSlots.clear();
    this.requestUpdate();
  }

  #clearIncomingCard(): void {
    this.#incoming?.group.section[sectionTransferPreview](null);
    this.#incoming = null;
  }

  #clearPointerDestination(): void {
    this.#clearIncomingCard();
    this.#markTransfer(null);
    this.#transferPoint = null;
  }

  #markTransfer(element: HTMLElement | null): void {
    if (this.#transferMarker === element) return;
    this.#transferMarker?.removeAttribute('data-transfer-target');
    this.#transferMarker = element;
    element?.setAttribute('data-transfer-target', '');
  }

  #canReceive(group: TransferSection): boolean {
    const source = this.#selectedCard;
    return !!source && group !== source.group && group.section.checkVisibility()
      && group.section.state.items.length < MAX_SECTION_ITEMS && !group.section.state.items.some(item => item.id === source.id);
  }

  #pointTransfer(event: SectionPointer, commit: boolean): boolean {
    const {clientX, clientY} = event;
    const root = this.getRootNode() as Document | ShadowRoot;
    const element = root.elementFromPoint(clientX, clientY);
    const inside = element?.closest('vyp-ha-sections-view') === this;
    const sameSurface = !!element && (inside || element.contains(this));
    // Closing the origin gap can move the receiving section underneath a stationary pointer.
    const preview = this.#transferPoint;
    if (commit && sameSurface && preview?.clientX === clientX && preview.clientY === clientY) {
      const incoming = this.#incoming;
      if (incoming && this.#canReceive(incoming.group)) return this.#requestTransfer(incoming.group, incoming.beforeCardId);
      if (this.#transferMarker) {
        this.#requestCreation();
        return true;
      }
    }
    if (!inside) {
      this.#clearPointerDestination();
      return false;
    }
    const hits = this.shadowRoot!.elementsFromPoint(clientX, clientY);
    const create = hits[0]?.closest<HTMLButtonElement>('.create-section');
    if (create && this.#creationLabels) {
      if (commit) this.#requestCreation();
      else {
        this.#clearIncomingCard();
        this.#markTransfer(create);
        this.#transferPoint = event;
      }
      return true;
    }
    const group = [...this.#transferSections.values()].find(entry => hits.includes(entry.panel) && this.#canReceive(entry));
    if (!group) {
      this.#clearPointerDestination();
      return false;
    }
    const surface = group.section.shadowRoot!.querySelector<HTMLElement>('.sections')!;
    let hit = this.#transferSlots.get(group);
    if (!hit) {
      hit = snapshotSectionSlots(surface);
      this.#transferSlots.set(group, hit);
    }
    const beforeCardId = hit(event) ?? null;
    if (commit) return this.#requestTransfer(group, beforeCardId);
    this.#transferPoint = event;
    this.#markTransfer(null);
    if (this.#incoming?.group === group && this.#incoming.beforeCardId === beforeCardId) return true;
    if (this.#incoming?.group !== group) this.#clearIncomingCard();
    const source = this.#selectedCard!;
    const item = source.group.section.state.items.find(entry => entry.id === source.id)!;
    // Let the destination's row tokens size fixed cards unless their content needs more room.
    const height = source.group.section[sectionOrder].draggedFitHeight;
    group.section[sectionTransferPreview]({item, height, beforeCardId});
    this.#incoming = {group, beforeCardId};
    return true;
  }

  #requestTransfer(destination: TransferSection, beforeCardId: string | null): boolean {
    const source = this.#selectedCard;
    if (!source || !this.#canReceive(destination)) return false;
    const {section} = source.group;
    const handle = cardHandle(section, source.id);
    this.#cancelTransfer();
    handle?.focus({preventScroll: true});
    const detail: SectionCardTransferRequest = Object.freeze({cardId: source.id, fromSectionId: source.group.id,
      toSectionId: destination.id, beforeCardId});
    this.dispatchEvent(new CustomEvent('ha-section-card-transfer-request', {detail, bubbles: true, composed: true, cancelable: true}));
    void Promise.all([section.updateComplete, destination.section.updateComplete]).then(() => {
      if (!handle?.isConnected && this.ownerDocument.activeElement === this.ownerDocument.body
        && !this.#selectedCard && destination.section.state.items.some(item => item.id === source.id)) {
        cardHandle(destination.section, source.id)?.focus({preventScroll: true});
      }
    });
    return true;
  }

  #requestCreation(): void {
    // State can change before Lit removes a now unavailable destination.
    if (!this.#creationLabels) return;
    const source = this.#selectedCard;
    const handle = source && cardHandle(source.group.section, source.id);
    const previousIds = new Set(this.state.items.map(item => item.id));
    this.#cancelTransfer();
    handle?.focus({preventScroll: true});
    const detail: SectionCreateRequest = Object.freeze(source
      ? {type: 'card', cardId: source.id, fromSectionId: source.group.id} : {type: 'empty'});
    this.dispatchEvent(new CustomEvent('ha-section-create-request', {detail, bubbles: true, composed: true, cancelable: true}));
    if (!source) return;
    void this.updateComplete.then(async () => {
      const target = [...this.#transferSections.values()].find(group => !previousIds.has(group.id)
        && group.section.state.items.some(item => item.id === source.id && !item.hidden));
      if (!target) return;
      await target.section.updateComplete;
      if (!handle?.isConnected && !this.#selectedCard && this.ownerDocument.activeElement === this.ownerDocument.body) {
        cardHandle(target.section, source.id)?.focus({preventScroll: true});
      }
    });
  }

  #escapeTransfer(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.isComposing || !this.#selectedCard) return;
    const {group, id} = this.#selectedCard;
    event.preventDefault();
    event.stopPropagation();
    this.#cancelTransfer();
    cardHandle(group.section, id)?.focus({preventScroll: true});
  }

  protected render() {
    const {items, layout, label, maxColumns, reorderInstructions, sidebar} = this.state;
    const creation = this.#creationLabels;
    const selected = this.#selectedCard !== null && !this.#selectedCard.dragging;
    const hasSidebar = Boolean(sidebar && !sidebar.hidden);
    const total = items.reduce((sum, item) => sum + (item.hidden ? 0 : item.columns), Number(Boolean(creation)) + Number(hasSidebar));
    const columns = Math.max(1, Math.min(this.#availableColumns, maxColumns, total));
    const docked = hasSidebar && columns > 1;
    const mainColumns = columns - Number(docked);
    const {contentLabel, sidebarLabel, activePanel = 'content'} = sidebar ?? {};
    const switchPanels = hasSidebar && !docked && Boolean(contentLabel && sidebarLabel);
    const sidebarSelected = switchPanels && activePanel === 'sidebar';
    const editable = this.#order.enabled, destination = this.#order.targetId;
    const previewPositions = this.#order.previewPositions, dragged = this.#order.draggedId;
    return html`
      ${editable ? this.#order.assistance(reorderInstructions) : nothing}
      <div class="measurement" aria-hidden="true"><div class="metrics"></div></div>
      <div class="view" part="view" role=${label ? 'region' : nothing} aria-label=${label || nothing}
        style=${styleMap({'--columns': String(columns)})} ?data-sidebar=${hasSidebar} ?data-panel-switch=${switchPanels}
        @keydown=${this.#escapeTransfer}>
        <slot name="header"></slot>
        ${switchPanels ? html`<div class="panel-switch" part="panel-switch" role="radiogroup"
          aria-label=${label || `${contentLabel}, ${sidebarLabel}`} @keydown=${this.#movePanelFocus}
          @focusin=${(event: FocusEvent) => this.#setPanelTabStop(event.currentTarget as HTMLElement, event.target)}
          @focusout=${this.#resetPanelTabStop}>
          ${this.#panelOption('content', contentLabel!, activePanel)}
          ${this.#panelOption('sidebar', sidebarLabel!, activePanel)}
        </div>` : nothing}
        <div class="layout" ?data-docked=${docked} style=${styleMap({'--main-columns': String(mainColumns)})}>
          <div class="grid" id="sections-content" part="grid" ?data-dense=${layout === 'dense'} ?hidden=${sidebarSelected}
            tabindex="-1" style=${styleMap({'--columns': String(mainColumns)})}>
            ${repeat(items, item => item.id, item => {
              const span = Math.min(item.columns, mainColumns);
              const group = this.#transferSections.get(item.id);
              return html`<div class="panel" part="section" ?hidden=${item.hidden}
                data-transfer-panel=${!item.hidden && item.transferLabel ? item.id : nothing}
                data-order-id=${editable && item.reorderLabel && !item.hidden ? item.id : nothing} ?data-order-target=${item.id === destination}
                data-order-position ?data-order-dragged=${item.id === dragged}
                style=${styleMap({'--span': String(span), '--rows': String(item.rows),
                  '--_sections-view-track-limit': String(span * SECTION_COLUMNS), order: previewPositions?.get(item.id)})}>
                <div class="order-content">
                  ${editable ? this.#order.handle(item) : nothing}<slot name=${item.id} @slotchange=${this.#syncTransferSections}></slot>
                  ${group && !this.#selectedCard?.dragging && this.#canReceive(group) ? html`<button class="transfer-destination" part="transfer-destination"
                    type="button" @click=${() => this.#requestTransfer(group, null)}>${item.transferLabel}</button>` : nothing}
                </div></div>`;
            })}
            ${creation ? html`<button class="create-section" part="create-section" type="button"
              aria-label=${selected ? creation.dropLabel : creation.label} title=${selected ? creation.dropLabel : creation.label}
              ?data-create-card=${selected} @click=${this.#requestCreation}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8v8H3V3m10 0h8v8h-8V3M3 13h8v8H3v-8m13 0h2v3h3v2h-3v3h-2v-3h-3v-2h3v-3Z"></path></svg>
              <span aria-hidden="true">${creation.dropLabel}</span>
            </button>` : nothing}
          </div>
          ${sidebar ? html`<div class="sidebar" id="sections-sidebar" part="sidebar" tabindex="-1"
            ?hidden=${!hasSidebar || (switchPanels && !sidebarSelected)}><slot name=${sidebar.slot}></slot></div>` : nothing}
        </div>
        <slot name="footer"></slot>
      </div>`;
  }
}
markComponent(HaSectionsView, 'vyp-ha-sections-view');

export function registerSections(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSections {
  return registerComponent(registry, 'vyp-ha-sections', HaSections, 'Sections registration requires a browser CustomElementRegistry');
}

export function registerSectionsView(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSectionsView {
  return registerComponent(registry, 'vyp-ha-sections-view', HaSectionsView, 'Sections view registration requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-sections': HaSections; 'vyp-ha-sections-view': HaSectionsView;}
  interface HTMLElementEventMap {
    'ha-section-cards-reorder-request': SectionCardsReorderEvent;
    'ha-section-create-request': SectionCreateEvent;
    'ha-section-card-transfer-request': SectionCardTransferEvent;
    'ha-sections-reorder-request': SectionsReorderEvent;
    'ha-sections-view-panel-change': SectionsViewPanelChangeEvent;
  }
}
