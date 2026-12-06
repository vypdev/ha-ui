import {afterEach,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {interactiveRowState,listState,type InteractiveRowState,type ListState,type RowPressDetail} from '../../packages/core/src/interactive-row-contracts.js';
import {registerInteractiveRow,type HaInteractiveRow,type RowPressEvent} from '../../packages/core/src/components/interactive-row.js';
import {registerList,type HaList} from '../../packages/core/src/components/list.js';
export type InteractiveMode='row'|'list';
export interface InteractiveOptions {state:InteractiveRowState|ListState;icons?:boolean;secondary?:boolean;onSecondary?:()=>void;onPressRequest?:(event:RowPressEvent)=>void;onPress?:(detail:RowPressDetail)=>void;}
export interface InteractiveMount {host:HaInteractiveRow|HaList;update(patch:Partial<InteractiveOptions>):Promise<void>;unmount():Promise<void>;}
export function interactiveModel(mode:InteractiveMode,patch:Record<string,unknown>={}){const row=interactiveRowState({id:'general',label:'General',description:'Configure application',pressed:false,...patch});return mode==='row'?row:listState({label:'Configuration',items:[row,{id:'disabled',label:'Unavailable',disabled:true},{id:'areas',label:'Areas',href:'#areas'}]});}
export function interactiveAdapterCases(mount:(target:HTMLElement,mode:InteractiveMode,options:InteractiveOptions)=>Promise<InteractiveMount>){
 let view:InteractiveMount|undefined;
 const child=()=>view!.host.localName==='vyp-ha-interactive-row'?view!.host as HaInteractiveRow:(view!.host as HaList).shadowRoot!.querySelector('vyp-ha-interactive-row')!;
 async function settle(){while(!await view!.host.updateComplete){}if(view!.host.localName==='vyp-ha-list')await Promise.all([...(view!.host as HaList).shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(async row=>{while(!await row.updateComplete){}}));}
 async function attach(mode:InteractiveMode,patch:Partial<InteractiveOptions>={}){const target=document.createElement('div');document.body.append(target);view=await mount(target,mode,{state:interactiveModel(mode),...patch});return view;}
 afterEach(async()=>{await view?.unmount();view=undefined;document.body.replaceChildren();});
 for(const mode of ['row','list'] as const){
  const register=mode==='row'?registerInteractiveRow:registerList,tag=mode==='row'?'vyp-ha-interactive-row':'vyp-ha-list',eventName=mode==='row'?'ha-row-request':'ha-list-request';
  test(mode+': pre-upgrade state and projections survive explicit canonical registration',async()=>{
   const {host}=await attach(mode,{icons:true,secondary:true});expect(customElements.get(tag)).toBeUndefined();register();await settle();expect(host.hasAttribute('state')).toBe(false);expect(host.id).toBe('bound-interactive');expect(host.className).toBe('action');expect(host.lang).toBe('en');expect(host.dir).toBe('ltr');expect(child().state!.label).toBe('General');expect(child().shadowRoot!.querySelector('.leading')!.hasAttribute('hidden')).toBe(false);expect(child().shadowRoot!.querySelector('.trailing')!.hasAttribute('hidden')).toBe(false);expect(child().shadowRoot!.querySelector('.secondary')!.hasAttribute('hidden')).toBe(false);
  });
  test(mode+': absent callbacks/projections retain the one shared native action and controlled state',async()=>{
   register();await attach(mode);await settle();expect(child().focusTarget!.tagName).toBe('BUTTON');child().click();expect(child().state!.pressed).toBe(false);expect(child().shadowRoot!.querySelector('.leading')!.hasAttribute('hidden')).toBe(true);expect(child().shadowRoot!.querySelector('.secondary')!.hasAttribute('hidden')).toBe(true);
  });
  test(mode+': one native keyboard request reaches the observer before the accepted snapshot',async()=>{
   register();const order:string[]=[],accepted=vi.fn((detail:RowPressDetail)=>{expect(detail).toEqual({id:'general',kind:'action'});order.push('accepted');}),observer=vi.fn((event:RowPressEvent)=>{expect(event.composedPath()[0]).toBe(view!.host);expect(event.cancelable&&Object.isFrozen(event.detail)).toBe(true);order.push('observed');});await attach(mode,{onPressRequest:observer,onPress:accepted});await settle();view!.host.focus();await userEvent.keyboard('{Enter}');expect(order).toEqual(['observed','accepted']);expect(accepted).toHaveBeenCalledOnce();expect(child().state!.pressed).toBe(false);
  });
  test(mode+': replacement/removal of callbacks preserves synchronous cancellation without duplicates',async()=>{
   register();const former=vi.fn(),accepted=vi.fn(),cancel=vi.fn((event:RowPressEvent)=>event.preventDefault());await attach(mode,{onPressRequest:former,onPress:accepted});await settle();await view!.update({onPressRequest:cancel});await settle();child().click();expect(cancel).toHaveBeenCalledOnce();expect(former).not.toHaveBeenCalled();expect(accepted).not.toHaveBeenCalled();await view!.update({onPressRequest:undefined,onPress:undefined});await settle();child().click();expect(cancel).toHaveBeenCalledOnce();
  });
  test(mode+': state/projection updates remain controlled and secondary actions stay independent',async()=>{
   register();const accepted=vi.fn(),secondary=vi.fn();await attach(mode,{icons:true,secondary:true,onPress:accepted,onSecondary:secondary});await settle();const button=view!.host.querySelector<HTMLButtonElement>('button[data-secondary]')!;await userEvent.click(button);expect(secondary).toHaveBeenCalledOnce();expect(accepted).not.toHaveBeenCalled();expect(child().focusTarget!.contains(child().shadowRoot!.querySelector('slot[name=secondary]'))).toBe(false);
   await view!.update({state:interactiveModel(mode,{label:'Configuración',pressed:true,disabled:true}),icons:false,secondary:false});await settle();expect(child().state!.label).toBe('Configuración');expect(child().state!.pressed).toBe(true);expect(child().focusTarget!.getAttribute('aria-disabled')).toBe('true');expect(child().shadowRoot!.querySelector('.leading')!.hasAttribute('hidden')).toBe(true);child().click();expect(accepted).not.toHaveBeenCalled();await view!.update({state:interactiveModel(mode,{pressed:false})});await settle();child().click();expect(accepted).toHaveBeenCalledOnce();
  });
  test(mode+': nested foreign requests bubble without invoking this binding',async()=>{
   register();const accepted=vi.fn();await attach(mode,{onPress:accepted});await settle();const nested=document.createElement('span');view!.host.append(nested);const bubbled=vi.fn();view!.host.addEventListener(eventName,bubbled,{once:true});nested.dispatchEvent(new CustomEvent(eventName,{detail:{id:'general',kind:'action'},bubbles:true,composed:true,cancelable:true}));expect(bubbled).toHaveBeenCalledOnce();expect(accepted).not.toHaveBeenCalled();child().click();expect(accepted).toHaveBeenCalledOnce();
  });
  test(mode+': malformed detail is rejected before callbacks and mutable foreign detail is snapshotted',async()=>{
   register();const observer=vi.fn((event:RowPressEvent)=>Reflect.set(event.detail,'id','changed')),accepted=vi.fn();await attach(mode,{onPressRequest:observer,onPress:accepted});await settle();const errors:unknown[]=[],capture=(event:ErrorEvent)=>{event.preventDefault();errors.push(event.error);};window.addEventListener('error',capture);try{view!.host.dispatchEvent(new CustomEvent(eventName,{detail:{id:'general',kind:'invalid'},cancelable:true}));}finally{window.removeEventListener('error',capture);}expect(errors).toHaveLength(1);expect(observer).not.toHaveBeenCalled();expect(accepted).not.toHaveBeenCalled();view!.host.dispatchEvent(new CustomEvent(eventName,{detail:{id:'general',kind:'action'},cancelable:true}));expect(accepted).toHaveBeenCalledExactlyOnceWith({id:'general',kind:'action'});
  });
  test(mode+': retained hosts lose subscriptions on unmount and remount attaches one listener',async()=>{
   register();const accepted=vi.fn(),first=await attach(mode,{onPress:accepted});await settle();await first.unmount();view=undefined;first.host.dispatchEvent(new CustomEvent(eventName,{detail:{id:'general',kind:'action'},cancelable:true}));expect(accepted).not.toHaveBeenCalled();await attach(mode,{onPress:accepted});await settle();child().click();expect(accepted).toHaveBeenCalledOnce();
  });
 }
 test('the bound List retains disabled skipping and native-link Space behavior without a model change',async()=>{
  registerList();const accepted=vi.fn();await attach('list',{onPress:accepted});await settle();view!.host.focus();await userEvent.keyboard('{ArrowDown}');const area=(view!.host as HaList).shadowRoot!.querySelectorAll('vyp-ha-interactive-row')[2];expect(area.focusTarget!.matches(':focus')).toBe(true);area.focusTarget!.addEventListener('click',event=>event.preventDefault(),{once:true});await userEvent.keyboard(' ');expect(accepted).toHaveBeenCalledExactlyOnceWith({id:'areas',kind:'navigation'});expect((view!.host.state as ListState).items.some(item=>item.current)).toBe(false);
 });
}
