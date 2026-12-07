import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {pickerIntent, type PickerIntent, type PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {AreaPickerAddEvent, HaPicker, PickerEvent} from '@vypdev/ha-ui/picker';
import {nativeHostAttributes} from './native-host-attributes.js';

export const Picker = defineComponent({
  name: 'HaUiPicker',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<PickerState>, required: true}},
  emits: {request: (_event: PickerEvent) => true, intent: (_detail: PickerIntent) => true, addAreaRequest: (_event: AreaPickerAddEvent) => true},
  setup(props, {attrs, emit}) {
    const ref = shallowRef<HaPicker | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: PickerEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const intent = pickerIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', intent);
    };
    const addArea = (event: AreaPickerAddEvent) => {
      if (event.composedPath()[0] === ref.value) emit('addAreaRequest', event);
    };
    onMounted(() => {
      apply();
      ref.value!.addEventListener('ha-picker-request', handle);
      ref.value!.addEventListener('ha-area-picker-add-request', addArea);
    });
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => {
      ref.value!.removeEventListener('ha-picker-request', handle);
      ref.value!.removeEventListener('ha-area-picker-add-request', addArea);
    });
    return () => h('vyp-ha-picker', {...nativeHostAttributes(attrs), ref});
  },
});
