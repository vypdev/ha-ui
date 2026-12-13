import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {buttonToggleGroupRequest, type ButtonToggleGroupRequest, type ButtonToggleGroupState, type ButtonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent, HaButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
import {nativeHostAttributes} from './native-host-attributes.js';

export const ButtonToggleGroup = defineComponent({
  name: 'HaUiButtonToggleGroup',
  inheritAttrs: false,
  props: {
    state: {type: Object as PropType<ButtonToggleGroupState>, required: true},
    modelValue: {type: [String, Number, Boolean, null] as PropType<ButtonToggleGroupValue>, required: true},
  },
  emits: {
    valueRequest: (_event: ButtonToggleGroupEvent) => true,
    'update:modelValue': (_value: ButtonToggleGroupRequest['value']) => true,
  },
  setup(props, {attrs, emit}) {
    const element = shallowRef<HaButtonToggleGroup | null>(null);
    const apply = () => {
      const host = element.value!;
      host.state = props.state;
      host.value = props.modelValue;
    };
    const handle = (event: ButtonToggleGroupEvent) => {
      if (event.composedPath()[0] !== element.value) return;
      const request = buttonToggleGroupRequest(event.detail);
      emit('valueRequest', event);
      if (!event.defaultPrevented) emit('update:modelValue', request.value);
    };
    onMounted(() => {
      apply();
      element.value!.addEventListener('ha-button-toggle-request', handle);
    });
    watch(() => [props.state, props.modelValue], apply, {flush: 'post'});
    onBeforeUnmount(() => element.value!.removeEventListener('ha-button-toggle-request', handle));
    return () => h('vyp-ha-button-toggle-group', {...nativeHostAttributes(attrs), ref: element});
  },
});
