import {vi} from 'vitest';
import {act,createElement as h,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Progress} from '../../packages/react/src/index.js';
import {progressAdapterCases} from './progress-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
progressAdapterCases(async(target,initial)=>{target.style.setProperty('--vyp-ha-motion-duration','0ms');const root=createRoot(target);let options=initial;const draw=()=>act(()=>root.render(h(StrictMode,null,options.visible?h(Progress,{state:options.state,lang:options.lang,style:{width:200}}):null)));await draw();return{update:async patch=>{options={...options,...patch};await draw();},unmount:async()=>{await act(()=>root.unmount());}};});
