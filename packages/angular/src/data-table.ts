import {Component, ElementRef, EventEmitter, Input, Output, Renderer2, inject, type OnChanges, type OnDestroy} from '@angular/core';
import {dataTableIntent, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';
import {searchFilterIntent, type SearchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';

@Component({selector: 'vyp-ha-data-table', standalone: true, template: '<ng-content select="[slot=search-action]" />'})
export class DataTable implements OnChanges, OnDestroy {
  @Input({required: true}) state!: DataTableState;
  @Output() readonly request = new EventEmitter<DataTableEvent>(false);
  @Output() readonly intent = new EventEmitter<DataTableIntent>(false);
  @Output() readonly searchRequest = new EventEmitter<SearchFilterEvent>(false);
  @Output() readonly searchIntent = new EventEmitter<SearchFilterIntent>(false);
  readonly #host = inject<ElementRef<HaDataTable>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-data-table-request', (event: DataTableEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = dataTableIntent(event.detail);
    this.request.emit(event);
    if (!event.defaultPrevented) this.intent.emit(detail);
  });
  readonly #stopSearch = this.#renderer.listen(this.#host, 'ha-search-filters-request', (event: SearchFilterEvent) => {
    if (event.composedPath()[0] !== this.#host) return;
    const detail = searchFilterIntent(event.detail);
    this.searchRequest.emit(event);
    if (!event.defaultPrevented) this.searchIntent.emit(detail);
  });

  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
  ngOnDestroy(): void {this.#stop(); this.#stopSearch();}
}
