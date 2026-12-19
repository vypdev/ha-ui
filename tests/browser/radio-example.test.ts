import {afterEach,expect,test} from 'vitest';
import {renderExample,type Args} from '../../stories/radio.example.js';
import {registerRadioGroup} from '../../packages/core/src/components/radio-group.js';
import {registerButton} from '../../packages/core/src/components/button.js';
import type {HaRadio} from '../../packages/core/src/components/radio.js';
const defaults:Args={independent:true,illustrated:false,value:null,defaultValue:null,required:false,disabled:false,error:false,cancel:false,horizontal:false,longLabel:false,disableSelected:false,empty:false,rtl:false,submitted:null};
async function mount(patch:Partial<Args>={}){registerRadioGroup();registerButton();const view=renderExample({...defaults,...patch},{globals:{locale:'en',theme:'light',width:'wide',motion:'reduced'}});document.body.append(view);await settle(view);return view;}
async function settle(view:HTMLElement){await Promise.all([...view.querySelectorAll('vyp-ha-radio')].map(host=>host.updateComplete));}
const controls=(view:HTMLElement)=>[...view.querySelectorAll<HaRadio>('vyp-ha-radio')];
afterEach(()=>document.body.replaceChildren());
test('independent catalog reset accepts one common default instead of competing Boolean reset proposals',async()=>{
 const view=await mount({value:false,defaultValue:1});view.querySelector('form')!.reset();await settle(view);expect(controls(view).map(host=>host.checked)).toEqual([false,true,false]);expect([...new FormData(view.querySelector('form')!)]).toEqual([['notification','1']]);
});
test('negative restoration clears only its selected option and cannot erase a different accepted choice',async()=>{
 const view=await mount({value:1});controls(view)[1].formStateRestoreCallback('false','restore');await settle(view);expect(controls(view).every(host=>!host.checked)).toBe(true);controls(view)[2].click();await settle(view);controls(view)[1].formStateRestoreCallback('false','restore');await settle(view);expect(controls(view).map(host=>host.checked)).toEqual([false,false,true]);
});
test('independent cancellation preserves the visible and submitted model',async()=>{
 const view=await mount({cancel:true,value:1});controls(view)[0].click();await settle(view);expect(controls(view).map(host=>host.checked)).toEqual([false,true,false]);expect([...new FormData(view.querySelector('form')!)]).toEqual([['notification','1']]);
});
test('independent example carries explicit error and disabled-option presentation without accepting changes',async()=>{
 const view=await mount({error:true,disabled:true,disableSelected:true,value:'all'});expect(controls(view).every(host=>host.disabled)).toBe(true);expect(controls(view).every(host=>host.state.error==='Review the selected mode.')).toBe(true);expect([...new FormData(view.querySelector('form')!)]).toEqual([]);
});
