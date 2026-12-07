import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, forwardRef, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {NG_VALIDATORS, NG_VALUE_ACCESSOR, type AbstractControl, type ControlValueAccessor, type ValidationErrors, type Validator} from '@angular/forms';
import {dateRangeIntent, dateRangeFieldValidity, dateRangeValue, type DateRangeFieldState, type DateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import type {HaDateRangeField, DateRangeEvent} from '@vypdev/ha-ui/date-range-field';

@Component({
  selector: 'vyp-ha-date-range-field',
  standalone: true,
  template: '',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateRangeField), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => DateRangeField), multi: true},
  ],
})
export class DateRangeField implements ControlValueAccessor, Validator, OnChanges, OnDestroy {
  @Input({required: true}) state!: DateRangeFieldState;
  @Input() value: DateRangeValue = null;
  @Input() defaultValue: DateRangeValue = null;
  @Input() name = '';
  @Input() disabled = false;
  @Input() form?: string;
  @Output() readonly valueRequest = new EventEmitter<DateRangeEvent>(false);
  readonly #host = inject<ElementRef<HaDateRangeField>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  #modelValue: DateRangeValue = null;
  #change?: (value: DateRangeValue) => void;
  #touched?: () => void;
  #validationChanged?: () => void;
  readonly #stopValue = this.#renderer.listen(this.#host, 'ha-date-range-request', (event: DateRangeEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const {value, reason} = dateRangeIntent(event.detail);
    this.valueRequest.emit(event);
    if (event.defaultPrevented || this.#change === undefined) return;
    // Angular form directives write their reset value before the native reset callback.
    if (reason === 'reset') {
      this.writeValue(this.#modelValue);
      return;
    }
    this.writeValue(value);
    this.#change(value);
  });
  readonly #stopTouch = this.#renderer.listen(this.#host, 'focusout', (event: FocusEvent) => {
    if (event.relatedTarget !== this.#host) this.#touched?.();
  });

  ngOnChanges(): void {
    for (const [key, value] of Object.entries({state: this.state, defaultValue: this.defaultValue, name: this.name})) {
      this.#renderer.setProperty(this.#host, key, value);
    }
    if (this.form === undefined) this.#renderer.removeAttribute(this.#host, 'form');
    else this.#renderer.setAttribute(this.#host, 'form', this.form);
    if (this.#change === undefined) {
      this.setDisabledState(this.disabled);
      this.writeValue(this.value);
    }
    this.#validationChanged?.();
  }

  writeValue(raw: unknown): void {
    const value = dateRangeValue(raw ?? null);
    this.#modelValue = value;
    this.#renderer.setProperty(this.#host, 'value', value);
  }
  registerOnChange(fn: (value: DateRangeValue) => void): void { this.#change = fn; }
  registerOnTouched(fn: () => void): void { this.#touched = fn; }
  setDisabledState(disabled: boolean): void { this.#renderer.setProperty(this.#host, 'disabled', disabled); }
  registerOnValidatorChange(fn: () => void): void { this.#validationChanged = fn; }
  validate(control: AbstractControl): ValidationErrors | null {
    const {flags, message} = dateRangeFieldValidity(dateRangeValue(control.value ?? null), this.state);
    return !this.state.readOnly && message !== '' ? {haDateRangeField: flags} : null;
  }
  ngOnDestroy(): void {
    this.#stopValue();
    this.#stopTouch();
  }
}
