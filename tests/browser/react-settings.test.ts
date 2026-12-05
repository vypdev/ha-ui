import {vi} from 'vitest';
import {act,createElement as h,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {SettingsSection,FormRow,PageActions} from '../../packages/react/src/index.js';
import {settingsAdapterCases} from './settings-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
settingsAdapterCases(async(target,initial)=>{
 const root=createRoot(target);let options=initial;
 const draw=()=>act(()=>root.render(h(StrictMode,null,h(SettingsSection,{state:options.section},h(FormRow,{state:options.row,prefix:options.project?h('span',null,'Prefix'):undefined},options.project?h('input',{'aria-label':'App name'}):undefined),h(PageActions,{state:options.actions},options.project?h('button',{onClick:options.onSave},'Save'):undefined)))));
 await draw();return{update:async patch=>{options={...options,...patch};await draw();},unmount:async()=>{await act(()=>root.unmount());}};
});
