import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {clampCalendarDate, localCalendarToday} from '../calendar-date.js';
import {chipState} from '../chip-badge-contracts.js';
import {
  dateRangeFieldState, dateRangeFieldValidity, dateRangeFormValue, dateRangeIntent, dateRangeValidity, dateRangeValue, emptyDateRangeDraft,
  formatDateRange, restoreDateRange, selectDateRangeDay, shiftDateRange,
  type DateRange, type DateRangeDraft, type DateRangeFieldState, type DateRangeIntent, type DateRangePreset, type DateRangeReason,
} from '../date-range-field-contracts.js';
import {timeFieldState, type TimeFieldValue} from '../time-field-contracts.js';
import {calendarIcon, calendarPickerMode, positionCalendarPicker, renderCalendarMonth, type CalendarPickerMode} from './calendar-month.js';
import {registerChip} from './chip.js';
import {datePickerStyles} from './date-picker-styles.js';
import {HaTextField} from './field.js';
import {markComponent, registerComponent} from './registration.js';
import {SelectionDialog} from './selection-dialog.js';
import {registerTimeField, type TimeFieldEvent} from './time-field.js';

export type DateRangeEvent = CustomEvent<DateRangeIntent>;
type Endpoint = 'start' | 'end';
interface RangePicker {
  days: DateRangeDraft;
  times: Record<Endpoint, TimeFieldValue>;
  active: string;
  activePreset: string | null;
  today: string;
  mode: CalendarPickerMode;
}

