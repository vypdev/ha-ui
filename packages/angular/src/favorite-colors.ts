import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {favoriteColorIntent, type FavoriteColorIntent, type FavoriteColorsState} from '@vypdev/ha-ui/favorite-colors-contracts';
import type {FavoriteColorEvent, HaFavoriteColors} from '@vypdev/ha-ui/favorite-colors';

@Component({selector: 'vyp-ha-favorite-colors', standalone: true, template: ''})
export class FavoriteColors implements OnChanges, OnDestroy {
  @Input({required: true}) state!: FavoriteColorsState;
  @Output() readonly request = new EventEmitter<FavoriteColorEvent>(false);
  @Output() readonly intent = new EventEmitter<FavoriteColorIntent>(false);
  readonly #host = inject<ElementRef<HaFavoriteColors>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-favorite-color-request', (event: FavoriteColorEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = favoriteColorIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop();}
}
