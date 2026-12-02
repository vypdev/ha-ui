import {createApp, h, nextTick, shallowRef} from 'vue';
import {AppShell, Toast, DataTable, SearchFilters, Picker} from '../../packages/vue/src/index.js';
import {shellAdapterCases,toastAdapterCases,dataTableAdapterCases,searchFiltersAdapterCases,pickerAdapterCases} from './shell-framework-fixture.js';

shellAdapterCases(async (target, initial) => {
  const options = shallowRef(initial);
  const app = createApp({render: () => h(AppShell, {
    state: options.value.state, onRequest: options.value.onRequest, onIntent: options.value.onIntent,
  }, {
    default: () => h('p', null, 'Settings content'),
    ...(options.value.project ? {
      leading: () => h('span', null, 'Before'), actions: () => h('button', null, 'Save'),
      sidebar: () => h('a', {href: '#overview'}, 'Overview'),
    } : {}),
  })});
  app.mount(target);
  return {update: async patch => {options.value = {...options.value, ...patch}; await nextTick();},
    unmount: async () => {app.unmount();}};
});

toastAdapterCases(async (target,initial)=>{
  const options=shallowRef(initial);
  const app=createApp({render:()=>h(Toast,options.value)});
  app.mount(target);
  return {update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});

dataTableAdapterCases(async (target,initial)=>{
  const options=shallowRef(initial);
  const app=createApp({render:()=>h(DataTable,options.value)});
  app.mount(target);
  return {update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});

searchFiltersAdapterCases(async (target, initial) => {
  const options = shallowRef(initial);
  const app = createApp({render: () => {
    const {project, ...props} = options.value;
    return h(SearchFilters, props, project ? {
      actions: () => h('button', null, 'More'), default: () => h('p', null, 'Projected device'),
    } : undefined);
  }});
  app.mount(target);
  return {update: async patch => {options.value = {...options.value, ...patch}; await nextTick();},
    unmount: async () => {app.unmount();}};
});

pickerAdapterCases(async (target, initial) => {
  const options = shallowRef(initial);
  const app = createApp({render: () => h(Picker, options.value)});
  app.mount(target);
  return {update: async patch => {options.value = {...options.value, ...patch}; await nextTick();},
    unmount: async () => {app.unmount();}};
});
