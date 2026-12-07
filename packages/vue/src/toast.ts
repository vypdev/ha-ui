import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {toastIntent, type ToastIntent, type ToastState} from '@vypdev/ha-ui/toast-contracts';
import type {HaToast, ToastRequestEvent} from '@vypdev/ha-ui/toast';
import {nativeHostAttributes} from './native-host-attributes.js';

export const Toast = defineComponent({
  name: 'HaUiToast',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<ToastState>, required: true}},
  emits: {request: (_event: ToastRequestEvent) => true, intent: (_detail: ToastIntent) => true},
  setup(props, {attrs, emit}) {
    const ref = shallowRef<HaToast | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: ToastRequestEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const intent = toastIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', intent);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-toast-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-toast-request', handle));
    return () => h('vyp-ha-toast', {...nativeHostAttributes(attrs), ref});
  },
});
