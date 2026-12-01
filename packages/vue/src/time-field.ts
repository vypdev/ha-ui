import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {timeFieldIntent, type TimeFieldState, type TimeFieldValue} from '@vypdev/ha-ui/time-field-contracts';
import type {HaTimeField, TimeFieldEvent} from '@vypdev/ha-ui/time-field';
import {nativeHostAttributes} from './native-host-attributes.js';

export const TimeField = defineComponent({
  name: 'HaUiTimeField',
  inheritAttrs: false,
  props: {
    state: {type: Object as PropType<TimeFieldState>, required: true},
    modelValue: {type: [String, null] as PropType<TimeFieldValue>, required: true},
    defaultValue: {type: [String, null] as PropType<TimeFieldValue>, default: null},
    name: {type: String, default: ''},
    disabled: {type: Boolean, default: false},
    form: String,
  },
  emits: {valueRequest: (_event: TimeFieldEvent) => true, 'update:modelValue': (_value: TimeFieldValue) => true},
  setup(props, {attrs, emit}) {
    const element = shallowRef<HaTimeField | null>(null);
    const apply = () => {
      const host = element.value!;
      host.state = props.state;
      host.defaultValue = props.defaultValue;
      host.name = props.name;
      host.disabled = props.disabled;
      if (props.form === undefined) host.removeAttribute('form');
      else host.setAttribute('form', props.form);
      host.value = props.modelValue;
    };
    const handle = (event: TimeFieldEvent) => {
      if (event.composedPath()[0] !== element.value) return;
      const {value} = timeFieldIntent(event.detail);
      emit('valueRequest', event);
      if (!event.defaultPrevented) emit('update:modelValue', value);
    };
    onMounted(() => {
      apply();
      element.value!.addEventListener('ha-time-value-request', handle);
    });
    watch(() => [props.state, props.modelValue, props.defaultValue, props.name, props.disabled, props.form], apply, {flush: 'post'});
    onBeforeUnmount(() => element.value!.removeEventListener('ha-time-value-request', handle));
    return () => h('vyp-ha-time-field', {...nativeHostAttributes(attrs), ref: element});
  },
});
