import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {toastIntent, type ToastIntent, type ToastState} from '@vypdev/ha-ui/toast-contracts';
import type {HaToast, ToastRequestEvent} from '@vypdev/ha-ui/toast';

@Component({selector: 'vyp-ha-toast', standalone: true, template: ''})
export class Toast implements OnChanges, OnDestroy {
  @Input({required: true}) state!: ToastState;
  @Output() readonly request = new EventEmitter<ToastRequestEvent>(false);
  @Output() readonly intent = new EventEmitter<ToastIntent>(false);
  readonly #host = inject<ElementRef<HaToast>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-toast-request', (event: ToastRequestEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = toastIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop();}
}
