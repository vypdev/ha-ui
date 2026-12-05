import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, forwardRef, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {NG_VALIDATORS, NG_VALUE_ACCESSOR, type AbstractControl, type ControlValueAccessor, type ValidationErrors, type Validator} from '@angular/forms';
import {numberFieldIntent, numberFieldValidity, numberFieldValue, type NumberFieldState, type NumberFieldValue} from '@vypdev/ha-ui/number-field-contracts';
import type {HaNumberField, NumberFieldEvent} from '@vypdev/ha-ui/number-field';

@Component({
  selector: 'vyp-ha-number-field',
  standalone: true,
  template: '',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NumberField), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => NumberField), multi: true},
  ],
})
export class NumberField implements ControlValueAccessor, Validator, OnChanges, OnDestroy {
  @Input({required: true}) state!: NumberFieldState;
  @Input() value: NumberFieldValue = null;
  @Input() defaultValue: NumberFieldValue = null;
  @Input() name = '';
  @Input() disabled = false;
  @Input() form?: string;
  @Output() readonly valueRequest = new EventEmitter<NumberFieldEvent>(false);
  readonly #host = inject<ElementRef<HaNumberField>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  #modelValue: NumberFieldValue = null;
  #change?: (value: NumberFieldValue) => void;
  #touched?: () => void;
  #validationChanged?: () => void;
  readonly #stopValue = this.#renderer.listen(this.#host, 'ha-number-value-request', (event: NumberFieldEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const {value, reason} = numberFieldIntent(event.detail);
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
  readonly #stopTouch = this.#renderer.listen(this.#host, 'focusout', () => this.#touched?.());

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
    const value = numberFieldValue(raw ?? null);
    this.#modelValue = value;
    this.#renderer.setProperty(this.#host, 'value', value);
  }
  registerOnChange(fn: (value: NumberFieldValue) => void): void { this.#change = fn; }
  registerOnTouched(fn: () => void): void { this.#touched = fn; }
  setDisabledState(disabled: boolean): void { this.#renderer.setProperty(this.#host, 'disabled', disabled); }
  registerOnValidatorChange(fn: () => void): void { this.#validationChanged = fn; }
  validate(control: AbstractControl): ValidationErrors | null {
    const flags = numberFieldValidity(control.value ?? null, this.state);
    return !this.state.readOnly && Object.values(flags).some(Boolean) ? {haNumberField: flags} : null;
  }
  ngOnDestroy(): void {
    this.#stopValue();
    this.#stopTouch();
  }
}
