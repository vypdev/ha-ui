import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {distributeMasonry, masonryColumnCount, masonryViewState, type MasonryViewState} from '../masonry-contracts.js';
import {markComponent, registerComponent} from './registration.js';

/** A separate Lovelace Masonry view; Sections' masonry placement has a different grid. */
export class HaMasonryView extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host {display: block; min-inline-size: 0; padding-block-start: 4px;}
    :host([hidden]) {display: none;}
    .columns {display: flex; justify-content: center; margin-inline: 4px;}
    .column {display: flex; flex-direction: column; flex: 1 1 0; max-inline-size: 500px; min-inline-size: 0;}
    .card {margin: 4px; min-inline-size: 0;}
    slot {display: block;}
  `;

  #state = masonryViewState({});
  #columnCount = 1;
  #observer: ResizeObserver | undefined;
  #resizeFrame = 0;

  get state(): MasonryViewState {return this.#state;}
  set state(raw: MasonryViewState) {
    const previous = this.#state;
    this.#state = masonryViewState(raw);
    this.#measure();
    this.requestUpdate('state', previous);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#observer = new ResizeObserver(() => {
      cancelAnimationFrame(this.#resizeFrame);
      this.#resizeFrame = requestAnimationFrame(() => this.#measure());
    });
    this.#observer.observe(this);
    this.#measure();
  }

  disconnectedCallback(): void {
    this.#observer?.disconnect();
    this.#observer = undefined;
    cancelAnimationFrame(this.#resizeFrame);
    super.disconnectedCallback();
  }

  #measure(): void {
    if (!this.isConnected) return;
    const next = masonryColumnCount(this.clientWidth, this.state.maxColumns);
    if (next !== this.#columnCount) {
      this.#columnCount = next;
      this.requestUpdate();
    }
  }

  protected render() {
    const columns = distributeMasonry(this.state.items, this.#columnCount);
    return html`<div class="columns" role="group" aria-label=${this.state.label || nothing}>
      ${columns.map((column, index) => html`<div class="column" data-column=${index}>
        ${repeat(column, item => item.id, item => html`<div class="card" data-card-id=${item.id}><slot name=${item.id}></slot></div>`)}
      </div>`)}
    </div>`;
  }
}

markComponent(HaMasonryView, 'vyp-ha-masonry-view');

export function registerMasonryView(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaMasonryView {
  return registerComponent(registry, 'vyp-ha-masonry-view', HaMasonryView, 'Masonry view registration requires a browser CustomElementRegistry');
}
