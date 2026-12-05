import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {dateRangeIntent, type DateRangeFieldState, type DateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import type {HaDateRangeField, DateRangeEvent} from '@vypdev/ha-ui/date-range-field';
import {nativeHostAttributes} from './native-host-attributes.js';

export const DateRangeField = defineComponent({
  name: 'HaUiDateRangeField',
  inheritAttrs: false,
  props: {
    state: {type: Object as PropType<DateRangeFieldState>, required: true},
    modelValue: {type: [Object, null] as PropType<DateRangeValue>, required: true},
    defaultValue: {type: [Object, null] as PropType<DateRangeValue>, default: null},
    name: {type: String, default: ''},
    disabled: {type: Boolean, default: false},
    form: String,
  },
  emits: {valueRequest: (_event: DateRangeEvent) => true, 'update:modelValue': (_value: DateRangeValue) => true},
  setup(props, {attrs, emit}) {
    const element = shallowRef<HaDateRangeField | null>(null);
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
    const handle = (event: DateRangeEvent) => {
      if (event.composedPath()[0] !== element.value) return;
      const {value} = dateRangeIntent(event.detail);
      emit('valueRequest', event);
      if (!event.defaultPrevented) emit('update:modelValue', value);
    };
    onMounted(() => {
      apply();
      element.value!.addEventListener('ha-date-range-request', handle);
    });
    watch(() => [props.state, props.modelValue, props.defaultValue, props.name, props.disabled, props.form], apply, {flush: 'post'});
    onBeforeUnmount(() => element.value!.removeEventListener('ha-date-range-request', handle));
    return () => h('vyp-ha-date-range-field', {...nativeHostAttributes(attrs), ref: element});
  },
});
