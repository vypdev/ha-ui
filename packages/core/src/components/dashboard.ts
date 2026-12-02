import {LitElement, css, html, nothing} from 'lit';
import {html as staticHtml, literal} from 'lit/static-html.js';
import {
  formatStateDisplay, headingIntent, headingState, stateDisplayState, tileIntent, tileState,
  type HeadingIntent, type HeadingState, type StateDisplayState, type TileIntent, type TileState,
} from '../dashboard-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type TileEvent = CustomEvent<TileIntent>;
export type HeadingEvent = CustomEvent<HeadingIntent>;

const foundation = css`
  :host {
    display: block; min-inline-size: 0;
    color: var(--vyp-ha-text, var(--primary-text-color, #141414));
    font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
      var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
    --_secondary: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959));
    --_focus: var(--ha-color-focus, var(--primary-color, #00639c));
  }
  :host([hidden]) {display: none;}
  button {
    appearance: none; box-sizing: border-box; border: 0; padding: 0;
    color: inherit; background: transparent; font: inherit; cursor: pointer;
  }
  button:disabled {opacity: .55; cursor: not-allowed;}
  button:focus-visible {outline: 2px solid var(--_focus); outline-offset: -2px;}
  svg {display: block; flex: none; inline-size: 24px; block-size: 24px; fill: currentColor;}
`;
const levels = {2: literal`h2`, 3: literal`h3`, 4: literal`h4`, 5: literal`h5`, 6: literal`h6`};
const nextPath = 'M9 5 16 12 9 19 7.6 17.6 13.2 12 7.6 6.4Z';
const unavailablePath = 'M10 3H14V14H10V3M10 21V17H14V21H10Z';

