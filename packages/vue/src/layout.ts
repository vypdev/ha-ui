import type {SectionsState, SectionsViewState, SectionSizePickerState, SectionCardEditorState} from '@vypdev/ha-ui/sections-contracts';
import type {HaSections, HaSectionsView, SectionCardsReorderEvent, SectionsReorderEvent, SectionCardTransferEvent, SectionCreateEvent, SectionsViewPanelChangeEvent, HaSectionSizePicker,
  SectionSizeEvent, HaSectionCardEditor, SectionCardEditorEvent} from '@vypdev/ha-ui/sections';
import {defineComponent,h,onBeforeUnmount,onMounted,shallowRef,watch,type PropType,type ShallowRef} from 'vue';
import type {GridState,RowState} from '@vypdev/ha-ui/layout-contracts';
import type {HaGrid,HaRow} from '@vypdev/ha-ui/layout';
import type {MasonryViewState} from '@vypdev/ha-ui/masonry-contracts';
import type {HaMasonryView} from '@vypdev/ha-ui/masonry-view';
import {nativeHostAttributes} from './native-host-attributes.js';

function useHost<T extends HTMLElement&{state:S|undefined},S>(state:()=>S){
 const ref=shallowRef<T|null>(null);
 const apply=()=>{ref.value!.state=state();};onMounted(apply);
 watch(state,apply,{flush:'post'});
 return ref;
}
export const Row=defineComponent({
 name:'HaUiRow',inheritAttrs:false,props:{state:{type:Object as PropType<RowState>,required:true}},
 setup(props,{attrs,slots}){
  const ref=useHost<HaRow,RowState>(()=>props.state);
  const project=(name:'leading'|'trailing')=>slots[name]?h('div',{slot:name,'data-vyp-ha-row-projection':''},slots[name]()):null;
  return()=>h('vyp-ha-row',{...nativeHostAttributes(attrs),ref},[project('leading'),project('trailing')]);
 },
});
export const Grid=defineComponent({
 name:'HaUiGrid',inheritAttrs:false,props:{state:{type:Object as PropType<GridState>,required:true}},
 setup(props,{attrs,slots}){
  const ref=useHost<HaGrid,GridState>(()=>props.state);
  return()=>h('vyp-ha-grid',{...nativeHostAttributes(attrs),ref},slots.default?.());
 },
});

export const MasonryView = defineComponent({
  name: 'HaUiMasonryView', inheritAttrs: false,
  props: {state: {type: Object as PropType<MasonryViewState>, required: true}},
  setup(props, {attrs, slots}) {
    const ref = useHost<HaMasonryView, MasonryViewState>(() => props.state);
    return () => h('vyp-ha-masonry-view', {...nativeHostAttributes(attrs), ref}, slots.default?.());
  },
});

function useLayoutRequest<T extends HTMLElement, E extends keyof HTMLElementEventMap>(
  ref: ShallowRef<T | null>, name: E, request: (event: HTMLElementEventMap[E]) => void,
) {
  const handle = (event: HTMLElementEventMap[E]) => {
    if (event.composedPath()[0] === ref.value) request(event);
  };
  onMounted(() => ref.value!.addEventListener(name, handle));
  onBeforeUnmount(() => ref.value!.removeEventListener(name, handle));
}

export const Sections = defineComponent({
  name: 'HaUiSections',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<SectionsState>, required: true}},
  emits: {reorderRequest: (_event: SectionCardsReorderEvent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = useHost<HaSections, SectionsState>(() => props.state);
    useLayoutRequest(ref, 'ha-section-cards-reorder-request', event => emit('reorderRequest', event));
    return () => h('vyp-ha-sections', {...nativeHostAttributes(attrs), ref}, slots.default?.());
  },
});

export const SectionsView = defineComponent({
  name: 'HaUiSectionsView',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<SectionsViewState>, required: true}},
  emits: {reorderRequest: (_event: SectionsReorderEvent) => true, transferRequest: (_event: SectionCardTransferEvent) => true,
    createRequest: (_event: SectionCreateEvent) => true, panelChange: (_event: SectionsViewPanelChangeEvent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = useHost<HaSectionsView, SectionsViewState>(() => props.state);
    useLayoutRequest(ref, 'ha-sections-reorder-request', event => emit('reorderRequest', event));
    useLayoutRequest(ref, 'ha-section-card-transfer-request', event => emit('transferRequest', event));
    useLayoutRequest(ref, 'ha-section-create-request', event => emit('createRequest', event));
    useLayoutRequest(ref, 'ha-sections-view-panel-change', event => emit('panelChange', event));
    return () => h('vyp-ha-sections-view', {...nativeHostAttributes(attrs), ref}, slots.default?.());
  },
});

export const SectionSizePicker = defineComponent({
  name: 'HaUiSectionSizePicker',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<SectionSizePickerState>, required: true}},
  emits: {request: (_event: SectionSizeEvent) => true},
  setup(props, {attrs, emit}) {
    const ref = useHost<HaSectionSizePicker, SectionSizePickerState>(() => props.state);
    const handle = (event: SectionSizeEvent) => {
      if (event.composedPath()[0] === ref.value) emit('request', event);
    };
    onMounted(() => ref.value!.addEventListener('ha-section-size-request', handle));
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-section-size-request', handle));
    return () => h('vyp-ha-section-size-picker', {...nativeHostAttributes(attrs), ref});
  },
});

export const SectionCardEditor = defineComponent({
  name: 'HaUiSectionCardEditor',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<SectionCardEditorState>, required: true}, open: Boolean},
  emits: {request: (_event: SectionCardEditorEvent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = useHost<HaSectionCardEditor, SectionCardEditorState>(() => props.state);
    const applyOpen = () => {ref.value!.open = props.open;};
    const handle = (event: SectionCardEditorEvent) => {
      if (event.composedPath()[0] === ref.value) emit('request', event);
    };
    onMounted(() => {
      ref.value!.addEventListener('ha-section-card-editor-request', handle);
      applyOpen();
    });
    watch(() => props.open, applyOpen, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-section-card-editor-request', handle));
    return () => h('vyp-ha-section-card-editor', {...nativeHostAttributes(attrs), ref},
      ['configuration', 'visibility', 'preview', 'code', 'help'].map(slot => slots[slot] && h('div', {key: slot, slot}, slots[slot]())));
  },
});
