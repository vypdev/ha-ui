import '@vypdev/ha-ui/theme.css';
import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {menuState,type MenuState,type MenuRequestDetail,type MenuSelectDetail} from '../../packages/core/src/menu-contracts.js';
import {expansionState,type ExpansionState,type ExpansionRequestDetail} from '../../packages/core/src/expansion-contracts.js';
import {registerMenu,type HaMenu,type MenuRequestEvent,type MenuSelectEvent} from '../../packages/core/src/components/menu.js';
import {registerExpansion,type HaExpansion,type ExpansionRequestEvent} from '../../packages/core/src/components/expansion.js';
import type {HaButton} from '../../packages/core/src/components/button.js';

export interface TransientOptions {
 kind:'menu'|'expansion';menu:MenuState;expansion:ExpansionState;project:boolean;
 onOpenRequest?:(event:MenuRequestEvent)=>void;onOpenChange?:(detail:MenuRequestDetail)=>void;
 onSelectRequest?:(event:MenuSelectEvent)=>void;onSelect?:(detail:MenuSelectDetail)=>void;
 onExpandedRequest?:(event:ExpansionRequestEvent)=>void;onExpandedChange?:(detail:ExpansionRequestDetail)=>void;
}
export interface TransientMount {host:HaMenu|HaExpansion;update(patch:Partial<TransientOptions>):Promise<void>;unmount():Promise<void>;}
export const menuModel=(patch:Record<string,unknown>={})=>menuState({label:'Application actions',items:[{id:'one',label:'Edit'},{id:'off',label:'Unavailable',disabled:true},{id:'link',label:'Details',href:'#details'}],...patch});
export const expansionModel=(patch:Record<string,unknown>={})=>expansionState({label:'Advanced preferences',description:'Application-owned controls',...patch});
export function transientAdapterCases(mount:(target:HTMLElement,options:TransientOptions)=>Promise<TransientMount>){
 for(const kind of ['menu','expansion'] as const)describe(kind,()=>{
  let view:TransientMount|undefined;
  const register=()=>kind==='menu'?registerMenu():registerExpansion();
  const eventName=kind==='menu'?'ha-menu-request':'ha-expansion-request';
  const requested=kind==='menu'?{open:true,reason:'trigger'}:{expanded:true};
  const closed=kind==='menu'?{open:false,reason:'escape'}:{expanded:false};
  const observers=(observe:(event:MenuRequestEvent|ExpansionRequestEvent)=>void,accept:(detail:MenuRequestDetail|ExpansionRequestDetail)=>void):Partial<TransientOptions>=>kind==='menu'?{onOpenRequest:observe,onOpenChange:accept}:{onExpandedRequest:observe,onExpandedChange:accept};
  async function ready(){await view!.host.updateComplete;if(kind==='menu')await view!.host.shadowRoot!.querySelector<HaButton>('[data-trigger]')!.updateComplete;}
  async function attach(patch:Partial<TransientOptions>={}){const target=document.createElement('div');document.body.append(target);view=await mount(target,{kind,menu:menuModel(),expansion:expansionModel(),project:true,...patch});return view;}
  function native(){const host=view!.host;return kind==='menu'?host.shadowRoot!.querySelector<HaButton>('[data-trigger]')!.shadowRoot!.querySelector('button')!:host.shadowRoot!.querySelector<HTMLButtonElement>('.summary')!;}
  beforeEach(async()=>{const neutral=document.createElement('div');neutral.style.cssText='position:fixed;right:0;bottom:0;width:4px;height:4px';document.body.append(neutral);await userEvent.hover(neutral);});
  afterEach(async()=>{await view?.unmount();view=undefined;document.body.replaceChildren();});
  test('properties survive registration after framework mount and supported host attributes remain native',async()=>{
   expect(customElements.get('vyp-ha-'+kind)).toBe(undefined);const {host}=await attach();register();await ready();expect(host.state).toEqual(kind==='menu'?menuModel():expansionModel());expect(host.id).toBe('bound-transient');expect(host.classList.contains('transient')).toBe(true);expect(host.lang).toBe('en');expect(host.dir).toBe('ltr');await expect.element(native()).toHaveAccessibleName(kind==='menu'?'Application actions':'Advanced preferences');
  });
  test('native activation observes one synchronous frozen request while visibility remains controlled',async()=>{
   register();const order:string[]=[],observe=vi.fn(()=>order.push('observe')),accept=vi.fn((_detail:MenuRequestDetail|ExpansionRequestDetail)=>order.push('accept'));await attach(observers(observe,accept));await ready();native().click();await ready();expect(observe).toHaveBeenCalledOnce();expect(accept).toHaveBeenCalledExactlyOnceWith(requested);expect(order).toEqual(['observe','accept']);expect(Object.isFrozen(accept.mock.calls[0][0])).toBe(true);expect(kind==='menu'?(view!.host as HaMenu).state!.open:(view!.host as HaExpansion).state!.expanded).toBe(false);
  });
  test('controlled updates retain native nodes and disabled controls cannot issue requests',async()=>{
   register();const observe=vi.fn(),accept=vi.fn(),{host,update}=await attach(observers(observe,accept));await ready();const button=native();await update(kind==='menu'?{menu:menuModel({open:true})}:{expansion:expansionModel({expanded:true})});await ready();expect(native()).toBe(button);expect(button.ariaExpanded).toBe('true');expect(observe).not.toHaveBeenCalled();expect(accept).not.toHaveBeenCalled();
   await update(kind==='menu'?{menu:menuModel({open:true,disabled:true})}:{expansion:expansionModel({expanded:true,disabled:true})});await ready();expect(native().disabled).toBe(true);native().click();expect(observe).not.toHaveBeenCalled();expect(host.state!.disabled).toBe(true);
  });
  test('replaced callbacks honor cancellation and callback removal releases old observers',async()=>{
   register();const former=vi.fn(),reject=vi.fn((event:Event)=>event.preventDefault()),accept=vi.fn(),{host,update}=await attach(observers(former,accept));await ready();await update(observers(reject,accept));native().click();expect(reject).toHaveBeenCalledOnce();expect(former).not.toHaveBeenCalled();expect(accept).not.toHaveBeenCalled();await update(kind==='menu'?{onOpenRequest:undefined,onOpenChange:undefined}:{onExpandedRequest:undefined,onExpandedChange:undefined});host.dispatchEvent(new CustomEvent(eventName,{detail:closed,cancelable:true}));expect(reject).toHaveBeenCalledOnce();expect(accept).not.toHaveBeenCalled();
  });
  test('requests from descendants do not invoke the outer binding',async()=>{
   register();const observe=vi.fn(),accept=vi.fn(),{host}=await attach(observers(observe,accept));await ready();const child=document.createElement('span');host.append(child);child.dispatchEvent(new CustomEvent(eventName,{detail:requested,bubbles:true,composed:true,cancelable:true}));expect(observe).not.toHaveBeenCalled();expect(accept).not.toHaveBeenCalled();
  });
  test('external event data is snapshotted before application observers mutate it',async()=>{
   register();const observe=vi.fn((event:CustomEvent)=>Reflect.set(event.detail,kind==='menu'?'open':'expanded',true)),accept=vi.fn(),{host}=await attach(observers(observe,accept));await ready();host.dispatchEvent(new CustomEvent(eventName,{detail:{...closed},cancelable:true}));expect(observe).toHaveBeenCalledOnce();expect(accept).toHaveBeenCalledExactlyOnceWith(closed);expect(Object.isFrozen(accept.mock.calls[0][0])).toBe(true);
  });
  test('unmount removes subscriptions and remount owns exactly one listener',async()=>{
   register();const observe=vi.fn(),accept=vi.fn(),first=await attach(observers(observe,accept));await ready();await first.unmount();view=undefined;first.host.dispatchEvent(new CustomEvent(eventName,{detail:closed,cancelable:true}));expect(observe).not.toHaveBeenCalled();expect(accept).not.toHaveBeenCalled();await attach(observers(observe,accept));await ready();native().click();expect(observe).toHaveBeenCalledOnce();expect(accept).toHaveBeenCalledOnce();
  });
  if(kind==='menu'){
   test('native item selection has independent cancelable callbacks and immutable item identity',async()=>{
    register();const observe=vi.fn((event:MenuSelectEvent)=>event.preventDefault()),accept=vi.fn(),{host,update}=await attach({menu:menuModel({open:true}),onSelectRequest:observe,onSelect:accept});await ready();host.shadowRoot!.querySelector<HTMLButtonElement>('[data-item=one]')!.click();expect(observe).toHaveBeenCalledOnce();expect(accept).not.toHaveBeenCalled();await update({onSelectRequest:undefined});host.shadowRoot!.querySelector<HTMLButtonElement>('[data-item=one]')!.click();expect(accept).toHaveBeenCalledExactlyOnceWith({id:'one',kind:'action'});expect(Object.isFrozen(accept.mock.calls[0][0])).toBe(true);
   });
   test('selection snapshots external detail and excludes nested selection requests',async()=>{
    register();const observe=vi.fn((event:MenuSelectEvent)=>Reflect.set(event.detail,'id','mutated')),accept=vi.fn(),{host}=await attach({onSelectRequest:observe,onSelect:accept});await ready();host.dispatchEvent(new CustomEvent('ha-menu-select',{detail:{id:'one',kind:'action'},cancelable:true}));expect(accept).toHaveBeenCalledExactlyOnceWith({id:'one',kind:'action'});const child=document.createElement('span');host.append(child);child.dispatchEvent(new CustomEvent('ha-menu-select',{detail:{id:'one',kind:'action'},bubbles:true,composed:true}));expect(observe).toHaveBeenCalledOnce();expect(accept).toHaveBeenCalledOnce();
   });
  }else{
   test('projection preserves application form values and keeps independent actions outside the summary',async()=>{
    register();const observe=vi.fn(),accept=vi.fn(),{host,update}=await attach({expansion:expansionModel({expanded:true}),...observers(observe,accept)});await ready();const input=host.querySelector('input')!,action=host.querySelector<HTMLButtonElement>('[data-action]')!;input.value='Unsaved draft';action.click();expect(observe).not.toHaveBeenCalled();expect(native().contains(action)).toBe(false);await update({expansion:expansionModel()});await ready();expect(host.shadowRoot!.querySelector<HTMLElement>('.content')!.inert).toBe(true);await update({expansion:expansionModel({expanded:true,description:''})});await ready();expect(host.querySelector('input')).toBe(input);expect(input.value).toBe('Unsaved draft');expect(native().ariaDescribedByElements??[]).toEqual([]);await expect.element(native()).toHaveAccessibleName('Advanced preferences');
   });
   test('optional projected slots can be removed and reintroduced without changing the summary',async()=>{
    register();const {host,update}=await attach();await ready();const button=native();await vi.waitFor(()=>expect(host.shadowRoot!.querySelector('.leading')!.classList.contains('present')).toBe(true));await update({project:false});await ready();await vi.waitFor(()=>expect(host.shadowRoot!.querySelector('.leading')!.classList.contains('present')).toBe(false));expect(host.querySelector('[data-action]')).toBe(null);await update({project:true});await ready();expect(native()).toBe(button);expect(host.querySelector('[data-action]')).not.toBe(null);
   });
  }
 });
}
