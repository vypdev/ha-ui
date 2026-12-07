import {vi} from 'vitest';
import {act,createElement,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Menu,Expansion} from '../../packages/react/src/index.js';
import {transientAdapterCases,type TransientMount} from './transient-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
transientAdapterCases(async(target,initial)=>{
 const root=createRoot(target);let options=initial;
 const render=()=>act(()=>root.render(createElement(StrictMode,null,options.kind==='menu'?createElement(Menu,{state:options.menu,onOpenRequest:options.onOpenRequest,onOpenChange:options.onOpenChange,onSelectRequest:options.onSelectRequest,onSelect:options.onSelect,id:'bound-transient',className:'transient',lang:'en',dir:'ltr'}):createElement(Expansion,{state:options.expansion,onExpandedRequest:options.onExpandedRequest,onExpandedChange:options.onExpandedChange,id:'bound-transient',className:'transient',lang:'en',dir:'ltr',leading:options.project?createElement('span',null,'Icon'):undefined,actions:options.project?createElement('button',{'data-action':'',type:'button'},'Secondary action'):undefined},createElement('input',{'aria-label':'Draft',defaultValue:'Initial'})))));
 await render();return{host:target.querySelector<TransientMount['host']>('vyp-ha-'+options.kind)!,update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};
});
