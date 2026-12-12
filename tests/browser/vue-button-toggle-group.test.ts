import {createApp, h, nextTick, shallowRef} from 'vue';
import {ButtonToggleGroup} from '../../packages/vue/src/index.js';
import {buttonToggleGroupAdapterCases} from './button-toggle-group-framework-fixture.js';

buttonToggleGroupAdapterCases(async (target, initial) => {
  const options = shallowRef(initial);
  const app = createApp({
    render: () => {
      const {state, value, onValueRequest, onValueChange} = options.value;
      return h(ButtonToggleGroup, {state, modelValue: value, onValueRequest, 'onUpdate:modelValue': onValueChange,
        id: 'bound-toggle-group', class: 'choice', dir: 'rtl', lang: 'ar'});
    },
  });
  app.mount(target);
  return {
    host: target.querySelector('vyp-ha-button-toggle-group')!,
    update: async patch => { options.value = {...options.value, ...patch}; await nextTick(); },
    unmount: async () => { app.unmount(); },
  };
});
