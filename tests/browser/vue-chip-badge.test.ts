import {createApp, h, nextTick, shallowRef} from 'vue';
import {Chip, ChipSet, Badge} from '../../packages/vue/src/index.js';
import {chipBadgeAdapterCases, type ChipBadgeMount} from './chip-badge-framework-fixture.js';
chipBadgeAdapterCases(async (target, initial) => {
  const options = shallowRef(initial), app = createApp({render: () => {const value = options.value, attrs = {id: 'bound-compact', class: 'compact', lang: 'en', dir: 'ltr'};
    return value.kind === 'chip' ? h(ChipSet, {'aria-label':'Bound chips'}, {default:()=>h(Chip, {...attrs, state: value.chip, onRequest: value.onRequest, onIntent: value.onIntent})}) : h(Badge, {...attrs, state: value.badge, onPressRequest: value.onRequest, onPress: value.onIntent});}}); app.mount(target);
  return {host: target.querySelector<ChipBadgeMount['host']>('vyp-ha-' + initial.kind)!, update: async patch => {options.value = {...options.value, ...patch}; await nextTick();}, unmount: async () => {app.unmount();}};
});
