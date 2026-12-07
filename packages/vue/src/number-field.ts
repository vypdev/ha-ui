import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {numberFieldIntent, type NumberFieldState, type NumberFieldValue} from '@vypdev/ha-ui/number-field-contracts';
import type {HaNumberField, NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {nativeHostAttributes} from './native-host-attributes.js';

export const NumberField = defineComponent({
  name: 'HaUiNumberField',
  inheritAttrs: false,
  props: {
    state: {type: Object as PropType<NumberFieldState>, required: true},
    modelValue: {type: [Number, null] as PropType<NumberFieldValue>, required: true},
    defaultValue: {type: [Number, null] as PropType<NumberFieldValue>, default: null},
    name: {type: String, default: ''},
    disabled: {type: Boolean, default: false},
    form: String,
  },
  emits: {valueRequest: (_event: NumberFieldEvent) => true, 'update:modelValue': (_value: NumberFieldValue) => true},
  setup(props, {attrs, emit}) {
    const element = shallowRef<HaNumberField | null>(null);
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
    const handle = (event: NumberFieldEvent) => {
      if (event.composedPath()[0] !== element.value) return;
      const {value} = numberFieldIntent(event.detail);
      emit('valueRequest', event);
      if (!event.defaultPrevented) emit('update:modelValue', value);
    };
    onMounted(() => {
      apply();
      element.value!.addEventListener('ha-number-value-request', handle);
    });
    watch(() => [props.state, props.modelValue, props.defaultValue, props.name, props.disabled, props.form], apply, {flush: 'post'});
    onBeforeUnmount(() => element.value!.removeEventListener('ha-number-value-request', handle));
    return () => h('vyp-ha-number-field', {...nativeHostAttributes(attrs), ref: element});
  },
});
