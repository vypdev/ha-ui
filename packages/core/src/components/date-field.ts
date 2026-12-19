import {LitElement, css, html, nothing} from 'lit';
import {calendarDateParts, clampCalendarDate, localCalendarToday} from '../calendar-date.js';
import {calendarFormatter as formatter, calendarIcon as icon, calendarPickerMode, positionCalendarPicker,
  renderCalendarMonth, type CalendarPickerMode} from './calendar-month.js';
import {
  dateFieldIntent, dateFieldState, dateFieldValidity, dateFieldValue, formatDateFieldValue,
  type DateFieldIntent, type DateFieldReason, type DateFieldState, type DateFieldValue,
} from '../date-field-contracts.js';
import {datePickerStyles} from './date-picker-styles.js';
import {HaTextField} from './field.js';
import {markComponent, registerComponent} from './registration.js';
import {SelectionDialog} from './selection-dialog.js';

export type DateFieldEvent = CustomEvent<DateFieldIntent>;

interface DatePicker {
  draft: DateFieldValue;
  active: string;
  today: string;
  readonly mode: CalendarPickerMode;
}

/** An application-controlled civil date and Home Assistant-style adaptive calendar. */
export class HaDateField extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};
  static properties = {
    state: {attribute: false, noAccessor: true},
    value: {attribute: false, noAccessor: true},
    defaultValue: {attribute: false, noAccessor: true},
    disabled: {type: Boolean, noAccessor: true},
  };
  static styles = [HaTextField.styles, datePickerStyles, css`
    th { line-height: normal; }
    .day { font-variant-numeric: tabular-nums; }
    footer button { border: 1px solid transparent; min-inline-size: 0; padding-block: 0; }
  `];

  readonly #internals = this.attachInternals();
  readonly #modal = new SelectionDialog(this, () => this.#dismiss(), (anchor, surface) => {if (this.#picker?.mode === 'anchored') positionCalendarPicker(anchor, surface);});
  #state = dateFieldState({label: 'Date'});
  #value: DateFieldValue = null;
  #defaultValue: DateFieldValue = null;
  #dirty = false;
  #resetting = false;
  #disabled = false;
  #formDisabled = false;
  #showValidation = false;
  #picker: DatePicker | null = null;
  #focusDay = false;

  constructor() {
    super();
    this.addEventListener('invalid', this.#reveal);
  }

  get #input(): HTMLInputElement | null { return this.shadowRoot?.querySelector('input') ?? null; }
  get #dialog(): HTMLDialogElement | null { return this.shadowRoot?.querySelector('dialog') ?? null; }
  get #dayHasFocus(): boolean { return this.shadowRoot!.activeElement?.classList.contains('day') === true; }
  get #unavailable(): boolean { return this.disabled || this.#formDisabled || this.state.readOnly; }

  get state(): DateFieldState { return this.#state; }
  set state(raw: DateFieldState) {
    const next = dateFieldState(raw), previous = this.#state;
    this.#state = next;
    if (this.#picker !== null) {
      this.#picker.today = next.today ?? localCalendarToday(new Date());
      const active = clampCalendarDate(this.#picker.active, next.min, next.max);
      if (active !== this.#picker.active) this.#moveFocus(active, this.#dayHasFocus);
    }
    this.#sync();
    this.requestUpdate('state', previous);
  }

  get value(): DateFieldValue { return this.#value; }
  set value(raw: DateFieldValue) {
    const next = dateFieldValue(raw), previous = this.#value;
    this.#dirty = !(this.#resetting && next === this.#defaultValue);
    this.#setValue(next);
    this.requestUpdate('value', previous);
  }

  get defaultValue(): DateFieldValue { return this.#defaultValue; }
  set defaultValue(raw: DateFieldValue) {
    const next = dateFieldValue(raw), previous = this.#defaultValue;
    this.#defaultValue = next;
    if (!this.#dirty) this.#setValue(next);
    this.requestUpdate('defaultValue', previous);
  }

  #setValue(value: DateFieldValue): void {
    if (this.#picker !== null && value !== this.#value) {
      this.#picker.draft = value;
      this.#moveFocus(value ?? this.#picker.today, this.#dayHasFocus);
    }
    this.#value = value;
    this.#sync();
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
  focus(options?: FocusOptions): void { this.#input?.focus(options); }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#sync();
    this.requestUpdate();
  }
  formResetCallback(): void {
    this.#dismiss();
    this.#showValidation = false;
    this.#resetting = true;
    try { this.#request(this.#defaultValue, 'reset'); }
    finally { this.#resetting = false; this.requestUpdate(); }
  }
  formStateRestoreCallback(raw: string | File | FormData, mode: 'restore' | 'autocomplete'): void {
    this.#request(dateFieldValue(raw === '' ? null : raw), mode);
  }
  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#dismiss();
  }

  #reveal = (): void => {
    this.#showValidation = true;
    this.requestUpdate();
  };

  #sync(): void {
    const disabled = this.disabled || this.#formDisabled;
    const value = this.value ?? '';
    const {flags, message} = dateFieldValidity(this.value, this.state);
    this.toggleAttribute('readonly', this.state.readOnly);
    this.#internals.setFormValue(disabled ? null : value, value);
    const input = this.#input;
    if (input !== null) input.disabled = disabled;
    this.#internals.setValidity(this.#unavailable ? {} : flags, this.#unavailable ? '' : message, input ?? undefined);
    if (this.#unavailable) this.#dismiss();
  }

  #request(value: DateFieldValue, reason: DateFieldReason): boolean {
    return this.dispatchEvent(new CustomEvent('ha-date-value-request', {
      detail: dateFieldIntent({value, reason}), bubbles: true, composed: true, cancelable: true,
    }));
  }
  #open(): void {
    if (this.#unavailable || this.#picker !== null) return;
    const {min, max, today: suppliedToday} = this.state;
    const today = suppliedToday ?? localCalendarToday(new Date());
    this.#picker = {draft: this.value, active: clampCalendarDate(this.value ?? today, min, max), today, mode: calendarPickerMode(this)};
    this.#focusDay = false;
    this.focus({preventScroll: true});
    this.requestUpdate();
  }
  #dismiss(): void {
    if (this.#picker === null) return;
    this.#picker = null;
    this.#focusDay = false;
    this.#modal.close();
    this.requestUpdate();
  }
  #fieldKey(event: KeyboardEvent): void {
    if (this.#unavailable || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.#open();
    } else if (this.state.clearable && (event.key === 'Backspace' || event.key === 'Delete')) {
      event.preventDefault();
      if (this.value !== null) this.#request(null, 'clear');
    }
  }

  protected updated(): void {
    this.#sync();
    const dialog = this.#dialog;
    if (this.#picker === null || !this.isConnected) return;
    if (!this.#modal.opened) {
      this.#modal.show(this.shadowRoot!.querySelector('.control')!, dialog!, dialog!.querySelector('.surface')!);
      dialog!.focus({preventScroll: true});
    }
    if (!this.#modal.opened || !this.#focusDay) return;
    this.#focusDay = false;
    dialog!.querySelector<HTMLElement>('.day[tabindex="0"]')!.focus();
  }

  #moveFocus(value: string, focus: boolean): void {
    const picker = this.#picker!;
    picker.active = clampCalendarDate(value, this.state.min, this.state.max);
    this.#focusDay = focus;
    this.requestUpdate();
  }
  #pick(value: string): void {
    const picker = this.#picker;
    if (picker === null || !this.#inRange(value)) return;
    picker.draft = value;
    this.#moveFocus(value, true);
  }
  #inRange(value: string): boolean { return clampCalendarDate(value, this.state.min, this.state.max) === value; }
  #finish(value: DateFieldValue): void {
    if (this.#unavailable || this.#picker === null || (value !== null && !this.#inRange(value))) return;
    if (value === this.value || this.#request(value, value === null ? 'clear' : 'select')) this.#dismiss();
  }

  #calendar(picker: DatePicker) {
    const {locale, labels, min, max, clearable} = this.state;
    const selected = picker.draft === null ? null : calendarDateParts(picker.draft);
    const proposed = picker.draft ?? clampCalendarDate(picker.today, min, max);
    return html`<dialog id="picker" part="dialog" data-mode=${picker.mode} tabindex="-1" aria-modal="true" aria-labelledby="picker-title">
      <div class="surface" part="surface">
        ${picker.mode === 'sheet' ? html`<div class="handle" aria-hidden="true"></div>` : nothing}
        <header>
          <button type="button" class="icon" aria-label=${labels.close} @click=${this.#dismiss}>${icon('close')}</button>
          <div class="heading">
            ${selected === null ? nothing : html`<p class="year">${formatter(locale, {year: 'numeric'}).format(selected)}</p>`}
            <h2 id="picker-title">${selected === null ? labels.title : formatter(locale, {year: 'numeric', month: 'short', day: 'numeric'}).format(selected)}</h2>
          </div>
          <div class="header-actions">
            ${clearable ? html`<button type="button" class="icon" aria-label=${labels.clear} @click=${() => this.#finish(null)}>${icon('clear')}</button>` : nothing}
          </div>
        </header>
        <div class="calendar" part="calendar">
          <div class="divider" role="separator"></div>
          ${renderCalendarMonth({host: this, locale, firstWeekday: this.state.firstWeekday, labels, min, max,
            active: picker.active, today: picker.today, start: picker.draft, pick: value => this.#pick(value),
            goToToday: () => this.#pick(picker.today), moveFocus: (value, focus) => this.#moveFocus(value, focus)})}
        </div>
        <footer>
          <button type="button" class="cancel" @click=${this.#dismiss}>${labels.cancel}</button>
          <button type="button" class="confirm" ?disabled=${!this.#inRange(proposed)} @click=${() => this.#finish(proposed)}>${labels.confirm}</button>
        </footer>
      </div>
    </dialog>`;
  }

  protected render() {
    const state = this.state;
    const disabled = this.disabled || this.#formDisabled;
    const value = formatDateFieldValue(this.value, state.locale);
    const message = (this.#showValidation || state.error) && !this.#unavailable ? dateFieldValidity(this.value, state).message : '';
    const described = [state.description ? 'help' : '', message ? 'error' : ''].filter(Boolean).join(' ');
    const picker = this.#picker;
    return html`<div class="field" part="field" ?data-raised=${value !== ''} ?data-disabled=${disabled} ?data-invalid=${message !== ''}>
      ${state.hideLabel ? nothing : html`<label class="label" part="label" for="control">${state.label + (state.required ? '*' : '')}</label>`}
      <div class="control" part="control" ?data-readonly=${state.readOnly} ?data-unlabelled=${state.hideLabel} @click=${this.#open}>
        <input id="control" part="input" type="text" readonly autocomplete="off" role="combobox" aria-haspopup="dialog"
          aria-label=${state.label} aria-expanded=${String(picker !== null)} aria-controls=${picker !== null ? 'picker' : nothing}
          aria-required=${String(state.required)} aria-invalid=${String(message !== '')} aria-describedby=${described || nothing}
          .value=${value} ?disabled=${disabled} @keydown=${this.#fieldKey}>
        <span class="field-icon" part="icon">${icon('calendar')}</span>
      </div>
      <div class="hint" ?data-visible=${!!(state.description || state.required || message)}>
        ${state.description ? html`<div id="help" class="help" part="help">${state.description}</div>` : nothing}
        ${message ? html`<div id="error" class="error" part="error" aria-live="polite">${message}</div>` : nothing}
      </div>
    </div>${picker === null ? nothing : this.#calendar(picker)}`;
  }
}

markComponent(HaDateField, 'vyp-ha-date-field');
export function registerDateField(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaDateField {
  return registerComponent(registry, 'vyp-ha-date-field', HaDateField, 'registerDateField requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-date-field': HaDateField;}
  interface HTMLElementEventMap {'ha-date-value-request': DateFieldEvent;}
}
