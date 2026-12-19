import {afterEach,expect,test,vi} from 'vitest';
import {radioGroupState,type RadioGroupState,type RadioSelection} from '../../packages/core/src/radio-contracts.js';
import {registerRadioGroup,type HaRadioGroup,type RadioValueEvent} from '../../packages/core/src/components/radio-group.js';
export interface RadioGroupOptions {state:RadioGroupState;value:RadioSelection;defaultValue?:RadioSelection;name?:string;disabled?:boolean;form?:string;onValueRequest?:(event:RadioValueEvent)=>void;onValueChange?:(value:RadioSelection)=>void;}
export interface RadioGroupMount {host:HaRadioGroup;update(patch:Partial<RadioGroupOptions>):Promise<void>;unmount():Promise<void>;}
export const radioGroupModel=(patch:Record<string,unknown>={})=>radioGroupState({label:'Category',options:[{value:1,label:'One'},{value:'1',label:'String one'},{value:false,label:'Other'}],...patch});
export const radioGroupControl=(host:HaRadioGroup)=>{const radios=[...host.shadowRoot!.querySelectorAll('vyp-ha-radio')];return(radios.find(radio=>radio.checked)??radios.find(radio=>!radio.disabled)??radios[0]).shadowRoot!.querySelector('input')!;};
export async function radioGroupSettle(host:HaRadioGroup){await host.updateComplete;await Promise.all([...host.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(radio=>radio.updateComplete));}
export async function radioGroupPropose(host:HaRadioGroup,indexes:string[]){await radioGroupSettle(host);host.shadowRoot!.querySelectorAll('vyp-ha-radio')[Number(indexes[0])].click();await radioGroupSettle(host);}
export function radioGroupAdapterCases(mount:(target:HTMLElement,options:RadioGroupOptions)=>Promise<RadioGroupMount>){
 let view:RadioGroupMount|undefined;
 async function attach(patch:Partial<RadioGroupOptions>={}){const form=document.createElement('form');form.id='owner';const target=document.createElement('div');form.append(target);document.body.append(form);view=await mount(target,{state:radioGroupModel(),value:null,...patch});return view;}
 const settle=async()=>radioGroupSettle(view!.host);
 afterEach(async()=>{await view?.unmount();view=undefined;document.body.replaceChildren();});
 test('pre-upgrade typed properties retain false and no serialized configuration',async()=>{
  const {host}=await attach({value:false,defaultValue:1,name:'category'});expect(customElements.get('vyp-ha-radio-group')).toBeUndefined();registerRadioGroup();await settle();expect(host.value).toBe(false);expect(host.defaultValue).toBe(1);expect(radioGroupControl(host).value).toBe('2');expect(host.id).toBe('bound-radio-group');expect(host.className).toBe('choice');expect(host.lang).toBe('en');expect(host.dir).toBe('ltr');expect(host.hasAttribute('state')).toBe(false);expect(host.hasAttribute('value')).toBe(false);
 });
 test('defaults and absent observers preserve the controlled empty selection',async()=>{registerRadioGroup();const {host}=await attach();await settle();expect(host.name).toBe('');expect(host.defaultValue).toBe(null);expect(host.disabled).toBe(false);await radioGroupPropose(host,['0']);expect(host.value).toBe(null);expect([...host.shadowRoot!.querySelectorAll('vyp-ha-radio')].every(radio=>!radio.checked)).toBe(true);});
 test('one original request precedes the typed model callback and asynchronous acknowledgement',async()=>{
  registerRadioGroup();const order:string[]=[],observer=vi.fn((event:RadioValueEvent)=>{expect(event.target).toBe(view!.host);expect(event.cancelable&&Object.isFrozen(event.detail)).toBe(true);order.push('request');}),change=vi.fn((_value:RadioSelection)=>order.push('model'));
  const {host,update}=await attach({value:1,name:'category',onValueRequest:observer,onValueChange:change});await settle();await radioGroupPropose(host,['2']);expect(host.value).toBe(1);expect(change).toHaveBeenCalledExactlyOnceWith(false);expect(observer).toHaveBeenCalledTimes(1);expect(order).toEqual(['request','model']);await update({value:false});await settle();expect(radioGroupControl(host).value).toBe('2');expect([...new FormData(host.form!)]).toEqual([['category','false']]);
 });
 test('nested requests do not reach binding callbacks',async()=>{
  registerRadioGroup();const observe=vi.fn(),change=vi.fn(),{host}=await attach({onValueRequest:observe,onValueChange:change});await settle();const child=document.createElement(host.localName);host.append(child);const request=new CustomEvent('ha-radio-group-request',{detail:{value:1,reason:'change'},bubbles:true,composed:true,cancelable:true}),bubbled=vi.fn();document.body.addEventListener(request.type,bubbled,{once:true});child.dispatchEvent(request);expect(bubbled).toHaveBeenCalledExactlyOnceWith(request);expect(observe).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();
 });
 test('callback replacement, synchronous cancellation and callback removal preserve accepted values',async()=>{
  registerRadioGroup();const old=vi.fn(),cancel=vi.fn((event:RadioValueEvent)=>event.preventDefault()),change=vi.fn();const {host,update}=await attach({value:1,onValueRequest:old,onValueChange:change});await settle();await update({onValueRequest:cancel});await radioGroupPropose(host,['2']);expect(old).not.toHaveBeenCalled();expect(cancel).toHaveBeenCalledTimes(1);expect(change).not.toHaveBeenCalled();expect(host.value).toBe(1);await update({onValueRequest:undefined,onValueChange:undefined});await radioGroupPropose(host,['2']);expect(host.value).toBe(1);
 });
 test('state, disabled, owner, horizontal orientation and unavailable recovery updates emit no value intent',async()=>{
  registerRadioGroup();const change=vi.fn(),{host,update}=await attach({value:1,onValueChange:change});await settle();const external=document.createElement('form');external.id='external';document.body.append(external);await update({disabled:true,form:'external',state:radioGroupModel({label:'Categoría',orientation:'horizontal'})});await settle();expect(host.form).toBe(external);expect(radioGroupControl(host).disabled).toBe(true);await radioGroupPropose(host,['2']);expect(change).not.toHaveBeenCalled();await update({disabled:false,form:undefined,value:'missing'});await settle();expect(host.form?.id).toBe('owner');expect(host.validity.customError).toBe(true);await update({state:radioGroupModel({options:[{value:'missing',label:'Loaded'}]})});await settle();expect(host.validity.valid).toBe(true);expect(change).not.toHaveBeenCalled();
 });
 test('required and reset proposals wait for the application model',async()=>{
  registerRadioGroup();const change=vi.fn(),{host,update}=await attach({state:radioGroupModel({required:true}),value:null,defaultValue:false,onValueChange:change});await settle();host.addEventListener('invalid',event=>event.preventDefault());expect(host.form!.checkValidity()).toBe(false);await update({value:1});await settle();expect(host.form!.checkValidity()).toBe(true);host.form!.reset();expect(change).toHaveBeenCalledExactlyOnceWith(false);expect(host.value).toBe(1);await update({value:false});await settle();expect(radioGroupControl(host).value).toBe('2');
 });
 test('illustrated choices pass appearance and exclusive intents through the binding',async()=>{
  registerRadioGroup();const change=vi.fn(),image='data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E';
  const options=[{value:'bottom',label:'Bottom',description:'Stacked features',image:{src:image,src_dark:image}},{value:'inline',label:'Inline',image}];
  const {host,update}=await attach({state:radioGroupModel({appearance:'illustrated',columns:2,theme:'light',options}),value:'bottom',onValueChange:change});await settle();
  expect(host.state.appearance).toBe('illustrated');expect(host.shadowRoot!.querySelectorAll('vyp-ha-radio')).toHaveLength(2);
  expect(host.shadowRoot!.querySelector('vyp-ha-radio')!.shadowRoot!.querySelector('img')?.getAttribute('alt')).toBe('');
  await update({state:radioGroupModel({appearance:'illustrated',columns:2,theme:'dark',options})});await settle();expect(host.state.theme).toBe('dark');
  await radioGroupPropose(host,['1']);expect(change).toHaveBeenCalledExactlyOnceWith('inline');expect(host.value).toBe('bottom');
  await update({value:'inline'});await settle();expect(radioGroupControl(host).value).toBe('1');
  await update({disabled:true});await settle();await radioGroupPropose(host,['0']);expect(change).toHaveBeenCalledTimes(1);
 });
 test('foreign payload validation precedes observers and mutation cannot replace the typed snapshot',async()=>{
  registerRadioGroup();const observer=vi.fn((event:RadioValueEvent)=>Reflect.set(event.detail,'value','mutated')),change=vi.fn(),{host}=await attach({onValueRequest:observer,onValueChange:change});await settle();const errors:unknown[]=[],capture=(event:ErrorEvent)=>{event.preventDefault();errors.push(event.error);};window.addEventListener('error',capture);try{host.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:{value:[1],reason:'change'},cancelable:true}));}finally{window.removeEventListener('error',capture);}expect(errors).toHaveLength(1);expect(observer).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();host.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:{value:false,reason:'change'},cancelable:true}));expect(change).toHaveBeenCalledExactlyOnceWith(false);
 });
 test('retained-host subscriptions are released and remount activates only one callback',async()=>{
  registerRadioGroup();const observer=vi.fn(),change=vi.fn(),first=await attach({onValueRequest:observer,onValueChange:change});await settle();await first.unmount();view=undefined;first.host.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:{value:1,reason:'change'},cancelable:true}));expect(observer).not.toHaveBeenCalled();const second=await attach({onValueRequest:observer,onValueChange:change});await settle();await radioGroupPropose(second.host,['0']);expect(observer).toHaveBeenCalledTimes(1);expect(change).toHaveBeenCalledExactlyOnceWith(1);
 });
}
