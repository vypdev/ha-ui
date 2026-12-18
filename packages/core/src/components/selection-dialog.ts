import type {ReactiveController,ReactiveControllerHost} from 'lit';
import {selectionAncestors,selectionScrollRoots} from './selection-events.js';
import {selectionSheetViewport,type SelectionSheetSwipe} from './selection-sheet.js';
/** Native modal focus/inertness with a separately positioned painted picker body. */
export class SelectionDialog implements ReactiveController {
 #target:{anchor:HTMLElement;dialog:HTMLDialogElement;surface:HTMLElement;minimum:number;swipe:SelectionSheetSwipe|undefined}|null=null;#listeners:AbortController|null=null;
 constructor(host:ReactiveControllerHost,private readonly dismiss:()=>void,
  private readonly positionSurface?:(anchor:HTMLElement,surface:HTMLElement)=>void){host.addController(this);}
 get opened():boolean{return this.#target!==null;}
 show(anchor:HTMLElement,dialog:HTMLDialogElement,surface:HTMLElement,swipe?:SelectionSheetSwipe):void{
  this.close();if(!anchor.isConnected||!dialog.isConnected||!surface.isConnected)return;
  const target={anchor,dialog,surface,minimum:0,swipe};this.#target=target;dialog.showModal();
  // Native autofocus may synchronously close, replace or detach its owner.
  if(this.#target!==target)return;
  if(!anchor.isConnected||!dialog.isConnected||!surface.isConnected||!dialog.open){this.close();this.dismiss();return;}
  this.position();
  if(this.positionSurface===undefined&&surface.dataset.placement!=='sheet'){target.minimum=surface.getBoundingClientRect().height;this.position();}
  const listeners=new AbortController();this.#listeners=listeners;const options={signal:listeners.signal,capture:true};
  const view=anchor.ownerDocument.defaultView!;
  view.addEventListener('resize',this.position,options);
  if(swipe){
   const viewport=view.visualViewport;
   viewport?.addEventListener('resize',this.position,options);
   viewport?.addEventListener('scroll',this.position,options);
  }
  for(const root of selectionScrollRoots(anchor))root.addEventListener('scroll',event=>{
   // Scrolling the dialog moves its contents, not its anchor.
   if(!(event.target instanceof Node)||!dialog.contains(event.target))this.position();
  },options);
  // An appearance update can move an anchor without resizing the viewport or popup.
  const direction=new MutationObserver(this.position);
  for(const node of selectionAncestors(anchor)){
   if(node instanceof Element)direction.observe(node,{attributeFilter:['dir']});
  }
  listeners.signal.addEventListener('abort',()=>direction.disconnect(),{once:true});
  dialog.addEventListener('cancel',event=>{event.preventDefault();this.dismiss();},options);
  dialog.addEventListener('click',event=>{if(event.target===dialog){event.preventDefault();this.dismiss();}},options);
  dialog.addEventListener('close',()=>{if(!dialog.open)this.dismiss();},options);
  dialog.addEventListener('keydown',event=>{
   if(event.key!=='Tab'||event.altKey||event.ctrlKey||event.metaKey)return;
   const controls=[...surface.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex]')].filter(element=>element.tabIndex>=0&&!element.matches(':disabled')&&element.getClientRects().length>0),first=controls[0],last=controls[controls.length-1];
   if(first===undefined){event.preventDefault();dialog.focus();return;}
   const active=(dialog.getRootNode() as Document|ShadowRoot).activeElement;
   if(active===(event.shiftKey?first:last)){event.preventDefault();(event.shiftKey?last:first).focus();}
  },options);
 }
 close():void{
  this.#listeners?.abort();this.#listeners=null;
  this.#target?.swipe?.reset();
  if(this.#target?.dialog.open)this.#target.dialog.close();
  this.#target=null;
 }
 position=():void=>{
  const target=this.#target;if(target===null)return;const {anchor,surface}=target;
  if(this.positionSurface!==undefined){this.positionSurface(anchor,surface);return;}
  const view=anchor.ownerDocument.defaultView!,width=view.innerWidth,height=view.innerHeight;
  const fromSheet=surface.dataset.placement==='sheet';
  if(target.swipe&&view.matchMedia(selectionSheetViewport).matches){
   if(!fromSheet){
    for(const property of ['width','top','left','min-height','max-height'])surface.style.removeProperty(property);
   }
   const viewport=view.visualViewport;
   const layoutBottom=target.dialog.getBoundingClientRect().bottom;
   // Mobile Chrome can report a visual viewport that extends under its browser toolbar.
   const visualTop=viewport?.offsetTop??0;
   const visibleBottom=Math.min(layoutBottom,visualTop+(viewport?.height??layoutBottom));
   const visibleHeight=Math.max(0,visibleBottom-Math.max(0,visualTop));
   surface.style.setProperty('--_selection-viewport-height',`${visibleHeight}px`);
   surface.style.setProperty('--_selection-viewport-bottom',`${layoutBottom-visibleBottom}px`);
   surface.dataset.placement='sheet';
   return;
  }
  if(fromSheet){
   target.swipe?.reset();
   surface.style.removeProperty('--_selection-viewport-height');
   surface.style.removeProperty('--_selection-viewport-bottom');
   surface.dataset.placement='bottom';
  }
  const box=anchor.getBoundingClientRect();
  surface.style.width=Math.min(Math.max(250,box.width),Math.max(0,width-32))+'px';surface.style.maxHeight=Math.max(40,height-32)+'px';
  const rectangle=surface.getBoundingClientRect(),below=height-box.bottom-8,above=box.top-8,down=below>=rectangle.height||below>=above;
  const available=Math.max(40,down?below:above);
  if(fromSheet&&target.minimum===0)target.minimum=Math.min(rectangle.height,available);
  surface.style.maxHeight=available+'px';surface.style.minHeight=Math.min(target.minimum,available)+'px';surface.style.left=Math.max(16,Math.min(width-rectangle.width-16,box.left+(box.width-rectangle.width)/2))+'px';surface.style.top=(down?box.bottom:Math.max(8,box.top-Math.min(rectangle.height,above)))+'px';surface.dataset.placement=down?'bottom':'top';
 };
 hostDisconnected():void{this.close();}
}
