import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {placeSectionCards, SECTION_COLUMNS, sectionsState, type SectionsState} from '../sections-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export class HaSections extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host {display: block; min-inline-size: 0; container-type: inline-size;}
    :host([hidden]) {display: none;}
    .sections {
      position: relative;
      display: grid;
      --tracks: var(--section-tracks);
      grid-template-columns: repeat(var(--tracks), minmax(0, 1fr));
      grid-auto-flow: row;
      align-items: start;
      row-gap: var(--ha-section-grid-row-gap, 8px);
      column-gap: var(--ha-section-grid-column-gap, 8px);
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
      grid-column: span var(--span);
      grid-row: span max(1, var(--rows));
      overflow-wrap: anywhere;
    }
    .sections:not([data-masonry]) .cell[data-sized] slot::slotted(vyp-ha-tile) {
      --_tile-fixed-info-gap: 2px;
      --_tile-fixed-info-primary-min-height: var(--ha-space-8, 32px);
      --_tile-fixed-info-min-height: var(--ha-space-12, 48px);
    }
    @container (max-width: 430px) {
      .sections {--tracks: 12;}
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
      inline-size: max(0px, calc(var(--track-space) * var(--span) / var(--tracks) - var(--ha-section-grid-column-gap, 8px)));
    }
  `;

  #state = sectionsState({});
  #observer: ResizeObserver | undefined;
  #placementFrame = 0;

  get state(): SectionsState {return this.#state;}

  set state(raw: SectionsState) {
    const previous = this.#state;
    this.#state = sectionsState(raw);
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
    const cells = Array.from(surface.querySelectorAll<HTMLElement>('.cell'));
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
    const cards = cells.map(cell => {
      const style = getComputedStyle(cell);
      return {columns: Number(style.getPropertyValue('--span')), height: Number.parseFloat(style.blockSize) || 0};
    });
    const tracks = Number(getComputedStyle(surface).getPropertyValue('--tracks')) === 24 ? 24 : SECTION_COLUMNS;
    const {positions, height} = placeSectionCards(cards, gap, tracks);
    for (const [index, cell] of cells.entries()) {
      const {column, top} = positions[index];
      cell.style.setProperty('--masonry-column', String(column));
      cell.style.setProperty('--masonry-top', `${top}px`);
    }
    surface.style.setProperty('--masonry-height', `${height}px`);
  }

  protected render() {
    const {items, layout, label, columns = SECTION_COLUMNS} = this.state;
    return html`
      <div class="sections" part="sections" role=${label ? 'region' : nothing}
        aria-label=${label || nothing} ?data-masonry=${layout === 'masonry'} style=${styleMap({'--section-tracks': String(columns)})}>
        ${layout === 'masonry' ? html`<span aria-hidden="true" class="row-gap"></span>` : nothing}
        ${repeat(items, item => item.id, item => html`
          <div class="cell" part="card" ?data-sized=${item.rows > 0} style=${styleMap({
            '--columns': String(item.columns),
            '--compact-columns': String(item.compactColumns),
            '--rows': String(item.rows),
          })}><slot name=${item.id}></slot></div>
        `)}
      </div>
    `;
  }
}
markComponent(HaSections, 'vyp-ha-sections');

export function registerSections(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSections {
  return registerComponent(registry, 'vyp-ha-sections', HaSections, 'Sections registration requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-sections': HaSections;}
}
