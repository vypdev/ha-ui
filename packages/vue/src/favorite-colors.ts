import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {nativeHostAttributes} from './native-host-attributes.js';
import {favoriteColorIntent, type FavoriteColorIntent, type FavoriteColorsState} from '@vypdev/ha-ui/favorite-colors-contracts';
import type {FavoriteColorEvent, HaFavoriteColors} from '@vypdev/ha-ui/favorite-colors';

export const FavoriteColors = defineComponent({
  name: 'HaUiFavoriteColors',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<FavoriteColorsState>, required: true}},
  emits: {request: (_event: FavoriteColorEvent) => true, intent: (_detail: FavoriteColorIntent) => true},
  setup(props, {attrs, emit}) {
    const ref = shallowRef<HaFavoriteColors | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: FavoriteColorEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const detail = favoriteColorIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', detail);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-favorite-color-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-favorite-color-request', handle));
    return () => h('vyp-ha-favorite-colors', {...nativeHostAttributes(attrs), ref});
  },
});