function icon(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

function display(state: StateDisplayState) {
  return html`<bdi part="state" class="state" lang=${state.locale} data-state-kind=${state.state.kind}>${formatStateDisplay(state)}</bdi>`;
}

export class HaStateDisplay extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [foundation, css`
    :host {display: inline; overflow-wrap: anywhere;}
    :host([hidden]) {display: none;}
    .state[data-state-kind=unavailable], .state[data-state-kind=unknown] {color: var(--_secondary);}
  `];
  #state?: StateDisplayState;
  get state(): StateDisplayState | undefined {return this.#state;}
  set state(raw: StateDisplayState) {
    const previous = this.#state;
    this.#state = stateDisplayState(raw);
    this.requestUpdate('state', previous);
  }
  protected render() {return this.state ? display(this.state) : nothing;}
}

export class HaTile extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [foundation, css`
    :host {height: 100%;}
    .surface {
      box-sizing: border-box; display: flex; flex-direction: column; min-inline-size: 0; block-size: 100%; position: relative;
      --_border: var(--ha-card-border-width, 1px);
      --_radius: var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px));
      --_tile-accent: var(--tile-color, var(--state-icon-color, var(--vyp-ha-primary, var(--primary-color, #00639c))));
      border: var(--_border) solid var(--vyp-ha-border, var(--ha-card-border-color, var(--divider-color, #d5d5d5)));
      border-radius: var(--_radius);
      background: var(--vyp-ha-surface-raised, var(--ha-card-background, var(--card-background-color, #fff)));
      box-shadow: var(--ha-card-box-shadow, none);
    }
    .surface[data-selected]::after {
      content: ""; pointer-events: none; position: absolute; inset: 0; border-radius: inherit;
      box-shadow: inset 0 0 0 1px var(--_tile-accent);
    }
    .row {display: flex; align-items: center; flex: 1 1 auto; min-inline-size: 0;}
    .main {
      position: relative; display: flex; align-items: center; flex: 1 1 auto; min-inline-size: 0;
      box-sizing: border-box; align-self: stretch; gap: 10px; padding-inline: max(0px, calc(10px - var(--_border)));
      min-block-size: calc(var(--row-height, 56px) - 2 * var(--_border));
      border-radius: var(--_radius);
    }
    [data-vertical] .main {
      flex-direction: column; justify-content: center; text-align: center;
      gap: var(--_tile-fixed-info-gap, 10px);
      padding: max(0px, calc(10px - var(--_border))) max(0px, calc(var(--ha-space-2, 8px) - var(--_border)));
    }
    .body {display: flex; flex: 1; flex-direction: column; justify-content: center; gap: 0; min-inline-size: 0; text-align: inherit; border-radius: inherit;}
    [data-vertical] .body {
      box-sizing: border-box; flex: initial; align-items: center; inline-size: 100%;
      gap: var(--_tile-fixed-info-gap, 0px);
      min-block-size: var(--_tile-fixed-info-min-height, auto);
    }
    [data-vertical] .body:not(:has(.state)) {padding-block-end: var(--_tile-fixed-info-gap, 0px);}
    [data-vertical] .label {
      display: grid; align-content: center;
      min-block-size: var(--_tile-fixed-info-primary-min-height, auto);
    }
    .label {
      font-size: var(--ha-tile-info-primary-font-size, inherit);
      font-weight: var(--ha-tile-info-primary-font-weight, var(--ha-font-weight-medium, 500));
      line-height: var(--ha-tile-info-primary-line-height, inherit);
      letter-spacing: var(--ha-tile-info-primary-letter-spacing, .1px);
      color: var(--ha-tile-info-primary-color, inherit);
      overflow-wrap: anywhere; max-inline-size: 100%;
    }
    .state {
      font-size: var(--ha-tile-info-secondary-font-size, var(--ha-font-size-s, 12px));
      font-weight: var(--ha-tile-info-secondary-font-weight, var(--ha-font-weight-normal, 400));
      line-height: var(--ha-tile-info-secondary-line-height, var(--ha-line-height-condensed, 1.2));
      letter-spacing: var(--ha-tile-info-secondary-letter-spacing, .4px);
      color: var(--ha-tile-info-secondary-color, inherit);
      direction: inherit;
      overflow-wrap: anywhere; max-inline-size: 100%;
    }
    .surface:not([data-vertical]) .state {align-self: flex-start;}
    button.body::before {content: ""; position: absolute; inset: 0; border-radius: inherit;}
    button.body:focus-visible {outline: none;}
    button.body:focus-visible::before {outline: 2px solid var(--_focus); outline-offset: -2px;}
    button.body:hover:not(:disabled)::before {background: color-mix(in srgb, currentColor 4%, transparent);}
    button.body:active:not(:disabled)::before {background: color-mix(in srgb, currentColor 12%, transparent);}
    button.body:disabled::before {pointer-events: none;}
    .icon-wrapper {display: grid; place-items: center; flex: none; position: relative; z-index: 1;}
    span.icon-wrapper {pointer-events: none;}
    button.icon-wrapper {inline-size: 44px; block-size: 44px; margin: -4px; border-radius: 50%;}
    .icon-shape {
      display: grid; place-items: center; inline-size: var(--tile-icon-size, 36px); block-size: var(--tile-icon-size, 36px);
      border-radius: var(--ha-tile-icon-border-radius, var(--ha-border-radius-pill, 99px));
      position: relative;
      color: var(--tile-inactive-color, var(--state-inactive-color, var(--_secondary)));
    }
    [data-active] .icon-shape {color: var(--_tile-accent);}
    [data-unavailable] .icon-shape {color: var(--state-unavailable-color, var(--_secondary));}
    button.icon-wrapper .icon-shape::before {
      content: ""; position: absolute; inset: 0; border-radius: inherit; background: currentColor;
      opacity: var(--tile-icon-opacity, .20);
    }
    @media (hover: hover) {
      button.icon-wrapper:hover:not(:disabled) .icon-shape::before {opacity: var(--tile-icon-hover-opacity, .35);}
    }
    .icon-shape svg {position: relative;}
    .availability-badge {
      position: absolute; inset-block-start: -3px; inset-inline-end: -3px;
      display: grid; place-items: center; inline-size: 16px; block-size: 16px;
      border-radius: var(--ha-border-radius-md, 8px);
      color: var(--tile-badge-icon-color, var(--white-color, #fff));
      background: var(--tile-badge-background-color, var(--orange-color, #ff9800));
      pointer-events: none;
    }
    .availability-badge svg {inline-size: 12px; block-size: 12px;}
    .inline-features::slotted(*) {margin-inline-end: 12px; min-inline-size: 0; max-inline-size: 50%;}
    .features {display: block;}
    .features::slotted(*) {margin: 0 12px 12px;}
    @media (forced-colors: active) {.surface[data-selected] {border-color: Highlight;}}
  `];
  #state?: TileState;
  get state(): TileState | undefined {return this.#state;}
  set state(raw: TileState) {
    const previous = this.#state;
    this.#state = tileState(raw);
    this.requestUpdate('state', previous);
  }

  #request(kind: TileIntent['kind']): void {
    const state = this.#state!;
    if (state.disabled || !(kind === 'tile' ? state.actionable : state.iconLabel)) return;
    this.dispatchEvent(new CustomEvent<TileIntent>('ha-tile-request', {
      detail: tileIntent({kind, id: state.id}), bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.state;
    if (!state) return nothing;
    const {label, display: value, iconPath, iconLabel, layout, active, selected, actionable, disabled} = state;
    const unavailable = value?.state.kind === 'unavailable';
    const glyph = iconPath ? html`<span class="icon-shape" part="icon">${icon(iconPath)}
      ${unavailable ? html`<span class="availability-badge" part="availability-badge" aria-hidden="true">${icon(unavailablePath)}</span>` : nothing}
    </span>` : nothing;
    const copy = html`<span class="label" id="tile-label" part="label">${label}</span>${value ? display(value) : nothing}`;
    return html`<article class="surface" part="surface" aria-labelledby="tile-label"
      ?data-vertical=${layout === 'vertical'} ?data-active=${active && !unavailable} ?data-selected=${selected === true} ?data-unavailable=${unavailable}>
      <div class="row">
        <div class="main">
          ${iconLabel ? html`<button class="icon-wrapper" type="button" aria-label=${iconLabel} ?disabled=${disabled}
            @click=${() => this.#request('tile-icon')}>${glyph}</button>`
            : iconPath ? html`<span class="icon-wrapper">${glyph}</span>` : nothing}
          ${actionable ? html`<button type="button" class="body" part="primary" ?disabled=${disabled}
            aria-pressed=${selected === null ? nothing : String(selected)} @click=${() => this.#request('tile')}>${copy}</button>`
            : html`<div class="body" part="primary">${copy}</div>`}
        </div>
        <slot class="inline-features" name="inline-features"></slot>
      </div>
      <slot class="features"></slot>
    </article>`;
  }
}

export class HaHeading extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [foundation, css`
    .row {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
      min-block-size: 24px; gap: var(--ha-space-2, 8px); padding-inline: var(--ha-space-1, 4px);
    }
    .heading {
      margin: 0; min-inline-size: 0; flex: 1 1 150px;
      color: var(--ha-heading-card-title-color, var(--primary-text-color, #141414));
      font-size: var(--ha-heading-card-title-font-size, var(--ha-font-size-l, 16px));
      font-weight: var(--ha-heading-card-title-font-weight, var(--ha-font-weight-normal, 400));
      line-height: var(--ha-heading-card-title-line-height, var(--ha-line-height-normal, 1.6));
    }
    [data-subtitle] .heading {
      color: var(--ha-heading-card-subtitle-color, var(--_secondary));
      font-size: var(--ha-heading-card-subtitle-font-size, var(--ha-font-size-m, 14px));
      font-weight: var(--ha-heading-card-subtitle-font-weight, var(--ha-font-weight-medium, 500));
      line-height: var(--ha-heading-card-subtitle-line-height, var(--ha-line-height-condensed, 1.2));
    }
    .label, .action {
      display: flex; gap: var(--ha-space-2, 8px); align-items: center;
      text-align: start; overflow-wrap: anywhere; min-inline-size: 0; max-inline-size: 100%;
    }
    .action {min-block-size: 44px; border-radius: var(--ha-border-radius-md, 8px);}
    .heading svg {inline-size: 18px; block-size: 18px;}
    :host(:dir(rtl)) .chevron {transform: scaleX(-1);}
    slot::slotted(*) {flex: none; max-inline-size: 100%;}
  `];
  #state?: HeadingState;
  get state(): HeadingState | undefined {return this.#state;}
  set state(raw: HeadingState) {
    const previous = this.#state;
    this.#state = headingState(raw);
    this.requestUpdate('state', previous);
  }

  #request(): void {
    const {actionable, disabled, id} = this.#state!;
    if (!actionable || disabled) return;
    this.dispatchEvent(new CustomEvent<HeadingIntent>('ha-heading-request', {
      detail: headingIntent({kind: 'heading', id}), bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.state;
    if (!state) return nothing;
    const {label, level, size, iconPath, actionable, disabled} = state;
    const tag = levels[level];
    const content = html`${iconPath ? icon(iconPath) : nothing}<span>${label}</span>`;
    return staticHtml`<div class="row" part="row" ?data-subtitle=${size === 'subtitle'}>
      <${tag} class="heading" part="heading">${actionable
        ? html`<button type="button" class="action" part="action" ?disabled=${disabled} @click=${this.#request}>
          ${content}<span class="chevron">${icon(nextPath)}</span></button>`
        : html`<span class="label">${content}</span>`}</${tag}>
      <slot></slot>
    </div>`;
  }
}

markComponent(HaTile, 'vyp-ha-tile');
markComponent(HaHeading, 'vyp-ha-heading');
markComponent(HaStateDisplay, 'vyp-ha-state-display');

export function registerTile(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaTile {
  return registerComponent(registry, 'vyp-ha-tile', HaTile, 'registerTile requires a browser CustomElementRegistry');
}
export function registerHeading(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaHeading {
  return registerComponent(registry, 'vyp-ha-heading', HaHeading, 'registerHeading requires a browser CustomElementRegistry');
}
export function registerStateDisplay(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaStateDisplay {
  return registerComponent(registry, 'vyp-ha-state-display', HaStateDisplay, 'registerStateDisplay requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {
    'vyp-ha-tile': HaTile;
    'vyp-ha-heading': HaHeading;
    'vyp-ha-state-display': HaStateDisplay;
  }
  interface HTMLElementEventMap {
    'ha-tile-request': TileEvent;
    'ha-heading-request': HeadingEvent;
  }
}
