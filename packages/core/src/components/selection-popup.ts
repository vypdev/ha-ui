import type {ReactiveController,ReactiveControllerHost} from 'lit';
import {selectionScrollRoots} from './selection-events.js';
/** A browser-only positioning/lifetime adapter; selection and validation remain with the owner. */
export class SelectionPopup implements ReactiveController {
 #target:{anchor:HTMLElement;surface:HTMLElement}|null=null;#listeners:AbortController|null=null;
 constructor(host:ReactiveControllerHost,private readonly dismiss:()=>void,private readonly options:{preserveSurfaceHeight?:boolean}={}){
  host.addController(this);
 }
 get opened():boolean{return this.#target!==null;}
 show(anchor:HTMLElement,surface:HTMLElement):void{
  this.close();if(!anchor.isConnected||!surface.isConnected)return;
  this.#target={anchor,surface};surface.showPopover();this.position();
  const listeners=new AbortController();this.#listeners=listeners;const options={signal:listeners.signal,capture:true};
  window.addEventListener('resize',this.position,options);
  for(const root of selectionScrollRoots(anchor))root.addEventListener('scroll',this.position,options);
  document.addEventListener('pointerdown',event=>{const path=event.composedPath();if(!path.includes(anchor)&&!path.includes(surface))this.dismiss();},options);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();this.dismiss();}},options);
  surface.addEventListener('toggle',()=>{if(!surface.matches(':popover-open'))this.dismiss();},options);
 }
 close():void{
  this.#listeners?.abort();this.#listeners=null;
  if(this.#target?.surface.matches(':popover-open'))this.#target.surface.hidePopover();
  this.#target=null;
 }
 position=(event?:Event):void=>{
  const target=this.#target;if(target===null)return;const{anchor,surface}=target;
  // Scrolling the menu does not move its anchor. Avoid a measurement/scroll feedback loop.
  if(event?.composedPath().includes(surface))return;
  const scrollTop=surface.scrollTop;
  const box=anchor.getBoundingClientRect(),width=window.innerWidth,height=window.innerHeight;
  const edge=8;
  surface.style.minWidth=Math.min(box.width,width-2*edge)+'px';
  surface.style.maxWidth=width-2*edge+'px';
  surface.style.maxHeight=Math.max(40,height-2*edge)+'px';
  surface.style.setProperty('--_selection-popup-available-height',surface.style.maxHeight);
  const {preserveSurfaceHeight}=this.options;
  if(preserveSurfaceHeight){
   surface.style.removeProperty('min-height');
   surface.style.removeProperty('--_selection-popup-visible-height');
  }
  const rectangle=surface.getBoundingClientRect();
  const inset=preserveSurfaceHeight?0:edge;
  const below=height-box.bottom-inset,above=box.top-inset;
  const opensBelow=below>=rectangle.height||below>=above;
  const top=opensBelow?box.bottom:Math.max(edge,box.top-rectangle.height);
  if(preserveSurfaceHeight){
   // As in the HA picker, the visible list can be shorter than its panel.
   surface.style.minHeight=rectangle.height+'px';
   surface.style.setProperty('--_selection-popup-visible-height',Math.max(0,height-top)+'px');
  }else{
   surface.style.maxHeight=Math.max(40,opensBelow?below:above)+'px';
   surface.style.setProperty('--_selection-popup-available-height',surface.style.maxHeight);
  }
  // An absolute popover in the top layer uses document coordinates.
  const absolute=getComputedStyle(surface).position==='absolute';
  const left=Math.max(edge,Math.min(width-rectangle.width-edge,box.left+(box.width-rectangle.width)/2));
  surface.style.left=(left+(absolute?window.scrollX:0))+'px';
  surface.style.top=(top+(absolute?window.scrollY:0))+'px';
  surface.dataset.placement=opensBelow?'bottom':'top';
  // The unconstrained measurement can clamp scrollTop; only the final viewport should do so.
  surface.scrollTop=scrollTop;
 };
 hostDisconnected():void{this.close();}
}
