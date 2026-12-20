import {vi} from 'vitest';
import {act,createElement as h,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Grid,Row,Sections,SectionsView,MasonryView,SectionSizePicker,SectionCardEditor} from '../../packages/react/src/index.js';
import {dashboard,dashboardView,layoutAdapterCases} from './layout-framework-fixture.js';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
layoutAdapterCases(async(target,initial)=>{
 const root=createRoot(target);let options=initial;
 const draw=()=>act(()=>{
  const row=h(Row,{state:options.row,leading:options.project?h('span',null,'Prep'):undefined,
   trailing:options.project?h('button',{onClick:options.onReview},'Review row'):undefined});
  const grid=h(Grid,{state:options.grid},h('div',{role:'list'},row));
  const section=h(Sections,{state:options.dashboard??dashboard,onReorderRequest:options.onCardsReorder},h('div',{slot:'main'},grid));
  root.render(h(StrictMode,null,h(SectionsView,{state:options.view??dashboardView,onReorderRequest:options.onSectionsReorder,
   onTransferRequest:options.onTransfer,onCreateRequest:options.onCreate,onPanelChange:options.onPanelChange},
   h('div',{slot:'group'},section), options.sidebar && h('input',{slot:options.sidebar,'aria-label':'Sidebar test draft'}), options.otherSection && h('div',{slot:'other'},h(Sections,{state:options.otherSection}))),
   options.sizePicker && h(SectionSizePicker, {state: options.sizePicker, onRequest: options.onSizeRequest}),
   options.editor && h(SectionCardEditor, {state: options.editor, open: options.editorOpen ?? false, onRequest: options.onEditorRequest,
    configuration: h('p', null, 'Configure card fields'), preview: h('p', null, 'Tile preview')}),
   options.masonry && h(MasonryView, {state: options.masonry},
    h('div', {slot: 'one'}, 'Masonry card one'), h('div', {slot: 'two'}, 'Masonry card two'))));
 });
 await draw();
 return{update:async patch=>{options={...options,...patch};await draw();},unmount:async()=>{await act(()=>root.unmount());}};
});
