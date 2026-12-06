import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {pickerIntent, type PickerIntent, type PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {AreaPickerAddEvent, HaPicker, PickerEvent} from '@vypdev/ha-ui/picker';

@Component({selector: 'vyp-ha-picker', standalone: true, template: ''})
export class Picker implements OnChanges, OnDestroy {
  @Input({required: true}) state!: PickerState;
  @Output() readonly request = new EventEmitter<PickerEvent>(false);
  @Output() readonly intent = new EventEmitter<PickerIntent>(false);
  @Output() readonly addAreaRequest = new EventEmitter<AreaPickerAddEvent>(false);
  readonly #host = inject<ElementRef<HaPicker>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-picker-request', (event: PickerEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = pickerIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });
  readonly #stopAddArea = this.#renderer.listen(this.#host, 'ha-area-picker-add-request', (event: AreaPickerAddEvent) => {
    if (event.composedPath()[0] === this.#host) this.addAreaRequest.emit(event);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop(); this.#stopAddArea();}
}
