import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {dateFieldIntent, type DateFieldState, type DateFieldValue} from '@vypdev/ha-ui/date-field-contracts';
import type {HaDateField, DateFieldEvent} from '@vypdev/ha-ui/date-field';
import {nativeHostAttributes} from './native-host-attributes.js';

export const DateField = defineComponent({
  name: 'HaUiDateField',
  inheritAttrs: false,
  props: {
    state: {type: Object as PropType<DateFieldState>, required: true},
    modelValue: {type: [String, null] as PropType<DateFieldValue>, required: true},
    defaultValue: {type: [String, null] as PropType<DateFieldValue>, default: null},
    name: {type: String, default: ''},
    disabled: {type: Boolean, default: false},
    form: String,
  },
  emits: {valueRequest: (_event: DateFieldEvent) => true, 'update:modelValue': (_value: DateFieldValue) => true},
  setup(props, {attrs, emit}) {
    const element = shallowRef<HaDateField | null>(null);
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
    const handle = (event: DateFieldEvent) => {
      if (event.composedPath()[0] !== element.value) return;
      const {value} = dateFieldIntent(event.detail);
      emit('valueRequest', event);
      if (!event.defaultPrevented) emit('update:modelValue', value);
    };
    onMounted(() => {
      apply();
      element.value!.addEventListener('ha-date-value-request', handle);
    });
    watch(() => [props.state, props.modelValue, props.defaultValue, props.name, props.disabled, props.form], apply, {flush: 'post'});
    onBeforeUnmount(() => element.value!.removeEventListener('ha-date-value-request', handle));
    return () => h('vyp-ha-date-field', {...nativeHostAttributes(attrs), ref: element});
  },
});
