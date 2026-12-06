import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType} from 'vue';
import {sliderIntent, type SliderState} from '@vypdev/ha-ui/slider-contracts';
import type {HaSlider, SliderEvent} from '@vypdev/ha-ui/slider';
import {nativeHostAttributes} from './native-host-attributes.js';

export const Slider = defineComponent({
  name: 'HaUiSlider',
  inheritAttrs: false,
  props: {
    state: {type: Object as PropType<SliderState>, required: true},
    modelValue: {type: Number, required: true},
    defaultValue: Number,
    disabled: {type: Boolean, default: false},
    name: {type: String, default: ''},
    form: String,
  },
  emits: {valueRequest: (_event: SliderEvent) => true, 'update:modelValue': (_value: number) => true, valueCommit: (_value: number) => true},
  setup(props, {attrs, emit}) {
    const element = shallowRef<HaSlider | null>(null);
    const apply = () => {
      const host = element.value!;
      host.state = props.state;
      host.defaultValue = props.defaultValue ?? props.state.min;
      host.disabled = props.disabled;
      host.name = props.name;
      if (props.form === undefined) host.removeAttribute('form');
      else host.setAttribute('form', props.form);
      host.value = props.modelValue;
    };
    const request = (event: SliderEvent) => {
      if (event.composedPath()[0] !== element.value) return;
      const {value} = sliderIntent(event.detail);
      emit('valueRequest', event);
      if (!event.defaultPrevented) emit('update:modelValue', value);
    };
    const commit = (event: SliderEvent) => {
      if (event.composedPath()[0] === element.value) emit('valueCommit', sliderIntent(event.detail).value);
    };
    onMounted(() => {
      apply();
      element.value!.addEventListener('ha-slider-request', request);
      element.value!.addEventListener('ha-slider-commit', commit);
    });
    watch(() => [props.state, props.modelValue, props.defaultValue, props.disabled, props.name, props.form], apply, {flush: 'post'});
    onBeforeUnmount(() => {
      element.value!.removeEventListener('ha-slider-request', request);
      element.value!.removeEventListener('ha-slider-commit', commit);
    });
    return () => h('vyp-ha-slider', {...nativeHostAttributes(attrs), ref: element});
  },
});
