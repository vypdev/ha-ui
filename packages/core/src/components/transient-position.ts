import type {ReactiveController,ReactiveControllerHost} from 'lit';
import type {TooltipPlacement} from '../tooltip-contracts.js';
import {selectionScrollRoots} from './selection-events.js';
import {observeFrameClipping,visibleFrameInlineRange} from './frame-viewport.js';

/** Owned top-layer geometry; no changes to the retained Select popup. */
export class TransientPosition implements ReactiveController {
 #target:{anchor:HTMLElement;surface:HTMLElement;placement:TooltipPlacement;scrollElement:HTMLElement}|null=null;
 #listeners:AbortController|null=null;#resize:ResizeObserver|null=null;
 #frame:number|null=null;#generation=0;
 constructor(host:ReactiveControllerHost,private readonly unavailable:()=>void,private readonly options:{gap?:number;inset?:number;overflow?:'auto';constrainToSide?:boolean;documentCoordinates?:boolean;clipToFrame?:boolean}={}){host.addController(this);}
 get opened():boolean{return this.#target!==null;}
 show(anchor:HTMLElement,surface:HTMLElement,placement:TooltipPlacement,scrollElement:HTMLElement=surface):void{
  if(this.#target?.anchor===anchor&&this.#target.surface===surface&&this.#target.placement===placement&&this.#target.scrollElement===scrollElement&&surface.matches(':popover-open')){this.position();return;}
  this.close();if(!anchor.isConnected||!surface.isConnected)return;
  this.#target={anchor,surface,placement,scrollElement};surface.showPopover();this.position();
  if(this.#target===null)return;
  const listeners=new AbortController();this.#listeners=listeners;const options={signal:listeners.signal,capture:true};
  window.addEventListener('resize',this.position,options);
  for(const root of selectionScrollRoots(anchor))root.addEventListener('scroll',this.position,options);
  window.visualViewport?.addEventListener('resize',this.position,options);
  window.visualViewport?.addEventListener('scroll',this.position,options);
  const generation=this.#generation;
  this.#resize=new ResizeObserver(()=>{if(generation===this.#generation)this.#schedulePosition();});this.#resize.observe(anchor);this.#resize.observe(surface);
  if(this.options.clipToFrame)observeFrameClipping(window,this.position,listeners.signal,this.#resize);
 }
 /** Measure outside ResizeObserver delivery: side constraints can resize the
  * observed popup while it is being measured. Coalesce into one owned frame. */
 #schedulePosition():void{
  if(this.#frame!==null)return;const generation=this.#generation;
  this.#frame=requestAnimationFrame(()=>{if(generation!==this.#generation)return;this.#frame=null;this.position();});
 }
 close():void{
  this.#generation++;if(this.#frame!==null)cancelAnimationFrame(this.#frame);this.#frame=null;
  this.#listeners?.abort();this.#listeners=null;this.#resize?.disconnect();this.#resize=null;
  const target=this.#target;this.#target=null;
  if(target?.surface.matches(':popover-open'))target.surface.hidePopover();
 }
 /** The real gap between trigger and popup remains hoverable without adding an overlay. */
 containsBridge(x:number,y:number):boolean{
  const target=this.#target;if(target===null)return false;
  const a=target.anchor.getBoundingClientRect(),b=target.surface.getBoundingClientRect(),side=target.surface.dataset.placement!.split('-')[0],vertical=side==='top'||side==='bottom';
  const from=vertical?side==='top'?a.top:a.bottom:side==='left'?a.left:a.right,to=vertical?side==='top'?b.bottom:b.top:side==='left'?b.right:b.left;
  const points=vertical?[[a.left,from],[a.right,from],[b.right,to],[b.left,to]]:[[from,a.top],[from,a.bottom],[to,b.bottom],[to,b.top]];
  if(x<Math.min(...points.map(p=>p[0]))||x>Math.max(...points.map(p=>p[0]))||y<Math.min(...points.map(p=>p[1]))||y>Math.max(...points.map(p=>p[1])))return false;
  const crosses=points.map((point,index)=>{const next=points[(index+1)%4];return(next[0]-point[0])*(y-point[1])-(next[1]-point[1])*(x-point[0]);});
  return crosses.every(value=>value>=0)||crosses.every(value=>value<=0);
 }
 position=():void=>{
  const target=this.#target;if(target===null)return;const {anchor,surface,placement}=target;
  if(!anchor.isConnected||!surface.isConnected||anchor.getClientRects().length===0){this.close();this.unavailable();return;}
  const viewport=window.visualViewport,inset=this.options.inset??8,gap=this.options.gap??8;
  const localLeft=viewport?.offsetLeft??0,top=(viewport?.offsetTop??0)+inset,bottom=top+(viewport?.height??window.innerHeight)-2*inset;
  const inline=this.options.clipToFrame?visibleFrameInlineRange(window):{left:localLeft,right:localLeft+(viewport?.width??window.innerWidth)};
  const left=inline.left+inset,right=inline.right-inset;
  if(this.options.clipToFrame&&right<=left){this.close();this.unavailable();return;}
  const zoom='currentCSSZoom' in surface?surface.currentCSSZoom:1,box=anchor.getBoundingClientRect();
  const scrollTop=target.scrollElement.scrollTop,scrollLeft=target.scrollElement.scrollLeft;
  // Both the viewport constraints and final coordinates use the actual top-layer CSS zoom.
  surface.style.setProperty('--vyp-ha-transient-width',Math.max(0,right-left)/zoom+'px');
  surface.style.maxHeight=Math.max(0,bottom-top)/zoom+'px';
  // Avoid a scroll paint layer for fitting help; Chromium otherwise changes dark glyph AA.
  surface.style.overflow=this.options.overflow==='auto'||surface.scrollHeight>surface.clientHeight||surface.scrollWidth>surface.clientWidth?'auto':'visible';
  // HA's popup positions from serialized CSS dimensions. At fractional font sizes,
  // using the rectangle instead shifts centered paint by one layout unit (1/64px).
  const computed=getComputedStyle(surface),size={width:Number.parseFloat(computed.width)*zoom,height:Number.parseFloat(computed.height)*zoom},[requested,alignment]=placement.split('-');
  let side=requested;
  const spaces:Record<string,number>={top:box.top-top-gap,bottom:bottom-box.bottom-gap,left:box.left-left-gap,right:right-box.right-gap},opposites:Record<string,string>={top:'bottom',bottom:'top',left:'right',right:'left'};
  const safeTop=Number.parseFloat(computed.getPropertyValue('--safe-area-inset-top'))||0;
  const safeBottom=Number.parseFloat(computed.getPropertyValue('--safe-area-inset-bottom'))||0;
  const effectiveSpaces:Record<string,number>={...spaces,top:spaces.top-safeTop,bottom:spaces.bottom-safeBottom};
  const extent=side==='top'||side==='bottom'?size.height:size.width,opposite=opposites[side];
  if(effectiveSpaces[side]<extent&&effectiveSpaces[opposite]>effectiveSpaces[side])side=opposite;
  if(this.options.constrainToSide&&(side==='top'||side==='bottom')){const available=Math.max(0,spaces[side])/zoom+'px';surface.style.maxHeight='max(0px, calc('+available+' - var(--safe-area-inset-'+side+', 0px)))';const constrained=getComputedStyle(surface);size.height=Number.parseFloat(constrained.height)*zoom;}
  let x=box.left+(box.width-size.width)/2,y=box.top+(box.height-size.height)/2;
  if(side==='top'||side==='bottom'){
   const rtl=getComputedStyle(anchor).direction==='rtl';
   if(alignment==='start')x=rtl?box.right-size.width:box.left;else if(alignment==='end')x=rtl?box.left:box.right-size.width;
   y=side==='top'?box.top-size.height-gap:box.bottom+gap;
  }else{
   if(alignment==='start')y=box.top;else if(alignment==='end')y=box.bottom-size.height;
   x=side==='left'?box.left-size.width-gap:box.right+gap;
  }
  const scrollX=this.options.documentCoordinates?window.scrollX:0,scrollY=this.options.documentCoordinates?window.scrollY:0;
  surface.style.left=(Math.max(left,Math.min(right-size.width,x))+scrollX)/zoom+'px';
  surface.style.top=(Math.max(top,Math.min(bottom-size.height,y))+scrollY)/zoom+'px';surface.dataset.placement=side+(alignment?'-'+alignment:'');
  // Measuring unconstrained height can temporarily enlarge a scrolling surface
  // and clamp its offset. Restore the user's view after final constraints.
  target.scrollElement.scrollTop=scrollTop;target.scrollElement.scrollLeft=scrollLeft;
 };
 hostDisconnected():void{this.close();}
}
