import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {dataTableIntent, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';
import {nativeHostAttributes} from './native-host-attributes.js';

export const DataTable = defineComponent({
  name: 'HaUiDataTable',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<DataTableState>, required: true}},
  emits: {request: (_event: DataTableEvent) => true, intent: (_detail: DataTableIntent) => true},
  setup(props, {attrs, emit}) {
    const ref = shallowRef<HaDataTable | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: DataTableEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const intent = dataTableIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', intent);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-data-table-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-data-table-request', handle));
    return () => h('vyp-ha-data-table', {...nativeHostAttributes(attrs), ref});
  },
});
