import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import type {NavigationState} from '@vypdev/ha-ui/contracts';
import type {HaTabs,NavigationSelectionEvent,TabsAppearance} from '@vypdev/ha-ui/tabs';

/** Angular owns the light DOM; the registered core host alone owns its visual Shadow DOM. */
@Component({selector:'vyp-ha-tabs',standalone:true,template:'<ng-content />',host:{'[attr.appearance]':'appearance'}})
export class Tabs implements OnChanges,OnDestroy {
  @Input({required:true}) state!:NavigationState;
  @Input() appearance?:TabsAppearance;
  @Output() readonly selectionRequest=new EventEmitter<NavigationSelectionEvent>(false);
  readonly #host=inject<ElementRef<HaTabs>>(ElementRef).nativeElement;
  readonly #renderer=inject(Renderer2);
  readonly #stop=this.#renderer.listen(this.#host,'ha-selection-request',(event:NavigationSelectionEvent)=>{if(event.composedPath()[0]===this.#host)this.selectionRequest.emit(event);});
  ngOnChanges():void {this.#renderer.setProperty(this.#host,'state',this.state);}
  ngOnDestroy():void {this.#stop();}
}
export {TextField} from './text-field.js';
export {DateField} from './date-field.js';
export {TimeField} from './time-field.js';
export {DateRangeField} from './date-range-field.js';
export {NumberField} from './number-field.js';
export {Slider} from './slider.js';
export {Toast} from './toast.js';
export {DataTable} from './data-table.js';
export {Button} from './button.js';
export {Select} from './select.js';
export {Checkbox} from './checkbox.js';
export {Dialog} from './dialog.js';
export {Card} from './card.js';
export {Grid,Row,Sections,SectionsView,MasonryView,SectionSizePicker,SectionCardEditor} from './layout.js';
export {Feedback} from './feedback.js';

export {TextArea} from './text-area.js';

export {Switch} from './switch.js';

export {IconButton} from './icon-button.js';

export {Radio} from './radio.js';
export {RadioGroup} from './radio-group.js';
export {ButtonToggleGroup} from './button-toggle-group.js';

export {InteractiveRow,List} from './interactive-list.js';
export {Tooltip} from './tooltip.js';

export {Menu} from './menu.js';
export {Expansion} from './expansion.js';

export {Chip, ChipSet} from './chip.js';

export {Badge} from './badge.js';

export {SettingsSection,FormRow,PageActions} from './settings.js';

export {Progress} from './progress.js';

export {AppShell} from './shell.js';
export {SearchFilters} from './search-filters.js';
export {Picker} from './picker.js';
export {Heading, StateDisplay, Tile, TileFeatures} from './dashboard.js';
export {FavoriteColors} from './favorite-colors.js';
