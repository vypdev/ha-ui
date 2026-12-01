import type {ReactiveController,ReactiveControllerHost} from 'lit';
import type {TooltipPlacement} from '../tooltip-contracts.js';
import {selectionScrollRoots} from './selection-events.js';

/** Owned fixed-position top-layer geometry; no changes to the retained Select popup. */
export class TransientPosition implements ReactiveController {
 #target:{anchor:HTMLElement;surface:HTMLElement;placement:TooltipPlacement}|null=null;
 #listeners:AbortController|null=null;#resize:ResizeObserver|null=null;
 constructor(host:ReactiveControllerHost,private readonly unavailable:()=>void){host.addController(this);}
 get opened():boolean{return this.#target!==null;}
 show(anchor:HTMLElement,surface:HTMLElement,placement:TooltipPlacement):void{
  this.close();if(!anchor.isConnected||!surface.isConnected)return;
  this.#target={anchor,surface,placement};surface.showPopover();this.position();
  if(this.#target===null)return;
  const listeners=new AbortController();this.#listeners=listeners;const options={signal:listeners.signal,capture:true};
  window.addEventListener('resize',this.position,options);
  for(const root of selectionScrollRoots(anchor))root.addEventListener('scroll',this.position,options);
  window.visualViewport?.addEventListener('resize',this.position,options);
  window.visualViewport?.addEventListener('scroll',this.position,options);
  this.#resize=new ResizeObserver(()=>this.position());this.#resize.observe(anchor);this.#resize.observe(surface);
 }
 close():void{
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
  const viewport=window.visualViewport,left=(viewport?.offsetLeft??0)+8,top=(viewport?.offsetTop??0)+8,right=left+(viewport?.width??window.innerWidth)-16,bottom=top+(viewport?.height??window.innerHeight)-16;
  const zoom='currentCSSZoom' in surface?surface.currentCSSZoom:1,box=anchor.getBoundingClientRect();
  // Both the viewport constraints and final coordinates use the actual top-layer CSS zoom.
  surface.style.setProperty('--vyp-ha-transient-width',Math.max(0,right-left)/zoom+'px');
  surface.style.maxHeight=Math.max(0,bottom-top)/zoom+'px';
  // Avoid a scroll paint layer for fitting help; Chromium otherwise changes dark glyph AA.
  surface.style.overflow=surface.scrollHeight>surface.clientHeight||surface.scrollWidth>surface.clientWidth?'auto':'visible';
  // HA's popup positions from serialized CSS dimensions. At fractional font sizes,
  // using the rectangle instead shifts centered paint by one layout unit (1/64px).
  const computed=getComputedStyle(surface),size={width:Number.parseFloat(computed.width)*zoom,height:Number.parseFloat(computed.height)*zoom},[requested,alignment]=placement.split('-');
  let side=requested;
  const spaces:Record<string,number>={top:box.top-top-8,bottom:bottom-box.bottom-8,left:box.left-left-8,right:right-box.right-8},opposites:Record<string,string>={top:'bottom',bottom:'top',left:'right',right:'left'};
  const extent=side==='top'||side==='bottom'?size.height:size.width,opposite=opposites[side];
  if(spaces[side]<extent&&spaces[opposite]>spaces[side])side=opposite;
  let x=box.left+(box.width-size.width)/2,y=box.top+(box.height-size.height)/2;
  if(side==='top'||side==='bottom'){
   const rtl=getComputedStyle(anchor).direction==='rtl';
   if(alignment==='start')x=rtl?box.right-size.width:box.left;else if(alignment==='end')x=rtl?box.left:box.right-size.width;
   y=side==='top'?box.top-size.height-8:box.bottom+8;
  }else{
   if(alignment==='start')y=box.top;else if(alignment==='end')y=box.bottom-size.height;
   x=side==='left'?box.left-size.width-8:box.right+8;
  }
  surface.style.left=Math.max(left,Math.min(right-size.width,x))/zoom+'px';
  surface.style.top=Math.max(top,Math.min(bottom-size.height,y))/zoom+'px';surface.dataset.placement=side+(alignment?'-'+alignment:'');
 };
 hostDisconnected():void{this.close();}
}
