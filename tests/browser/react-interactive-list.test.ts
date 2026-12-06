import {vi} from 'vitest';
import {act,createElement,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {InteractiveRow,List} from '../../packages/react/src/index.js';
import type {InteractiveRowState,ListState} from '../../packages/core/src/interactive-row-contracts.js';
import {interactiveAdapterCases} from './interactive-list-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
interactiveAdapterCases(async(target,mode,initial)=>{
 const root=createRoot(target);let options=initial;
 const render=()=>act(()=>{const leading=options.icons?createElement('span',null,'+'):undefined,trailing=options.icons?createElement('span',null,'Meta'):undefined,secondary=options.secondary?createElement('button',{type:'button','data-secondary':'',onClick:options.onSecondary},'More actions'):undefined,props={state:options.state,onPressRequest:options.onPressRequest,onPress:options.onPress,id:'bound-interactive',className:'action',lang:'en',dir:'ltr'};root.render(createElement(StrictMode,null,mode==='row'?createElement(InteractiveRow,{...props,state:options.state as InteractiveRowState,leading,trailing,secondary}):createElement(List,{...props,state:options.state as ListState,leading:leading===undefined?undefined:{general:leading},trailing:trailing===undefined?undefined:{general:trailing},secondary:secondary===undefined?undefined:{general:secondary}})));});
 await render();return{host:target.querySelector(mode==='row'?'vyp-ha-interactive-row':'vyp-ha-list')!,update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};
});
