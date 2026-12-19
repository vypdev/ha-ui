import {LitElement, css, html, nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {formatNumberWithUnit, stateDisplayState} from '../dashboard-contracts.js';
import {
  sliderIntent, sliderMarkers, sliderPosition, sliderRestoreValue, sliderState, sliderValue,
  SliderInputError, type SliderIntent, type SliderReason, type SliderState,
} from '../slider-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type SliderEvent = CustomEvent<SliderIntent>;

type SliderGesture = {value?: number} & (
  {kind: 'keyboard' | 'native'} | {kind: 'pointer'; id: number; last?: number; startX: number; startValue: number}
);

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
    :host([data-control]) {
      inline-size: auto; min-inline-size: 0;
      --_control-thickness: var(--control-slider-thickness, 40px);
      --_control-radius: var(--control-slider-border-radius, var(--ha-border-radius-md, 8px));
      --_control-color: var(--control-slider-color, var(--primary-color, #009ac7));
    }
    :host([data-control]) .control {
      min-block-size: var(--_control-thickness);
      --_handle-margin: calc(var(--_control-thickness) / 8);
      --_handle-spacing: calc(2 * var(--_handle-margin) + 4px);
    }
    :host([data-control]) .control[data-handle] {--_handle-space: var(--_handle-spacing);}
    :host([data-control]) input {touch-action: pan-y;}
    :host([data-control]) .track {
      block-size: var(--_control-thickness); border-radius: var(--_control-radius);
      background: none; overflow: hidden; opacity: 1; transform: translateZ(0);
    }
    :host([data-control]) .track::before, :host([data-control]) .track::after {
      content: ''; position: absolute; inset: 0;
    }
    :host([data-control]) .track::before {
      background: var(--control-slider-background, var(--disabled-color, #bdbdbd));
      opacity: var(--control-slider-background-opacity, .2);
    }
    :host([data-control]) .track::after {border-radius: inherit; box-shadow: var(--control-slider-inset-shadow, none);}
    :host([data-control]) .indicator {
      --_travel: calc(100% - var(--_handle-space, 0px));
      --_shift: calc((var(--fraction) - 1) * var(--_travel));
      inset-inline: 0 auto; inline-size: 100%; background: var(--_control-color);
      border-radius: min(var(--_control-radius), var(--ha-border-radius-md, 8px));
      transform: translate3d(var(--_shift), 0, 0);
      transition: transform 180ms ease-in-out;
      will-change: transform;
    }
    :host([data-control]) .indicator:dir(rtl) {transform: translate3d(calc(-1 * var(--_shift)), 0, 0);}
    :host([data-control]) .indicator::after {
      content: ''; position: absolute; inset-block: 0; inset-inline-end: var(--_handle-margin);
      margin-block: auto; inline-size: 4px; block-size: 50%; border-radius: 4px; background: white;
    }
    :host([data-control]) [data-dragging] .indicator {transition: none;}
    :host([data-control]) input:focus-visible ~ .track {box-shadow: 0 0 0 2px var(--_control-color);}
    :host([data-control]) .tooltip {
      inset-block-end: calc(100% + 4px); font-size: var(--control-slider-tooltip-font-size, var(--ha-font-size-m, 14px));
      line-height: inherit; border-radius: var(--ha-border-radius-lg, 12px); padding: .2em .4em;
      background: var(--clear-background-color, var(--card-background-color, #fff));
      box-shadow: 0 2px 5px rgb(0 0 0 / .2);
    }
    :host([data-control]) .control[data-inverted] .tooltip {
      --_tooltip-offset: calc(var(--_handle-spacing) / -2);
      inset-inline-start: clamp(0%, calc(var(--fraction) * (100% - var(--_handle-space, 0px)) + var(--_tooltip-offset)), 100%);
    }
    :host([data-control]) .control[data-inverted] .tooltip:dir(rtl) {
      --_tooltip-offset: calc(var(--_handle-space, 0px) - var(--_handle-spacing) / 2);
    }
    :host([data-control]) input:focus-visible ~ .tooltip {visibility: hidden;}
    :host([data-control]) .control[data-changing] .tooltip {visibility: visible;}
    :host([data-scrubber]) .track {transform: none;}
    :host([data-scrubber]) .track::before {
      background: var(--control-scrubber-rail-color, var(--disabled-color, #bdbdbd));
      opacity: var(--control-scrubber-rail-opacity, .2);
    }
    .scrubber-track {
      position: absolute;
      inset-block: 0;
      left: 50%;
      inline-size: 300%;
      background: var(--control-scrubber-background,
        linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red));
      background-repeat: repeat-x;
      background-size: 33.3333% 100%;
      transform: translate3d(calc((1 + var(--fraction)) * -100% / 3), 0, 0);
      transition: transform 180ms ease-in-out;
    }
    .scrubber-window {
      position: absolute;
      inset-block: 0;
      left: 50%;
      box-sizing: border-box;
      inline-size: calc(var(--_control-thickness) / 2.5);
      border: 2px solid white;
      border-radius: min(var(--_control-radius), var(--ha-border-radius-md, 8px));
      box-shadow: 0 1px 2px rgb(0 0 0 / .3), 0 1px 3px rgb(0 0 0 / .15);
      transform: translateX(-50%);
    }
    :host([data-scrubber]) .control[data-dragging] .scrubber-track {transition: none;}
    :host([data-cursor]) .track::before {opacity: var(--control-slider-background-opacity, 1);}
    :host([data-cursor]) .track:dir(rtl)::before {transform: scaleX(-1);}
    .cursor-thumb {
      --_cursor-size: calc(var(--_control-thickness) / 4);
      position: absolute;
      inset-block: 0;
      inset-inline-start: calc(var(--fraction) * (100% - var(--_cursor-size)));
      inline-size: var(--_cursor-size);
      border-radius: min(4px, var(--_control-radius));
      background: white;
      box-shadow: 0 2px 5px rgb(0 0 0 / .2);
      transition: left 180ms ease-in-out;
    }
    .cursor-thumb::after {
      content: '';
      position: absolute;
      inset: 0;
      margin: auto;
      inline-size: 4px;
      block-size: 50%;
      border-radius: 4px;
      background: var(--secondary-text-color, #5e5e5e);
    }
    :host([data-cursor]) .control[data-dragging] .cursor-thumb {transition: none;}
    @media (prefers-reduced-motion: reduce) {:host([data-control]) .indicator {transition: none;}}
    @media (prefers-reduced-motion: reduce) {.scrubber-track {transition: none;}}
    @media (prefers-reduced-motion: reduce) {.cursor-thumb {transition: none;}}
    @media (forced-colors: active) {
      :is(.track, .indicator, .marker, .thumb) {forced-color-adjust: none;}
      .track {background: GrayText;}
      .indicator, .thumb {background: Highlight;}
      .marker {background: Canvas;}
      input:focus-visible ~ .track .thumb {outline-color: CanvasText;}
      :host([data-control]) .track::before {background: GrayText; opacity: 1;}
      :host([data-control]) .indicator {background: Highlight;}
      :host([data-control]) .indicator::after {background: HighlightText;}
      :host([data-control]) input:focus-visible ~ .track {outline: 2px solid CanvasText;}
      .scrubber-track {background: Highlight;}
      .scrubber-window {border-color: HighlightText;}
      .cursor-thumb {background: Highlight;}
      .cursor-thumb::after {background: HighlightText;}
    }
  `;

  #internals = this.attachInternals();
  #state = sliderState({label: 'Value'});
  #value: number | undefined;
  #defaultValue: number | undefined;
  #disabled = false;
  #formDisabled = false;
  #gesture: SliderGesture | null = null;

  get #input(): HTMLInputElement | null { return this.shadowRoot?.querySelector('input') ?? null; }
  get #unavailable(): boolean { return this.disabled || this.#formDisabled; }
  get #preview(): number | undefined {
    return this.state.appearance === 'control' || this.state.appearance === 'scrubber'
      || this.state.appearance === 'cursor' ? this.#gesture?.value : undefined;
  }

  get state(): SliderState { return this.#state; }
  set state(raw: SliderState) {
    const previous = this.#state;
    this.#state = sliderState(raw);
    this.toggleAttribute('data-control', this.state.appearance === 'control' || this.state.appearance === 'scrubber'
      || this.state.appearance === 'cursor');
    this.toggleAttribute('data-scrubber', this.state.appearance === 'scrubber');
    this.toggleAttribute('data-cursor', this.state.appearance === 'cursor');
    const {min, max, step, appearance, inverted} = this.state;
    if (previous.min !== min || previous.max !== max || previous.step !== step || previous.appearance !== appearance
      || previous.inverted !== inverted) {
      this.#finishGesture(false);
    }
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
    if (raw) this.#finishGesture(false);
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
    if (disabled) this.#finishGesture(false);
    this.#sync();
    this.requestUpdate();
  }
  formResetCallback(): void {
    this.#finishGesture(false);
    this.#request(this.defaultValue, 'reset');
  }
  formStateRestoreCallback(raw: string | File | FormData, mode: 'restore' | 'autocomplete'): void {
    const value = sliderPosition(sliderRestoreValue(raw), this.state);
    this.#finishGesture(false);
    this.#request(value, mode);
  }
  disconnectedCallback(): void {
    this.#finishGesture(false);
    super.disconnectedCallback();
  }

  #sync(): void {
    const input = this.#input;
    const {min, max, step} = this.state;
    const accepted = String(this.value);
    const formState = this.state.valueKnown === false ? null : accepted;
    this.#internals.setFormValue(this.#unavailable ? null : formState, formState);
    if (input === null) return;
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.disabled = this.#unavailable;
    const value = this.#preview === undefined ? accepted : String(this.#preview);
    if (input.value !== value) input.value = value;
  }
  protected updated(): void { this.#sync(); }

  #request(value: number, reason: SliderReason): boolean {
    try {
      return this.dispatchEvent(new CustomEvent('ha-slider-request', {
        detail: sliderIntent({value, reason}), bubbles: true, composed: true, cancelable: true,
      }));
    } finally {
      this.#sync();
    }
  }

  #edit(): void {
    const value = sliderPosition(this.#input!.valueAsNumber, this.state);
    if (this.#unavailable || this.#gesture?.kind === 'pointer') {
      this.#sync();
      return;
    }
    this.#startGesture('native');
    this.#propose(value);
  }

  #keyboard(event: KeyboardEvent): void {
    if (this.#unavailable || this.#gesture?.kind === 'pointer' || event.defaultPrevented
      || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const {min, max, step} = this.state;
    const current = this.#preview ?? this.value;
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
    this.#startGesture('keyboard');
    this.#propose(sliderPosition(target, this.state));
  }

  #releaseKey(event: KeyboardEvent): void {
    if (this.#gesture?.kind === 'keyboard'
      && /^(?:Arrow(?:Up|Down|Left|Right)|Home|End|Page(?:Up|Down))$/u.test(event.key)) this.#finishGesture(true);
  }

  #finishNative(): void {
    if (this.#gesture?.kind === 'native') this.#finishGesture(true);
  }

  #finishFocus(): void {
    if (this.#gesture?.kind !== 'pointer') this.#finishGesture(true);
  }

  #startGesture(kind: 'keyboard' | 'native'): void {
    if (this.#gesture?.kind === kind) return;
    this.#finishGesture(false);
    this.#gesture = {kind};
  }

  #propose(value: number): void {
    const gesture = this.#gesture!;
    if (value === (this.#preview ?? this.value) && (this.state.valueKnown !== false || gesture.value !== undefined)) {
      this.#sync();
      return;
    }
    if (!this.#request(value, 'input') || this.#gesture !== gesture) return;
    gesture.value = value;
    this.#sync();
    this.requestUpdate();
  }

  #press(event: PointerEvent): void {
    if (this.#unavailable || event.button !== 0 || !event.isPrimary || this.#gesture?.kind === 'pointer') return;
    this.#finishGesture(false);
    const input = this.#input!;
    event.preventDefault();
    input.focus({preventScroll: true});
    input.setPointerCapture(event.pointerId);
    this.#gesture = {kind: 'pointer', id: event.pointerId, startX: event.clientX, startValue: this.value};
    this.requestUpdate();
    this.#move(event);
  }

  #move(event: PointerEvent): void {
    const pointer = this.#gesture;
    if (pointer?.kind !== 'pointer' || pointer.id !== event.pointerId) return;
    const input = this.#input!;
    const {left, right, width} = input.getBoundingClientRect();
    if (width === 0) return;
    const {min, max, inverted, appearance} = this.state;
    let value: number;
    if (appearance === 'scrubber') {
      if (event.clientX === pointer.startX) return;
      const direction = input.matches(':dir(rtl)') ? -1 : 1;
      const range = max - min;
      const moved = pointer.startValue - direction * (event.clientX - pointer.startX) / width * range;
      value = sliderPosition(min + ((moved - min) % range + range) % range, this.state);
    } else {
      const offset = input.matches(':dir(rtl)') ? right - event.clientX : event.clientX - left;
      const trackFraction = Math.max(0, Math.min(1, offset / width));
      const fraction = inverted ? 1 - trackFraction : trackFraction;
      value = sliderPosition(fraction === 1 ? max : min + (max - min) * fraction, this.state);
    }
    if (value !== pointer.last) this.#propose(value);
    pointer.last = value;
  }

  #finish(event: PointerEvent): void {
    const gesture = this.#gesture;
    if (gesture?.kind !== 'pointer' || gesture.id !== event.pointerId) return;
    if (event.type === 'pointerup') this.#move(event);
    if (this.#gesture === gesture) this.#finishGesture(event.type === 'pointerup');
  }

  #finishGesture(commit: boolean): void {
    const gesture = this.#gesture;
    if (!gesture) return;
    this.#gesture = null;
    if (gesture.kind === 'pointer' && this.#input!.hasPointerCapture(gesture.id)) {
      this.#input!.releasePointerCapture(gesture.id);
    }
    this.#sync();
    this.requestUpdate();
    if (commit && gesture.value !== undefined && !this.#unavailable && this.isConnected) {
      this.dispatchEvent(new CustomEvent('ha-slider-commit', {
        detail: sliderIntent({value: gesture.value, reason: 'input'}), bubbles: true, composed: true,
      }));
    }
  }

  protected render() {
    const state = this.state;
    const value = this.#preview ?? this.value;
    const known = state.valueKnown !== false || this.#preview !== undefined;
    const valueFraction = (value - state.min) / (state.max - state.min);
    const fraction = state.inverted ? 1 - valueFraction : valueFraction;
    const position = fraction * 100;
    const tile = state.appearance === 'control' || state.appearance === 'scrubber' || state.appearance === 'cursor';
    const scrubber = state.appearance === 'scrubber';
    const cursor = state.appearance === 'cursor';
    const valueText = known
      ? state.valueText || (tile || state.unit ? formatNumberWithUnit(value, state.locale ?? 'en', state.unit ?? '', null) : nothing)
      : state.unknownValueText || stateDisplayState({locale: state.locale, state: {kind: 'unknown'}}).labels.unknown;
    return html`
      <div class="control" part="control" style=${styleMap({'--position': position + '%', '--fraction': tile ? fraction : undefined})}
        ?data-medium=${state.size === 'm'} ?data-disabled=${this.#unavailable}
        ?data-inverted=${state.inverted === true} ?data-handle=${tile && state.showHandle === true}
        ?data-dragging=${this.#gesture?.kind === 'pointer'} ?data-changing=${this.#gesture?.value !== undefined}>
        <input type="range" part="input" aria-label=${state.label}
          aria-describedby=${state.description ? 'hint' : nothing} aria-valuetext=${valueText}
          @input=${this.#edit} @change=${this.#finishNative} @keydown=${this.#keyboard} @keyup=${this.#releaseKey} @blur=${this.#finishFocus}
          @pointerdown=${this.#press} @pointermove=${this.#move}
          @pointerup=${this.#finish} @pointercancel=${this.#finish} @lostpointercapture=${this.#finish}>
        <div class="track" part="track" aria-hidden="true">
          ${scrubber ? html`<div class="scrubber-track" part="scrubber-track"></div>
            <div class="scrubber-window" part="scrubber-window"></div>`
            : cursor ? known ? html`<div class="cursor-thumb" part="cursor-thumb"></div>` : nothing
            : known ? html`<div class="indicator" part="indicator" ?data-handle=${tile && state.showHandle === true}></div>` : nothing}
          ${tile ? nothing : sliderMarkers(state).map(mark => html`<span class="marker" part="marker" style=${styleMap({'--position': mark * 100 + '%'})}></span>`)}
          ${known && !tile ? html`<span class="thumb" part="thumb"></span>` : nothing}
        </div>
        ${state.withTooltip ? html`<span class="tooltip" part="tooltip" aria-hidden="true">${valueText === nothing ? value : valueText}</span>` : nothing}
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
  interface HTMLElementEventMap {'ha-slider-request': SliderEvent; 'ha-slider-commit': SliderEvent;}
}
