import {css,html,type ReactiveController,type ReactiveControllerHost} from 'lit';

const events=['click','contextmenu','pointercancel','pointerdown','pointerenter','pointerleave','pointerup','touchend'] as const;
type PressState='inactive'|'touch-delay'|'holding'|'waiting-for-click';
type RippleHost=HTMLElement&ReactiveControllerHost;
interface RippleOptions {readonly control:()=>HTMLElement|null;readonly disabled:()=>boolean;}

/** Local paint controller adapted from HA ha-ripple; all native listeners and timers belong to this host. */
export class RippleController implements ReactiveController,EventListenerObject {
 #connected=false;#control:HTMLElement|null=null;#state:PressState='inactive';#origin:PointerEvent|null=null;
 #hovered=false;#pressed=false;#pressStart:number|null=null;#epoch=0;
 #touchTimer:ReturnType<typeof setTimeout>|undefined;#releaseTimer:ReturnType<typeof setTimeout>|undefined;
 constructor(readonly host:RippleHost,readonly options:RippleOptions){host.addController(this);}
 get #surface():HTMLElement|null{return this.host.shadowRoot?.querySelector('.ripple-surface')??null;}
 #paint():void{this.#surface?.classList.toggle('hovered',this.#hovered);this.#surface?.classList.toggle('pressed',this.#pressed);}
 #cancelTouch():void{if(this.#touchTimer!==undefined)clearTimeout(this.#touchTimer);this.#touchTimer=undefined;}
 #cancelRelease():void{if(this.#releaseTimer!==undefined)clearTimeout(this.#releaseTimer);this.#releaseTimer=undefined;}
 #reset():void{this.#epoch++;this.#cancelTouch();this.#cancelRelease();this.#state='inactive';this.#origin=null;this.#pressStart=null;this.#hovered=false;this.#pressed=false;this.#paint();}
 #listen(control:HTMLElement|null):void{
  if(control===this.#control)return;
  for(const event of events){this.#control?.removeEventListener(event,this);control?.addEventListener(event,this);}
  this.#control=control;this.#reset();
 }
 hostConnected():void{this.#connected=true;this.#listen(this.options.control());}
 hostUpdated():void{this.#listen(this.options.control());if(this.options.disabled())this.#reset();}
 hostDisconnected():void{this.#connected=false;this.#listen(null);this.#reset();}
 handleEvent(event:Event):void{
  if(!this.#connected||this.options.disabled()||this.#control?.matches(':disabled')||window.matchMedia('(forced-colors: active)').matches)return;
  if(event.type==='click'){if(this.#state==='waiting-for-click')this.#endPress();else if(this.#state==='inactive'){this.#startPress();this.#endPress();}return;}
  if(event.type==='contextmenu'||event.type==='touchend'){this.#endPress();return;}
  if(!(event instanceof PointerEvent)||!event.isPrimary||this.#origin!==null&&this.#origin.pointerId!==event.pointerId)return;
  const touch=event.pointerType==='touch';
  if(event.type==='pointerenter'||event.type==='pointerleave'){
   if(touch)return;this.#hovered=event.type==='pointerenter';this.#paint();if(event.type==='pointerleave'&&this.#state!=='inactive')this.#endPress();return;
  }
  if(!touch&&event.buttons!==1)return;
  if(event.type==='pointerdown'){
   this.#cancelTouch();this.#cancelRelease();this.#origin=event;const epoch=++this.#epoch;
   if(!touch){this.#state='waiting-for-click';this.#startPress(event);return;}
   this.#state='touch-delay';this.#touchTimer=setTimeout(()=>{if(!this.#connected||this.#epoch!==epoch)return;this.#touchTimer=undefined;if(this.#state==='touch-delay'&&!this.options.disabled()){this.#state='holding';this.#startPress(event);}},150);return;
  }
  if(event.type==='pointerup'){
   if(this.#state==='holding')this.#state='waiting-for-click';
   else if(this.#state==='touch-delay'){this.#cancelTouch();this.#state='waiting-for-click';this.#startPress(this.#origin!);}return;
  }
  if(event.type==='pointercancel')this.#endPress();
 }
 #startPress(origin?:PointerEvent):void{
  const ripple=this.host.shadowRoot?.querySelector<HTMLElement>('.ripple'),press=this.host.shadowRoot?.querySelector<HTMLElement>('.press');if(!ripple||!press)return;
  this.#cancelRelease();this.#epoch++;this.#pressed=true;this.#paint();
  // Match the source's radial endpoint while compensating actual CSS zoom.
  const zoom='currentCSSZoom' in ripple?ripple.currentCSSZoom:1,rect=ripple.getBoundingClientRect(),width=rect.width/zoom,height=rect.height/zoom,max=Math.max(width,height);
  const softEdge=Math.max(.35*max,75),initial=Math.max(1,Math.floor(max*.2)),scale=(Math.sqrt(width**2+height**2)+10+softEdge)/initial;
  const startX=(origin?(origin.clientX-rect.left)/zoom:width/2)-initial/2,startY=(origin?(origin.clientY-rect.top)/zoom:height/2)-initial/2;
  press.style.transitionProperty='opacity';press.style.width=initial+'px';press.style.height=initial+'px';press.style.transform=`translate(${startX}px, ${startY}px) scale(1)`;press.getBoundingClientRect();press.style.transitionProperty='';press.style.transform=`translate(${(width-initial)/2}px, ${(height-initial)/2}px) scale(${scale})`;
  this.#pressStart=performance.now();
 }
 #endPress():void{
  this.#origin=null;this.#state='inactive';this.#cancelTouch();this.#cancelRelease();
  const epoch=this.#epoch,remaining=this.#pressStart===null?0:225-(performance.now()-this.#pressStart);
  const finish=()=>{if(!this.#connected||this.#epoch!==epoch)return;this.#releaseTimer=undefined;this.#pressed=false;this.#pressStart=null;this.#paint();};
  if(remaining>0)this.#releaseTimer=setTimeout(finish,remaining);else finish();
 }
}

export function rippleTemplate(){return html`<span class="ripple" part="ripple" aria-hidden="true"><span class="ripple-surface"><span class="hover"></span><span class="press"></span></span></span>`;}
// Original nested clipping is significant at the rounded corners in every browser engine.
export const rippleStyles=css`
 .ripple,.ripple-surface{border-radius:inherit;position:absolute;inset:0;overflow:hidden;pointer-events:none;}.ripple{display:flex;margin:auto;}.ripple-surface{-webkit-tap-highlight-color:transparent;}
 .hover,.press{position:absolute;opacity:0;}.hover{inset:0;background-color:var(--ha-ripple-hover-color,var(--ha-ripple-color,var(--secondary-text-color)));transition:opacity var(--vyp-ha-motion-duration,15ms) linear,background-color var(--vyp-ha-motion-duration,15ms) linear;}.hovered .hover{opacity:var(--ha-ripple-hover-opacity,.08);}
 .press{top:0;left:0;transform-origin:center center;background:radial-gradient(closest-side,var(--ha-ripple-pressed-color,var(--ha-ripple-color,var(--secondary-text-color))) 65%,transparent 100%);background:radial-gradient(closest-side,var(--ha-ripple-pressed-color,var(--ha-ripple-color,var(--secondary-text-color))) max(100% - 70px,65%),transparent 100%);transition-property:opacity,transform;transition-duration:var(--vyp-ha-motion-duration,375ms),var(--vyp-ha-motion-duration,450ms);transition-timing-function:linear,cubic-bezier(.2,0,0,1);}.pressed .press{opacity:var(--ha-ripple-pressed-opacity,.12);transition-duration:var(--vyp-ha-motion-duration,105ms),var(--vyp-ha-motion-duration,450ms);}
 @media(prefers-reduced-motion:reduce){.press{transition-property:opacity;}}
 @media(forced-colors:active){.ripple{display:none;}}
`;
