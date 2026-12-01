import {LitElement, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {
  calendarDateParts, calendarWeekOffset, calendarWeeks, clampCalendarDate, firstCalendarDate, lastCalendarDate,
  localCalendarToday, shiftCalendarDays, shiftCalendarMonths,
} from '../calendar-date.js';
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
  readonly mode: 'anchored' | 'centered' | 'sheet';
}

const icons = {
  calendar: 'M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M19 19H5V8H19V19Z',
  today: 'M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M19 19H5V8H19V19M7 10H12V15H7Z',
  close: 'M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12Z',
  clear: 'M22 3H7C6.31 3 5.77 3.35 5.41 3.88L0 12L5.41 20.12C5.77 20.65 6.31 21 7 21H22C23.1 21 24 20.1 24 19V5C24 3.9 23.1 3 22 3M19 15.59L17.59 17L14 13.41L10.41 17L9 15.59L12.59 12L9 8.41L10.41 7L14 10.59L17.59 7L19 8.41L15.41 12Z',
  previous: 'M15.41 7.41L14 6L8 12L14 18L15.41 16.59L10.83 12Z',
  next: 'M8.59 16.59L10 18L16 12L10 6L8.59 7.41L13.17 12Z',
};

function icon(name: keyof typeof icons) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${icons[name]}></path></svg>`;
}

function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, {...options, calendar: 'gregory', timeZone: 'UTC'});
}

function weekStart(state: DateFieldState): number {
  if (state.firstWeekday !== null) return state.firstWeekday;
  const locale = new Intl.Locale(state.locale) as Intl.Locale & {
    getWeekInfo?: () => {firstDay: number}; weekInfo?: {firstDay: number};
  };
  return (locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay ?? (locale.maximize().region === 'US' ? 7 : 1)) % 7;
}

const weekdayDates = Array.from({length: 7}, (_, day) => new Date(Date.UTC(2024, 0, 7 + day)));

function pickerMode(host: HTMLElement): DatePicker['mode'] {
  if (host.ownerDocument.defaultView!.matchMedia('(max-width: 870px), (max-height: 500px)').matches) return 'sheet';
  for (let node: Node | null = host; node !== null;) {
    if (node instanceof HTMLDialogElement && node.open) return 'centered';
    node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
  }
  return 'anchored';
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
  static styles = [HaTextField.styles, datePickerStyles];

  readonly #internals = this.attachInternals();
  readonly #modal = new SelectionDialog(this, () => this.#dismiss(), (anchor, surface) => this.#position(anchor, surface));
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
    this.#picker = {draft: this.value, active: clampCalendarDate(this.value ?? today, min, max), today, mode: pickerMode(this)};
    this.#focusDay = true;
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

  #position(anchor: HTMLElement, surface: HTMLElement): void {
    if (this.#picker!.mode !== 'anchored') return;
    const view = this.ownerDocument.defaultView!;
    const viewport = view.visualViewport;
    const inset = 16, gap = 4;
    const left = (viewport?.offsetLeft ?? 0) + inset, top = (viewport?.offsetTop ?? 0) + inset;
    const right = left + (viewport?.width ?? view.innerWidth) - 2 * inset;
    const bottom = top + (viewport?.height ?? view.innerHeight) - 2 * inset;
    const zoom = 'currentCSSZoom' in surface ? surface.currentCSSZoom : 1;
    const box = anchor.getBoundingClientRect();
    surface.style.setProperty('--date-picker-available-width', `${(right - left) / zoom}px`);
    surface.style.maxHeight = `${(bottom - top) / zoom}px`;
    const {width, height} = surface.getBoundingClientRect();
    const below = bottom - box.bottom - gap, above = box.top - top - gap;
    const down = below >= height || below >= above;
    const available = Math.max(0, down ? below : above);
    surface.style.maxHeight = `${available / zoom}px`;
    surface.style.left = `${Math.max(left, Math.min(right - width, box.left + (box.width - width) / 2)) / zoom}px`;
    surface.style.top = `${Math.max(top, down ? box.bottom + gap : box.top - gap - Math.min(height, available)) / zoom}px`;
  }

  protected updated(): void {
    this.#sync();
    const dialog = this.#dialog;
    if (this.#picker === null || !this.isConnected) return;
    if (!this.#modal.opened) this.#modal.show(this.shadowRoot!.querySelector('.control')!, dialog!, dialog!.querySelector('.surface')!);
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
  #moveMonth(amount: number, focus = false): void {
    const active = this.#picker!.active;
    this.#moveFocus(shiftCalendarMonths(active, amount) ?? (amount < 0 ? firstCalendarDate : lastCalendarDate), focus);
  }
  #calendarKey(event: KeyboardEvent, firstWeekday: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      this.#moveMonth((event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1), true);
      return;
    }
    const active = this.#picker!.active;
    const rtl = this.ownerDocument.defaultView!.getComputedStyle(this).direction === 'rtl';
    const offset = calendarWeekOffset(active, firstWeekday);
    const amounts: Record<string, number> = {ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1,
      ArrowUp: -7, ArrowDown: 7, Home: -offset, End: 6 - offset};
    if (!Object.hasOwn(amounts, event.key)) return;
    const amount = amounts[event.key];
    event.preventDefault();
    this.#moveFocus(shiftCalendarDays(active, amount) ?? (amount < 0 ? firstCalendarDate : lastCalendarDate), true);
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

  #day(value: string | null, picker: DatePicker, accessibleDate: Intl.DateTimeFormat, number: Intl.NumberFormat) {
    if (value === null) return html`<td></td>`;
    const date = calendarDateParts(value);
    return html`<td>
      <button type="button" class="day" data-date=${value} tabindex=${value === picker.active ? 0 : -1}
        aria-pressed=${String(value === picker.draft)}
        aria-label=${accessibleDate.format(date)} aria-current=${value === picker.today ? 'date' : nothing}
        ?disabled=${!this.#inRange(value)} @click=${() => this.#pick(value)}>${number.format(date.getUTCDate())}</button>
    </td>`;
  }

  #calendar(picker: DatePicker) {
    const {locale, labels, min, max, clearable} = this.state;
    const first = weekStart(this.state);
    const month = picker.active.slice(0, 7);
    const display = calendarDateParts(picker.active);
    const selected = picker.draft === null ? null : calendarDateParts(picker.draft);
    const monthTitle = formatter(locale, {month: 'long', year: 'numeric'}).format(display);
    const accessibleDate = formatter(locale, {month: 'long', day: 'numeric'});
    const weekday = formatter(locale, {weekday: 'narrow'}), longWeekday = formatter(locale, {weekday: 'long'});
    const number = new Intl.NumberFormat(locale);
    const today = clampCalendarDate(picker.today, min, max);
    const proposed = picker.draft ?? today;
    const allowedBefore = month > (min ?? firstCalendarDate).slice(0, 7);
    const allowedAfter = month < (max ?? lastCalendarDate).slice(0, 7);
    return html`<dialog id="picker" part="dialog" data-mode=${picker.mode} aria-modal="true" aria-labelledby="picker-title">
      <div class="surface" part="surface">
        ${picker.mode === 'sheet' ? html`<div class="handle" aria-hidden="true"></div>` : nothing}
        <header>
          <button type="button" class="icon" aria-label=${labels.close} @click=${this.#dismiss}>${icon('close')}</button>
          <div class="heading">
            ${selected === null ? nothing : html`<p class="year">${formatter(locale, {year: 'numeric'}).format(selected)}</p>`}
            <h2 id="picker-title">${selected === null ? labels.title : formatter(locale, {year: 'numeric', month: 'short', day: 'numeric'}).format(selected)}</h2>
          </div>
          ${clearable ? html`<button type="button" class="icon" aria-label=${labels.clear} @click=${() => this.#finish(null)}>${icon('clear')}</button>` : nothing}
        </header>
        <div class="calendar" part="calendar">
          <div class="divider" role="separator"></div>
          <div class="month-navigation">
            <button type="button" tabindex="-1" class="icon directional" aria-label=${labels.previous} ?disabled=${!allowedBefore}
              @click=${() => this.#moveMonth(-1)}>${icon('previous')}</button>
            <span class="month-name" id="month" aria-live="polite">${monthTitle}</span>
            <button type="button" class="icon" aria-label=${labels.today} ?disabled=${today !== picker.today}
              @click=${() => this.#pick(picker.today)}>${icon('today')}</button>
            <button type="button" tabindex="-1" class="icon directional" aria-label=${labels.next} ?disabled=${!allowedAfter}
              @click=${() => this.#moveMonth(1)}>${icon('next')}</button>
          </div>
          <div class="month-body"><table aria-labelledby="month" @keydown=${(event: KeyboardEvent) => this.#calendarKey(event, first)}>
            <thead><tr>${weekdayDates.map((_, index) => {
              const date = weekdayDates[(index + first) % 7];
              return html`<th scope="col" aria-label=${longWeekday.format(date)}>${weekday.format(date)}</th>`;
            })}</tr></thead>
            <tbody>${repeat(calendarWeeks(picker.active, first), (_, week) => `${month}-${week}`, week =>
              html`<tr>${week.map(value => this.#day(value?.startsWith(month) ? value : null, picker, accessibleDate, number))}</tr>`)}</tbody>
          </table></div>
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
