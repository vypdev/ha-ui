import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, forwardRef, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {NG_VALUE_ACCESSOR, type ControlValueAccessor} from '@angular/forms';
import {sliderIntent, sliderValue, type SliderState} from '@vypdev/ha-ui/slider-contracts';
import type {HaSlider, SliderEvent} from '@vypdev/ha-ui/slider';

@Component({
  selector: 'vyp-ha-slider',
  standalone: true,
  template: '',
  providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Slider), multi: true}],
})
export class Slider implements ControlValueAccessor, OnChanges, OnDestroy {
  @Input({required: true}) state!: SliderState;
  @Input() value?: number;
  @Input() defaultValue?: number;
  @Input() disabled = false;
  @Input() name = '';
  @Input() form?: string;
  @Output() readonly valueRequest = new EventEmitter<SliderEvent>(false);
  @Output() readonly valueCommit = new EventEmitter<number>(false);
  readonly #host = inject<ElementRef<HaSlider>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  #model: number | null = null;
  #change?: (value: number) => void;
  #touched?: () => void;
  readonly #stopValue = this.#renderer.listen(this.#host, 'ha-slider-request', (event: SliderEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const {value, reason} = sliderIntent(event.detail);
    this.valueRequest.emit(event);
    if (event.defaultPrevented || !this.#change) return;
    // Angular form directives write their reset value before the native reset callback.
    if (reason === 'reset') {
      this.writeValue(this.#model);
      return;
    }
    this.writeValue(value);
    this.#change(value);
  });
  readonly #stopCommit = this.#renderer.listen(this.#host, 'ha-slider-commit', (event: SliderEvent) => {
    if (event.composedPath()[0] === this.#host) this.valueCommit.emit(sliderIntent(event.detail).value);
  });
  readonly #stopTouch = this.#renderer.listen(this.#host, 'focusout', () => this.#touched?.());

  ngOnChanges(): void {
    for (const [key, value] of Object.entries({state: this.state, defaultValue: this.defaultValue ?? this.state.min, name: this.name})) {
      this.#renderer.setProperty(this.#host, key, value);
    }
    if (this.form === undefined) this.#renderer.removeAttribute(this.#host, 'form');
    else this.#renderer.setAttribute(this.#host, 'form', this.form);
    if (!this.#change) {
      this.setDisabledState(this.disabled);
      this.writeValue(this.value);
    } else if (this.#model === null) this.writeValue(null);
  }

  writeValue(raw: unknown): void {
    this.#model = raw == null ? null : sliderValue(raw);
    this.#renderer.setProperty(this.#host, 'value', this.#model ?? this.defaultValue ?? this.state.min);
  }
  registerOnChange(fn: (value: number) => void): void { this.#change = fn; }
  registerOnTouched(fn: () => void): void { this.#touched = fn; }
  setDisabledState(disabled: boolean): void { this.#renderer.setProperty(this.#host, 'disabled', disabled); }
  ngOnDestroy(): void {
    this.#stopValue();
    this.#stopCommit();
    this.#stopTouch();
  }
}
