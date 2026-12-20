import {nativeHostAttributes} from './native-host-attributes.js';
import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import type {NavigationState} from '@vypdev/ha-ui/contracts';
import type {HaTabs,NavigationSelectionEvent,TabsAppearance} from '@vypdev/ha-ui/tabs';

/** Vue owns props, slots and subscriptions; all visuals remain in the explicitly registered core. */
export const Tabs=defineComponent({
  name:'HaUiTabs', inheritAttrs:false,
  props:{state:{type:Object as PropType<NavigationState>,required:true},appearance:String as PropType<TabsAppearance>},
  emits:{selectionRequest:(_event:NavigationSelectionEvent)=>true},
  setup(props,{attrs,slots,emit}) {
    const element=shallowRef<HaTabs|null>(null);
    const handle=(event:NavigationSelectionEvent)=>{if(event.composedPath()[0]===element.value)emit('selectionRequest',event);};
    onMounted(()=>{
      element.value!.state=props.state;
      element.value!.addEventListener('ha-selection-request',handle);
    });
    watch(()=>props.state,state=>{element.value!.state=state;},{flush:'post'});
    onBeforeUnmount(()=>{element.value!.removeEventListener('ha-selection-request',handle);});
    return ()=>h('vyp-ha-tabs',{...nativeHostAttributes(attrs),ref:element,appearance:props.appearance},slots.default?.());
  },
});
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
