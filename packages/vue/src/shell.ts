import {defineComponent, h, onMounted, onBeforeUnmount, shallowRef, watch, type PropType} from 'vue';
import {shellIntent, type ShellIntent, type ShellState} from '@vypdev/ha-ui/shell-contracts';
import type {HaAppShell, ShellRequestEvent} from '@vypdev/ha-ui/shell';
import {nativeHostAttributes} from './native-host-attributes.js';

export const AppShell = defineComponent({
  name: 'HaUiAppShell',
  inheritAttrs: false,
  props: {state: {type: Object as PropType<ShellState>, required: true}},
  emits: {request: (_event: ShellRequestEvent) => true, intent: (_detail: ShellIntent) => true},
  setup(props, {attrs, slots, emit}) {
    const ref = shallowRef<HaAppShell | null>(null);
    const apply = () => {ref.value!.state = props.state;};
    const handle = (event: ShellRequestEvent) => {
      if (event.composedPath()[0] !== ref.value) return;
      const detail = shellIntent(event.detail);
      emit('request', event);
      if (!event.defaultPrevented) emit('intent', detail);
    };
    onMounted(() => {apply(); ref.value!.addEventListener('ha-shell-request', handle);});
    watch(() => props.state, apply, {flush: 'post'});
    onBeforeUnmount(() => ref.value!.removeEventListener('ha-shell-request', handle));
    const slot = (name: 'sidebar' | 'sidebar-control' | 'sidebar-footer' | 'leading' | 'section-navigation' | 'actions' | 'floating-actions') => slots[name] ? h('div', {slot: name}, slots[name]()) : null;
    return () => h('vyp-ha-app-shell', {...nativeHostAttributes(attrs), ref},
      [slot('sidebar'), slot('sidebar-control'), slot('sidebar-footer'), slot('leading'), slot('section-navigation'), slot('actions'),
        slot('floating-actions'), slots.default?.()]);
  },
});
