import DashboardConsumer from './fixtures/SvelteDashboard.svelte';
import {dashboardAdapterCases} from './dashboard-framework-fixture.js';
import {flushSync, mount, unmount} from 'svelte';
import Consumer from './fixtures/SvelteShell.svelte';
import {shellAdapterCases,toastAdapterCases,dataTableAdapterCases,searchFiltersAdapterCases,pickerAdapterCases} from './shell-framework-fixture.js';

shellAdapterCases(async (target, options) => {
  const instance = mount(Consumer, {target, props: {options}});
  flushSync();
  return {update: async patch => {flushSync(() => instance.update(patch));}, unmount: async () => {await unmount(instance);}};
});

toastAdapterCases(async (target,toastOptions)=>{
  const instance=mount(Consumer,{target,props:{toastOptions}});
  flushSync();
  return {update:async patch=>{flushSync(()=>instance.updateToast(patch));},unmount:async()=>{await unmount(instance);}};
});

dataTableAdapterCases(async (target,tableOptions)=>{
  const instance=mount(Consumer,{target,props:{tableOptions}});
  flushSync();
  return {update:async patch=>{flushSync(()=>instance.updateTable(patch));},unmount:async()=>{await unmount(instance);}};
});

searchFiltersAdapterCases(async (target, searchOptions) => {
  const instance = mount(Consumer, {target, props: {searchOptions}});
  flushSync();
  return {update: async patch => {flushSync(() => instance.updateSearch(patch));},
    unmount: async () => {await unmount(instance);}};
});

pickerAdapterCases(async (target, pickerOptions) => {
  const instance = mount(Consumer, {target, props: {pickerOptions}});
  flushSync();
  return {update: async patch => {flushSync(() => instance.updatePicker(patch));},
    unmount: async () => {await unmount(instance);}};
});

dashboardAdapterCases(async (target, options) => {
  const instance = mount(DashboardConsumer, {target, props: {options}});
  flushSync();
  return {update: async patch => {flushSync(() => instance.update(patch));},
    unmount: async () => {await unmount(instance);}};
});
