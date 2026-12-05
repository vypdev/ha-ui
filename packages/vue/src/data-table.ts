import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {dataTableIntent, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';
import {searchFilterIntent, type SearchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
import {nativeHostAttributes} from './native-host-attributes.js';

export const DataTable = defineComponent({
  name: 'HaUiDataTable',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<DataTableState>, required: true}},
  emits: {request: (_event: DataTableEvent) => true, intent: (_detail: DataTableIntent) => true,
    searchRequest: (_event: SearchFilterEvent) => true, searchIntent: (_detail: SearchFilterIntent) => true},
  setup(props, {attrs, emit, slots}) {
    const ref = shallowRef<HaDataTable | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: DataTableEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const intent = dataTableIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', intent);
    };
    const handleSearch = (event: SearchFilterEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const detail = searchFilterIntent(event.detail);
      emit('searchRequest', event);
      if (!event.defaultPrevented) emit('searchIntent', detail);
    };
    onMounted(() => {
      apply();
      ref.value!.addEventListener('ha-data-table-request', handle);
      ref.value!.addEventListener('ha-search-filters-request', handleSearch);
    });
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => {
      ref.value!.removeEventListener('ha-data-table-request', handle);
      ref.value!.removeEventListener('ha-search-filters-request', handleSearch);
    });
    return () => h('vyp-ha-data-table', {...nativeHostAttributes(attrs), ref},
      [slots.searchAction ? h('div', {slot: 'search-action'}, slots.searchAction()) : null, ...(slots.default?.() ?? [])]);
  },
});
