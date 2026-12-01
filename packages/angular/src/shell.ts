import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {shellIntent, type ShellIntent, type ShellState} from '@vypdev/ha-ui/shell-contracts';
import type {HaAppShell, ShellRequestEvent} from '@vypdev/ha-ui/shell';

@Component({selector: 'vyp-ha-app-shell', standalone: true, template: '<ng-content />'})
export class AppShell implements OnChanges, OnDestroy {
  @Input({required: true}) state!: ShellState;
  @Output() readonly request = new EventEmitter<ShellRequestEvent>(false);
  @Output() readonly intent = new EventEmitter<ShellIntent>(false);
  readonly #host = inject<ElementRef<HaAppShell>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-shell-request', (event: ShellRequestEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = shellIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop();}
}
