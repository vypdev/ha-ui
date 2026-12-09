import {LitElement, css, html, noChange, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {selectState} from '../select-contracts.js';
import {
  TimeFieldInputError, timeFieldClock, timeFieldEdit, timeFieldIntent, timeFieldSegments,
  timeFieldState, timeFieldValidity, timeFieldValue,
  type TimeFieldIntent, type TimeFieldReason, type TimeFieldSegment, type TimeFieldSegments,
  type TimeFieldState, type TimeFieldValue, type TimePeriod,
} from '../time-field-contracts.js';
import {HaTextField} from './field.js';
import {registerSelect, type SelectValueEvent} from './select.js';
import {markComponent, registerComponent} from './registration.js';

export type TimeFieldEvent = CustomEvent<TimeFieldIntent>;

const segmentLabels = {hour: 'hh', minute: 'mm', second: 'ss', millisecond: 'ms'};
const maximum = {hour: 23, minute: 59, second: 59, millisecond: 999};
const periodOptions = [{value: 'AM', label: 'AM'}, {value: 'PM', label: 'PM'}] as const;

/** A grouped, controlled civil time with native numeric editing and form ownership. */
export class HaTimeField extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};
  static properties = {
    state: {attribute: false, noAccessor: true},
    value: {attribute: false, noAccessor: true},
    defaultValue: {attribute: false, noAccessor: true},
    disabled: {type: Boolean, noAccessor: true},
  };
  static styles = [HaTextField.styles, css`
    :host {
      max-inline-size: 100%;
      padding-bottom: var(--ha-input-padding-bottom, 0px);
      --_time-field-surface: var(--vyp-ha-surface, var(--ha-color-form-background, var(--card-background-color, #f3f3f3)));
    }
    .group-label {
      padding-inline-start: var(--ha-space-1, 4px);
      font-size: var(--ha-font-size-s, 12px);
      line-height: var(--ha-line-height-condensed, 1.2);
      letter-spacing: .0178571429em;
      color: var(--mdc-theme-text-primary-on-background, var(--vyp-ha-text, var(--primary-text-color, #141414)));
    }
    .segments {
      display: flex; align-items: stretch; box-sizing: border-box; direction: ltr;
      max-inline-size: 100%; padding-inline-end: 3px; overflow: clip;
      border-radius: var(--mdc-shape-small, var(--ha-border-radius-sm, 4px));
      border-end-start-radius: 0; border-end-end-radius: 0;
      /* Use the intended segment widths before shrinking to the available space. */
      inline-size: calc(60px + (var(--_time-segment-count, 2) - 1) * 64px + 3px + var(--_time-clear-width, 0px));
    }
    .segments:has(#second) { --_time-segment-count: 3; }
    .segments:has(#millisecond) { --_time-segment-count: 4; }
    .segments:has(vyp-ha-select) { inline-size: max-content; }
    .segments:has(.clear) { --_time-clear-width: calc(36px - var(--ha-space-1, 4px)); }
    .segments .control {
      flex: 0 1 60px; min-inline-size: 0; inline-size: 60px;
      padding: var(--ha-space-1, 4px);
      border-radius: 0;
    }
    .segments .control:first-child { border-start-start-radius: var(--ha-border-radius-sm, 4px); padding-inline-start: var(--ha-space-4, 16px); }
    .segments .control:last-child { border-start-end-radius: var(--ha-border-radius-sm, 4px); padding-inline-end: var(--ha-space-4, 16px); }
    .segments .label { inset-inline: 0; padding-inline: inherit; text-align: center; }
    .segments .control:first-child .label { text-align: start; }
    .segments .control:not(:focus-within) .label { color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #5e5e5e)); }
    .segments .control:not(:focus-within)::after { height: 1px; background: var(--vyp-ha-border, var(--ha-color-border-neutral-loud, #5e5e5e)); }
    .segments .label { padding-top: var(--ha-space-5, 20px); font-size: var(--ha-font-size-m, 14px); }
    .segments .control:focus-within .label, .segments .control:has(input:not(:placeholder-shown)) .label { padding-top: var(--ha-space-3, 12px); font-size: var(--ha-font-size-xs, 10px); }
    .segments input { block-size: 100%; min-block-size: 0; text-align: center; appearance: textfield; }
    .segments[data-placeholder-labels] input { padding-block-start: 0; }
    .segments input::-webkit-inner-spin-button, .segments input::-webkit-outer-spin-button { appearance: none; margin: 0; }
    .separator, .clear { background: var(--_time-field-surface); border-block-end: 1px solid var(--vyp-ha-border, var(--ha-color-border-neutral-loud, #5e5e5e)); color: var(--vyp-ha-text-secondary, var(--ha-color-text-secondary, var(--secondary-text-color, #5e5e5e))); }
    .separator { display: grid; place-items: center; flex: none; inline-size: 12px; margin-inline: -4px; pointer-events: none; }
    vyp-ha-select {
      /* Keep the period readable while the numeric segments shrink. */
      container-type: normal; flex: 0 0 auto; inline-size: max-content;
      margin-inline: calc(-1 * var(--ha-space-1, 4px)); padding: 0;
      --vyp-ha-select-min-inline-size: 3em;
      --vyp-ha-surface: var(--_time-field-surface);
    }
    vyp-ha-select::part(label) { display: none; }
    vyp-ha-select::part(control) { border-radius: 0; }
    vyp-ha-select::part(select) { padding-inline: var(--ha-space-4, 16px) var(--ha-space-2, 8px); gap: var(--ha-space-2, 8px); }
    .clear { display: grid; place-items: center; flex: none; inline-size: 36px; margin-inline-start: calc(-1 * var(--ha-space-1, 4px)); border: 0; border-block-end: 1px solid var(--vyp-ha-border, var(--ha-color-border-neutral-loud, #5e5e5e)); border-start-end-radius: var(--ha-border-radius-sm, 4px); cursor: pointer; }
    :host(:dir(rtl)) .clear { direction: rtl; }
    .clear:focus-visible { outline: 2px solid var(--vyp-ha-primary, var(--primary-color, #00639c)); outline-offset: -2px; }
    .clear svg { width: 20px; height: 20px; fill: currentColor; }
    .field[data-disabled] .separator { opacity: .5; }
    .field[data-invalid] .segments .control::after { background: var(--vyp-ha-danger, var(--error-color, #b3261e)); }
    .field[data-invalid] .segments .label { color: var(--vyp-ha-danger, var(--error-color, #b3261e)); }
  `];

  readonly #internals = this.attachInternals();
  #state = timeFieldState({label: 'Time'});
  #value: TimeFieldValue = null;
  #defaultValue: TimeFieldValue = null;
  #dirty = false;
  #resetting = false;
  #disabled = false;
  #formDisabled = false;
  #showValidation = false;
  #editing = false;
  #invalidDraft = false;
  #draftValue: TimeFieldValue | undefined;
  #draftPeriod: TimePeriod | undefined;
  #emptyPeriod: TimePeriod = 'AM';

  constructor() {
    super();
    this.addEventListener('invalid', () => {
      this.#showValidation = true;
      this.requestUpdate();
    });
  }

  get #inputs(): Iterable<HTMLInputElement> { return this.renderRoot.querySelectorAll('input'); }
  get #hour(): HTMLInputElement | null { return this.shadowRoot?.querySelector('#hour') ?? null; }
  get #inactive(): boolean { return this.disabled || this.#formDisabled || this.state.readOnly; }
  get state(): TimeFieldState { return this.#state; }
  set state(raw: TimeFieldState) {
    const next = timeFieldState(raw), previous = this.#state;
    this.#state = next;
    if (this.#inactive || timeFieldClock(next) !== timeFieldClock(previous) || next.precision !== previous.precision) {
      this.#stopEditing();
      this.#emptyPeriod = 'AM';
    } else if (this.#editing) this.#readDraft();
    this.#sync();
    this.requestUpdate('state', previous);
  }
  get value(): TimeFieldValue { return this.#value; }
  set value(raw: TimeFieldValue) {
    const next = timeFieldValue(raw), previous = this.#value;
    this.#dirty = !(this.#resetting && next === this.#defaultValue);
    this.#value = next;
    if (next !== previous) {
      this.#stopEditing();
      this.#emptyPeriod = 'AM';
    }
    this.#sync();
    this.requestUpdate('value', previous);
  }
  get defaultValue(): TimeFieldValue { return this.#defaultValue; }
  set defaultValue(raw: TimeFieldValue) {
    const next = timeFieldValue(raw), previous = this.#defaultValue;
    this.#defaultValue = next;
    if (!this.#dirty) {
      this.#value = next;
      this.#stopEditing();
      this.#sync();
    }
    this.requestUpdate('defaultValue', previous);
  }
  get disabled(): boolean { return this.#disabled; }
  set disabled(disabled: boolean) {
    const previous = this.#disabled;
    this.#disabled = disabled;
    if (disabled !== this.hasAttribute('disabled')) this.toggleAttribute('disabled', disabled);
    this.#sync();
    this.requestUpdate('disabled', previous);
  }
  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get form(): HTMLFormElement | null { return this.#internals.form; }
  get labels() { return this.#internals.labels; }
  get validity(): ValidityState { return this.#internals.validity; }
  get validationMessage(): string { return this.#internals.validationMessage; }
  get willValidate(): boolean { return this.#internals.willValidate; }
  checkValidity(): boolean { return this.#internals.checkValidity(); }
  reportValidity(): boolean { return this.#internals.reportValidity(); }
  focus(options?: FocusOptions): void { this.#hour?.focus(options); }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#sync();
    this.requestUpdate();
  }
  formResetCallback(): void {
    this.#stopEditing();
    this.#emptyPeriod = 'AM';
    this.#showValidation = false;
    this.#resetting = true;
    try { this.#request(this.#defaultValue, 'reset'); }
    finally { this.#resetting = false; this.#sync(); this.requestUpdate(); }
  }
  formStateRestoreCallback(raw: string | File | FormData, mode: 'restore' | 'autocomplete'): void {
    this.#request(timeFieldValue(raw === '' ? null : raw), mode);
  }

  protected updated(): void { this.#sync(); }
  #stopEditing(): void {
    this.#editing = false;
    this.#invalidDraft = false;
    this.#draftValue = undefined;
    this.#draftPeriod = undefined;
  }
  #validation() {
    const value = this.#draftValue === undefined ? this.value : this.#draftValue;
    const {flags, message} = timeFieldValidity(value, this.state);
    return {flags: {...flags, badInput: this.#invalidDraft}, message: this.#invalidDraft ? this.state.labels.invalid : message};
  }
  #sync(): void {
    const disabled = this.disabled || this.#formDisabled;
    const value = this.value ?? '';
    this.toggleAttribute('readonly', this.state.readOnly);
    this.#internals.setFormValue(disabled ? null : value, value);
    if (this.#inactive) this.#stopEditing();
    const {flags, message} = this.#validation();
    const validity = this.#internals.validity;
    const next: ValidityStateFlags = this.#inactive ? {} : flags;
    const changed = (Object.keys(flags) as (keyof typeof flags)[]).some(key => validity[key] !== (next[key] ?? false));
    this.#internals.setValidity(next, this.#inactive ? '' : message, this.#hour ?? undefined);
    if (changed) this.dispatchEvent(new Event('ha-time-validity-change', {bubbles: true, composed: true}));
  }
  #request(value: TimeFieldValue, reason: TimeFieldReason): void {
    this.dispatchEvent(new CustomEvent('ha-time-value-request', {
      detail: timeFieldIntent({value, reason}), bubbles: true, composed: true, cancelable: true,
    }));
  }
  #proposal(): TimeFieldValue {
    const clock = timeFieldClock(this.state);
    const display = {...timeFieldSegments(this.value, clock)};
    for (const input of this.#inputs) {
      if (input.validity.badInput) throw new TimeFieldInputError();
      display[input.id as TimeFieldSegment] = input.value;
    }
    const empty = [...this.#inputs].every(input => input.value === '');
    // Any undisplayed precision belongs to the last accepted time. A completely empty group clears it.
    return empty ? null : timeFieldEdit(this.value, this.state, {
      ...display, period: this.#draftPeriod ?? (this.value === null ? this.#emptyPeriod : display.period),
    });
  }
  #readDraft(): TimeFieldValue | undefined {
    this.#editing = true;
    this.#invalidDraft = false;
    this.#draftValue = undefined;
    try {
      const next = this.#proposal();
      const {flags} = timeFieldValidity(next, this.state);
      if (flags.valueMissing || flags.rangeUnderflow || flags.rangeOverflow || flags.stepMismatch) {
        this.#draftValue = next;
        return undefined;
      }
      return next;
    }
    catch (error) {
      if (!(error instanceof TimeFieldInputError)) throw error;
      this.#invalidDraft = true;
      return undefined;
    }
  }
  #input(): void {
    if (this.#inactive) return;
    this.#readDraft();
    this.#sync();
    this.requestUpdate();
  }
  #commit(period?: TimePeriod): void {
    if (this.#inactive) return;
    this.#draftPeriod = period ?? this.#draftPeriod;
    const next = this.#readDraft();
    this.#showValidation = true;
    if (next !== undefined) {
      if (next === null && this.value === null && this.#draftPeriod !== undefined) this.#emptyPeriod = this.#draftPeriod;
      this.#stopEditing();
      if (next !== this.value) this.#request(next, next === null ? 'clear' : 'input');
    }
    this.#sync();
    this.requestUpdate();
  }
  #period(event: SelectValueEvent): void {
    event.stopPropagation();
    const value = event.detail.value;
    if (event.detail.reason === 'change' && (value === 'AM' || value === 'PM')) this.#commit(value);
  }
  #clear(): void {
    if (this.#inactive || !this.state.clearable) return;
    this.#stopEditing();
    this.#request(null, 'clear');
    this.#sync();
    this.requestUpdate();
    this.focus();
  }
  #key(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      this.#commit();
    } else if (event.key === 'Escape' && this.#editing) {
      event.stopPropagation();
      this.#stopEditing();
      this.#sync();
      this.requestUpdate();
    }
  }
  #focusSegmentPadding(event: MouseEvent): void {
    if (event.defaultPrevented || event.button !== 0 || event.target !== event.currentTarget) return;
    event.preventDefault();
    ((event.currentTarget as HTMLLabelElement).control as HTMLInputElement).focus();
  }
  #segment(name: TimeFieldSegment, values: TimeFieldSegments, described: string, invalid: boolean, maximumValue = maximum[name]) {
    const state = this.state;
    return html`<label class="control" part="segment ${name}" @mousedown=${this.#focusSegmentPadding}>
      ${state.placeholderLabels ? nothing : html`<span class="label" aria-hidden="true">${segmentLabels[name]}</span>`}
      <input id=${name} type="number" inputmode="numeric" min="0" max=${maximumValue} step="1"
        placeholder=${state.placeholderLabels ? segmentLabels[name] : ' '}
        .value=${this.#editing ? noChange : live(values[name])} aria-label=${state.labels[name]}
        aria-invalid=${String(invalid)} aria-describedby=${described || nothing}
        ?required=${state.required} ?readonly=${state.readOnly} ?disabled=${this.disabled || this.#formDisabled}
        @focus=${(event: FocusEvent) => (event.currentTarget as HTMLInputElement).select()}
        @input=${this.#input} @change=${() => this.#commit()} @keydown=${this.#key}>
    </label>`;
  }
  protected render() {
    const state = this.state, clock = timeFieldClock(state), values = timeFieldSegments(this.value, clock);
    const disabled = this.disabled || this.#formDisabled;
    const showValidation = this.#invalidDraft || this.#showValidation || state.error;
    const message = !this.#inactive && showValidation ? this.#validation().message : '';
    const described = [state.description ? 'help' : '', message ? 'error' : ''].filter(Boolean).join(' ');
    const separator = html`<span class="separator" aria-hidden="true">:</span>`;
    return html`<div class="field" part="field" lang=${state.locale} ?data-disabled=${disabled} ?data-invalid=${!!message}>
      ${state.hideLabel ? nothing : html`<span class="group-label" part="label">${state.label}${state.required ? ' *' : ''}</span>`}
      <div class="segments" part="control" ?data-placeholder-labels=${state.placeholderLabels} role="group"
        aria-label=${state.label} aria-describedby=${described || nothing}>
        ${this.#segment('hour', values, described, !!message, clock === 12 ? 12 : maximum.hour)}${separator}${this.#segment('minute', values, described, !!message)}
        ${state.precision === 'minute' ? nothing : html`${separator}${this.#segment('second', values, described, !!message)}`}
        ${state.precision !== 'millisecond' ? nothing : html`${separator}${this.#segment('millisecond', values, described, !!message)}`}
        ${clock === 24 ? nothing : html`<vyp-ha-select part="period" .state=${selectState({label: state.labels.period,
          options: periodOptions, clearable: false, mode: 'dropdown'})} .value=${this.#draftPeriod ?? (this.value === null ? this.#emptyPeriod : values.period)}
          .disabled=${this.#inactive} @ha-select-request=${this.#period}></vyp-ha-select>`}
        ${state.clearable && !state.required && !this.#inactive && this.value !== null ? html`<button class="clear" part="clear" type="button"
          aria-label=${state.labels.clear} @click=${this.#clear}><svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12Z"/>
          </svg></button>` : nothing}
      </div>
      <div class="hint" ?data-visible=${!!(state.description || message)}>
        ${state.description ? html`<div class="help" id="help" part="help">${state.description}</div>` : nothing}
        ${message ? html`<div class="error" id="error" part="error" aria-live="polite">${message}</div>` : nothing}
      </div>
    </div>`;
  }
}

markComponent(HaTimeField, 'vyp-ha-time-field');
export function registerTimeField(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaTimeField {
  return registerComponent(registry, 'vyp-ha-time-field', HaTimeField, 'registerTimeField requires a browser CustomElementRegistry',
    () => registerSelect(registry));
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-time-field': HaTimeField;}
  interface HTMLElementEventMap {'ha-time-value-request': TimeFieldEvent; 'ha-time-validity-change': Event;}
}
