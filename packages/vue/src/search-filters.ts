import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {searchFilterIntent, type SearchFilterIntent, type SearchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import type {HaSearchFilters, SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
import {nativeHostAttributes} from './native-host-attributes.js';

export const SearchFilters = defineComponent({
  name: 'HaUiSearchFilters',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<SearchFiltersState>, required: true}},
  emits: {request: (_event: SearchFilterEvent) => true, intent: (_detail: SearchFilterIntent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = shallowRef<HaSearchFilters | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: SearchFilterEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const detail = searchFilterIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', detail);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-search-filters-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-search-filters-request', handle));
    return () => h('vyp-ha-search-filters', {...nativeHostAttributes(attrs), ref},
      [slots.actions ? h('div', {slot: 'actions'}, slots.actions()) : null, slots.default?.()]);
  },
});
