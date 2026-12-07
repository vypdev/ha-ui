import {createApp,h,nextTick,shallowRef} from 'vue';
import {SettingsSection,FormRow,PageActions} from '../../packages/vue/src/index.js';
import {settingsAdapterCases} from './settings-framework-fixture.js';
settingsAdapterCases(async(target,initial)=>{
 const options=shallowRef(initial);const app=createApp({render:()=>h(SettingsSection,{state:options.value.section},{default:()=>[h(FormRow,{state:options.value.row},options.value.project?{prefix:()=>h('span','Prefix'),default:()=>h('input',{'aria-label':'App name'})}:{}),h(PageActions,{state:options.value.actions},options.value.project?{default:()=>h('button',{onClick:options.value.onSave},'Save')}:{})]})});app.mount(target);
 return{update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});
