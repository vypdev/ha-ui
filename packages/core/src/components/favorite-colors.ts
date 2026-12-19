import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {favoriteColorIntent, favoriteColorsState, visibleFavoriteColorCount,
  type FavoriteColorIntent, type FavoriteColorsState} from '../favorite-colors-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type FavoriteColorEvent = CustomEvent<FavoriteColorIntent>;

function lightColor(hex: string): boolean {
  const channels = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255);
  return channels.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index]!, 0) > .8;
}

/** An inert favorite-color feature. Applications decide whether a color request changes a light. */
export class HaFavoriteColors extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host {display:block;min-inline-size:0;block-size:var(--feature-height,42px);}
    :host([hidden]) {display:none;}
    .container {display:flex;align-items:center;gap:8px;block-size:100%;user-select:none;}
    button {
      position:relative;display:block;flex:1 1 32px;min-inline-size:32px;inline-size:100%;block-size:100%;
      box-sizing:border-box;padding:0;margin:0;border:1px solid transparent;
      border-radius:var(--feature-border-radius,var(--ha-border-radius-lg,12px));
      background:var(--favorite-color);cursor:pointer;outline:none;
      transition:box-shadow var(--vyp-ha-motion-duration,180ms) ease-in-out,
        transform var(--vyp-ha-motion-duration,180ms) ease-in-out;
    }
    button:focus-visible {box-shadow:0 0 0 2px var(--favorite-focus-color);}
    button:active {transform:scale(1.1);}
    button:disabled {filter:grayscale(1) opacity(.5);cursor:not-allowed;}
    @media(prefers-reduced-motion:reduce) {button {transition:none;}}
    @media(forced-colors:active) {button {border-color:ButtonText;background:ButtonFace;}button:focus-visible {outline:2px solid Highlight;}}
  `;

  #state = favoriteColorsState({colors: [], label: 'Favorite colors', actionLabel: 'Set favorite color'});
  #width = 0;
  #observer: ResizeObserver | null = null;

  get state(): FavoriteColorsState {return this.#state;}
  set state(raw: FavoriteColorsState) {
    const previous = this.#state;
    this.#state = favoriteColorsState(raw);
    this.requestUpdate('state', previous);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#observer = new ResizeObserver(entries => this.#setWidth(entries[0]!.contentRect.width));
    this.#observer.observe(this);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = null;
  }

  protected firstUpdated(): void {this.#setWidth(this.getBoundingClientRect().width);}

  #setWidth(width: number): void {
    if (width === this.#width) return;
    this.#width = width;
    this.requestUpdate();
  }

  #request(event: MouseEvent, index: number, color: string): void {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent<FavoriteColorIntent>('ha-favorite-color-request', {
      detail: favoriteColorIntent({index, color}), bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.#state;
    const count = visibleFavoriteColorCount(this.#width, state.colors.length);
    return html`<div class="container" part="container" role="group" aria-label=${state.label}>
      ${count === 0 ? nothing : repeat(state.colors.slice(0, count), (_, index) => index, (color, index) => html`
        <button type="button" part="button" title=${`${state.actionLabel} ${index}`}
          aria-label=${`${state.actionLabel} ${index}`} ?disabled=${state.disabled}
          style=${styleMap({'--favorite-color': color, '--favorite-focus-color': lightColor(color)
            ? 'var(--divider-color,#5e5e5e)' : color, 'border-color': lightColor(color)
            ? 'var(--divider-color,#5e5e5e)' : 'transparent'})}
          @click=${(event: MouseEvent) => this.#request(event, index, color)}></button>`)}
    </div>`;
  }
}

markComponent(HaFavoriteColors, 'vyp-ha-favorite-colors');
export function registerFavoriteColors(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaFavoriteColors {
  return registerComponent(registry, 'vyp-ha-favorite-colors', HaFavoriteColors,
    'Favorite colors registration requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-favorite-colors': HaFavoriteColors;}
  interface HTMLElementEventMap {'ha-favorite-color-request': FavoriteColorEvent;}
}
