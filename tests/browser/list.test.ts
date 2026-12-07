import {afterEach,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {interactiveRowState,listState,RowListInputError,type ListState} from '../../packages/core/src/interactive-row-contracts.js';
import {HaList,registerList,type ListPressEvent} from '../../packages/core/src/components/list.js';
import type {HaInteractiveRow} from '../../packages/core/src/components/interactive-row.js';
const state=(patch:Record<string,unknown>={})=>listState({label:'Configuration',items:[{id:'general',label:'General',href:'#general'},{id:'disabled',label:'Unavailable',href:'#disabled',disabled:true},{id:'refresh',label:'Refresh'},{id:'areas',label:'Areas',href:'#areas'}],...patch});
const rows=(list:HaList)=>[...list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')];
const row=(list:HaList,id:string)=>rows(list).find(row=>row.state!.id===id)!;
async function settled(list:HaList){while(!await list.updateComplete){}await Promise.all(rows(list).map(async row=>{while(!await row.updateComplete){}}));}
async function mount(patch:Record<string,unknown>={}){registerList();const list=document.createElement('vyp-ha-list');list.state=state(patch);document.body.append(list);await settled(list);return list;}
afterEach(()=>document.body.replaceChildren());

test('empty construction, dependencies and registration retain an explicit named list',async()=>{
 registerList();const list=new HaList();list.focus();list.blur();expect(list.state).toBe(undefined);expect(registerList()).toBe(HaList);expect(customElements.get('vyp-ha-interactive-row')).toBeDefined();document.body.append(list);await settled(list);expect(list.shadowRoot!.childElementCount).toBe(0);expect(()=>registerList({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
 list.state=state();await settled(list);expect(list.shadowRoot!.querySelector('ul')!.getAttribute('aria-label')).toBe('Configuration');expect(list.shadowRoot!.querySelectorAll('li')).toHaveLength(4);expect(rows(list).filter(row=>row.focusTarget!.tabIndex===0)).toEqual([row(list,'general')]);
});
test('navigation lists expose a nav landmark and retain native links',async()=>{
 const list=await mount({kind:'navigation',items:[{id:'general',label:'General',href:'#general',current:true},{id:'areas',label:'Areas',href:'#areas'}]});expect(list.shadowRoot!.querySelector('nav')!.getAttribute('aria-label')).toBe('Configuration');expect(list.shadowRoot!.querySelector('ul')!.hasAttribute('aria-label')).toBe(false);expect(rows(list).every(row=>row.focusTarget!.tagName==='A')).toBe(true);expect(row(list,'general').focusTarget!.getAttribute('aria-current')).toBe('page');
});
test('sidebar selection follows the painted surface and keeps the larger native target',async()=>{
 const items=[{id:'general',label:'General',href:'#general',current:true},{id:'refresh',label:'Refresh',pressed:true}];
 const list=await mount({appearance:'sidebar',items});
 const selected=row(list,'general'),toggle=row(list,'refresh');
 const layer=()=>getComputedStyle(selected,'::before');
 expect(layer().blockSize).toBe('40px');
 expect(selected.focusTarget!.getBoundingClientRect().height).toBe(44);
 expect(getComputedStyle(toggle,'::before').blockSize).toBe('40px');
 const leading=document.createElement('span');
 leading.slot='leading-general';
 leading.style.blockSize='72px';
 list.append(leading);
 await expect.poll(()=>layer().blockSize).toBe('72px');
 expect(selected.focusTarget!.getBoundingClientRect().height).toBe(72);
 expect(getComputedStyle(toggle,'::before').blockSize).toBe('40px');
 selected.focus();
 list.state=state({items});
 await settled(list);
 expect(layer().content).toBe('none');
 expect(selected.focusTarget!.matches(':focus')).toBe(true);
});
test('vertical roving focus skips disabled rows and activates native actions and Space links once',async()=>{
 const list=await mount(),seen:ListPressEvent[]=[],child=vi.fn();document.body.addEventListener('ha-row-request',child);list.addEventListener('ha-list-request',event=>{event.preventDefault();seen.push(event);});list.focus();expect(row(list,'general').focusTarget!.matches(':focus')).toBe(true);
 await userEvent.keyboard('{ArrowDown}');expect(row(list,'refresh').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard('{Enter}');expect(seen.map(event=>event.detail)).toEqual([{id:'refresh',kind:'action'}]);await userEvent.keyboard('{ArrowDown}');expect(row(list,'areas').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard(' ');expect(seen.map(event=>event.detail)).toEqual([{id:'refresh',kind:'action'},{id:'areas',kind:'navigation'}]);expect(Object.isFrozen(seen[0].detail)).toBe(true);expect(seen[0].bubbles&&seen[0].composed&&seen[0].cancelable).toBe(true);expect(child).not.toHaveBeenCalled();
 await userEvent.keyboard('{ArrowDown}');expect(row(list,'areas').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard('{Home}');expect(row(list,'general').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard('{End}');expect(row(list,'areas').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard('{PageUp}');expect(row(list,'general').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard('{PageDown}');expect(row(list,'areas').focusTarget!.matches(':focus')).toBe(true);expect(list.state!.items.some(item=>item.current)).toBe(false);document.body.removeEventListener('ha-row-request',child);
});
test('optional wrap, RTL and modifier/repeat handling preserve singular activation',async()=>{
 const list=await mount({wrapFocus:true});list.dir='rtl';const seen=vi.fn();list.addEventListener('ha-list-request',event=>{event.preventDefault();seen(event.detail);});list.focus();await userEvent.keyboard('{ArrowUp}');expect(row(list,'areas').focusTarget!.matches(':focus')).toBe(true);await userEvent.keyboard('{ArrowDown}');expect(row(list,'general').focusTarget!.matches(':focus')).toBe(true);
 const target=row(list,'general').focusTarget!;const modified=new KeyboardEvent('keydown',{key:'ArrowDown',ctrlKey:true,bubbles:true,composed:true,cancelable:true});target.dispatchEvent(modified);expect(modified.defaultPrevented).toBe(false);expect(target.matches(':focus')).toBe(true);const repeated=new KeyboardEvent('keydown',{key:'Enter',repeat:true,bubbles:true,composed:true,cancelable:true});target.dispatchEvent(repeated);expect(repeated.defaultPrevented).toBe(true);expect(seen).not.toHaveBeenCalled();
});
test('forwarded secondary controls retain their own keyboard, focus and independent actions',async()=>{
 const list=await mount(),input=document.createElement('input'),action=document.createElement('button'),seen=vi.fn(),secondary=vi.fn();input.slot='secondary-refresh';input.setAttribute('aria-label','Row note');action.slot='secondary-areas';action.type='button';action.textContent='More';action.addEventListener('click',secondary);list.append(input,action);list.addEventListener('ha-list-request',seen);await settled(list);await new Promise<void>(resolve=>queueMicrotask(resolve));await settled(list);
 input.focus();await userEvent.keyboard('{ArrowDown}');expect(document.activeElement).toBe(input);expect(row(list,'refresh').focusTarget!.tabIndex).toBe(0);expect(seen).not.toHaveBeenCalled();list.blur();expect(document.activeElement).not.toBe(input);await userEvent.click(action);expect(secondary).toHaveBeenCalledOnce();expect(seen).not.toHaveBeenCalled();
 const secondarySlot=row(list,'areas').shadowRoot!.querySelector('slot[name=secondary]')!;expect(row(list,'areas').focusTarget!.contains(secondarySlot)).toBe(false);
});
test('keyed rows preserve focus on reorder and recover only when the owned focused target disappears',async()=>{
 const list=await mount();row(list,'refresh').focus();const retained=row(list,'refresh');list.state=state({items:[...list.state!.items].reverse()});await settled(list);expect(row(list,'refresh')).toBe(retained);expect(retained.focusTarget!.matches(':focus')).toBe(true);expect(retained.focusTarget!.tabIndex).toBe(0);
 list.state=state({items:list.state!.items.filter(item=>item.id!=='refresh')});await settled(list);await Promise.resolve();expect(row(list,'areas').focusTarget!.matches(':focus')).toBe(true);
 const external=document.createElement('button');external.textContent='Outside';document.body.append(external);list.state=state({items:[{id:'new',label:'Replacement'}]});external.focus();await settled(list);expect(document.activeElement).toBe(external);list.remove();document.body.append(list);await settled(list);expect(document.activeElement).toBe(external);
});
test('malformed state and stale, disabled or foreign child requests preserve accepted data',async()=>{
 const list=await mount(),accepted=list.state,seen=vi.fn();list.addEventListener('ha-list-request',seen);expect(()=>{list.state={} as ListState;}).toThrow(RowListInputError);expect(list.state).toBe(accepted);
 const first=row(list,'general'),emit=(host:HTMLElement,detail:unknown)=>host.dispatchEvent(new CustomEvent('ha-row-request',{detail,bubbles:true,composed:true,cancelable:true}));
 const unknown=document.createElement('span');list.shadowRoot!.querySelector('ul')!.append(unknown);emit(unknown,{id:'general',kind:'navigation'});emit(row(list,'disabled'),{id:'disabled',kind:'navigation'});emit(first,{id:'general',kind:'action'});emit(first,{id:'missing',kind:'navigation'});expect(seen).not.toHaveBeenCalled();
 list.state=state({label:'Updated'});emit(first,{id:'general',kind:'navigation'});await settled(list);first.state={...first.state!,label:'Foreign child replacement'};emit(first,{id:'general',kind:'navigation'});expect(seen).not.toHaveBeenCalled();list.remove();emit(first,{id:'general',kind:'navigation'});expect(seen).not.toHaveBeenCalled();
});
test('empty and all-disabled lists have no primary Tab entry or implicit action',async()=>{
 const list=await mount({items:[]});list.focus();list.blur();expect(rows(list)).toEqual([]);list.state=state({items:[{id:'x',label:'Unavailable',disabled:true}]});await settled(list);list.focus();expect(row(list,'x').focusTarget!.tabIndex).toBe(-1);expect(row(list,'x').focusTarget!.matches(':focus')).toBe(false);
});
test('public row parts remain styleable through List without reaching into nested shadow DOM',async()=>{
 const list=await mount(),style=document.createElement('style');style.textContent='vyp-ha-list::part(headline){font-weight:500}';document.body.append(style);expect(getComputedStyle(row(list,'general').shadowRoot!.querySelector('.headline')!).fontWeight).toBe('500');expect(list.shadowRoot!.querySelector('vyp-ha-interactive-row')!.getAttribute('exportparts')).toContain('headline');
});
test('foreign injected rows are not adopted when a legitimate list update completes',async()=>{
 const list=await mount(),foreign=document.createElement('vyp-ha-interactive-row'),seen=vi.fn();foreign.state=interactiveRowState({id:'general',label:'Foreign row',href:'#general'});list.shadowRoot!.querySelector('ul')!.append(foreign);await foreign.updateComplete;list.addEventListener('ha-list-request',event=>{event.preventDefault();seen();});list.state=state({label:'Updated configuration'});await settled(list);foreign.click();expect(seen).not.toHaveBeenCalled();
});
test('capture cancellation, unrelated keys, repeated Space and stale keyboard sources stay inert',async()=>{
 const list=await mount(),seen=vi.fn();list.addEventListener('ha-list-request',seen);list.addEventListener('ha-row-request',event=>event.preventDefault(),{capture:true,once:true});row(list,'general').click();expect(seen).not.toHaveBeenCalled();
 list.focus();await userEvent.keyboard('a');const target=row(list,'general').focusTarget!;for(const key of ['toString','Unidentified']){const event=new KeyboardEvent('keydown',{key,bubbles:true,composed:true,cancelable:true});target.dispatchEvent(event);expect(event.defaultPrevented).toBe(false);}
 const repeated=new KeyboardEvent('keydown',{key:' ',repeat:true,bubbles:true,composed:true,cancelable:true});target.dispatchEvent(repeated);expect(repeated.defaultPrevented).toBe(true);expect(seen).not.toHaveBeenCalled();
 list.state=state({label:'Pending configuration'});const stale=new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,composed:true,cancelable:true});target.dispatchEvent(stale);expect(stale.defaultPrevented).toBe(true);await settled(list);
 const foreign=document.createElement('span');list.shadowRoot!.querySelector('ul')!.append(foreign);foreign.dispatchEvent(new FocusEvent('focusin',{bubbles:true,composed:true}));expect(row(list,'general').focusTarget!.tabIndex).toBe(0);
 const slot=list.shadowRoot!.querySelector('slot')!;list.remove();slot.dispatchEvent(new Event('slotchange',{bubbles:true}));expect(seen).not.toHaveBeenCalled();
});
test('focus recovery works inside an application ShadowRoot',async()=>{
 const list=await mount(),panel=document.createElement('div'),root=panel.attachShadow({mode:'open'});document.body.append(panel);root.append(list);await settled(list);row(list,'refresh').focus();list.state=state({items:[...list.state!.items].reverse()});await settled(list);await Promise.resolve();expect(row(list,'refresh').focusTarget!.matches(':focus')).toBe(true);expect(root.activeElement).toBe(list);
});
test('disconnect and later state generations cancel focus recovery while an owned child is still rendering',async()=>{
 const list=await mount(),outside=document.createElement('button');outside.textContent='Outside';document.body.append(outside);list.focus();let release!:(value:boolean)=>void;const gate=new Promise<boolean>(resolve=>{release=resolve;}),target=row(list,'general'),wait=vi.spyOn(target,'updateComplete','get').mockReturnValue(gate);
 list.state=state({label:'First update'});await list.updateComplete;list.remove();outside.focus();release(true);await Promise.resolve();await Promise.resolve();wait.mockRestore();expect(document.activeElement).toBe(outside);
 document.body.append(list);await settled(list);list.focus();let finish!:(value:boolean)=>void;const nextGate=new Promise<boolean>(resolve=>{finish=resolve;}),nextWait=vi.spyOn(row(list,'general'),'updateComplete','get').mockReturnValue(nextGate);list.state=state({label:'Second update'});await list.updateComplete;list.state=state({label:'Third update'});await list.updateComplete;outside.focus();finish(true);await Promise.resolve();await Promise.resolve();nextWait.mockRestore();await settled(list);expect(document.activeElement).toBe(outside);
});

test('pending list updates revoke modified native links before the next render',async()=>{
 const list=await mount(),first=row(list,'general'),removed=row(list,'areas');
 const activate=(row:HaInteractiveRow)=>{const event=new MouseEvent('click',{button:0,ctrlKey:true,bubbles:true,composed:true,cancelable:true});row.focusTarget!.dispatchEvent(event);return event.defaultPrevented;};
 list.state=state({items:list.state!.items.filter(item=>item.id!=='areas').map(item=>({...item,disabled:item.id==='general'||item.disabled}))});
 expect(activate(first)).toBe(true);expect(activate(removed)).toBe(true);expect(first.focusTarget!.getAttribute('href')).toBe(null);expect(removed.focusTarget!.getAttribute('href')).toBe(null);await settled(list);expect(row(list,'general').state!.disabled).toBe(true);
});
