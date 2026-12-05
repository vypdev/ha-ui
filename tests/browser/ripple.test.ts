import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {LitElement,css,html,nothing} from 'lit';
import {RippleController,rippleStyles,rippleTemplate} from '../../packages/core/src/components/ripple.js';

class RippleFixture extends LitElement{
 static properties={disabled:{type:Boolean},show:{type:Boolean},paint:{type:Boolean}};
 static styles=[css`:host{display:block;width:200px}.control{position:relative;display:block;width:200px;height:44px;padding:0;border:0}`,rippleStyles];
 declare disabled:boolean;declare show:boolean;declare paint:boolean;
 constructor(){super();this.disabled=false;this.show=true;this.paint=true;}
 readonly ripple=new RippleController(this,{control:()=>this.shadowRoot?.querySelector('button')??null,disabled:()=>this.disabled});
 render(){return this.show?html`<button class="control" ?disabled=${this.disabled}>${this.paint?rippleTemplate():nothing}Action</button>`:nothing;}
}
customElements.define('test-row-ripple',RippleFixture);
let host:RippleFixture;
const control=()=>host.shadowRoot!.querySelector('button')!;
const pressed=()=>host.shadowRoot!.querySelector('.ripple-surface')!.classList.contains('pressed');
const hovered=()=>host.shadowRoot!.querySelector('.ripple-surface')!.classList.contains('hovered');
const pointer=(type:string,patch:PointerEventInit={})=>control().dispatchEvent(new PointerEvent(type,{isPrimary:true,pointerId:1,pointerType:'mouse',buttons:type==='pointerdown'?1:0,...patch}));
beforeEach(async()=>{host=new RippleFixture();document.body.append(host);await host.updateComplete;vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});});
afterEach(()=>{host.remove();vi.useRealTimers();document.body.replaceChildren();});

