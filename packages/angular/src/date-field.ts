import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, forwardRef, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {NG_VALIDATORS, NG_VALUE_ACCESSOR, type AbstractControl, type ControlValueAccessor, type ValidationErrors, type Validator} from '@angular/forms';
import {dateFieldIntent, dateFieldValidity, dateFieldValue, type DateFieldState, type DateFieldValue} from '@vypdev/ha-ui/date-field-contracts';
import type {HaDateField, DateFieldEvent} from '@vypdev/ha-ui/date-field';

@Component({
  selector: 'vyp-ha-date-field',
  standalone: true,
  template: '',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateField), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => DateField), multi: true},
  ],
})
export class DateField implements ControlValueAccessor, Validator, OnChanges, OnDestroy {
  @Input({required: true}) state!: DateFieldState;
  @Input() value: DateFieldValue = null;
  @Input() defaultValue: DateFieldValue = null;
  @Input() name = '';
  @Input() disabled = false;
  @Input() form?: string;
  @Output() readonly valueRequest = new EventEmitter<DateFieldEvent>(false);
  readonly #host = inject<ElementRef<HaDateField>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  #modelValue: DateFieldValue = null;
  #change?: (value: DateFieldValue) => void;
  #touched?: () => void;
  #validationChanged?: () => void;
  readonly #stopValue = this.#renderer.listen(this.#host, 'ha-date-value-request', (event: DateFieldEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const {value, reason} = dateFieldIntent(event.detail);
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
    const value = dateFieldValue(raw ?? null);
    this.#modelValue = value;
    this.#renderer.setProperty(this.#host, 'value', value);
  }
  registerOnChange(fn: (value: DateFieldValue) => void): void { this.#change = fn; }
  registerOnTouched(fn: () => void): void { this.#touched = fn; }
  setDisabledState(disabled: boolean): void { this.#renderer.setProperty(this.#host, 'disabled', disabled); }
  registerOnValidatorChange(fn: () => void): void { this.#validationChanged = fn; }
  validate(control: AbstractControl): ValidationErrors | null {
    const {flags, message} = dateFieldValidity(dateFieldValue(control.value ?? null), this.state);
    return !this.state.readOnly && message !== '' ? {haDateField: flags} : null;
  }
  ngOnDestroy(): void {
    this.#stopValue();
    this.#stopTouch();
  }
}
