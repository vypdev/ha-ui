import {afterEach,expect,test} from 'vitest';
import {initialArgs,renderExample} from '../../stories/interactive-list.example.js';
import {registerList,type HaList} from '../../packages/core/src/components/list.js';
import {registerIconButton,type HaIconButton} from '../../packages/core/src/components/icon-button.js';
import {registerFeedback} from '../../packages/core/src/components/feedback.js';
import type {HaInteractiveRow} from '../../packages/core/src/components/interactive-row.js';
registerList();registerIconButton();registerFeedback();
afterEach(()=>document.body.replaceChildren());
async function settle(){await Promise.all([...document.querySelectorAll<HaInteractiveRow|HaList|HaIconButton>('vyp-ha-interactive-row,vyp-ha-list,vyp-ha-icon-button')].map(async host=>{while(!await host.updateComplete){}if(host.localName==='vyp-ha-list')await Promise.all([...(host as HaList).shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(async row=>{while(!await row.updateComplete){}}));}));}
test('independent actions and toggles accept only explicit application state',async()=>{
 document.body.append(renderExample(initialArgs,{globals:{}}));await settle();const row=document.querySelector<HaInteractiveRow>('vyp-ha-interactive-row')!;row.click();await settle();expect(row.state!.pressed).toBe(null);expect(document.querySelector('[role=status]')!.textContent).toContain('General');document.body.replaceChildren(renderExample({...initialArgs,toggle:true},{globals:{}}));await settle();const toggle=document.querySelector<HaInteractiveRow>('vyp-ha-interactive-row')!;toggle.click();await settle();expect(toggle.state!.pressed).toBe(true);
});
test('link interception updates the route model without navigating the catalog',async()=>{
 document.body.append(renderExample({...initialArgs,links:true},{globals:{}}));await settle();const row=document.querySelector<HaInteractiveRow>('vyp-ha-interactive-row')!;row.click();await settle();expect(row.state!.current).toBe(true);
});
test('mixed lists, reversed ordering, typed route state and secondary commands stay independent',async()=>{
 document.body.append(renderExample({...initialArgs,list:true,mixed:true,toggle:true,secondary:true,icons:true,metadata:true,reverse:true,current:'areas'},{globals:{}}));await settle();const list=document.querySelector<HaList>('vyp-ha-list')!;expect(list.state!.items[0].id).toBe('devices');const action=list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')[2];action.click();await settle();expect(list.state!.items.find(item=>item.id==='general')!.pressed).toBe(true);expect(list.state!.items.find(item=>item.current)!.id).toBe('areas');const more=document.querySelector<HaIconButton>('vyp-ha-icon-button')!;more.click();await settle();expect(list.state!.items.find(item=>item.current)!.id).toBe('areas');
});
test('cancellation and disabled entries preserve accepted values and keep secondary commands available',async()=>{
 document.body.append(renderExample({...initialArgs,cancel:true,toggle:true,secondary:true},{globals:{}}));await settle();const row=document.querySelector<HaInteractiveRow>('vyp-ha-interactive-row')!;row.click();await settle();expect(row.state!.pressed).toBe(false);const more=document.querySelector<HaIconButton>('vyp-ha-icon-button')!;more.click();await settle();expect(row.state!.pressed).toBe(false);
 document.body.replaceChildren(renderExample({...initialArgs,list:true,links:true,disabled:true,disableMiddle:true,secondary:true,current:'areas'},{globals:{}}));await settle();expect(document.querySelector<HaList>('vyp-ha-list')!.state!.items.every(item=>item.disabled)).toBe(true);expect(document.querySelector<HaIconButton>('vyp-ha-icon-button')!.disabled).toBe(false);
});
test('Spanish dark narrow RTL examples use shipped appearance and compact native targets',async()=>{
 document.body.append(renderExample({...initialArgs,list:true,links:true,compact:true,rtl:true,icons:true,longLabel:true,disableMiddle:true},{globals:{locale:'es',theme:'dark',width:'narrow',motion:'reduced'}}));await settle();const root=document.querySelector('section')!;expect(root.lang).toBe('es');expect(root.dir).toBe('rtl');expect(root.getAttribute('data-vyp-ha-theme')).toBe('dark');const list=document.querySelector<HaList>('vyp-ha-list')!;expect(list.state!.items[0].label).toContain('Gestiona');const native=list.shadowRoot!.querySelector('vyp-ha-interactive-row')!.focusTarget!.getBoundingClientRect();expect(native.height).toBeGreaterThanOrEqual(44);
});
test('empty configuration lists show an explicit reusable feedback state',async()=>{
 document.body.append(renderExample({...initialArgs,list:true,empty:true},{globals:{locale:'es'}}));await settle();expect(document.querySelector<HaList>('vyp-ha-list')!.state!.items).toEqual([]);expect(document.querySelector('vyp-ha-feedback')).not.toBe(null);
});
test('foreign request identifiers do not change the application model or status',async()=>{
 document.body.append(renderExample({...initialArgs,toggle:true},{globals:{}}));await settle();const row=document.querySelector<HaInteractiveRow>('vyp-ha-interactive-row')!,status=document.querySelector('[role=status]')!.textContent;
 row.dispatchEvent(new CustomEvent('ha-row-request',{detail:{id:'unknown',kind:'action'},bubbles:true,composed:true,cancelable:true}));await settle();expect(row.state!.pressed).toBe(false);expect(document.querySelector('[role=status]')!.textContent).toBe(status);
});
