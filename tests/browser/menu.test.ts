import '@vypdev/ha-ui/theme.css';
import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {HaMenu,registerMenu,type MenuRequestEvent,type MenuSelectEvent} from '../../packages/core/src/components/menu.js';
import {menuState,MenuInputError} from '../../packages/core/src/menu-contracts.js';
import type {HaButton} from '../../packages/core/src/components/button.js';
const state=(patch:Record<string,unknown>={})=>menuState({label:'Application actions',items:[{id:'one',label:'Áreas'},{id:'off',label:'Disabled',disabled:true},{id:'link',label:'Backup',href:'#backup'},{id:'last',label:'Browse',danger:true}],...patch});
const trigger=(menu:HaMenu)=>menu.shadowRoot!.querySelector<HaButton>('[data-trigger]')!.shadowRoot!.querySelector('button')!;
const surface=(menu:HaMenu)=>menu.shadowRoot!.querySelector<HTMLElement>('[role=menu]')!;
const popover=(menu:HaMenu)=>surface(menu).closest<HTMLElement>('[popover]')!;
const opened=(menu:HaMenu)=>popover(menu).matches(':popover-open');
const active=(menu:HaMenu)=>menu.shadowRoot!.activeElement?.getAttribute('data-item');
async function settled(menu:HaMenu){await menu.updateComplete;await menu.shadowRoot!.querySelector<HaButton>('[data-trigger]')!.updateComplete;await Promise.resolve();}
async function mount(patch:Record<string,unknown>={},accept=true){registerMenu();const menu=document.createElement('vyp-ha-menu'),requests:MenuRequestEvent[]=[],selects:MenuSelectEvent[]=[];menu.state=state(patch);menu.addEventListener('ha-menu-request',event=>{requests.push(event);if(accept&&!event.defaultPrevented)menu.state=state({...menu.state,open:event.detail.open});});menu.addEventListener('ha-menu-select',event=>selects.push(event));document.body.append(menu);await settled(menu);return{menu,requests,selects};}
beforeEach(async()=>{const neutral=document.createElement('div');neutral.style.cssText='position:fixed;right:0;bottom:0;width:4px;height:4px';document.body.append(neutral);await userEvent.hover(neutral);});
afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();document.body.replaceChildren();});
test('empty construction, canonical registration and invalid replacement preserve accepted configuration',async()=>{
 expect(registerMenu()).toBe(HaMenu);expect(registerMenu()).toBe(HaMenu);expect(()=>registerMenu({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
 const empty=new HaMenu();document.body.append(empty);await empty.updateComplete;expect(empty.state).toBe(undefined);expect(empty.shadowRoot!.querySelector('button')).toBe(null);
 const{menu}=await mount(),accepted=menu.state;expect(()=>{menu.state={} as typeof accepted&{};}).toThrow(MenuInputError);expect(menu.state).toBe(accepted);expect(opened(menu)).toBe(false);expect(trigger(menu).getAttribute('aria-haspopup')).toBe('menu');
});
test('the actual native trigger controls the real menu and ArrowDown opens with first enabled focus',async()=>{
 const{menu,requests}=await mount();
 const icon=menu.shadowRoot!.querySelector('[data-trigger]')!;
 const background=()=>getComputedStyle(icon,'::after');
 expect(icon.matches(':hover')).toBe(false);
 expect(background().content).toBe('none');
 trigger(menu).focus();await userEvent.keyboard('{ArrowDown}');await settled(menu);expect(opened(menu)).toBe(true);expect(active(menu)).toBe('one');expect(trigger(menu).ariaExpanded).toBe('true');expect(trigger(menu).ariaControlsElements).toEqual([surface(menu)]);expect(requests.map(event=>event.detail)).toEqual([{open:true,reason:'keyboard'}]);expect(Object.isFrozen(requests[0].detail)&&requests[0].cancelable&&requests[0].composed&&requests[0].bubbles).toBe(true);
 expect(background().content).toBe('""');
 expect(background().opacity).toBe('0.1');
 await userEvent.keyboard('{Escape}');await settled(menu);expect(menu.state!.open).toBe(false);expect(opened(menu)).toBe(false);expect((trigger(menu).getRootNode() as ShadowRoot).activeElement).toBe(trigger(menu));expect(requests.at(-1)!.detail.reason).toBe('escape');
 expect(background().content).toBe('none');
});
test('ArrowUp, arrows, Home and End wrap and skip disabled entries without activating them',async()=>{
 const{menu,selects}=await mount();trigger(menu).focus();await userEvent.keyboard('{ArrowUp}');await settled(menu);expect(active(menu)).toBe('last');await userEvent.keyboard('{ArrowDown}');await settled(menu);expect(active(menu)).toBe('one');await userEvent.keyboard('{ArrowDown}');await settled(menu);expect(active(menu)).toBe('link');await userEvent.keyboard('{ArrowUp}');await settled(menu);expect(active(menu)).toBe('one');await userEvent.keyboard('{End}');expect(active(menu)).toBe('last');await userEvent.keyboard('{Home}');expect(active(menu)).toBe('one');expect(selects).toEqual([]);expect(menu.shadowRoot!.querySelectorAll('[data-item][tabindex="0"]')).toHaveLength(1);
});
test('menu links keep the native focus outline and directional chevrons across groups',async()=>{
 const {menu,selects}=await mount({open:true,items:[
  {id:'link',label:'Details',href:'#details',navigationChevron:true},
  {id:'reload',label:'Reload',separatorBefore:true},
 ]});
 await settled(menu);
 const divider=surface(menu).querySelector<HTMLElement>('[role=separator]')!;
 const chevron=surface(menu).querySelector<SVGElement>('[part=navigation-chevron]')!;
 expect(divider.getBoundingClientRect().height).toBe(8);
 expect(divider.tabIndex).toBe(-1);
 expect(chevron.getAttribute('aria-hidden')).toBe('true');
 expect(chevron.getAttribute('focusable')).toBe('false');
 const visiblePaths=()=>[...chevron.querySelectorAll('path')].filter(path=>getComputedStyle(path).display!=='none');
 expect(visiblePaths().map(path=>path.getAttribute('data-direction'))).toEqual(['ltr']);
 menu.lang='ar';
 menu.dir='rtl';
 expect(visiblePaths().map(path=>path.getAttribute('d'))).toEqual(['M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z']);
 expect(getComputedStyle(chevron).transform).toBe('none');
 expect(active(menu)).toBe('link');
 await userEvent.keyboard('{ArrowDown}');
 expect(active(menu)).toBe('reload');
 await userEvent.keyboard('{Home}');
 const link=surface(menu).querySelector<HTMLAnchorElement>('a')!;
 expect(link.matches(':focus-visible')).toBe(true);
 expect(getComputedStyle(link).outlineOffset).toBe('0px');
 expect(selects).toEqual([]);
});
test('typeahead handles accents, multi-character prefixes, repeats and expiry without selecting',async()=>{
 const{menu,selects}=await mount({open:true});await settled(menu);await userEvent.keyboard('b');expect(active(menu)).toBe('link');await userEvent.keyboard('B');expect(active(menu)).toBe('last');await userEvent.keyboard('r');expect(active(menu)).toBe('last');await new Promise(resolve=>setTimeout(resolve,1010));await userEvent.keyboard('a');expect(active(menu)).toBe('one');expect(selects).toEqual([]);
});
test('native Enter and Space activate commands and links exactly once and return focus',async()=>{
 const{menu,requests,selects}=await mount({trigger:'button'});trigger(menu).focus();await userEvent.keyboard('{Enter}');await settled(menu);expect(active(menu)).toBe('one');await userEvent.keyboard('{Enter}');await settled(menu);expect(selects.map(event=>event.detail)).toEqual([{id:'one',kind:'action'}]);expect(menu.state!.open).toBe(false);expect((trigger(menu).getRootNode() as ShadowRoot).activeElement).toBe(trigger(menu));
 await userEvent.keyboard(' ');await settled(menu);await userEvent.keyboard('{ArrowDown}');const link=menu.shadowRoot!.querySelector<HTMLAnchorElement>('a')!;link.addEventListener('click',event=>event.preventDefault(),{once:true});await userEvent.keyboard(' ');await settled(menu);expect(selects.map(event=>event.detail)).toEqual([{id:'one',kind:'action'},{id:'link',kind:'navigation'}]);expect(requests.filter(event=>event.detail.reason==='select')).toHaveLength(2);expect(menu.state!.open).toBe(false);
});
test('visibility stays controlled and canceled opening, selection and Escape preserve accepted state',async()=>{
 const{menu,requests,selects}=await mount();menu.addEventListener('ha-menu-request',event=>event.preventDefault(),{capture:true,once:true});trigger(menu).click();await settled(menu);expect(requests).toHaveLength(1);expect(requests[0].defaultPrevented).toBe(true);expect(menu.state!.open).toBe(false);
 menu.state=state({open:true});await settled(menu);menu.addEventListener('ha-menu-select',event=>event.preventDefault(),{once:true});menu.shadowRoot!.querySelector<HTMLButtonElement>('[data-item=one]')!.click();await settled(menu);expect(selects).toHaveLength(1);expect(selects[0].defaultPrevented).toBe(true);expect(menu.state!.open).toBe(true);
 menu.addEventListener('ha-menu-request',event=>event.preventDefault(),{capture:true,once:true});await userEvent.keyboard('{Escape}');await settled(menu);expect(menu.state!.open).toBe(true);expect(opened(menu)).toBe(true);
 const controlled=await mount({},false);trigger(controlled.menu).click();await settled(controlled.menu);expect(controlled.requests).toHaveLength(1);expect(controlled.menu.state!.open).toBe(false);
});
test('outside pointer and Tab dismiss without trapping or reclaiming outside focus',async()=>{
 const{menu,requests}=await mount({open:true}),outside=document.createElement('button');outside.textContent='Outside';document.body.append(outside);await settled(menu);await userEvent.click(outside);await settled(menu);expect(menu.state!.open).toBe(false);expect(document.activeElement).toBe(outside);expect(requests.at(-1)!.detail.reason).toBe('outside');
 menu.state=state({open:true});await settled(menu);await userEvent.keyboard('{Tab}');await vi.waitFor(()=>expect(menu.state!.open).toBe(false));expect(document.activeElement).toBe(outside);expect(requests.at(-1)!.detail.reason).toBe('blur');
});
test('state changes immediately revoke disabled or obsolete links and recover owned focus',async()=>{
 const{menu,selects}=await mount({open:true});await settled(menu);await userEvent.keyboard('{ArrowDown}');expect(active(menu)).toBe('link');const link=menu.shadowRoot!.querySelector<HTMLAnchorElement>('a')!;
 menu.state=state({open:true,items:menu.state!.items.map(item=>({...item,disabled:item.id==='link'||item.disabled}))});expect(link.getAttribute('href')).toBe(null);const click=new MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true});expect(link.dispatchEvent(click)).toBe(false);expect(selects).toEqual([]);await settled(menu);expect(active(menu)).toBe('last');
 const nodes=menu.state!.items.filter(item=>item.id!=='last');menu.state=state({open:true,items:nodes});await settled(menu);expect(active(menu)).toBe('one');
});
test('all-disabled and disabled menus retain accepted data while exposing no enabled item',async()=>{
 const{menu,selects}=await mount({open:true,items:state().items.map(item=>({...item,disabled:true}))});await settled(menu);expect(menu.shadowRoot!.activeElement).toBe(surface(menu));await userEvent.keyboard('{ArrowDown}');expect(menu.shadowRoot!.activeElement).toBe(surface(menu));menu.shadowRoot!.querySelector('a')!.click();expect(selects).toEqual([]);
 menu.state=state({open:true,disabled:true});await settled(menu);expect(menu.state!.open).toBe(true);expect(opened(menu)).toBe(false);expect(trigger(menu).disabled).toBe(true);menu.state=state({open:true});await settled(menu);expect(opened(menu)).toBe(true);
});
test('reconciliation preserves a focused menu item without closing and reopening the native popover',async()=>{
 const{menu}=await mount({open:true});await settled(menu);const node=menu.shadowRoot!.querySelector('[data-item=one]')!,toggles:Event[]=[];expect(menu.shadowRoot!.querySelector('[data-trigger]')!.hasAttribute('data-menu-open')).toBe(true);expect(trigger(menu).hasAttribute('aria-pressed')).toBe(false);expect(getComputedStyle(menu.shadowRoot!.querySelector('[data-trigger]')!,'::after').opacity).toBe('0.1');popover(menu).addEventListener('beforetoggle',event=>toggles.push(event));menu.state=state({...menu.state,items:[...menu.state!.items].reverse()});await settled(menu);expect(menu.shadowRoot!.querySelector('[data-item=one]')).toBe(node);expect(menu.shadowRoot!.activeElement).toBe(node);expect(menu.shadowRoot!.querySelector('[data-trigger]')!.hasAttribute('data-menu-open')).toBe(true);expect(toggles).toEqual([]);
});
test('teardown closes the surface and prevents retained native controls from issuing new intents',async()=>{
 const{menu,requests,selects}=await mount({open:true});await settled(menu);const popup=popover(menu),item=menu.shadowRoot!.querySelector<HTMLButtonElement>('[data-item=one]')!,native=trigger(menu);menu.remove();expect(popup.matches(':popover-open')).toBe(false);item.click();native.click();menu.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));expect(requests).toEqual([]);expect(selects).toEqual([]);document.body.append(menu);await settled(menu);expect(opened(menu)).toBe(true);item.click();await settled(menu);expect(selects).toHaveLength(1);
});
test('natural document scrolling keeps the absolute top-layer menu aligned with its native trigger',async()=>{
 const {menu}=await mount({open:true}),height=document.documentElement.style.height;document.documentElement.style.height='2000px';
 try{const before=surface(menu).getBoundingClientRect().top;window.scrollTo(0,20);await vi.waitFor(()=>expect(window.scrollY).toBe(20));await vi.waitFor(()=>expect(surface(menu).getBoundingClientRect().top).toBeCloseTo(trigger(menu).getBoundingClientRect().bottom,3));expect(before-surface(menu).getBoundingClientRect().top).toBeCloseTo(20,3);expect(getComputedStyle(popover(menu)).position).toBe('absolute');expect(opened(menu)).toBe(true);}
 finally{window.scrollTo(0,0);document.documentElement.style.height=height;}
});
test('a viewport narrower than both menu insets requests closure', async () => {
 vi.spyOn(window.visualViewport!, 'width', 'get').mockReturnValue(16);
 const {menu, requests} = await mount({open:true});
 expect(opened(menu)).toBe(false);
 expect(requests.map(event=>event.detail.reason)).toEqual(['unavailable']);
});
test('long menus subtract the actual chosen-side safe area and retain scrolling',async()=>{
 const items=Array.from({length:24},(_,index)=>({id:String(index),label:'Application action '+index})),{menu}=await mount({open:true,items});await settled(menu);const bottom=Number.parseFloat(getComputedStyle(surface(menu)).maxHeight);menu.style.setProperty('--safe-area-inset-bottom','24px');menu.requestUpdate();await settled(menu);expect(Number.parseFloat(getComputedStyle(surface(menu)).maxHeight)).toBeCloseTo(bottom-24,3);expect(surface(menu).scrollHeight).toBeGreaterThan(surface(menu).clientHeight);
 const spacer=document.createElement('div');spacer.style.height=Math.max(30,innerHeight-180)+'px';menu.before(spacer);menu.state=state({open:true,placement:'top-start',items});await settled(menu);expect(popover(menu).dataset.placement).toBe('top-start');const top=Number.parseFloat(getComputedStyle(surface(menu)).maxHeight);menu.style.setProperty('--safe-area-inset-top','16px');menu.requestUpdate();await settled(menu);expect(Number.parseFloat(getComputedStyle(surface(menu)).maxHeight)).toBeCloseTo(top-16,3);expect(surface(menu).getBoundingClientRect().top).toBeGreaterThanOrEqual(10);
});
test('menu flips above its trigger when a reserved footer consumes the lower space',async()=>{
 vi.spyOn(window.visualViewport!,'height','get').mockReturnValue(514);
 const spacer=document.createElement('div');spacer.style.height='230px';document.body.append(spacer);
 const {menu}=await mount({trigger:'button',items:Array.from({length:5},(_,index)=>({id:String(index),label:'Feature '+index}))});
 menu.style.setProperty('--safe-area-inset-bottom','64px');
 menu.state=state({...menu.state,open:true});await settled(menu);
 expect(popover(menu).dataset.placement).toBe('top-start');
 const paint=menu.shadowRoot!.querySelector<HaButton>('[data-trigger]')!.shadowRoot!.querySelector<HTMLElement>('[part=surface]')!;
 expect(surface(menu).getBoundingClientRect().bottom).toBeLessThanOrEqual(paint.getBoundingClientRect().top);
 expect(surface(menu).getBoundingClientRect().top).toBeGreaterThanOrEqual(10);
});
test.each(['CSS zoom', 'unzoomed fallback'])('End and Home scroll the menu locally with %s', async mode => {
 const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'currentCSSZoom')!;
 if (mode === 'unzoomed fallback') Reflect.deleteProperty(Element.prototype, 'currentCSSZoom');
 try {
  const items = Array.from({length:24}, (_, index) => ({id:String(index), label:'Application action '+index}));
  const {menu, selects} = await mount({open:true, items});
  const popupMenu = surface(menu);
  popupMenu.style.maxHeight = '180px';
  if (mode === 'CSS zoom') {
   menu.style.zoom = '.8';
   expect(popupMenu.currentCSSZoom).toBeCloseTo(.8);
  }
  await userEvent.keyboard('{End}');
  expect(active(menu)).toBe('23');
  expect(popupMenu.scrollTop).toBeGreaterThan(0);
  const last = menu.shadowRoot!.querySelector('[data-item="23"]')!.getBoundingClientRect();
  expect(last.bottom).toBeLessThanOrEqual(popupMenu.getBoundingClientRect().bottom);
  await userEvent.keyboard('{Home}');
  expect(active(menu)).toBe('0');
  const first = menu.shadowRoot!.querySelector('[data-item="0"]')!.getBoundingClientRect();
  expect(first.top).toBeGreaterThanOrEqual(popupMenu.getBoundingClientRect().top);
  expect(popupMenu.scrollTop).toBeLessThanOrEqual(4);
  expect(selects).toEqual([]);
 } finally {
  if (mode === 'unzoomed fallback') Object.defineProperty(Element.prototype, 'currentCSSZoom', descriptor);
 }
});
test('pointer activation inside the surface issues selection and no outside dismissal',async()=>{
 const {menu,requests,selects}=await mount({open:true},false);await userEvent.click(menu.shadowRoot!.querySelector('[data-item=one]')!);expect(selects).toHaveLength(1);expect(requests.map(event=>event.detail.reason)).toEqual(['select']);expect(menu.state!.open).toBe(true);
});
test('modified native links and nonprimary clicks keep browser behavior without application selection',async()=>{
 const {menu,requests,selects}=await mount({open:true}),link=menu.shadowRoot!.querySelector<HTMLAnchorElement>('a')!,nativeDefaults:boolean[]=[];
 link.addEventListener('click',event=>{nativeDefaults.push(!event.defaultPrevented);event.preventDefault();});
 for(const modifiers of [{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{button:1}])link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,...modifiers}));
 menu.shadowRoot!.querySelector<HTMLButtonElement>('[data-item=one]')!.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:1}));
 expect(nativeDefaults).toEqual([true,true,true,true,true]);expect(selects).toEqual([]);expect(requests).toEqual([]);expect(menu.state!.open).toBe(true);expect(link.getAttribute('href')).toBe('#backup');
});
test('nested primitive events and stale detached trigger requests do not open a menu',async()=>{
 const {menu,requests}=await mount(),icon=menu.shadowRoot!.querySelector('svg')!;icon.dispatchEvent(new CustomEvent('ha-press-request',{bubbles:true,composed:true,cancelable:true}));expect(requests).toEqual([]);const control=menu.shadowRoot!.querySelector('[data-trigger]')!;menu.remove();control.dispatchEvent(new CustomEvent('ha-press-request',{bubbles:true,composed:true,cancelable:true}));expect(requests).toEqual([]);
});
test('disabled, composing, canceled and closed-surface key events preserve accepted state',async()=>{
 const {menu,requests,selects}=await mount({disabled:true});menu.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));menu.state=state({open:true});await settled(menu);const first=menu.shadowRoot!.querySelector('[data-item=one]')!;first.dispatchEvent(new KeyboardEvent('keydown',{key:'End',isComposing:true,bubbles:true,composed:true}));const canceled=new KeyboardEvent('keydown',{key:'End',bubbles:true,composed:true,cancelable:true});canceled.preventDefault();first.dispatchEvent(canceled);expect(active(menu)).toBe('one');await userEvent.keyboard(' ');expect(selects).toHaveLength(1);expect(menu.state!.open).toBe(false);first.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,composed:true}));expect(requests.map(event=>event.detail.reason)).toEqual(['select']);
});
test('an already open trigger can request either focus edge and decorative icons remain inert',async()=>{
 const {menu,requests}=await mount({open:true,items:state().items.map(item=>({...item,iconPath:'M3 11H21V13H3Z'}))});trigger(menu).focus();await userEvent.keyboard('{ArrowUp}');expect(active(menu)).toBe('last');trigger(menu).focus();await userEvent.keyboard('{ArrowDown}');expect(active(menu)).toBe('one');expect(requests).toEqual([]);expect(menu.shadowRoot!.querySelector('.icon')!.getAttribute('aria-hidden')).toBe('true');expect(menu.shadowRoot!.querySelector('.icon svg')!.getAttribute('focusable')).toBe('false');
});
test('typeahead bounds an unmatched prefix and an expired queued callback cannot erase newer typing',async()=>{
 const {menu,selects}=await mount({open:true});await userEvent.keyboard('{End}');await userEvent.keyboard('xz'.repeat(128)+'a');expect(active(menu)).toBe('one');await new Promise(resolve=>setTimeout(resolve,1010));await userEvent.keyboard('ar');expect(active(menu)).toBe('one');expect(selects).toEqual([]);
 menu.state=state({open:true,items:[{id:'a',label:'Alpha'},{id:'b',label:'Beta'},{id:'r',label:'Bravo'}]});await settled(menu);await new Promise(resolve=>setTimeout(resolve,1010));const queued:(()=>void)[]=[],schedule=globalThis.setTimeout.bind(globalThis);vi.spyOn(globalThis,'setTimeout').mockImplementation((handler,delay,...args)=>{if(delay===1000&&typeof handler==='function')queued.push(()=>Reflect.apply(handler,window,args));return schedule(handler,delay,...args);});await userEvent.keyboard('b');await userEvent.keyboard('r');expect(active(menu)).toBe('r');expect(queued).toHaveLength(2);queued[0]();await userEvent.keyboard('a');expect(active(menu)).toBe('r');menu.remove();queued.at(-1)!();expect(selects).toEqual([]);
});
test('hiding the actual trigger dismisses its unavailable popup without retaining floating content',async()=>{
 const {menu,requests}=await mount({open:true});menu.shadowRoot!.querySelector<HTMLElement>('[data-trigger]')!.style.display='none';await vi.waitFor(()=>expect(menu.state!.open).toBe(false));expect(opened(menu)).toBe(false);expect(requests.map(event=>event.detail.reason)).toEqual(['unavailable']);
});
test('changing the accepted trigger renderer keeps the open menu bound to its new actual native control',async()=>{
 const {menu,requests}=await mount({open:true}),previous=trigger(menu);menu.state=state({open:true,trigger:'button'});await settled(menu);const next=trigger(menu);expect(next).not.toBe(previous);expect(previous.isConnected).toBe(false);expect(next.ariaControlsElements).toEqual([surface(menu)]);expect(next.ariaExpanded).toBe('true');expect(opened(menu)).toBe(true);expect(requests).toEqual([]);
});
test('a text trigger anchors the popup to its visible HA surface while retaining the larger native hit target',async()=>{
 const {menu}=await mount({open:true,trigger:'button'}),native=trigger(menu),paint=menu.shadowRoot!.querySelector('[data-trigger]')!.shadowRoot!.querySelector('[part=surface]')!;expect(native.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);expect(surface(menu).getBoundingClientRect().top).toBeCloseTo(paint.getBoundingClientRect().bottom,3);expect(native.ariaControlsElements).toEqual([surface(menu)]);
});
