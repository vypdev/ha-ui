import {afterEach,expect,test,vi} from 'vitest';
import {tooltipState,type TooltipState,type TooltipRequestDetail} from '../../packages/core/src/tooltip-contracts.js';
import {registerTooltip,type HaTooltip,type TooltipRequestEvent} from '../../packages/core/src/components/tooltip.js';
import {registerButton,type HaButton} from '../../packages/core/src/components/button.js';
export interface TooltipOptions {state:TooltipState;anchor?:HTMLElement|null;trigger?:boolean;customTrigger?:boolean;onOpenRequest?:(event:TooltipRequestEvent)=>void;onOpenChange?:(detail:TooltipRequestDetail)=>void;}
export interface TooltipMount {host:HaTooltip;update(patch:Partial<TooltipOptions>):Promise<void>;unmount():Promise<void>;}
export const tooltipModel=(patch:Record<string,unknown>={})=>tooltipState({content:'Additional information',...patch});
export function tooltipAdapterCases(mount:(target:HTMLElement,options:TooltipOptions)=>Promise<TooltipMount>){
 let view:TooltipMount|undefined;
 async function attach(patch:Partial<TooltipOptions>={}){const target=document.createElement('div');document.body.append(target);view=await mount(target,{state:tooltipModel(),trigger:true,...patch});return view;}
 const ready=async()=>{await view!.host.updateComplete;};
 afterEach(async()=>{await view?.unmount();view=undefined;document.body.replaceChildren();});
 test('properties survive registration after framework mount and projection remains application-owned',async()=>{
  expect(customElements.get('vyp-ha-tooltip')).toBe(undefined);const {host}=await attach();registerTooltip();await ready();expect(host.state).toEqual(tooltipModel());expect(host.id).toBe('bound-tooltip');expect(host.classList.contains('help')).toBe(true);expect(host.lang).toBe('en');expect(host.dir).toBe('ltr');const button=host.querySelector('button')!;expect(button.textContent).toBe('More information');expect(button.ariaDescribedByElements).toEqual([host.descriptionElement]);
 });
 test('focus emits one synchronous observed request and a frozen accepted detail without accepting visibility',async()=>{
  registerTooltip();const order:string[]=[],observed=vi.fn(()=>order.push('observed')),changed=vi.fn((_detail:TooltipRequestDetail)=>order.push('accepted')),{host}=await attach({onOpenRequest:observed,onOpenChange:changed});await ready();host.querySelector('button')!.focus();expect(observed).toHaveBeenCalledOnce();expect(changed).toHaveBeenCalledExactlyOnceWith({open:true,reason:'focus'});expect(order).toEqual(['observed','accepted']);expect(host.state!.open).toBe(false);expect(Object.isFrozen(changed.mock.calls[0][0])).toBe(true);
 });
 test('controlled updates change literal help and visibility while keeping the same native trigger',async()=>{
  registerTooltip();const accepted=vi.fn(),{host,update}=await attach({onOpenChange:accepted});await ready();const button=host.querySelector('button')!;
  await update({state:tooltipModel({content:'Ayuda <b>literal</b> 🧹',open:true,placement:'bottom-end'}),anchor:button});await ready();expect(host.querySelector('button')).toBe(button);expect(host.anchor).toBe(button);expect(host.descriptionElement.matches(':popover-open')).toBe(true);expect(host.descriptionElement.textContent).toBe('Ayuda <b>literal</b> 🧹');expect(host.descriptionElement.querySelector('b')).toBe(null);expect(accepted).not.toHaveBeenCalled();
  await update({state:tooltipModel({disabled:true,open:true}),anchor:null});await ready();expect(host.anchor).toBe(null);expect(host.descriptionElement.matches(':popover-open')).toBe(false);expect(button.ariaDescribedByElements??[]).toEqual([]);
 });
 test('replaced listeners honor cancellation and removing callbacks releases them',async()=>{
  registerTooltip();const former=vi.fn(),rejected=vi.fn((event:TooltipRequestEvent)=>event.preventDefault()),accepted=vi.fn(),{host,update}=await attach({onOpenRequest:former,onOpenChange:accepted});await ready();await update({onOpenRequest:rejected});host.querySelector('button')!.focus();expect(rejected).toHaveBeenCalledOnce();expect(former).not.toHaveBeenCalled();expect(accepted).not.toHaveBeenCalled();
  await update({onOpenRequest:undefined,onOpenChange:undefined});host.dispatchEvent(new CustomEvent('ha-tooltip-request',{detail:{open:false,reason:'escape'},bubbles:true,composed:true,cancelable:true}));expect(rejected).toHaveBeenCalledOnce();expect(accepted).not.toHaveBeenCalled();
 });
 test('nested requests bubble without invoking the outer binding and malformed foreign data is bounded',async()=>{
  registerTooltip();const observer=vi.fn(),accepted=vi.fn(),{host}=await attach({onOpenRequest:observer,onOpenChange:accepted});await ready();const child=document.createElement('span');host.append(child);child.dispatchEvent(new CustomEvent('ha-tooltip-request',{detail:{open:true,reason:'focus'},bubbles:true,composed:true,cancelable:true}));expect(observer).not.toHaveBeenCalled();expect(accepted).not.toHaveBeenCalled();
  const errors:unknown[]=[],capture=(event:ErrorEvent)=>{event.preventDefault();errors.push(event.error);};window.addEventListener('error',capture);try{host.dispatchEvent(new CustomEvent('ha-tooltip-request',{detail:{open:'bad',reason:'private'},cancelable:true}));}finally{window.removeEventListener('error',capture);}expect(errors).toHaveLength(1);expect((errors[0] as Error).message).toBe('invalid_tooltip');expect(observer).not.toHaveBeenCalled();
 });
 test('request detail is snapshotted before the observer can mutate external event data',async()=>{
  registerTooltip();const observer=vi.fn((event:TooltipRequestEvent)=>Reflect.set(event.detail,'reason','outside')),accepted=vi.fn(),{host}=await attach({onOpenRequest:observer,onOpenChange:accepted});await ready();host.dispatchEvent(new CustomEvent('ha-tooltip-request',{detail:{open:false,reason:'escape'},cancelable:true}));expect(observer).toHaveBeenCalledOnce();expect(accepted).toHaveBeenCalledExactlyOnceWith({open:false,reason:'escape'});
 });
 test('unmount releases subscriptions and native descriptions; a new mount owns one listener',async()=>{
  registerTooltip();const observer=vi.fn(),accepted=vi.fn(),first=await attach({onOpenRequest:observer,onOpenChange:accepted});await ready();const button=first.host.querySelector('button')!;await first.unmount();view=undefined;expect(button.ariaDescribedByElements??[]).toEqual([]);first.host.dispatchEvent(new CustomEvent('ha-tooltip-request',{detail:{open:false,reason:'escape'},cancelable:true}));expect(observer).not.toHaveBeenCalled();expect(accepted).not.toHaveBeenCalled();
  const next=await attach({onOpenRequest:observer,onOpenChange:accepted});await ready();next.host.querySelector('button')!.focus();expect(observer).toHaveBeenCalledOnce();expect(accepted).toHaveBeenCalledOnce();
 });
 test('accepting visibility with the default automatic anchor preserves a projected shipped native button',async()=>{
  registerTooltip();registerButton();const{host,update}=await attach({customTrigger:true});await ready();const button=host.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.focus();await update({state:tooltipModel({open:true})});await ready();expect(host.descriptionElement.matches(':popover-open')).toBe(true);expect(host.anchor).toBe(null);const native=button.shadowRoot!.querySelector('button')!;expect(native.ariaDescribedByElements).toEqual([host.descriptionElement]);await update({state:tooltipModel({open:true,content:'Updated help'}),anchor:null});await ready();expect(host.descriptionElement.matches(':popover-open')).toBe(true);expect(native.ariaDescribedByElements?.[0].textContent).toBe('Updated help');
 });
}
