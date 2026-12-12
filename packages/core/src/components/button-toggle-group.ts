import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {buttonState} from '../button-contracts.js';
import {buttonToggleGroupRequest, buttonToggleGroupState, buttonToggleGroupValue, type ButtonToggleGroupRequest,
  type ButtonToggleGroupState, type ButtonToggleGroupTone, type ButtonToggleGroupValue} from '../button-toggle-group-contracts.js';
import type {SelectOption} from '../select-contracts.js';
import {registerButton, type ButtonPressEvent} from './button.js';
import {markComponent, registerComponent} from './registration.js';

export type ButtonToggleGroupEvent = CustomEvent<ButtonToggleGroupRequest>;

function palette(tone: ButtonToggleGroupTone, selected: boolean) {
  const name = tone === 'brand' ? 'primary' : tone;
  const level = selected ? 'loud' : 'normal';
  const fallback = selected ? '#0075b5' : '#dff3fc';
  return {
    '--_segment-resting': `var(--ha-color-fill-${name}-${level}-resting, ${fallback})`,
    '--_segment-hover': `var(--ha-color-fill-${name}-${level}-hover, var(--_segment-resting))`,
    '--_segment-active': `var(--ha-color-fill-${name}-${level}-active, var(--_segment-resting))`,
    '--_segment-text': `var(--ha-color-on-${name}-${level}, ${selected ? '#fff' : '#006fae'})`,
  };
}

/** A controlled, named group of native toggle buttons. */
export class HaButtonToggleGroup extends LitElement {
  static properties = {
    state: {attribute: false, noAccessor: true},
    value: {attribute: false, noAccessor: true},
  };

  static styles = css`
    :host {
      display: inline-flex;
      min-inline-size: 0;
      max-inline-size: 100%;
    }
    :host([data-full-width]) { display: flex; }
    :host([hidden]) { display: none; }
    .group {
      --_icon-width: calc(var(--ha-space-4, 16px) * 2 + var(--button-toggle-icon-size, 20px) + 2px);
      box-sizing: border-box;
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: var(--ha-space-1, 4px) 1px;
      min-inline-size: 0;
      max-inline-size: 100%;
      padding: var(--ha-button-toggle-group-padding, 0);
    }
    .group[data-small] {
      --_icon-width: calc(var(--ha-space-3, 12px) * 2 + var(--button-toggle-icon-size, 20px) + 2px);
    }
    .group[data-full-width] { inline-size: 100%; }
    .group[data-full-width] > vyp-ha-button { flex: 1 1 0; }
    .group[data-nowrap] { flex-wrap: nowrap; overflow-x: auto; }
    .group[data-nowrap] > vyp-ha-button { flex-shrink: 0; }
    .group > vyp-ha-button {
      --vyp-ha-button-radius: 0px;
      --vyp-ha-button-icon-size: var(--button-toggle-icon-size, 20px);
      --wa-focus-ring-offset: -2px;
      min-inline-size: min(44px, 100%);
    }
    .group > vyp-ha-button[data-icon] { min-inline-size: var(--_icon-width); }
    .group:not([data-full-width]) > vyp-ha-button[data-icon] { flex-basis: var(--_icon-width); }
    .group[data-full-width] > vyp-ha-button::part(button),
    .group[data-full-width] > vyp-ha-button::part(surface),
    .group > vyp-ha-button[data-icon]::part(button),
    .group > vyp-ha-button[data-icon]::part(surface) { inline-size: 100%; }
    .group > vyp-ha-button::part(surface) { box-shadow: none; }
    .group > vyp-ha-button:first-child::part(surface) {
      border-start-start-radius: var(--ha-border-radius-pill, 9999px);
      border-end-start-radius: var(--ha-border-radius-pill, 9999px);
    }
    .group > vyp-ha-button:last-child::part(surface) {
      border-start-end-radius: var(--ha-border-radius-pill, 9999px);
      border-end-end-radius: var(--ha-border-radius-pill, 9999px);
    }
    .group > vyp-ha-button:not([disabled])::part(surface) {
      background: var(--_segment-resting);
      color: var(--_segment-text);
    }
    @media (hover: hover) {
      .group > vyp-ha-button:not([disabled]):hover::part(surface) { background: var(--_segment-hover); }
    }
    .group > vyp-ha-button:not([disabled]):active::part(surface) { background: var(--_segment-active); }
    svg { display: block; fill: currentColor; }
  `;

  #state = buttonToggleGroupState({label: 'Options', options: []});
  #value: ButtonToggleGroupValue = null;

  get state(): ButtonToggleGroupState { return this.#state; }
  set state(raw: ButtonToggleGroupState) {
    const next = buttonToggleGroupState(raw);
    const previous = this.#state;
    this.#state = next;
    this.toggleAttribute('data-full-width', next.fullWidth);
    this.requestUpdate('state', previous);
  }

  get value(): ButtonToggleGroupValue { return this.#value; }
  set value(raw: ButtonToggleGroupValue) {
    const next = buttonToggleGroupValue(raw);
    const previous = this.#value;
    this.#value = next;
    this.requestUpdate('value', previous);
  }

  #request(event: ButtonPressEvent, state: ButtonToggleGroupState, option: SelectOption): void {
    event.stopPropagation();
    if (event.defaultPrevented || state !== this.state || state.disabled || option.disabled || !this.isConnected) return;
    if (!this.dispatchEvent(new CustomEvent<ButtonToggleGroupRequest>('ha-button-toggle-request', {
      detail: buttonToggleGroupRequest({value: option.value}),
      bubbles: true,
      composed: true,
      cancelable: true,
    }))) event.preventDefault();
  }

  protected render() {
    const state = this.state;
    return html`<div class="group" part="group" role="group" aria-label=${state.label}
      aria-disabled=${String(state.disabled)} ?data-small=${state.size === 'small'}
      ?data-nowrap=${state.nowrap} ?data-full-width=${state.fullWidth}>
      ${repeat(state.options, option => option.value, option => {
        const pressed = option.value === this.value;
        const iconOnly = option.iconPath !== undefined;
        return html`<vyp-ha-button part="option" ?data-icon=${iconOnly}
          style=${styleMap(palette(pressed ? state.activeVariant : state.variant, pressed))}
          .state=${buttonState({label: option.label, size: state.size, pressed, iconOnly, variant: pressed ? 'primary' : 'filled'})}
          .disabled=${state.disabled || option.disabled}
          @ha-press-request=${(event: ButtonPressEvent) => this.#request(event, state, option)}>
          ${iconOnly ? html`<svg slot="leading" viewBox="0 0 24 24" aria-hidden="true"><path d=${option.iconPath}></path></svg>` : nothing}
        </vyp-ha-button>`;
      })}
    </div>`;
  }
}

markComponent(HaButtonToggleGroup, 'vyp-ha-button-toggle-group');
export function registerButtonToggleGroup(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaButtonToggleGroup {
  return registerComponent(registry, 'vyp-ha-button-toggle-group', HaButtonToggleGroup,
    'registerButtonToggleGroup requires a browser CustomElementRegistry', () => registerButton(registry));
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-button-toggle-group': HaButtonToggleGroup;}
  interface HTMLElementEventMap {'ha-button-toggle-request': ButtonToggleGroupEvent;}
}
