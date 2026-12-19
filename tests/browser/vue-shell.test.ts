import {dashboardAdapterCases} from './dashboard-framework-fixture.js';
import {createApp, h, nextTick, shallowRef} from 'vue';
import {AppShell, Toast, DataTable, SearchFilters, Picker, Heading, StateDisplay, Tile, TileFeatures} from '../../packages/vue/src/index.js';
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
      'sidebar-control': () => h('button', null, 'Toggle density'), 'sidebar-footer': () => h('a', {href: '#docs'}, 'Help'),
      'section-navigation': () => h('a', {href: '#registry'}, 'Registry'),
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
  const app = createApp({render: () => {
    const {projectSearchAction, ...props} = options.value;
    return h(DataTable, props, projectSearchAction ? {searchAction: () => h('button', null, 'More')} : undefined);
  }});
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

dashboardAdapterCases(async (target, initial) => {
  const options = shallowRef(initial);
  const app = createApp({render: () => {
    const {tile, heading, display, project, onTileRequest, onTileIntent, onHeadingRequest, onHeadingIntent} = options.value;
    return h('div', null, [
      h(Heading, {state: heading, onRequest: onHeadingRequest, onIntent: onHeadingIntent}, project ? {default: () => h('span', null, 'Projected badge')} : undefined),
      h(Tile, {state: tile, onRequest: onTileRequest, onIntent: onTileIntent}, project ? {
        default: () => h(TileFeatures, {position: 'inline'}, {default: () => [
          h('p', null, 'Feature settings'), h('p', null, 'Extra settings')]}),
        inlineFeatures: () => h('span', null, 'Inline adjustment'),
      } : undefined),
      h(StateDisplay, {state: display}),
    ]);
  }});
  app.mount(target);
  return {update: async patch => {options.value = {...options.value, ...patch}; await nextTick();},
    unmount: async () => {app.unmount();}};
});
