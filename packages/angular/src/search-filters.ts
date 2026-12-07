import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {searchFilterIntent, type SearchFilterIntent, type SearchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import type {HaSearchFilters, SearchFilterEvent} from '@vypdev/ha-ui/search-filters';

@Component({selector: 'vyp-ha-search-filters', standalone: true, template: '<ng-content />'})
export class SearchFilters implements OnChanges, OnDestroy {
  @Input({required: true}) state!: SearchFiltersState;
  @Output() readonly request = new EventEmitter<SearchFilterEvent>(false);
  @Output() readonly intent = new EventEmitter<SearchFilterIntent>(false);
  readonly #host = inject<ElementRef<HaSearchFilters>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-search-filters-request', (event: SearchFilterEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = searchFilterIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop();}
}
