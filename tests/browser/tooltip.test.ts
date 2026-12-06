import '@vypdev/ha-ui/theme.css';
import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {tooltipState,TooltipInputError} from '../../packages/core/src/tooltip-contracts.js';
import {HaTooltip,registerTooltip,type TooltipRequestEvent} from '../../packages/core/src/components/tooltip.js';
import {registerIconButton} from '../../packages/core/src/components/icon-button.js';

const state=(patch:Record<string,unknown>={})=>tooltipState({content:'Additional information',...patch});
async function mount(patch:Record<string,unknown>={},accept=false){
 registerTooltip();const tooltip=document.createElement('vyp-ha-tooltip'),button=document.createElement('button');button.type='button';button.textContent='More information';tooltip.append(button);tooltip.state=state(patch);document.body.append(tooltip);await tooltip.updateComplete;
 const seen:TooltipRequestEvent[]=[];tooltip.addEventListener('ha-tooltip-request',event=>{seen.push(event);if(accept&&!event.defaultPrevented)tooltip.state=state({...tooltip.state,open:event.detail.open});});return{tooltip,button,seen};
}
const pointer=(target:HTMLElement,type:string,options:PointerEventInit={})=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,composed:true,pointerType:'mouse',...options}));
// A real mouse at the runner's default (0,0) otherwise hovers the first native button.
// Put it beyond the popup's viewport inset before testing synthetic touch/focus/gap inputs.
beforeEach(async()=>{const neutral=document.createElement('div');neutral.style.cssText='position:fixed;right:0;bottom:0;width:4px;height:4px';document.body.append(neutral);await userEvent.hover(neutral);});
afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();document.body.replaceChildren();});

