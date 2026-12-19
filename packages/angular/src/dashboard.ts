import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {headingIntent, tileIntent, type HeadingIntent, type HeadingState, type StateDisplayState, type TileIntent, type TileState} from '@vypdev/ha-ui/dashboard-contracts';
import type {HaHeading, HaStateDisplay, HaTile, HaTileFeatures, HeadingEvent, TileEvent, TileFeaturePosition} from '@vypdev/ha-ui/dashboard';

@Component({selector: 'vyp-ha-tile', standalone: true, template: '<ng-content />'})
export class Tile implements OnChanges, OnDestroy {
  @Input({required: true}) state!: TileState;
  @Output() readonly request = new EventEmitter<TileEvent>(false);
  @Output() readonly intent = new EventEmitter<TileIntent>(false);
  readonly #host = inject<ElementRef<HaTile>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-tile-request', (event: TileEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = tileIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop();}
}

@Component({selector: 'vyp-ha-tile-features', standalone: true, template: '<ng-content />'})
export class TileFeatures implements OnChanges {
  @Input() position: TileFeaturePosition = 'bottom';
  readonly #host = inject<ElementRef<HaTileFeatures>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'position', this.position);}
}

@Component({selector: 'vyp-ha-heading', standalone: true, template: '<ng-content />'})
export class Heading implements OnChanges, OnDestroy {
  @Input({required: true}) state!: HeadingState;
  @Output() readonly request = new EventEmitter<HeadingEvent>(false);
  @Output() readonly intent = new EventEmitter<HeadingIntent>(false);
  readonly #host = inject<ElementRef<HaHeading>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-heading-request', (event: HeadingEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = headingIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop();}
}

@Component({selector: 'vyp-ha-state-display', standalone: true, template: ''})
export class StateDisplay implements OnChanges {
  @Input({required: true}) state!: StateDisplayState;
  readonly #host = inject<ElementRef<HaStateDisplay>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
}
