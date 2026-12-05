import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {pickerIntent, type PickerIntent, type PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {HaPicker, PickerEvent} from '@vypdev/ha-ui/picker';
import {nativeHostAttributes} from './native-host-attributes.js';

export const Picker = defineComponent({
  name: 'HaUiPicker',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<PickerState>, required: true}},
  emits: {request: (_event: PickerEvent) => true, intent: (_detail: PickerIntent) => true},
  setup(props, {attrs, emit}) {
    const ref = shallowRef<HaPicker | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: PickerEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const intent = pickerIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', intent);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-picker-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-picker-request', handle));
    return () => h('vyp-ha-picker', {...nativeHostAttributes(attrs), ref});
  },
});
