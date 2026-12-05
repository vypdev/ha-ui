import {vi} from 'vitest';
import {act,createElement,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {RadioGroup} from '../../packages/react/src/index.js';
import {radioGroupAdapterCases} from './radio-group-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
radioGroupAdapterCases(async(target,initial)=>{const root=createRoot(target);let options=initial;const render=()=>act(()=>root.render(createElement(StrictMode,null,createElement(RadioGroup,{...options,id:'bound-radio-group',className:'choice',dir:'ltr',lang:'en'}))));await render();return {host:target.querySelector('vyp-ha-radio-group')!,update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};});
