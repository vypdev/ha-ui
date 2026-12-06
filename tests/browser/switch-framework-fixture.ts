import {afterEach,expect,test,vi} from 'vitest';
import {switchState,type SwitchState} from '../../packages/core/src/switch-contracts.js';
import {registerSwitch,type HaSwitch,type SwitchChangeEvent} from '../../packages/core/src/components/switch.js';
export interface SwitchOptions {state:SwitchState;checked:boolean;defaultChecked?:boolean;value?:string;name?:string;disabled?:boolean;form?:string;onCheckedRequest?:(event:SwitchChangeEvent)=>void;onCheckedChange?:(checked:boolean)=>void;}
export interface SwitchMount {host:HaSwitch;update(patch:Partial<SwitchOptions>):Promise<void>;unmount():Promise<void>;}
export const switchModel=(patch:Record<string,unknown>={})=>switchState({label:'Completed',...patch});
export const switchInput=(host:HaSwitch)=>host.shadowRoot!.querySelector('input')!;
export function switchAdapterCases(mount:(target:HTMLElement,options:SwitchOptions)=>Promise<SwitchMount>){
 let view:SwitchMount|undefined;
 async function attach(patch:Partial<SwitchOptions>={}){const form=document.createElement('form');form.id='owner';const target=document.createElement('div');form.append(target);document.body.append(form);view=await mount(target,{state:switchModel(),checked:false,...patch});return view;}
 const settle=async()=>view!.host.updateComplete;
 afterEach(async()=>{await view?.unmount();view=undefined;document.body.replaceChildren();});
 test('pre-upgrade model/configuration survive while only default checked reflects an attribute',async()=>{
  const {host}=await attach({state:switchModel({labelHidden:true}),checked:false,defaultChecked:true,name:'done',value:'yes'});expect(customElements.get('vyp-ha-switch')).toBeUndefined();registerSwitch();await settle();expect(host.checked).toBe(false);expect(host.defaultChecked).toBe(true);expect(host.hasAttribute('checked')).toBe(true);expect(switchInput(host).checked).toBe(false);expect(host.state.labelHidden).toBe(true);expect(host.id).toBe('bound-switch');expect(host.className).toBe('choice');expect(host.dir).toBe('ltr');expect(host.lang).toBe('en');expect(host.hasAttribute('state')).toBe(false);expect(host.hasAttribute('labelHidden')).toBe(false);
 });
 test('defaults and no observers retain the controlled unchecked model',async()=>{registerSwitch();const {host}=await attach();await settle();host.click();expect(host.checked).toBe(false);expect(host.defaultChecked).toBe(false);expect(host.value).toBe('on');expect(host.name).toBe('');expect(host.disabled).toBe(false);});
 test('one original request precedes an accepted boolean and asynchronous app acknowledgement',async()=>{
  registerSwitch();const order:string[]=[],observer=vi.fn((event:SwitchChangeEvent)=>{expect(event.target).toBe(view!.host);expect(event.cancelable).toBe(true);expect(Object.isFrozen(event.detail)).toBe(true);order.push('request');}),change=vi.fn((_checked:boolean)=>order.push('model'));const {host,update}=await attach({name:'done',onCheckedRequest:observer,onCheckedChange:change});await settle();host.click();expect(host.checked).toBe(false);expect(change).toHaveBeenCalledExactlyOnceWith(true);expect(order).toEqual(['request','model']);await update({checked:true});await settle();expect(switchInput(host).checked).toBe(true);expect([...new FormData(host.form!)]).toEqual([['done','on']]);expect(observer).toHaveBeenCalledTimes(1);host.focus();expect(host.shadowRoot!.activeElement).toBe(switchInput(host));host.blur();
 });
 test('a nested control request bubbles without updating the adapter model',async()=>{
  registerSwitch();const observe=vi.fn(),change=vi.fn(),{host}=await attach({onCheckedRequest:observe,onCheckedChange:change});await settle();
  const child=document.createElement(host.localName);host.append(child);
  const request=new CustomEvent('ha-switch-request',{detail:{checked:true,reason:'change'},bubbles:true,composed:true,cancelable:true});
  const bubbled=vi.fn();document.body.addEventListener(request.type,bubbled,{once:true});
  expect(child.dispatchEvent(request)).toBe(true);
  expect(bubbled).toHaveBeenCalledExactlyOnceWith(request);
  expect(observe).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();expect(host.checked).toBe(false);
 });
 test('callback replacement/removal and synchronous cancellation preserve accepted checked state',async()=>{
  registerSwitch();const old=vi.fn(),cancel=vi.fn((event:SwitchChangeEvent)=>event.preventDefault()),change=vi.fn();const {host,update}=await attach({onCheckedRequest:old,onCheckedChange:change});await settle();await update({onCheckedRequest:cancel});host.click();expect(old).not.toHaveBeenCalled();expect(cancel).toHaveBeenCalledTimes(1);expect(change).not.toHaveBeenCalled();expect(switchInput(host).checked).toBe(false);await update({onCheckedRequest:undefined,onCheckedChange:undefined});host.click();expect(host.checked).toBe(false);expect(cancel).toHaveBeenCalledTimes(1);
 });
 test('label visibility stays independent until the app supplies a new configuration',async()=>{
  registerSwitch();const change=vi.fn(),{host,update}=await attach({state:switchModel({labelHidden:true,required:true}),onCheckedChange:change});await settle();host.click();expect(change).toHaveBeenCalledExactlyOnceWith(true);await update({checked:true});await settle();expect(host.state.labelHidden).toBe(true);expect(host.validity.valid).toBe(true);await update({state:switchModel({labelHidden:false,required:true})});await settle();expect(host.state.labelHidden).toBe(false);expect(change).toHaveBeenCalledTimes(1);
 });
 test('disabled, literal payload, external owner and presentation updates emit no checked request',async()=>{
  registerSwitch();const change=vi.fn(),{host,update}=await attach({checked:true,onCheckedChange:change});await settle();const external=document.createElement('form');external.id='external';document.body.append(external);await update({form:'external',disabled:true,name:'done',value:'literal\nvalue',state:switchModel({label:'Completada'})});await settle();expect(host.form).toBe(external);expect(switchInput(host).disabled).toBe(true);host.click();expect([...new FormData(external)]).toEqual([]);await update({form:undefined,disabled:false});await settle();expect(host.form?.id).toBe('owner');expect([...new FormData(host.form!)]).toEqual([['done','literal\nvalue']]);expect(change).not.toHaveBeenCalled();
 });
 test('native required validation and reset request wait for the owning app model',async()=>{
  registerSwitch();const change=vi.fn(),{host,update}=await attach({state:switchModel({required:true}),defaultChecked:true,onCheckedChange:change});await settle();host.addEventListener('invalid',event=>event.preventDefault());expect(host.form!.checkValidity()).toBe(false);host.form!.reset();expect(change).toHaveBeenCalledExactlyOnceWith(true);expect(host.checked).toBe(false);await update({checked:true});await settle();expect(host.form!.checkValidity()).toBe(true);
 });
 test('foreign payloads are rejected before callbacks and observer mutation cannot replace the checked snapshot',async()=>{
  registerSwitch();const observer=vi.fn((event:SwitchChangeEvent)=>Reflect.set(event.detail,'checked',false)),change=vi.fn(),{host}=await attach({onCheckedRequest:observer,onCheckedChange:change});await settle();const errors:unknown[]=[],capture=(event:ErrorEvent)=>{event.preventDefault();errors.push(event.error);};window.addEventListener('error',capture);try{host.dispatchEvent(new CustomEvent('ha-switch-request',{detail:{checked:'true',reason:'change'},cancelable:true}));}finally{window.removeEventListener('error',capture);}expect(errors).toHaveLength(1);expect(observer).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();host.dispatchEvent(new CustomEvent('ha-switch-request',{detail:{checked:true,reason:'change'},cancelable:true}));expect(change).toHaveBeenCalledExactlyOnceWith(true);
 });
 test('unmount removes subscriptions from a retained host and remount leaves one active callback',async()=>{
  registerSwitch();const observer=vi.fn(),change=vi.fn();const first=await attach({onCheckedRequest:observer,onCheckedChange:change});await settle();await first.unmount();view=undefined;first.host.dispatchEvent(new CustomEvent('ha-switch-request',{detail:{checked:true,reason:'change'},cancelable:true}));expect(observer).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();const second=await attach({onCheckedRequest:observer,onCheckedChange:change});await settle();second.host.click();expect(observer).toHaveBeenCalledTimes(1);expect(change).toHaveBeenCalledExactlyOnceWith(true);
 });
}
