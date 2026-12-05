import {vi} from 'vitest';
import {act,createElement,StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Tooltip,Button} from '../../packages/react/src/index.js';
import {buttonState} from '../../packages/core/src/button-contracts.js';
import {tooltipAdapterCases} from './tooltip-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
tooltipAdapterCases(async(target,initial)=>{
 const root=createRoot(target);let options=initial;
 const render=()=>act(()=>root.render(createElement(StrictMode,null,createElement(Tooltip,{...options,id:'bound-tooltip',className:'help',lang:'en',dir:'ltr'},options.trigger?options.customTrigger?createElement(Button,{state:buttonState({label:'More information'})}):createElement('button',{type:'button'},'More information'):null))));
 await render();return{host:target.querySelector('vyp-ha-tooltip')!,update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};
});
