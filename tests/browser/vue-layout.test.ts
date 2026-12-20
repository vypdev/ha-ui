import {createApp,h,nextTick,shallowRef} from 'vue';
import {Grid,Row,Sections,SectionsView,MasonryView,SectionSizePicker,SectionCardEditor} from '../../packages/vue/src/index.js';
import {dashboard,dashboardView,layoutAdapterCases} from './layout-framework-fixture.js';

layoutAdapterCases(async(target,initial)=>{
 const options=shallowRef(initial);
 const row=()=>h(Row,{state:options.value.row},options.value.project?{leading:()=>h('span','Prep'),trailing:()=>h('button',{onClick:options.value.onReview},'Review row')}:{});
 const grid=()=>h(Grid,{state:options.value.grid},{default:()=>h('div',{role:'list'},[row()])});
 const section=()=>h(Sections,{state:options.value.dashboard??dashboard,onReorderRequest:options.value.onCardsReorder},{default:()=>h('div',{slot:'main'},[grid()])});
 const app=createApp({render:()=>[
  h(SectionsView,{state:options.value.view??dashboardView,onReorderRequest:options.value.onSectionsReorder,
   onTransferRequest:options.value.onTransfer,onCreateRequest:options.value.onCreate,onPanelChange:options.value.onPanelChange},
   {default:()=>[h('div',{slot:'group'},[section()]),options.value.sidebar && h('input',{slot:options.value.sidebar,'aria-label':'Sidebar test draft'}),options.value.otherSection && h('div',{slot:'other'},[h(Sections,{state:options.value.otherSection})])]}),
  options.value.sizePicker && h(SectionSizePicker, {state: options.value.sizePicker, onRequest: options.value.onSizeRequest}),
  options.value.editor && h(SectionCardEditor, {state: options.value.editor, open: options.value.editorOpen, onRequest: options.value.onEditorRequest},
   {configuration: () => h('p', 'Configure card fields'), preview: () => h('p', 'Tile preview')}),
  options.value.masonry && h(MasonryView, {state: options.value.masonry},
   {default: () => [h('div', {slot: 'one'}, 'Masonry card one'), h('div', {slot: 'two'}, 'Masonry card two')]}),
 ]});
 app.mount(target);
 return{update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});
