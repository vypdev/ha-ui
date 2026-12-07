import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, forwardRef, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {NG_VALIDATORS, NG_VALUE_ACCESSOR, type AbstractControl, type ControlValueAccessor, type ValidationErrors, type Validator} from '@angular/forms';
import {timeFieldIntent, timeFieldValidity, timeFieldValue, type TimeFieldState, type TimeFieldValue} from '@vypdev/ha-ui/time-field-contracts';
import type {HaTimeField, TimeFieldEvent} from '@vypdev/ha-ui/time-field';

@Component({
  selector: 'vyp-ha-time-field',
  standalone: true,
  template: '',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TimeField), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => TimeField), multi: true},
  ],
})
export class TimeField implements ControlValueAccessor, Validator, OnChanges, OnDestroy {
  @Input({required: true}) state!: TimeFieldState;
  @Input() value: TimeFieldValue = null;
  @Input() defaultValue: TimeFieldValue = null;
  @Input() name = '';
  @Input() disabled = false;
  @Input() form?: string;
  @Output() readonly valueRequest = new EventEmitter<TimeFieldEvent>(false);
  readonly #host = inject<ElementRef<HaTimeField>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  #modelValue: TimeFieldValue = null;
  #change?: (value: TimeFieldValue) => void;
  #touched?: () => void;
  #validationChanged?: () => void;
  readonly #stopValue = this.#renderer.listen(this.#host, 'ha-time-value-request', (event: TimeFieldEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const {value, reason} = timeFieldIntent(event.detail);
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
  readonly #stopValidation = this.#renderer.listen(this.#host, 'ha-time-validity-change', (event: Event) => {
    if (event.composedPath()[0] === this.#host) this.#validationChanged?.();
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
    const value = timeFieldValue(raw ?? null);
    this.#modelValue = value;
    this.#renderer.setProperty(this.#host, 'value', value);
  }
  registerOnChange(fn: (value: TimeFieldValue) => void): void { this.#change = fn; }
  registerOnTouched(fn: () => void): void { this.#touched = fn; }
  setDisabledState(disabled: boolean): void { this.#renderer.setProperty(this.#host, 'disabled', disabled); }
  registerOnValidatorChange(fn: () => void): void { this.#validationChanged = fn; }
  validate(control: AbstractControl): ValidationErrors | null {
    const value = timeFieldValue(control.value ?? null);
    const validity = this.#host.value === value ? this.#host.validity : undefined;
    const flags = validity === undefined ? timeFieldValidity(value, this.state).flags : {
      valueMissing: validity.valueMissing, rangeUnderflow: validity.rangeUnderflow, rangeOverflow: validity.rangeOverflow,
      stepMismatch: validity.stepMismatch, customError: validity.customError,
      ...(validity.badInput ? {badInput: true} : {}),
    };
    return !this.state.readOnly && Object.values(flags).some(Boolean) ? {haTimeField: flags} : null;
  }
  ngOnDestroy(): void {
    this.#stopValue();
    this.#stopTouch();
    this.#stopValidation();
  }
}