test('empty construction, canonical registration and validated replacement preserve accepted UI',async()=>{
 registerTooltip();expect(registerTooltip()).toBe(HaTooltip);expect(()=>registerTooltip({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
 const tooltip=new HaTooltip();document.body.append(tooltip);await tooltip.updateComplete;expect(tooltip.state).toBe(undefined);expect(tooltip.anchor).toBe(null);expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
 const {tooltip:pop}=await mount(),accepted=pop.state;expect(()=>{pop.state={} as typeof accepted&{};}).toThrow(TooltipInputError);expect(pop.state).toBe(accepted);
 const outside=document.createElement('button');expect(()=>{pop.anchor=outside;}).toThrow(TooltipInputError);expect(()=>{pop.anchor={} as HTMLElement;}).toThrow(TooltipInputError);expect(pop.anchor).toBe(null);
});
test('the actual native trigger keeps its name and a literal supplementary description',async()=>{
 const {tooltip,button}=await mount({content:'Help <b>literal</b> 🧹'}),description=tooltip.descriptionElement;
 expect(description.role).toBe('tooltip');expect(description.textContent).toBe('Help <b>literal</b> 🧹');expect(description.querySelector('b')).toBe(null);expect(button.ariaDescribedByElements).toEqual([description]);
 await expect.element(button).toHaveAccessibleName('More information');expect(button.ariaDescribedByElements?.[0].textContent).toBe('Help <b>literal</b> 🧹');
 expect(description.matches(':popover-open')).toBe(false);tooltip.state=state({content:'Ayuda',open:true});await tooltip.updateComplete;expect(description.matches(':popover-open')).toBe(true);expect(document.activeElement).not.toBe(description);expect(button.ariaDescribedByElements?.[0].textContent).toBe('Ayuda');
});
test('focus requests immediately, remains controlled and Escape closes once without moving focus',async()=>{
 const {tooltip,button,seen}=await mount();button.focus();expect(seen.map(event=>event.detail)).toEqual([{open:true,reason:'focus'}]);expect(tooltip.state!.open).toBe(false);expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
 const request=seen[0];expect(request.bubbles&&request.composed&&request.cancelable&&Object.isFrozen(request.detail)).toBe(true);
 tooltip.state=state({open:true});await tooltip.updateComplete;const escape=new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true});button.dispatchEvent(escape);expect(escape.defaultPrevented).toBe(true);expect(seen.at(-1)!.detail).toEqual({open:false,reason:'escape'});expect(document.activeElement).toBe(button);
 tooltip.state=state();await tooltip.updateComplete;pointer(button,'pointerover');await new Promise(resolve=>setTimeout(resolve,370));expect(seen).toHaveLength(2);
 button.blur();await new Promise(resolve=>setTimeout(resolve,0));button.focus();expect(seen.at(-1)!.detail).toEqual({open:true,reason:'focus'});
});
test('HA hover delays allow moving onto the tooltip and preserve a focused trigger on pointer leave',async()=>{
 const {tooltip,button,seen}=await mount({},true);vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
 pointer(button,'pointerover');await vi.advanceTimersByTimeAsync(349);expect(seen).toEqual([]);await vi.advanceTimersByTimeAsync(1);await tooltip.updateComplete;expect(seen[0].detail).toEqual({open:true,reason:'hover'});
 pointer(button,'pointerout',{relatedTarget:tooltip.descriptionElement});await vi.advanceTimersByTimeAsync(200);expect(seen).toHaveLength(1);
 pointer(tooltip.descriptionElement,'pointerover');pointer(tooltip.descriptionElement,'pointerout');await vi.advanceTimersByTimeAsync(149);expect(seen).toHaveLength(1);await vi.advanceTimersByTimeAsync(1);expect(seen.at(-1)!.detail).toEqual({open:false,reason:'leave'});
 button.focus();pointer(button,'pointerover');pointer(button,'pointerout');await vi.advanceTimersByTimeAsync(200);expect(tooltip.state!.open).toBe(true);button.blur();await vi.advanceTimersByTimeAsync(0);expect(seen.at(-1)!.detail).toEqual({open:false,reason:'blur'});
});
test('press and outside dismissal do not take focus, and touch hover never opens the tooltip',async()=>{
 const {tooltip,button,seen}=await mount({},true);pointer(button,'pointerover',{pointerType:'touch'});pointer(button,'pointerout',{pointerType:'touch'});await new Promise(resolve=>setTimeout(resolve,370));expect(seen).toEqual([]);
 button.focus();expect(tooltip.state!.open).toBe(true);pointer(button,'pointerdown');expect(seen.at(-1)!.detail).toEqual({open:false,reason:'press'});pointer(button,'pointerover');await new Promise(resolve=>setTimeout(resolve,370));expect(tooltip.state!.open).toBe(false);
 pointer(button,'pointerout');button.blur();button.focus();expect(tooltip.state!.open).toBe(true);pointer(document.body,'pointerdown');expect(seen.at(-1)!.detail).toEqual({open:false,reason:'outside'});expect(document.activeElement).toBe(button);
});
test('disabled state and native disabled targets prevent opening and retain accepted visibility separately',async()=>{
 const {tooltip,button,seen}=await mount({disabled:true},true);button.focus();expect(seen).toEqual([]);expect(button.ariaDescribedByElements??[]).toEqual([]);
 tooltip.state=state();button.blur();button.focus();await tooltip.updateComplete;expect(tooltip.descriptionElement.matches(':popover-open')).toBe(true);
 button.disabled=true;await vi.waitFor(()=>expect(seen.at(-1)!.detail).toEqual({open:false,reason:'unavailable'}));expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
 button.disabled=false;await new Promise<void>(resolve=>queueMicrotask(resolve));tooltip.state=state({disabled:true,open:true});await tooltip.updateComplete;expect(tooltip.state!.open).toBe(true);expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
});
test('existing description IDREF is restored and application edits are never overwritten on cleanup',async()=>{
 const help=document.createElement('span');help.id='existing-help';help.textContent='Existing help';document.body.append(help);
 const {tooltip,button}=await mount();tooltip.remove();button.setAttribute('aria-describedby',help.id);document.body.append(tooltip);await tooltip.updateComplete;
 expect(button.ariaDescribedByElements).toEqual([help,tooltip.descriptionElement]);tooltip.remove();expect(button.getAttribute('aria-describedby')).toBe('existing-help');expect(button.getRootNode()).toBe(tooltip);
 document.body.append(tooltip);await tooltip.updateComplete;expect(button.ariaDescribedByElements).toEqual([help,tooltip.descriptionElement]);button.setAttribute('aria-describedby','application-replacement');tooltip.remove();expect(button.getAttribute('aria-describedby')).toBe('application-replacement');
 document.body.append(tooltip);await tooltip.updateComplete;button.setAttribute('aria-describedby',help.id+' '+tooltip.descriptionElement.id);tooltip.remove();expect(button.getAttribute('aria-describedby')).toBe(help.id);document.body.append(tooltip);await tooltip.updateComplete;expect(button.ariaDescribedByElements).toEqual([help,tooltip.descriptionElement]);
});
test('composed focus discovers an actual native button inside a shipped custom control',async()=>{
 registerTooltip();registerIconButton();const tooltip=document.createElement('vyp-ha-tooltip'),icon=document.createElement('vyp-ha-icon-button');icon.state={label:'More information'} as typeof icon.state;tooltip.append(icon);tooltip.state=state();document.body.append(tooltip);await tooltip.updateComplete;await icon.updateComplete;
 const native=icon.shadowRoot!.querySelector('button')!;icon.focus();expect(native.ariaDescribedByElements).toEqual([tooltip.descriptionElement]);await expect.element(native).toHaveAccessibleName('More information');expect(native.ariaDescribedByElements?.[0].textContent).toBe('Additional information');
 tooltip.anchor=native;expect(tooltip.anchor).toBe(native);tooltip.anchor=null;expect(tooltip.anchor).toBe(null);tooltip.remove();expect(native.ariaDescribedByElements??[]).toEqual([]);
});
test('disconnection retires pending hover timers, listeners and descriptions; remount has one owner',async()=>{
 const {tooltip,button,seen}=await mount({},true);vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});pointer(button,'pointerover');tooltip.remove();await vi.advanceTimersByTimeAsync(500);expect(seen).toEqual([]);expect(button.ariaDescribedByElements??[]).toEqual([]);
 pointer(button,'pointerover');button.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));await vi.advanceTimersByTimeAsync(500);expect(seen).toEqual([]);
 document.body.append(tooltip);await tooltip.updateComplete;pointer(button,'pointerover');await vi.advanceTimersByTimeAsync(350);expect(seen).toHaveLength(1);tooltip.remove();expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
});
test('removed native targets and owned surface replacement cannot leave an orphaned visible popover',async()=>{
 const {tooltip,button,seen}=await mount({open:true},true),surface=tooltip.descriptionElement;expect(surface.matches(':popover-open')).toBe(true);surface.remove();await vi.waitFor(()=>expect(surface.parentNode).toBe(tooltip));
 button.remove();await vi.waitFor(()=>expect(surface.matches(':popover-open')).toBe(false));expect(seen.at(-1)!.detail).toEqual({open:false,reason:'unavailable'});
 const first=document.createElement('button'),second=document.createElement('button');first.textContent='First';second.textContent='Second';tooltip.append(first,second);await new Promise<void>(resolve=>queueMicrotask(resolve));expect(first.ariaDescribedByElements??[]).toEqual([]);first.focus();expect(first.ariaDescribedByElements).toEqual([surface]);second.focus();expect(first.ariaDescribedByElements??[]).toEqual([]);expect(second.ariaDescribedByElements).toEqual([surface]);
});
test('a tooltip in application Shadow DOM describes its real native target and leaves Tab order unchanged',async()=>{
 registerTooltip();const app=document.createElement('div'),root=app.attachShadow({mode:'open'});document.body.append(app);const tooltip=document.createElement('vyp-ha-tooltip'),button=document.createElement('button'),after=document.createElement('button');button.textContent='Help';after.textContent='After';tooltip.append(button);tooltip.state=state({open:true});root.append(tooltip,after);await tooltip.updateComplete;
 expect(button.ariaDescribedByElements).toEqual([tooltip.descriptionElement]);expect(button.ariaDescribedByElements?.[0].textContent).toBe('Additional information');button.focus();await userEvent.keyboard('{Tab}');expect(root.activeElement).toBe(after);
});

