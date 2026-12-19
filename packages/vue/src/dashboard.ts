import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {nativeHostAttributes} from './native-host-attributes.js';
import {headingIntent, tileIntent, type HeadingIntent, type HeadingState, type StateDisplayState, type TileIntent, type TileState} from '@vypdev/ha-ui/dashboard-contracts';
import type {HaHeading, HaStateDisplay, HaTile, HeadingEvent, TileEvent, TileFeaturePosition} from '@vypdev/ha-ui/dashboard';

export const Tile = defineComponent({
  name: 'HaUiTile',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<TileState>, required: true}},
  emits: {request: (_event: TileEvent) => true, intent: (_detail: TileIntent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = shallowRef<HaTile | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: TileEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const detail = tileIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', detail);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-tile-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-tile-request', handle));
    return () => h('vyp-ha-tile', {...nativeHostAttributes(attrs), ref},
      [slots.inlineFeatures ? h('div', {slot: 'inline-features'}, slots.inlineFeatures()) : null, slots.default?.()]);
  },
});

export const TileFeatures = defineComponent({
  name: 'HaUiTileFeatures',
  inheritAttrs: false,
  props: {position: {type: String as PropType<TileFeaturePosition>, default: 'bottom'}},
  setup(props, {attrs, slots}) {
    return () => h('vyp-ha-tile-features', {...nativeHostAttributes(attrs), position: props.position}, slots.default?.());
  },
});

export const Heading = defineComponent({
  name: 'HaUiHeading',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<HeadingState>, required: true}},
  emits: {request: (_event: HeadingEvent) => true, intent: (_detail: HeadingIntent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = shallowRef<HaHeading | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: HeadingEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const detail = headingIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', detail);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-heading-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-heading-request', handle));
    return () => h('vyp-ha-heading', {...nativeHostAttributes(attrs), ref},
      slots.default?.());
  },
});

export const StateDisplay = defineComponent({
  name: 'HaUiStateDisplay',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<StateDisplayState>, required: true}},
  setup(props, {attrs}) {
    const ref = shallowRef<HaStateDisplay | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    onMounted(apply);
    watch(() => props.state, apply, {flush: 'post'});
    return () => h('vyp-ha-state-display', {...nativeHostAttributes(attrs), ref});
  },
});