test('mouse hover, held press and keyboard click use the original minimum visual hold',async()=>{
 pointer('pointerenter');expect(hovered()).toBe(true);pointer('pointerdown');expect(pressed()).toBe(true);pointer('pointerup');control().click();expect(pressed()).toBe(true);
 await vi.advanceTimersByTimeAsync(224);expect(pressed()).toBe(true);await vi.advanceTimersByTimeAsync(1);expect(pressed()).toBe(false);pointer('pointerleave');expect(hovered()).toBe(false);
 control().click();expect(pressed()).toBe(true);await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);expect(vi.getTimerCount()).toBe(0);
});
test('touch scroll cancellation never starts a delayed press; quick taps and held touches do',async()=>{
 pointer('pointerdown',{pointerType:'touch'});expect(pressed()).toBe(false);await vi.advanceTimersByTimeAsync(149);pointer('pointercancel',{pointerType:'touch'});await vi.advanceTimersByTimeAsync(1);expect(pressed()).toBe(false);expect(vi.getTimerCount()).toBe(0);
 pointer('pointerdown',{pointerType:'touch'});pointer('pointerup',{pointerType:'touch'});expect(pressed()).toBe(true);control().click();await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);
 pointer('pointerdown',{pointerType:'touch'});await vi.advanceTimersByTimeAsync(150);expect(pressed()).toBe(true);pointer('pointerup',{pointerType:'touch'});control().click();await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);
});
test('a later press owns its visual state and release timer',async()=>{
 control().click();await vi.advanceTimersByTimeAsync(100);control().click();await vi.advanceTimersByTimeAsync(125);expect(pressed()).toBe(true);await vi.advanceTimersByTimeAsync(100);expect(pressed()).toBe(false);
 pointer('pointerdown');await vi.advanceTimersByTimeAsync(225);pointer('pointerleave');expect(pressed()).toBe(false);expect(hovered()).toBe(false);expect(vi.getTimerCount()).toBe(0);
});
test('secondary pointers, right buttons and touch hover do not change paint',async()=>{
 pointer('pointerenter',{isPrimary:false});pointer('pointerdown',{buttons:2});pointer('pointerenter',{pointerType:'touch'});pointer('pointerleave',{pointerType:'touch'});expect(hovered()).toBe(false);expect(pressed()).toBe(false);
 pointer('pointerdown');pointer('pointerleave',{pointerId:2});expect(pressed()).toBe(true);control().dispatchEvent(new Event('contextmenu'));await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);
 host.ripple.handleEvent(new Event('unrelated'));host.ripple.handleEvent(new PointerEvent('pointermove',{isPrimary:true,buttons:1}));expect(pressed()).toBe(false);
});
test('disabling, replacing and disconnecting controls release all owned timers and former listeners',async()=>{
 pointer('pointerdown',{pointerType:'touch'});host.disabled=true;await host.updateComplete;expect(vi.getTimerCount()).toBe(0);control().dispatchEvent(new MouseEvent('click'));expect(pressed()).toBe(false);
 host.disabled=false;await host.updateComplete;control().click();expect(vi.getTimerCount()).toBe(1);const former=control();host.show=false;await host.updateComplete;expect(vi.getTimerCount()).toBe(0);former.click();expect(vi.getTimerCount()).toBe(0);
 host.show=true;await host.updateComplete;pointer('pointerdown',{pointerType:'touch'});host.remove();expect(vi.getTimerCount()).toBe(0);host.ripple.handleEvent(new MouseEvent('click'));expect(vi.getTimerCount()).toBe(0);
 document.body.append(host);await host.updateComplete;control().click();expect(pressed()).toBe(true);host.remove();expect(vi.getTimerCount()).toBe(0);
});
test('the original radial geometry compensates CSS zoom and missing paint remains inert',async()=>{
 host.style.zoom='2';const box=control().getBoundingClientRect();pointer('pointerdown',{clientX:box.left+20,clientY:box.top+20});const press=host.shadowRoot!.querySelector<HTMLElement>('.press')!;expect(press.style.width).toBe('40px');expect(press.style.height).toBe('40px');expect(press.style.transform).toContain('translate(80px, 2px)');
 control().dispatchEvent(new Event('touchend'));await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);host.paint=false;await host.updateComplete;control().click();expect(vi.getTimerCount()).toBe(0);
});
test('a late delivered release callback cannot release a newer press or lose its cleanup handle',async()=>{
 const timers=vi.spyOn(globalThis,'setTimeout');control().click();const oldRelease=timers.mock.calls.find(([,delay])=>delay===225)![0] as ()=>void;
 await vi.advanceTimersByTimeAsync(100);control().click();oldRelease();expect(pressed()).toBe(true);host.remove();expect(vi.getTimerCount()).toBe(0);oldRelease();expect(pressed()).toBe(false);timers.mockRestore();
});
test('a late touch-delay callback stays canceled and cannot overwrite a newer gesture timer',()=>{
 const timers=vi.spyOn(globalThis,'setTimeout');pointer('pointerdown',{pointerType:'touch'});const oldTouch=timers.mock.calls.find(([,delay])=>delay===150)![0] as ()=>void;
 pointer('pointercancel',{pointerType:'touch'});oldTouch();expect(pressed()).toBe(false);pointer('pointerdown',{pointerType:'touch'});oldTouch();host.remove();expect(vi.getTimerCount()).toBe(0);oldTouch();expect(pressed()).toBe(false);timers.mockRestore();
});
test('stray touch releases and clicks during an unfinished gesture do not synthesize extra pulses',async()=>{
 pointer('pointerup',{pointerType:'touch'});expect(pressed()).toBe(false);pointer('pointerdown',{pointerType:'touch'});control().click();expect(pressed()).toBe(false);expect(vi.getTimerCount()).toBe(1);
 host.disabled=true;vi.advanceTimersByTime(150);expect(pressed()).toBe(false);await host.updateComplete;host.disabled=false;await host.updateComplete;
 pointer('pointerdown',{pointerType:'touch'});await vi.advanceTimersByTimeAsync(150);control().click();expect(pressed()).toBe(true);expect(vi.getTimerCount()).toBe(0);pointer('pointerup',{pointerType:'touch'});control().click();await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);
});
test('browsers without currentCSSZoom retain the unzoomed radial fallback',async()=>{
 let owner:object|null=Object.getPrototypeOf(host.shadowRoot!.querySelector('.ripple'));while(owner&&!Object.hasOwn(owner,'currentCSSZoom'))owner=Object.getPrototypeOf(owner);
 const descriptor=Object.getOwnPropertyDescriptor(owner!,'currentCSSZoom')!;expect(descriptor.configurable).toBe(true);Reflect.deleteProperty(owner!,'currentCSSZoom');
 try{control().click();expect(host.shadowRoot!.querySelector<HTMLElement>('.press')!.style.width).toBe('40px');await vi.advanceTimersByTimeAsync(225);expect(pressed()).toBe(false);}finally{Object.defineProperty(owner!,'currentCSSZoom',descriptor);}
});
