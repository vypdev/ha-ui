import {LitElement, css, html, nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {
  sliderIntent, sliderMarkers, sliderPosition, sliderRestoreValue, sliderState, sliderValue,
  SliderInputError, type SliderIntent, type SliderReason, type SliderState,
} from '../slider-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type SliderEvent = CustomEvent<SliderIntent>;

/** A controlled horizontal slider with a native range input and form ownership. */
export class HaSlider extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};
  static properties = {
    state: {attribute: false, noAccessor: true},
    value: {attribute: false, noAccessor: true},
    defaultValue: {attribute: false, noAccessor: true},
    disabled: {type: Boolean, noAccessor: true},
  };
  // Track, thumb and tooltip dimensions adapt the Home Assistant form slider; see NOTICE.
  static styles = css`
    :host {
      display: block;
      inline-size: 200px;
      min-inline-size: min(100%, 100px);
      max-inline-size: 100%;
      color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      --_track-size: var(--ha-slider-track-size, 4px);
      --_indicator-color: var(--ha-slider-indicator-color, var(--vyp-ha-primary, var(--primary-color, #009ac7)));
      --_thumb-color: var(--ha-slider-thumb-color, var(--vyp-ha-primary, var(--primary-color, #009ac7)));
    }
    :host([hidden]) {display: none;}
    .control {
      --_thumb-size: 16px;
      position: relative;
      display: grid;
      align-items: center;
      min-block-size: calc(28px + var(--_track-size));
    }
    .control[data-medium] {--_thumb-size: 20px;}
    .control[data-disabled] .track {opacity: .5;}
    .track {
      position: relative;
      pointer-events: none;
      block-size: var(--_track-size);
      border-radius: var(--ha-border-radius-pill, 9999px);
      background: var(--ha-slider-track-color, var(--disabled-color, #bdbdbd));
      isolation: isolate;
    }
    .indicator {
      --_start: 0%;
      --_end: var(--position);
      position: absolute;
      inset-block: 0;
      inset-inline: min(var(--_start), var(--_end)) calc(100% - max(var(--_start), var(--_end)));
      background: var(--_indicator-color);
      border-radius: inherit;
    }
    .thumb, .marker {
      position: absolute;
      inset-block-start: 50%;
      border-radius: 50%;
      inset-inline-start: calc(var(--position) - var(--_size) / 2);
      inline-size: var(--_size);
      block-size: var(--_size);
      margin-block-start: calc(var(--_size) / -2);
    }
    .thumb {--_size: var(--_thumb-size); background: var(--_thumb-color); z-index: 1;}
    .marker {
      --_size: calc(var(--_track-size) / 2);
      background: var(--card-background-color, #fff);
    }
    input {
      appearance: none;
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      inline-size: 100%;
      block-size: 100%;
      margin: 0;
      opacity: 0;
      cursor: pointer;
      touch-action: none;
    }
    input:disabled {cursor: not-allowed;}
    input:focus-visible ~ .track .thumb {
      outline: var(--wa-focus-ring, 2px solid var(--ha-focus-ring-color, #989898));
    }
    .hint {color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #5e5e5e)); font-size: var(--ha-font-size-s, 12px);}
    .tooltip {
      position: absolute;
      z-index: 2;
      inset-inline-start: var(--position);
      inset-block-end: calc(50% + var(--_thumb-size) / 2 + 8px);
      translate: -50% 0;
      visibility: hidden;
      pointer-events: none;
      width: max-content;
      max-inline-size: min(180px, 100%);
      overflow-wrap: anywhere;
      color: var(--ha-tooltip-text-color, var(--primary-text-color, #141414));
      background: var(--ha-tooltip-background-color, var(--secondary-background-color, #f3f3f3));
      border-radius: var(--ha-tooltip-border-radius, var(--ha-border-radius-sm, 4px));
      padding: var(--ha-tooltip-padding, var(--ha-space-2, 8px));
      font-family: var(--ha-tooltip-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      font-size: var(--ha-tooltip-font-size, var(--ha-font-size-s, 12px));
      font-weight: var(--ha-tooltip-font-weight, var(--ha-font-weight-normal, 400));
      line-height: var(--ha-tooltip-line-height, var(--ha-line-height-condensed, 1.2));
    }
    .tooltip:dir(rtl) {translate: 50% 0;}
    input:focus-visible:enabled ~ .tooltip, .control[data-dragging] .tooltip {visibility: visible;}
    @media (forced-colors: active) {
      :is(.track, .indicator, .marker, .thumb) {forced-color-adjust: none;}
      .track {background: GrayText;}
      .indicator, .thumb {background: Highlight;}
      .marker {background: Canvas;}
      input:focus-visible ~ .track .thumb {outline-color: CanvasText;}
    }
  `;

  #internals = this.attachInternals();
  #state = sliderState({label: 'Value'});
  #value: number | undefined;
  #defaultValue: number | undefined;
  #disabled = false;
  #formDisabled = false;
  #pointer: {id: number; last: number | null} | null = null;

  get #input(): HTMLInputElement | null { return this.shadowRoot?.querySelector('input') ?? null; }
  get #unavailable(): boolean { return this.disabled || this.#formDisabled; }

  get state(): SliderState { return this.#state; }
  set state(raw: SliderState) {
    const previous = this.#state;
    this.#state = sliderState(raw);
    this.#sync();
    this.requestUpdate('state', previous);
  }

  get value(): number { return sliderPosition(this.#value ?? this.#defaultValue ?? this.state.min, this.state); }
  set value(raw: number) {
    const previous = this.#value;
    this.#value = sliderValue(raw);
    this.#sync();
    this.requestUpdate('value', previous);
  }

  get defaultValue(): number { return sliderPosition(this.#defaultValue ?? this.state.min, this.state); }
  set defaultValue(raw: number) {
    const previous = this.#defaultValue;
    this.#defaultValue = sliderValue(raw);
    this.#sync();
    this.requestUpdate('defaultValue', previous);
  }

  get disabled(): boolean { return this.#disabled; }
  set disabled(raw: boolean) {
    if (typeof raw !== 'boolean') throw new SliderInputError();
    if (raw === this.#disabled) return;
    const previous = this.#disabled;
    this.#disabled = raw;
    this.toggleAttribute('disabled', raw);
    this.#sync();
    this.requestUpdate('disabled', previous);
  }

  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get form(): HTMLFormElement | null { return this.#internals.form; }
  get labels() { return this.#internals.labels; }
  focus(options?: FocusOptions): void { this.#input?.focus(options); }
  blur(): void { this.#input?.blur(); }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#sync();
    this.requestUpdate();
  }
  formResetCallback(): void { this.#request(this.defaultValue, 'reset'); }
  formStateRestoreCallback(raw: string | File | FormData, mode: 'restore' | 'autocomplete'): void {
    this.#request(sliderPosition(sliderRestoreValue(raw), this.state), mode);
  }
  disconnectedCallback(): void {
    this.#endPointer();
    super.disconnectedCallback();
  }

  #sync(): void {
    const input = this.#input;
    const {min, max, step} = this.state;
    const value = String(this.value);
    this.#internals.setFormValue(this.#unavailable ? null : value, value);
    if (input === null) return;
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.disabled = this.#unavailable;
    if (this.#unavailable) this.#endPointer();
    if (input.value !== value) input.value = value;
  }
  protected updated(): void { this.#sync(); }

  #request(value: number, reason: SliderReason): void {
    try {
      this.dispatchEvent(new CustomEvent('ha-slider-request', {
        detail: sliderIntent({value, reason}), bubbles: true, composed: true, cancelable: true,
      }));
    } finally {
      this.#sync();
    }
  }

  #edit(): void {
    const value = sliderPosition(this.#input!.valueAsNumber, this.state);
    if (!this.#unavailable && value !== this.value) this.#request(value, 'input');
    else this.#sync();
  }

  #keyboard(event: KeyboardEvent): void {
    if (this.#unavailable || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const {min, max, step} = this.state;
    const current = this.value;
    const rtl = this.#input!.matches(':dir(rtl)');
    const pageStep = Math.max(step, (max - min) / 10);
    let target: number;
    switch (event.key) {
      case 'ArrowUp':
      case (rtl ? 'ArrowLeft' : 'ArrowRight'):
        target = Math.min(max, current + step);
        break;
      case 'ArrowDown':
      case (rtl ? 'ArrowRight' : 'ArrowLeft'):
        target = Math.max(min, current - step);
        break;
      case 'Home': target = min; break;
      case 'End': target = max; break;
      case 'PageUp': target = Math.min(max, current + pageStep); break;
      case 'PageDown': target = Math.max(min, current - pageStep); break;
      default: return;
    }
    event.preventDefault();
    const value = sliderPosition(target, this.state);
    if (value !== current) this.#request(value, 'input');
  }

  #press(event: PointerEvent): void {
    if (this.#unavailable || event.button !== 0 || !event.isPrimary || this.#pointer !== null) return;
    const input = this.#input!;
    event.preventDefault();
    input.focus({preventScroll: true});
    input.setPointerCapture(event.pointerId);
    this.#pointer = {id: event.pointerId, last: null};
    this.requestUpdate();
    this.#move(event);
  }

  #move(event: PointerEvent): void {
    const pointer = this.#pointer;
    if (!pointer || pointer.id !== event.pointerId) return;
    const input = this.#input!;
    const {left, right, width} = input.getBoundingClientRect();
    if (width === 0) return;
    const offset = input.matches(':dir(rtl)') ? right - event.clientX : event.clientX - left;
    const fraction = Math.max(0, Math.min(1, offset / width));
    const {min, max} = this.state;
    const value = sliderPosition(fraction === 1 ? max : min + (max - min) * fraction, this.state);
    if (value !== pointer.last && value !== this.value) this.#request(value, 'input');
    pointer.last = value;
  }

  #finish(event: PointerEvent): void {
    if (this.#pointer?.id !== event.pointerId) return;
    if (event.type === 'pointerup') this.#move(event);
    this.#endPointer();
  }

  #endPointer(): void {
    const pointer = this.#pointer;
    if (!pointer) return;
    this.#pointer = null;
    const input = this.#input!;
    if (input.hasPointerCapture(pointer.id)) input.releasePointerCapture(pointer.id);
    this.requestUpdate();
  }

  protected render() {
    const state = this.state;
    const position = (this.value - state.min) / (state.max - state.min) * 100;
    return html`
      <div class="control" part="control" style=${styleMap({'--position': position + '%'})}
        ?data-medium=${state.size === 'm'} ?data-disabled=${this.#unavailable} ?data-dragging=${!!this.#pointer}>
        <input type="range" part="input" aria-label=${state.label}
          aria-describedby=${state.description ? 'hint' : nothing} aria-valuetext=${state.valueText || nothing}
          @input=${this.#edit} @keydown=${this.#keyboard} @pointerdown=${this.#press} @pointermove=${this.#move}
          @pointerup=${this.#finish} @pointercancel=${this.#finish} @lostpointercapture=${this.#finish}>
        <div class="track" part="track" aria-hidden="true">
          <div class="indicator" part="indicator"></div>
          ${sliderMarkers(state).map(mark => html`<span class="marker" part="marker" style=${styleMap({'--position': mark * 100 + '%'})}></span>`)}
          <span class="thumb" part="thumb"></span>
        </div>
        ${state.withTooltip ? html`<span class="tooltip" part="tooltip" aria-hidden="true">${state.valueText || this.value}</span>` : nothing}
      </div>
      ${state.description ? html`<div id="hint" class="hint" part="hint">${state.description}</div>` : nothing}`;
  }
}

markComponent(HaSlider, 'vyp-ha-slider');
export function registerSlider(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSlider {
  return registerComponent(registry, 'vyp-ha-slider', HaSlider, 'registerSlider requires a browser CustomElementRegistry');
}
declare global {
  interface HTMLElementTagNameMap {'vyp-ha-slider': HaSlider;}
  interface HTMLElementEventMap {'ha-slider-request': SliderEvent;}
}