/** A civil date range with an independent, cancelable calendar draft. */
export class HaDateRangeField extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};
  static properties = {
    state: {attribute: false, noAccessor: true}, value: {attribute: false, noAccessor: true},
    defaultValue: {attribute: false, noAccessor: true}, disabled: {type: Boolean, noAccessor: true},
  };
  static styles = [HaTextField.styles, datePickerStyles, css`
    :host { max-inline-size: 100%; }
    .trigger-row { display: flex; align-items: center; gap: var(--ha-space-2, 8px); max-inline-size: 100%; }
    #trigger { inline-size: min(340px, 100%); min-inline-size: 0; justify-content: space-between; gap: 8px; text-align: start; }
    #trigger:focus-visible { outline-offset: -2px; }
    #trigger .range-label, #trigger .range-value { display: block; overflow-wrap: anywhere; }
    .range-label { font-size: var(--ha-font-size-s, 12px); }
    .range-value[data-empty] { color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959)); }
    .trigger-row .icon { inline-size: 40px; block-size: 40px; }
    .trigger-row[data-toolbar] {
      box-sizing: border-box; inline-size: fit-content; gap: 0; overflow: hidden;
      border: 1px solid var(--outline-color, #d5d5d5);
      border-radius: var(--ha-assist-chip-container-shape, 10px);
      background: var(--ha-assist-chip-container-color, transparent);
    }
    .trigger-row[data-toolbar] .icon { inline-size: 32px; block-size: 32px; }
    .trigger-row[data-toolbar] .icon svg { inline-size: 20px; block-size: 20px; }
    .trigger-row[data-toolbar] button:focus-visible { outline-color: var(--ha-color-focus, #989898); }
    #trigger.toolbar-trigger {
      display: flex; align-items: center; justify-content: flex-start; inline-size: auto;
      min-block-size: 32px; gap: var(--ha-assist-chip-icon-label-space, 8px);
      padding-inline: var(--ha-space-2, 8px) var(--ha-assist-chip-trailing-space, 16px);
      color: var(--ha-assist-chip-label-text-color, var(--primary-text-color, #141414));
    }
    [data-toolbar][data-navigation] #trigger { border-inline: 1px solid var(--divider-color, #d5d5d5); }
    .toolbar-trigger > span { min-inline-size: 0; }
    .toolbar-trigger .field-icon { flex: none; color: inherit; }
    .toolbar-trigger .field-icon svg { inline-size: 18px; block-size: 18px; }
    #trigger.toolbar-trigger .range-value {
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      font-size: var(--ha-chip-label-size, 12.25px); line-height: var(--ha-chip-label-line-height, 17.5px);
    }
    .toolbar-trigger:not(:disabled):hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    .surface { inline-size: min(336px, var(--date-picker-available-width, 100%)); border-radius: var(--ha-border-radius-lg, 12px); }
    .surface[data-presets] { inline-size: min(481px, var(--date-picker-available-width, 100%)); }
    .surface[data-toolbar] {
      --_date-range-preset-min-width: 141px;
      box-shadow: var(--dialog-box-shadow, var(--ha-box-shadow-l,
        0 6px 12px -3px light-dark(#0000001f, #0006),
        0 16px 32px -6px light-dark(#0003, #0000008c)));
    }
    .surface[autofocus] { outline: none; }
    [data-mode=anchored] .surface[data-toolbar] {
      inline-size: max-content;
      min-inline-size: min(326px, var(--date-picker-available-width, 100%));
      max-inline-size: var(--date-picker-available-width, 100%);
      border: 1px solid var(--ha-color-border-neutral-quiet, #e6e6e6);
      border-radius: var(--ha-border-radius-3xl, 24px);
    }
    [data-mode=anchored] .surface[data-toolbar][data-presets] {
      min-inline-size: min(467px, var(--date-picker-available-width, 100%));
    }
    [data-mode=anchored] .surface[data-toolbar] .range { flex: 1; min-inline-size: auto; max-inline-size: 100%; }
    [data-mode=anchored] .surface[data-toolbar][data-presets] .range {
      max-inline-size: calc(100% - var(--_date-range-preset-min-width));
    }
    [data-mode=anchored] .surface[data-toolbar] :is(.month-body, .draft-error) {
      /* Size the popover from the caption and presets. The day grid fits the resulting width. */
      contain: inline-size;
    }
    [data-mode=anchored] .surface[data-toolbar] .month-navigation { min-inline-size: 300px; }
    [data-mode=anchored] .surface[data-toolbar] .month-navigation .icon { inline-size: 48px; max-inline-size: 16%; }
    [data-mode=anchored] .surface[data-toolbar] .month-name {
      margin-inline-start: 48px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    [data-mode=sheet] .surface { inline-size: 100%; border-radius: var(--ha-bottom-sheet-border-radius, 20px) var(--ha-bottom-sheet-border-radius, 20px) 0 0; }
    [data-mode=sheet] .surface[data-toolbar] { max-block-size: 90vh; overflow: auto; }
    [data-mode=sheet][data-sheet-fade]::after {
      content: ''; position: absolute; inset-inline: 0; inset-block-end: 0; block-size: 8px;
      pointer-events: none; background: linear-gradient(rgba(0, 0, 0, .08), transparent);
      transform: rotate(180deg);
    }
    [data-mode=sheet] .surface[data-toolbar] .picker { flex: none; overflow: visible; }
    .picker { display: flex; min-block-size: 0; overflow: auto; overscroll-behavior: contain; }
    .presets { box-sizing: border-box; flex: 0 1 145px; min-inline-size: 140px; border-inline-end: 1px solid var(--divider-color, #d5d5d5); }
    .preset-list { display: flex; flex-direction: column; padding: 8px 0; }
    .preset { min-block-size: 48px; padding: 4px 16px; text-align: start; overflow-wrap: anywhere; }
    .preset:hover, .preset[aria-pressed=true] { background: var(--ha-color-fill-primary-quiet-hover, #03a9f41a); }
    .preset-chips { display: none; }
    .range { box-sizing: border-box; flex: 1 1 336px; min-inline-size: 0; display: flex; flex-direction: column; padding: var(--ha-space-3, 12px); }
    .surface[data-toolbar] .presets {
      flex: 0 1 calc(30% + 1px);
      min-inline-size: var(--_date-range-preset-min-width);
      /* Home Assistant's History presets keep their border on the physical right. */
      border-inline-end: 0;
      border-right: var(--ha-border-width-sm, 1px) solid var(--divider-color, #d5d5d5);
    }
    .surface[data-toolbar] .preset-list { padding-block: 0; }
    .surface[data-toolbar] .preset {
      padding-inline: var(--ha-row-item-padding-inline, var(--ha-space-4, 16px));
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .surface[data-toolbar] .month-name { margin-inline-start: min(48px, 30%); line-height: var(--ha-line-height-normal, 1.6); }
    .month-body { min-block-size: 294px; }
    .month-body .day { position: relative; z-index: 1; }
    .surface[data-toolbar] .day { font-variant-numeric: tabular-nums; }
    .surface:not([data-toolbar]) .day[data-outside]:not([aria-pressed=true]) { color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959)); }
    .surface[data-toolbar] .day[data-outside]:not([aria-pressed=true], :disabled) { opacity: var(--_vyp-ha-date-range-adjacent-day-opacity, .5); }
    /* Match Cally's inline day buttons in the narrow History sheet. */
    @media (max-width: 450px) {
      :host(:dir(ltr)) [data-mode=sheet] .surface[data-toolbar] .day:not([aria-pressed=true]) { display: inline-block; margin: 4px; }
      :host(:dir(ltr)) [data-mode=sheet] .surface[data-toolbar] .day[aria-pressed=true] { display: block; margin: 0; }
    }
    td[data-band] .day { inline-size: 100%; block-size: 40px; border-radius: 0; }
    .surface[data-toolbar][data-range-complete] .day[aria-pressed=true]:hover { color: var(--primary-text-color, #141414); }
    td[data-band=start] .day { border-start-start-radius: 50%; border-end-start-radius: 50%; }
    td[data-band=end] .day { border-start-end-radius: 50%; border-end-end-radius: 50%; }
    .times { display: flex; flex-direction: column; align-self: center; gap: var(--ha-space-2, 8px); max-inline-size: 100%; }
    .times vyp-ha-time-field::part(label) { line-height: 1.2; }
    .surface[data-toolbar] .times vyp-ha-time-field { --ha-input-padding-bottom: 0px; }
    .surface[data-toolbar] .times vyp-ha-time-field::part(label) { display: inline; letter-spacing: .017857em; }
    .draft-error { margin: 0; color: var(--vyp-ha-danger, var(--error-color, #b3261e)); overflow-wrap: anywhere; }
    footer { border-block-start: 1px solid var(--divider-color, #d5d5d5); padding: var(--ha-space-2, 8px); }
    .surface[data-toolbar] footer { gap: 0; }
    .surface[data-toolbar] footer button { padding-inline: 17px; }
    .visually-hidden { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    @media (max-width: 450px), (max-height: 500px) {
      .picker { flex-direction: column; padding-block-start: var(--ha-space-5, 20px); }
      .surface[data-toolbar]:not([data-presets]) .picker { padding-block-start: 0; }
      .presets { min-inline-size: 0; flex: none; border-inline-end: 0; border-block-end: 1px solid var(--divider-color, #d5d5d5); }
      .surface[data-toolbar] .presets { min-inline-size: 0; flex: none; }
      .preset-list { display: none; }
      .preset-chips { display: flex; gap: var(--ha-space-2, 8px); padding: var(--ha-space-3, 12px); overflow: auto; scrollbar-width: none; }
      .preset-chips vyp-ha-chip { flex: none; }
      .range { flex: none; }
    }
  `];

  readonly #internals = this.attachInternals();
  readonly #modal = new SelectionDialog(this, () => this.#dismiss(), (anchor, surface) => {
    if (this.#picker?.mode !== 'anchored') return;
    const toolbar = this.state.appearance === 'toolbar';
    positionCalendarPicker(anchor, surface, toolbar ? 'start' : 'center');
  });
  readonly #surfaceResize = new ResizeObserver(this.#modal.position);
  readonly #sheetResize = new ResizeObserver(() => this.#updateSheetFade());
  #state = dateRangeFieldState({label: 'Date range'});
  #value: DateRange | null = null;
  #defaultValue: DateRange | null = null;
  #picker: RangePicker | null = null;
  #dirty = false;
  #resetting = false;
  #disabled = false;
  #formDisabled = false;
  #focusDay = false;
  #showValidation = false;

  constructor() {
    super();
    this.addEventListener('invalid', () => {this.#showValidation = true; this.requestUpdate();});
  }

  get #trigger(): HTMLButtonElement | null { return this.shadowRoot?.querySelector('#trigger') ?? null; }
  get #unavailable(): boolean { return this.disabled || this.#formDisabled || this.state.readOnly; }
  get #dayHasFocus(): boolean { return this.shadowRoot?.activeElement?.classList.contains('day') === true; }
  get #focusToolbarSurface(): boolean { return this.state.appearance === 'toolbar'; }
  get state(): DateRangeFieldState { return this.#state; }
  set state(raw: DateRangeFieldState) {
    const previous = this.#state, next = dateRangeFieldState(raw);
    this.#state = next;
    if (this.#picker !== null) {
      this.#picker.today = next.today ?? localCalendarToday(new Date());
      const active = clampCalendarDate(this.#picker.active, next.min, next.max);
      if (active !== this.#picker.active) this.#moveFocus(active, this.#dayHasFocus);
    }
    this.#sync();
    this.requestUpdate('state', previous);
  }
  get value(): DateRange | null { return this.#value; }
  set value(raw: DateRange | null) {
    const previous = this.#value, next = dateRangeValue(raw);
    this.#dirty = !(this.#resetting && dateRangeFormValue(next) === dateRangeFormValue(this.#defaultValue));
    this.#setValue(next);
    this.requestUpdate('value', previous);
  }
  get defaultValue(): DateRange | null { return this.#defaultValue; }
  set defaultValue(raw: DateRange | null) {
    const previous = this.#defaultValue;
    this.#defaultValue = dateRangeValue(raw);
    if (!this.#dirty) this.#setValue(this.#defaultValue);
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
  focus(options?: FocusOptions): void { this.#trigger?.focus(options); }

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
    this.#request(restoreDateRange(raw), mode);
  }
  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#dismiss();
  }

  #setValue(value: DateRange | null): void {
    if (this.#picker !== null && dateRangeFormValue(value) !== dateRangeFormValue(this.#value)) {
      this.#resetDraft(this.#picker, value);
      this.#moveFocus(value?.start.date ?? this.#picker.today, this.#dayHasFocus);
    }
    this.#value = value;
    this.#sync();
  }
  #resetDraft(picker: RangePicker, value: DateRange | null): void {
    picker.days = value ?? emptyDateRangeDraft;
    picker.times = {start: value?.start.time ?? null, end: value?.end.time ?? null};
  }
  #sync(): void {
    const value = dateRangeFormValue(this.value), disabled = this.disabled || this.#formDisabled;
    this.toggleAttribute('readonly', this.state.readOnly);
    this.#internals.setFormValue(disabled ? null : value, value);
    const {flags, message} = dateRangeFieldValidity(this.value, this.state);
    this.#internals.setValidity(this.#unavailable ? {} : flags, this.#unavailable ? '' : message, this.#trigger ?? undefined);
    if (this.#unavailable) this.#dismiss();
  }
  #request(value: DateRange | null, reason: DateRangeReason, presetId?: string): boolean {
    return this.dispatchEvent(new CustomEvent('ha-date-range-request', {bubbles: true, composed: true, cancelable: true,
      detail: dateRangeIntent({value, reason, presetId})}));
  }

  #open = (): void => {
    if (this.#unavailable || this.#picker !== null) return;
    const {min, max, today: suppliedToday} = this.state;
    const today = suppliedToday ?? localCalendarToday(new Date());
    const active = clampCalendarDate(this.value?.start.date ?? today, min, max);
    const mode = calendarPickerMode(this);
    this.#picker = {days: emptyDateRangeDraft, times: {start: null, end: null}, active, activePreset: null, today, mode};
    this.#resetDraft(this.#picker, this.value);
    this.#focusDay = !this.#focusToolbarSurface;
    this.focus({preventScroll: true});
    this.requestUpdate();
  };
  #dismiss = (): void => {
    if (this.#picker === null) return;
    this.#picker = null;
    this.#focusDay = false;
    this.#surfaceResize.disconnect();
    this.#sheetResize.disconnect();
    this.#modal.close();
    this.requestUpdate();
  };
  #moveFocus = (date: string, focus: boolean): void => {
    this.#picker!.active = clampCalendarDate(date, this.state.min, this.state.max);
    this.#focusDay = focus;
    this.requestUpdate();
  };
  #pick = (date: string): void => {
    const picker = this.#picker;
    if (picker === null || clampCalendarDate(date, this.state.min, this.state.max) !== date) return;
    picker.days = selectDateRangeDay(picker.days, date);
    this.#moveFocus(date, true);
  };
  #draft(picker: RangePicker): DateRangeDraft {
    const {start, end} = picker.days;
    return {start: start === null ? null : {...start, time: picker.times.start}, end: end === null ? null : {...end, time: picker.times.end}};
  }
  #bounds(value: DateRange): boolean {
    const {rangeUnderflow, rangeOverflow} = dateRangeValidity(value, this.state);
    return !rangeUnderflow && !rangeOverflow;
  }
  #finish(value: DateRange | null, reason: 'select' | 'clear' | 'preset', presetId?: string): void {
    if (this.#unavailable || this.#picker === null || (value !== null && !this.#bounds(value))) return;
    if ((reason === 'select' && dateRangeFormValue(value) === dateRangeFormValue(this.value)) || this.#request(value, reason, presetId)) this.#dismiss();
  }
  #confirm = (): void => {
    const picker = this.#picker;
    if (picker === null) return;
    const draft = this.#draft(picker);
    const {outOfOrder, rangeUnderflow, rangeOverflow} = dateRangeValidity(draft, this.state);
    if (draft.start === null || draft.end === null || outOfOrder || rangeUnderflow || rangeOverflow) return;
    if ([...this.renderRoot.querySelectorAll('vyp-ha-time-field')].some(control => !control.reportValidity())) return;
    this.#finish(dateRangeValue(draft), 'select');
  };
  #shift(value: DateRange | null, reason: 'previous' | 'next'): void {
    if (!this.#unavailable && value !== null && this.#bounds(value)) this.#request(value, reason);
  }

  protected updated(): void {
    this.#sync();
    if (this.#picker === null || !this.isConnected) return;
    const dialog = this.renderRoot.querySelector('dialog')!;
    if (!this.#modal.opened) {
      const surface = dialog.querySelector<HTMLElement>('.surface')!;
      this.#modal.show(this.#trigger!, dialog, surface);
      if (this.#modal.opened && dialog.dataset.mode === 'anchored') this.#surfaceResize.observe(surface);
      if (this.#modal.opened && dialog.dataset.mode === 'sheet' && surface.hasAttribute('data-toolbar')) {
        this.#sheetResize.observe(surface);
        this.#sheetResize.observe(surface.querySelector<HTMLElement>('.picker')!);
      }
    }
    this.#updateSheetFade();
    if (!this.#modal.opened || !this.#focusDay) return;
    this.#focusDay = false;
    dialog.querySelector<HTMLElement>('.day[tabindex="0"]')!.focus();
  }
  #updateSheetFade = (): void => {
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>('dialog[data-mode="sheet"]');
    const surface = dialog?.querySelector<HTMLElement>('.surface[data-toolbar]');
    if (!dialog || !surface) return;
    dialog.toggleAttribute('data-sheet-fade', surface.scrollTop + surface.clientHeight < surface.scrollHeight - 1);
  };
  #preset(preset: DateRangePreset) { this.#finish(preset.value, 'preset', preset.id); }
  #presetKey = (event: KeyboardEvent): void => {
    if (event.isComposing || ['Alt', 'Control', 'Meta', 'Shift'].some(modifier => event.getModifierState(modifier))) return;
    const buttons = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    const next: Record<string, number> = {
      ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: buttons.length - 1,
      PageDown: current + 10, PageUp: current - 10,
    };
    if (current < 0 || !Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    buttons[Math.max(0, Math.min(next[event.key], buttons.length - 1))].focus();
  };
  #time(endpoint: Endpoint, picker: RangePicker) {
    const {labels, locale, clock, appearance} = this.state;
    return html`<vyp-ha-time-field .state=${timeFieldState({label: endpoint === 'start' ? labels.startTime : labels.endTime,
      locale, clock, step: 'any', placeholderLabels: appearance === 'toolbar'})}
      .value=${picker.times[endpoint]} @ha-time-value-request=${(event: TimeFieldEvent) => {
        event.stopPropagation();
        if (event.defaultPrevented) return;
        picker.times[endpoint] = event.detail.value;
        this.requestUpdate();
      }}></vyp-ha-time-field>`;
  }
  #calendar(picker: RangePicker) {
    const {labels, min, max, locale, firstWeekday, presets, timePicker, clearable, appearance} = this.state;
    const draft = this.#draft(picker);
    const {incomplete, outOfOrder, rangeUnderflow, rangeOverflow} = dateRangeValidity(draft, this.state);
    const message = outOfOrder ? labels.order : rangeUnderflow || rangeOverflow ? labels.bounds : '';
    const completeRange = draft.start !== null && draft.end !== null;
    const canConfirm = completeRange && message === '';
    const current = dateRangeFormValue(this.value);
    const selected = (preset: DateRangePreset) => dateRangeFormValue(preset.value) === current;
    const toolbar = appearance === 'toolbar';
    const rows = presets.map(preset => ({preset, disabled: !this.#bounds(preset.value)}));
    const available = rows.filter(row => !row.disabled);
    const activePreset = available.find(row => row.preset.id === picker.activePreset) ?? available[0];
    const focusSurface = this.#focusToolbarSurface;
    return html`<dialog id="picker" part="dialog" data-mode=${picker.mode} aria-modal="true" aria-label=${labels.title}>
      <div class="surface" part="surface" ?data-presets=${presets.length > 0}
        ?data-toolbar=${toolbar} ?data-range-complete=${completeRange}
        ?autofocus=${focusSurface} tabindex=${focusSurface ? -1 : nothing} @scroll=${this.#updateSheetFade}>
        ${picker.mode === 'sheet' ? html`<div class="handle" aria-hidden="true"></div>` : nothing}
        <div class="picker" part="picker">
          ${presets.length === 0 ? nothing : html`<div class="presets" part="presets" role="group" aria-label=${labels.presets}>
            <div class="preset-list" @keydown=${toolbar ? this.#presetKey : nothing}>${repeat(rows, ({preset}) => preset.id, row => {
              const {preset, disabled} = row;
              return html`<button type="button" class="preset" aria-pressed=${toolbar ? nothing : String(selected(preset))} ?disabled=${disabled}
                tabindex=${toolbar ? (row === activePreset ? 0 : -1) : nothing}
                @focus=${toolbar ? () => {picker.activePreset = preset.id; this.requestUpdate();} : nothing}
                @click=${() => this.#preset(preset)}>${preset.label}</button>`;
            })}</div>
            <div class="preset-chips">${repeat(rows, ({preset}) => preset.id, ({preset, disabled}) => html`<vyp-ha-chip
              .state=${chipState({id: preset.id, label: preset.label, kind: 'filter', selected: toolbar ? false : selected(preset), disabled})}
              @ha-chip-request=${(event: Event) => {event.stopPropagation(); this.#preset(preset);}}></vyp-ha-chip>`)}</div>
          </div>`}
          <div class="range" part="calendar">
            ${renderCalendarMonth({host: this, locale, firstWeekday, labels, min, max, active: picker.active, today: picker.today,
              start: draft.start?.date ?? null, end: draft.end?.date ?? null, showOutside: true, pick: this.#pick,
              goToToday: () => this.#moveFocus(picker.today, true), moveFocus: this.#moveFocus})}
            ${timePicker ? html`<div class="times" part="times">${this.#time('start', picker)}${this.#time('end', picker)}</div>` : nothing}
            <p class=${message ? 'draft-error' : 'visually-hidden'} role="status">${message || (incomplete ? labels.partial : '')}</p>
          </div>
        </div>
        <footer part="actions">
          ${clearable && this.value !== null ? html`<button type="button" class="cancel" @click=${() => this.#finish(null, 'clear')}>${labels.clear}</button>` : nothing}
          <button type="button" class="cancel" @click=${this.#dismiss}>${labels.cancel}</button>
          <button type="button" class="confirm" ?disabled=${!canConfirm} @click=${this.#confirm}>${labels.confirm}</button>
        </footer>
      </div>
    </dialog>`;
  }
  #navigation(direction: -1 | 1) {
    const reason = direction < 0 ? 'previous' : 'next';
    const shifted = this.value === null ? null : shiftDateRange(this.value, direction);
    const available = shifted !== null && this.#bounds(shifted) ? shifted : null;
    return html`<button type="button" class="icon directional" aria-label=${direction < 0 ? this.state.labels.previousRange : this.state.labels.nextRange}
      ?disabled=${this.#unavailable || available === null} @click=${() => this.#shift(available, reason)}>${calendarIcon(reason)}</button>`;
  }
  protected render() {
    const state = this.state, picker = this.#picker;
    const message = (this.#showValidation || state.error) && !this.#unavailable ? dateRangeFieldValidity(this.value, state).message : '';
    const described = [state.description ? 'help' : '', message ? 'error' : ''].filter(Boolean).join(' ');
    const value = formatDateRange(this.value, state);
    const toolbar = state.appearance === 'toolbar';
    const caption = value || state.labels.empty;
    const icon = html`<span class="field-icon">${calendarIcon(toolbar ? 'rangeCalendar' : 'calendar')}</span>`;
    const disabled = this.disabled || this.#formDisabled;
    return html`<div class="field" part="field" ?data-disabled=${disabled} ?data-invalid=${message !== ''}>
      <div class="trigger-row" part="trigger-row" ?data-toolbar=${toolbar} ?data-navigation=${state.navigation}>
        ${toolbar && state.navigation ? this.#navigation(-1) : nothing}
        <button id="trigger" type="button" class=${toolbar ? 'toolbar-trigger' : 'control'} part="trigger" aria-haspopup="dialog" aria-expanded=${String(picker !== null)}
          aria-controls=${picker === null ? nothing : 'picker'} aria-describedby=${described || nothing} aria-invalid=${String(message !== '')}
          aria-label=${toolbar ? `${state.label}: ${caption}` : nothing}
          aria-disabled=${state.readOnly ? 'true' : nothing} ?disabled=${disabled} @click=${this.#open}>
          ${toolbar ? icon : nothing}
          <span>${toolbar ? nothing : html`<span class="range-label" part="label">${state.label + (state.required ? '*' : '')}</span>`}
            <span class="range-value" part="value" ?data-empty=${value === ''}>${caption}</span></span>
          ${toolbar ? nothing : icon}
        </button>
        ${!toolbar && state.navigation ? this.#navigation(-1) : nothing}
        ${state.navigation ? this.#navigation(1) : nothing}
      </div>
      <div class="hint" ?data-visible=${!!(state.description || state.required || message)}>
        ${state.description ? html`<div id="help" class="help" part="help">${state.description}</div>` : nothing}
        ${message ? html`<div id="error" class="error" part="error" aria-live="polite">${message}</div>` : nothing}
      </div>
    </div>${picker === null ? nothing : this.#calendar(picker)}`;
  }
}

markComponent(HaDateRangeField, 'vyp-ha-date-range-field');
export function registerDateRangeField(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaDateRangeField {
  return registerComponent(registry, 'vyp-ha-date-range-field', HaDateRangeField, 'registerDateRangeField requires a browser CustomElementRegistry',
    () => {registerTimeField(registry); registerChip(registry);});
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-date-range-field': HaDateRangeField;}
  interface HTMLElementEventMap {'ha-date-range-request': DateRangeEvent;}
}
