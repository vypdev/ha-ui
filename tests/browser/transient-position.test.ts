import {afterEach,expect,test,vi} from 'vitest';
import type {ReactiveController,ReactiveControllerHost} from 'lit';
import type {TooltipPlacement} from '../../packages/core/src/tooltip-contracts.js';
import {TransientPosition} from '../../packages/core/src/components/transient-position.js';

function fixture(placement:TooltipPlacement='top'){
 let controller:ReactiveController|undefined;const host={addController:(value:ReactiveController)=>{controller=value;}} as ReactiveControllerHost,unavailable=vi.fn(),position=new TransientPosition(host,unavailable);
 const anchor=document.createElement('button'),surface=document.createElement('span');anchor.textContent='Trigger';anchor.style.cssText='position:fixed;left:160px;top:200px;width:80px;height:40px';surface.textContent='Supplemental help';surface.setAttribute('popover','manual');surface.style.cssText='position:fixed;inset:auto;margin:0;padding:0;border:0;width:120px;height:60px;max-width:var(--vyp-ha-transient-width)';document.body.append(anchor,surface);
 return{anchor,surface,position,unavailable,controller:controller!,show:()=>position.show(anchor,surface,placement)};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();document.body.replaceChildren();});

test('all twelve placements use real anchor geometry and eight-pixel distance',()=>{
 for(const side of ['top','bottom','left','right'])for(const suffix of ['','-start','-end']){
  const {anchor,surface,position,show}=fixture((side+suffix) as TooltipPlacement);show();expect(position.opened).toBe(true);expect(surface.matches(':popover-open')).toBe(true);expect(surface.dataset.placement).toBe(side+suffix);
  const a=anchor.getBoundingClientRect(),b=surface.getBoundingClientRect();
  if(side==='top')expect(a.top-b.bottom).toBe(8);if(side==='bottom')expect(b.top-a.bottom).toBe(8);if(side==='left')expect(a.left-b.right).toBe(8);if(side==='right')expect(b.left-a.right).toBe(8);
  if(suffix==='-start')expect(side==='top'||side==='bottom'?b.left:b.top).toBe(side==='top'||side==='bottom'?a.left:a.top);
  if(suffix==='-end')expect(side==='top'||side==='bottom'?b.right:b.bottom).toBe(side==='top'||side==='bottom'?a.right:a.bottom);
  position.close();expect(position.opened).toBe(false);expect(surface.matches(':popover-open')).toBe(false);anchor.remove();surface.remove();
 }
});
test('RTL start and end alignment follow the native anchor direction',()=>{
 for(const placement of ['top-start','bottom-end'] as const){const{anchor,surface,position,show}=fixture(placement);anchor.dir='rtl';show();const a=anchor.getBoundingClientRect(),b=surface.getBoundingClientRect();expect(placement.endsWith('start')?b.right:b.left).toBe(placement.endsWith('start')?a.right:a.left);position.close();}
});
test('insufficient space flips toward more room and clamps both axes',()=>{
 const{anchor,surface,position,show}=fixture();anchor.style.top='1px';anchor.style.left='1px';show();expect(surface.dataset.placement).toBe('bottom');expect(surface.getBoundingClientRect().left).toBe(8);
 anchor.style.top=window.innerHeight-41+'px';position.position();expect(surface.dataset.placement).toBe('top');expect(surface.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight-8);
 anchor.style.left=window.innerWidth-40+'px';position.show(anchor,surface,'right');expect(surface.dataset.placement).toBe('left');expect(surface.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth-8);position.close();
});
test('visible viewport offsets, narrow width and viewport movement update bounded geometry',()=>{
 const viewport=Object.assign(new EventTarget(),{width:320,height:240,offsetLeft:20,offsetTop:10});vi.stubGlobal('visualViewport',viewport);
 const {anchor,surface,position,show}=fixture('right-end');anchor.style.left='300px';anchor.style.top='200px';surface.style.width='400px';surface.style.height='300px';show();
 let box=surface.getBoundingClientRect();expect(box.left).toBeGreaterThanOrEqual(28);expect(box.right).toBeLessThanOrEqual(332);expect(box.top).toBeGreaterThanOrEqual(18);expect(box.bottom).toBeLessThanOrEqual(242);
 expect(surface.style.maxHeight).toBe('224px');viewport.offsetLeft=40;viewport.dispatchEvent(new Event('scroll'));box=surface.getBoundingClientRect();expect(box.left).toBeGreaterThanOrEqual(48);viewport.height=200;viewport.dispatchEvent(new Event('resize'));expect(surface.style.maxHeight).toBe('184px');position.close();
});
test('CSS zoom preserves actual distance and visible viewport containment',()=>{
 const{anchor,surface,position,show}=fixture('bottom');anchor.style.zoom='2';surface.style.zoom='2';show();const a=anchor.getBoundingClientRect(),b=surface.getBoundingClientRect();expect(b.top-a.bottom).toBe(8);expect(b.left).toBeGreaterThanOrEqual(8);expect(b.right).toBeLessThanOrEqual(window.innerWidth-8);position.close();
});
test('scrolling inside an application ShadowRoot and resizing the native trigger reposition the surface',async()=>{
 const{anchor,surface,position,show}=fixture('bottom'),app=document.createElement('div'),root=app.attachShadow({mode:'open'});document.body.append(app);root.append(anchor);show();const before=surface.getBoundingClientRect().left;anchor.style.left='280px';root.dispatchEvent(new Event('scroll'));expect(surface.getBoundingClientRect().left).not.toBe(before);
 anchor.style.left='100px';root.dispatchEvent(new Event('scroll'));const previousWidth=anchor.getBoundingClientRect().width;anchor.style.width='160px';await vi.waitFor(()=>expect(surface.getBoundingClientRect().left).toBe(100+(anchor.getBoundingClientRect().width-surface.getBoundingClientRect().width)/2));expect(anchor.getBoundingClientRect().width).not.toBe(previousWidth);position.close();
});
test('missing or hidden anchors close once, and disconnection retires observers and listeners',()=>{
 const{anchor,surface,position,unavailable,controller,show}=fixture();anchor.remove();show();expect(position.opened).toBe(false);document.body.append(anchor);surface.remove();show();expect(position.opened).toBe(false);document.body.append(surface);show();anchor.hidden=true;position.position();expect(position.opened).toBe(false);expect(unavailable).toHaveBeenCalledOnce();position.position();expect(unavailable).toHaveBeenCalledOnce();
 anchor.hidden=false;show();controller.hostDisconnected?.();expect(position.opened).toBe(false);expect(surface.matches(':popover-open')).toBe(false);const previous=surface.style.left;anchor.style.left='300px';window.dispatchEvent(new Event('resize'));expect(surface.style.left).toBe(previous);position.close();
});
test('a hidden anchor never installs a live positioning session',()=>{
 const{anchor,surface,position,unavailable,show}=fixture();anchor.hidden=true;show();expect(position.opened).toBe(false);expect(surface.matches(':popover-open')).toBe(false);expect(unavailable).toHaveBeenCalledOnce();
});
test('browsers without visualViewport or CSS zoom reflection retain viewport positioning',()=>{
 vi.stubGlobal('visualViewport',null);const{surface,position,show}=fixture('bottom');let owner:object|null=Object.getPrototypeOf(surface);while(owner&&!Object.hasOwn(owner,'currentCSSZoom'))owner=Object.getPrototypeOf(owner);const descriptor=Object.getOwnPropertyDescriptor(owner!,'currentCSSZoom')!;expect(descriptor.configurable).toBe(true);Reflect.deleteProperty(owner!,'currentCSSZoom');try{show();expect(surface.getBoundingClientRect().top).toBe(248);expect(surface.style.maxHeight).toBe(window.innerHeight-16+'px');}finally{position.close();Object.defineProperty(owner!,'currentCSSZoom',descriptor);}
});
test('all four actual popup gaps expose a bounded hover bridge and closed sessions expose none',()=>{
 for(const side of ['top','bottom','left','right'] as const){
  const {anchor,surface,position,show}=fixture(side);anchor.style.left='160px';surface.style.width='40px';show();expect(surface.dataset.placement).toBe(side);const a=anchor.getBoundingClientRect(),b=surface.getBoundingClientRect(),vertical=side==='top'||side==='bottom',from=vertical?side==='top'?a.top:a.bottom:side==='left'?a.left:a.right,to=vertical?side==='top'?b.bottom:b.top:side==='left'?b.right:b.left,x=vertical?(a.left+a.right+b.left+b.right)/4:(from+to)/2,y=vertical?(from+to)/2:(a.top+a.bottom+b.top+b.bottom)/4;
  expect(position.containsBridge(x,y)).toBe(true);expect(position.containsBridge(-1,y)).toBe(false);expect(position.containsBridge(window.innerWidth+1,y)).toBe(false);expect(position.containsBridge(x,-1)).toBe(false);expect(position.containsBridge(x,window.innerHeight+1)).toBe(false);position.close();expect(position.containsBridge(x,y)).toBe(false);
 }
});
test('a point inside the bridge bounding box but outside its sloping edge remains outside',()=>{
 const {anchor,surface,position,show}=fixture('bottom-start');surface.style.width='240px';show();const a=anchor.getBoundingClientRect(),b=surface.getBoundingClientRect();expect(position.containsBridge(b.right-1,(a.bottom+b.top)/2)).toBe(false);position.close();
});
test('resize delivery coalesces outside the observer and retired frames cannot touch a new session',()=>{
 const observers:ResizeObserverCallback[]=[],frames:FrameRequestCallback[]=[];
 vi.stubGlobal('ResizeObserver',class {constructor(callback:ResizeObserverCallback){observers.push(callback);}observe(){}disconnect(){}});
 vi.spyOn(window,'requestAnimationFrame').mockImplementation(callback=>{frames.push(callback);return frames.length;});
 const cancel=vi.spyOn(window,'cancelAnimationFrame').mockImplementation(()=>{});
 const {anchor,surface,position,show}=fixture('bottom-start');show();const initial=surface.style.left;
 anchor.style.left='280px';observers[0]([],{} as ResizeObserver);observers[0]([],{} as ResizeObserver);
 expect(frames).toHaveLength(1);expect(surface.style.left).toBe(initial);frames[0](0);expect(surface.style.left).toBe('280px');
 observers[0]([],{} as ResizeObserver);expect(frames).toHaveLength(2);position.close();expect(cancel).toHaveBeenCalledWith(2);
 show();observers[0]([],{} as ResizeObserver);expect(frames).toHaveLength(2);
 anchor.style.left='200px';observers[1]([],{} as ResizeObserver);expect(frames).toHaveLength(3);
 frames[1](0);expect(surface.style.left).toBe('280px');frames[2](0);expect(surface.style.left).toBe('200px');position.close();
});
