import {vi} from 'vitest';
import {act,createElement,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {IconButton} from '../../packages/react/src/index.js';
import {iconButtonAdapterCases} from './icon-button-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
iconButtonAdapterCases(async(target,initial)=>{
  const root=createRoot(target);let options=initial;
  const render=()=>act(()=>root.render(createElement(StrictMode,null,createElement(IconButton,{...options,id:'bound-icon-button',className:'action',lang:'en',dir:'ltr',icon:options.icons?createElement('span',null,'+'):undefined}))));
  await render();return {host:target.querySelector('vyp-ha-icon-button')!,update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};
});
