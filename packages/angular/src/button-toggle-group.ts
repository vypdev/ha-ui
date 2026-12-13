import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {buttonToggleGroupRequest, type ButtonToggleGroupRequest, type ButtonToggleGroupState, type ButtonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent, HaButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';

@Component({selector: 'vyp-ha-button-toggle-group', standalone: true, template: ''})
export class ButtonToggleGroup implements OnChanges, OnDestroy {
  @Input({required: true}) state!: ButtonToggleGroupState;
  @Input({required: true}) value!: ButtonToggleGroupValue;
  @Output() readonly valueRequest = new EventEmitter<ButtonToggleGroupEvent>(false);
  @Output() readonly valueChange = new EventEmitter<ButtonToggleGroupRequest['value']>(false);

  readonly #host = inject<ElementRef<HaButtonToggleGroup>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-button-toggle-request', (event: ButtonToggleGroupEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const request = buttonToggleGroupRequest(event.detail);
    this.valueRequest.emit(event);
    if (!event.defaultPrevented) this.valueChange.emit(request.value);
  });

  ngOnChanges(): void {
    this.#renderer.setProperty(this.#host, 'state', this.state);
    this.#renderer.setProperty(this.#host, 'value', this.value);
  }

  ngOnDestroy(): void {
    this.#stop();
  }
}
