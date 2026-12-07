import {vi} from 'vitest';
import {act,createElement,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Radio} from '../../packages/react/src/index.js';
import {radioAdapterCases} from './radio-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
radioAdapterCases(async(target,initial)=>{const root=createRoot(target);let options=initial;const render=()=>act(()=>root.render(createElement(StrictMode,null,createElement(Radio,{...options,id:'bound-radio',className:'choice',dir:'ltr',lang:'en'}))));await render();return {host:target.querySelector('vyp-ha-radio')!,update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};});
