import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {placeSectionCards, SECTION_COLUMNS, sectionsState, sectionsViewState,
  type SectionItem, type SectionsViewItem, type SectionsReorderRequest, type SectionsState, type SectionsViewState} from '../sections-contracts.js';
import {SectionsOrder, sectionsOrderStyles} from './sections-order.js';
export {HaSectionSizePicker, registerSectionSizePicker, type SectionSizeEvent} from './section-size-picker.js';
export {HaSectionCardEditor, registerSectionCardEditor, type SectionCardEditorEvent} from './section-card-editor.js';
import {markComponent, registerComponent} from './registration.js';

export type SectionCardsReorderEvent = CustomEvent<SectionsReorderRequest<SectionItem>>;
export type SectionsReorderEvent = CustomEvent<SectionsReorderRequest<SectionsViewItem>>;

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
      min-block-size: max(0px, calc(var(--rows) *
        (var(--ha-section-grid-row-height, 56px) + var(--ha-section-grid-row-gap, 8px)) -
        var(--ha-section-grid-row-gap, 8px)));
      grid-column: span min(var(--span), var(--tracks));
      grid-row: span max(1, var(--rows));
      overflow-wrap: anywhere;
    }
    .cell[hidden] {display: none;}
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
  `];

  #state = sectionsState({});
  readonly #order = new SectionsOrder(this, () => this.state.items, 'ha-section-cards-reorder-request');
  #observer: ResizeObserver | undefined;
  #placementFrame = 0;

  get state(): SectionsState {return this.#state;}

  set state(raw: SectionsState) {
    const previous = this.#state;
    const next = sectionsState(raw);
    this.#order.stateWillChange();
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
    const cells = Array.from(surface.querySelectorAll<HTMLElement>('.cell:not([hidden])'));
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
    const editable = this.#order.enabled, destination = this.#order.targetId;
    return html`
      ${editable ? this.#order.assistance(reorderInstructions) : nothing}
      <div class="sections" part="sections" role=${label ? 'region' : nothing}
        aria-label=${label || nothing} ?data-masonry=${layout === 'masonry'} style=${styleMap({'--section-tracks': String(columns)})}>
        ${layout === 'masonry' ? html`<span aria-hidden="true" class="row-gap"></span>` : nothing}
        ${repeat(items, item => item.id, item => html`
          <div class="cell" part="card" ?hidden=${item.hidden} ?data-sized=${item.rows > 0}
            data-order-id=${editable && item.reorderLabel && !item.hidden ? item.id : nothing} ?data-order-target=${item.id === destination}
            style=${styleMap({
            '--columns': String(item.columns),
            '--compact-columns': String(item.compactColumns),
            '--rows': String(item.rows),
          })}>${editable ? this.#order.handle(item) : nothing}<slot name=${item.id}></slot></div>
        `)}
      </div>
    `;
  }
}
markComponent(HaSections, 'vyp-ha-sections');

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
    .panel {grid-column: span var(--span); grid-row: span var(--rows); min-inline-size: 0;}
    .panel[hidden] {display: none;}
    .measurement {position: absolute; inset: 0; overflow: hidden; visibility: hidden;}
    .metrics {inline-size: var(--ha-view-sections-column-min-width, 320px); block-size: var(--_column-gap);}
  `];

  #state = sectionsViewState({});
  readonly #order = new SectionsOrder(this, () => this.state.items, 'ha-sections-reorder-request');
  #observer?: ResizeObserver;
  #availableColumns = 1;
  #resizeFrame = 0;

  get state(): SectionsViewState {return this.#state;}

  set state(raw: SectionsViewState) {
    const previous = this.#state;
    const next = sectionsViewState(raw);
    this.#order.stateWillChange();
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
    super.disconnectedCallback();
  }

  protected updated(): void {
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

  protected render() {
    const {items, layout, label, maxColumns, reorderInstructions} = this.state;
    const total = items.reduce((sum, item) => sum + (item.hidden ? 0 : item.columns), 0);
    const columns = Math.max(1, Math.min(this.#availableColumns, maxColumns, total));
    const editable = this.#order.enabled, destination = this.#order.targetId;
    return html`
      ${editable ? this.#order.assistance(reorderInstructions) : nothing}
      <div class="measurement" aria-hidden="true"><div class="metrics"></div></div>
      <div class="view" part="view" role=${label ? 'region' : nothing} aria-label=${label || nothing}
        style=${styleMap({'--columns': String(columns)})}>
        <slot name="header"></slot>
        <div class="grid" part="grid" ?data-dense=${layout === 'dense'}>
          ${repeat(items, item => item.id, item => {
            const span = Math.min(item.columns, columns);
            return html`<div class="panel" part="section" ?hidden=${item.hidden}
              data-order-id=${editable && item.reorderLabel && !item.hidden ? item.id : nothing} ?data-order-target=${item.id === destination}
              style=${styleMap({'--span': String(span), '--rows': String(item.rows), '--_sections-view-track-limit': String(span * SECTION_COLUMNS)})}>
              ${editable ? this.#order.handle(item) : nothing}<slot name=${item.id}></slot></div>`;
          })}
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
    'ha-sections-reorder-request': SectionsReorderEvent;
  }
}
