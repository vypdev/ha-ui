import type {SectionsState, SectionsViewState, SectionSizePickerState, SectionCardEditorState} from '@vypdev/ha-ui/sections-contracts';
import type {HaSections, HaSectionsView, SectionCardsReorderEvent, SectionsReorderEvent, SectionCardTransferEvent, SectionCreateEvent, SectionsViewPanelChangeEvent, HaSectionSizePicker,
  SectionSizeEvent, HaSectionCardEditor, SectionCardEditorEvent} from '@vypdev/ha-ui/sections';
import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import type {GridState,RowState} from '@vypdev/ha-ui/layout-contracts';
import type {HaGrid,HaRow} from '@vypdev/ha-ui/layout';
import type {MasonryViewState} from '@vypdev/ha-ui/masonry-contracts';
import type {HaMasonryView} from '@vypdev/ha-ui/masonry-view';
@Component({selector:'vyp-ha-row',standalone:true,template:'<ng-content />'})
export class Row implements OnChanges {
 @Input({required:true}) state!:RowState;
 readonly #host=inject<ElementRef<HaRow>>(ElementRef).nativeElement;
 readonly #renderer=inject(Renderer2);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
}
@Component({selector:'vyp-ha-grid',standalone:true,template:'<ng-content />'})
export class Grid implements OnChanges {
 @Input({required:true}) state!:GridState;
 readonly #host=inject<ElementRef<HaGrid>>(ElementRef).nativeElement;
 readonly #renderer=inject(Renderer2);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
}

@Component({selector: 'vyp-ha-masonry-view', standalone: true, template: '<ng-content />'})
export class MasonryView implements OnChanges {
  @Input({required: true}) state!: MasonryViewState;
  readonly #host = inject<ElementRef<HaMasonryView>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  ngOnChanges(): void {this.#renderer.setProperty(this.#host, 'state', this.state);}
}

@Component({selector: 'vyp-ha-sections', standalone: true, template: '<ng-content />'})
export class Sections implements OnChanges, OnDestroy {
  @Input({required: true}) state!: SectionsState;
  @Output() readonly reorderRequest = new EventEmitter<SectionCardsReorderEvent>(false);
  readonly #host = inject<ElementRef<HaSections>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-section-cards-reorder-request', (event: SectionCardsReorderEvent) => {
    if (event.composedPath()[0] === this.#host) this.reorderRequest.emit(event);
  });

  ngOnChanges(): void {
    this.#renderer.setProperty(this.#host, 'state', this.state);
  }
  ngOnDestroy(): void { this.#stop(); }
}

@Component({selector: 'vyp-ha-sections-view', standalone: true, template: '<ng-content />'})
export class SectionsView implements OnChanges, OnDestroy {
  @Input({required: true}) state!: SectionsViewState;
  @Output() readonly reorderRequest = new EventEmitter<SectionsReorderEvent>(false);
  @Output() readonly transferRequest = new EventEmitter<SectionCardTransferEvent>(false);
  @Output() readonly createRequest = new EventEmitter<SectionCreateEvent>(false);
  @Output() readonly panelChange = new EventEmitter<SectionsViewPanelChangeEvent>(false);
  readonly #host = inject<ElementRef<HaSectionsView>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-sections-reorder-request', (event: SectionsReorderEvent) => {
    if (event.composedPath()[0] === this.#host) this.reorderRequest.emit(event);
  });
  readonly #stopTransfer = this.#renderer.listen(this.#host, 'ha-section-card-transfer-request', (event: SectionCardTransferEvent) => {
    if (event.composedPath()[0] === this.#host) this.transferRequest.emit(event);
  });
  readonly #stopCreate = this.#renderer.listen(this.#host, 'ha-section-create-request', (event: SectionCreateEvent) => {
    if (event.composedPath()[0] === this.#host) this.createRequest.emit(event);
  });
  readonly #stopPanelChange = this.#renderer.listen(this.#host, 'ha-sections-view-panel-change', (event: SectionsViewPanelChangeEvent) => {
    if (event.composedPath()[0] === this.#host) this.panelChange.emit(event);
  });

  ngOnChanges(): void {
    this.#renderer.setProperty(this.#host, 'state', this.state);
  }
  ngOnDestroy(): void { this.#stop(); this.#stopTransfer(); this.#stopCreate(); this.#stopPanelChange(); }
}

@Component({selector: 'vyp-ha-section-size-picker', standalone: true, template: ''})
export class SectionSizePicker implements OnChanges, OnDestroy {
  @Input({required: true}) state!: SectionSizePickerState;
  @Output() readonly request = new EventEmitter<SectionSizeEvent>(false);
  readonly #host = inject<ElementRef<HaSectionSizePicker>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-section-size-request', (event: SectionSizeEvent) => {
    if (event.composedPath()[0] === this.#host) this.request.emit(event);
  });

  ngOnChanges(): void { this.#renderer.setProperty(this.#host, 'state', this.state); }
  ngOnDestroy(): void { this.#stop(); }
}

@Component({selector: 'vyp-ha-section-card-editor', standalone: true, template: '<ng-content />'})
export class SectionCardEditor implements OnChanges, OnDestroy {
  @Input({required: true}) state!: SectionCardEditorState;
  @Input() open = false;
  @Output() readonly request = new EventEmitter<SectionCardEditorEvent>(false);
  readonly #host = inject<ElementRef<HaSectionCardEditor>>(ElementRef).nativeElement;
  readonly #renderer = inject(Renderer2);
  readonly #stop = this.#renderer.listen(this.#host, 'ha-section-card-editor-request', (event: SectionCardEditorEvent) => {
    if (event.composedPath()[0] === this.#host) this.request.emit(event);
  });

  ngOnChanges(): void {
    this.#renderer.setProperty(this.#host, 'state', this.state);
    this.#renderer.setProperty(this.#host, 'open', this.open);
  }
  ngOnDestroy(): void { this.#stop(); }
}