test('noninteractive projected content and queued slot events after removal cannot create a trigger',async()=>{
 const {tooltip,button,seen}=await mount();button.remove();const span=document.createElement('span');span.textContent='Supplemental decoration';tooltip.append(span);await new Promise<void>(resolve=>queueMicrotask(resolve));pointer(span,'pointerover');span.dispatchEvent(new FocusEvent('focusin',{bubbles:true,composed:true}));pointer(tooltip,'pointerover');tooltip.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));expect(seen).toEqual([]);
 const slot=tooltip.shadowRoot!.querySelector('slot')!;tooltip.remove();slot.dispatchEvent(new Event('slotchange'));expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
});
test('native IDREF additions and an initially empty attribute survive removal of the owned help',async()=>{
 const {tooltip,button}=await mount();tooltip.remove();button.setAttribute('aria-describedby','');document.body.append(tooltip);await tooltip.updateComplete;tooltip.state=state({disabled:true});expect(button.getAttribute('aria-describedby')).toBe('');
});
test('reflected descriptions inside a native ShadowRoot restore the original IDREF and preserve later application references',async()=>{
 registerTooltip();registerIconButton();const tooltip=document.createElement('vyp-ha-tooltip'),icon=document.createElement('vyp-ha-icon-button');icon.state={label:'Help'} as typeof icon.state;tooltip.append(icon);tooltip.state=state();document.body.append(tooltip);await tooltip.updateComplete;await icon.updateComplete;const native=icon.shadowRoot!.querySelector('button')!,help=document.createElement('span'),extra=document.createElement('span');help.id='native-help';help.textContent='Native help';extra.textContent='New application help';icon.shadowRoot!.append(help,extra);native.setAttribute('aria-describedby',help.id);tooltip.anchor=native;expect(native.ariaDescribedByElements).toEqual([help,tooltip.descriptionElement]);
 tooltip.state=state({disabled:true});expect(native.getAttribute('aria-describedby')).toBe(help.id);expect(native.ariaDescribedByElements).toEqual([help]);tooltip.state=state();native.ariaDescribedByElements=[tooltip.descriptionElement,help,extra];tooltip.state=state({disabled:true});expect(native.ariaDescribedByElements).toEqual([help,extra]);
 tooltip.state=state();native.ariaDescribedByElements=[extra];tooltip.state=state({disabled:true});expect(native.ariaDescribedByElements).toEqual([extra]);tooltip.state=state();native.ariaDescribedByElements=null;tooltip.state=state({disabled:true});expect(native.ariaDescribedByElements??[]).toEqual([]);
});
test('a queued canceled hover callback cannot erase or emit the replacement request',async()=>{
 const {tooltip,button,seen}=await mount({},true);vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});const timers=vi.spyOn(globalThis,'setTimeout');pointer(button,'pointerover');const old=timers.mock.calls.find(([,delay])=>delay===350)![0] as ()=>void;tooltip.state=state({content:'Updated help'});pointer(button,'pointerover');old();expect(seen).toEqual([]);await vi.advanceTimersByTimeAsync(350);expect(seen).toHaveLength(1);
 tooltip.state=state();pointer(button,'pointerover');const detached=timers.mock.calls.filter(([,delay])=>delay===350).at(-1)![0] as ()=>void;tooltip.remove();detached();expect(seen).toHaveLength(1);
});
test('external popover dismissal and a synchronously hidden anchor report unavailability',async()=>{
 const {tooltip,button,seen}=await mount({open:true},true);tooltip.descriptionElement.hidePopover();await vi.waitFor(()=>expect(seen.at(-1)!.detail).toEqual({open:false,reason:'unavailable'}));tooltip.state=state({open:true});button.style.display='none';window.dispatchEvent(new Event('resize'));expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);expect(seen.filter(event=>event.detail.reason==='unavailable')).toHaveLength(2);
});
test('Escape dismisses the latest visible tooltip and leaves older tooltips and focus intact',async()=>{
 const first=await mount({open:true},true),second=await mount({open:true},true);document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true,bubbles:true}));expect(first.tooltip.state!.open).toBe(true);expect(second.tooltip.state!.open).toBe(false);document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true,bubbles:true}));expect(first.tooltip.state!.open).toBe(false);expect(first.seen).toHaveLength(1);expect(second.seen).toHaveLength(1);
});
test('a removed explicit anchor cannot be rebound by later events or describe an external control',async()=>{
 const {tooltip,button,seen}=await mount({open:true},true);tooltip.anchor=button;button.focus();document.body.append(button);await vi.waitFor(()=>expect(tooltip.state!.open).toBe(false));expect(button.ariaDescribedByElements??[]).toEqual([]);const span=document.createElement('span');span.textContent='Other content';tooltip.append(span);pointer(span,'pointerover');span.dispatchEvent(new FocusEvent('focusin',{bubbles:true,composed:true}));expect(button.ariaDescribedByElements??[]).toEqual([]);expect(seen).toHaveLength(1);tooltip.anchor=null;
});
test('an existing application ID never receives the owned tooltip relation by collision',async()=>{
 registerTooltip();const tooltip=document.createElement('vyp-ha-tooltip'),button=document.createElement('button'),existing=document.createElement('span');existing.id=tooltip.descriptionElement.id;existing.textContent='Unrelated application help';document.body.append(existing);button.textContent='Help';tooltip.append(button);tooltip.state=state();document.body.append(tooltip);await tooltip.updateComplete;expect(tooltip.descriptionElement.id).not.toBe(existing.id);expect(button.ariaDescribedByElements).toEqual([tooltip.descriptionElement]);expect(button.getAttribute('aria-describedby')).not.toBe(existing.id);
});
test('an unsupported description API rejects an explicit anchor before changing accepted configuration',()=>{
 registerTooltip();const tooltip=document.createElement('vyp-ha-tooltip'),button=document.createElement('button');tooltip.append(button);let owner:object|null=Object.getPrototypeOf(button);while(owner&&!Object.hasOwn(owner,'ariaDescribedByElements'))owner=Object.getPrototypeOf(owner);const descriptor=Object.getOwnPropertyDescriptor(owner!,'ariaDescribedByElements')!;expect(descriptor.configurable).toBe(true);Reflect.deleteProperty(owner!,'ariaDescribedByElements');try{expect(()=>{tooltip.anchor=button;}).toThrow('tooltip_description_requires_element_reflection');expect(tooltip.anchor).toBe(null);}finally{Object.defineProperty(owner!,'ariaDescribedByElements',descriptor);}
});
test('slow pointer travel across the real gap keeps help open; leaving the bridge dismisses after the HA delay',async()=>{
 const {tooltip,button,seen}=await mount({content:'Help',placement:'bottom',open:true},true);vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});const a=button.getBoundingClientRect(),b=tooltip.descriptionElement.getBoundingClientRect();pointer(button,'pointerout');pointer(document.body,'pointermove',{clientX:(a.left+a.right+b.left+b.right)/4,clientY:(a.bottom+b.top)/2});await vi.advanceTimersByTimeAsync(500);expect(tooltip.state!.open).toBe(true);expect(seen).toEqual([]);
 pointer(document.body,'pointermove',{pointerType:'touch',clientX:0,clientY:0});await vi.advanceTimersByTimeAsync(500);expect(tooltip.state!.open).toBe(true);pointer(tooltip.descriptionElement,'pointermove');pointer(button,'pointermove');pointer(document.body,'pointermove',{clientX:window.innerWidth,clientY:window.innerHeight});await vi.advanceTimersByTimeAsync(149);expect(tooltip.state!.open).toBe(true);await vi.advanceTimersByTimeAsync(1);expect(tooltip.state!.open).toBe(false);expect(seen.at(-1)!.detail).toEqual({open:false,reason:'leave'});
});
test('an explicit trigger never opens help for another independent control in the same wrapper',async()=>{
 const {tooltip,button,seen}=await mount({},true),other=document.createElement('button');other.textContent='Other command';tooltip.append(other);tooltip.anchor=button;button.focus();await tooltip.updateComplete;expect(tooltip.state!.open).toBe(true);other.focus();await vi.waitFor(()=>expect(tooltip.state!.open).toBe(false));pointer(other,'pointerover');expect(other.ariaDescribedByElements??[]).toEqual([]);expect(seen.map(event=>event.detail.reason)).toEqual(['focus','blur']);
});
test('oversized literal help scrolls only when necessary and returns to the original non-scrolling paint when it fits',async()=>{
 const viewport=Object.assign(new EventTarget(),{width:320,height:100,offsetLeft:0,offsetTop:0});vi.stubGlobal('visualViewport',viewport);
 try{const content='Ayuda '.repeat(170),{tooltip}=await mount({content,open:true}),surface=tooltip.descriptionElement;expect(surface.textContent).toBe(content);expect(surface.style.overflow).toBe('auto');expect(surface.scrollHeight).toBeGreaterThan(surface.clientHeight);expect(surface.getBoundingClientRect().height).toBeLessThanOrEqual(84);tooltip.state=state({content:'Help',open:true});await tooltip.updateComplete;expect(surface.style.overflow).toBe('visible');expect(surface.scrollHeight).toBe(surface.clientHeight);}finally{vi.unstubAllGlobals();}
});
test('accepted programmatic help and keyboard focus are not dismissed by unrelated pointer movement',async()=>{
 const {tooltip,button,seen}=await mount({open:true},true);vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});const outside={clientX:window.innerWidth,clientY:window.innerHeight};pointer(document.body,'pointermove',outside);await vi.advanceTimersByTimeAsync(200);expect(seen).toEqual([]);button.focus();pointer(button,'pointermove');pointer(document.body,'pointermove',outside);await vi.advanceTimersByTimeAsync(200);expect(tooltip.state!.open).toBe(true);expect(seen).toEqual([]);button.blur();await vi.advanceTimersByTimeAsync(0);expect(tooltip.state!.open).toBe(false);expect(seen.at(-1)!.detail.reason).toBe('blur');
});
test('an explicit native anchor configured before connection still observes later availability changes',async()=>{
 registerTooltip();const tooltip=document.createElement('vyp-ha-tooltip'),button=document.createElement('button'),seen:TooltipRequestEvent[]=[];button.textContent='Help';tooltip.append(button);tooltip.state=state({open:true});tooltip.anchor=button;tooltip.addEventListener('ha-tooltip-request',event=>{seen.push(event);tooltip.state=state({...tooltip.state,open:event.detail.open});});document.body.append(tooltip);await tooltip.updateComplete;expect(tooltip.descriptionElement.matches(':popover-open')).toBe(true);button.disabled=true;await vi.waitFor(()=>expect(tooltip.state!.open).toBe(false));expect(seen).toHaveLength(1);expect(seen[0].detail.reason).toBe('unavailable');
});
test('a stale composed focus path cannot attach a description to a native control moved outside by its owner',async()=>{
 registerTooltip();const tooltip=document.createElement('vyp-ha-tooltip'),composite=document.createElement('div'),root=composite.attachShadow({mode:'open'}),button=document.createElement('button'),seen:TooltipRequestEvent[]=[];button.textContent='Portal control';root.append(button);tooltip.append(composite);tooltip.state=state();document.body.append(tooltip);await tooltip.updateComplete;await new Promise<void>(resolve=>queueMicrotask(resolve));tooltip.addEventListener('ha-tooltip-request',event=>seen.push(event));tooltip.addEventListener('focusin',()=>document.body.append(button),{capture:true,once:true});button.focus();await new Promise<void>(resolve=>queueMicrotask(resolve));expect(button.parentNode).toBe(document.body);expect(button.ariaDescribedByElements??[]).toEqual([]);expect(seen).toEqual([]);expect(tooltip.descriptionElement.matches(':popover-open')).toBe(false);
});
