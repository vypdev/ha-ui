import {LitElement,css,html} from 'lit';
import {tooltipState,tooltipRequestDetail,TooltipInputError,type TooltipState,type TooltipReason,type TooltipRequestDetail} from '../tooltip-contracts.js';
import {markComponent,registerComponent} from './registration.js';
import {TransientPosition} from './transient-position.js';

export type TooltipRequestEvent=CustomEvent<TooltipRequestDetail>;
function requireReflection(anchor:HTMLElement|null):void{if(anchor!==null&&!('ariaDescribedByElements' in anchor))throw new Error('tooltip_description_requires_element_reflection');}
/** A supplemental description and controlled top-layer surface, never a replacement control label. */
export class HaTooltip extends LitElement {
 static #nextDescription=0;
 static readonly #opened=new Set<HaTooltip>();
 static properties={state:{attribute:false,noAccessor:true},anchor:{attribute:false,noAccessor:true}};
 static styles=css`
  :host{display:inline-block;vertical-align:middle;}
  ::slotted([data-vyp-ha-tooltip-surface]){box-sizing:border-box;position:fixed;isolation:isolate;inset:auto;margin:0;width:max-content;max-width:min(var(--vyp-ha-transient-width,calc(100vw - 16px)),var(--ha-tooltip-max-width,30ch));overflow:visible;overflow-wrap:anywhere;white-space:normal;text-align:start;z-index:1000;border:0;border-radius:var(--vyp-ha-tooltip-radius,var(--ha-tooltip-border-radius,var(--ha-border-radius-md,8px)));background:var(--vyp-ha-tooltip-background,var(--ha-tooltip-background-color,var(--ha-color-surface-default,#f2f4f9)));color:var(--vyp-ha-tooltip-color,var(--ha-tooltip-text-color,var(--primary-text-color,#212121)));font-family:var(--vyp-ha-font-family,var(--ha-tooltip-font-family,var(--ha-font-family-body,Roboto,Noto,sans-serif)));font-size:var(--ha-tooltip-font-size,var(--ha-font-size-m,14px));font-weight:var(--vyp-ha-tooltip-font-weight,inherit);line-height:var(--ha-tooltip-line-height,var(--ha-line-height-condensed,1.2));padding:.25em .5em;box-shadow:var(--ha-tooltip-box-shadow,var(--ha-box-shadow-m,0 3px 6px -1px #0000000d,0 8px 16px -2px #0000001a));user-select:none;-webkit-user-select:none;}
 `;
 #state:TooltipState|undefined;#explicit:HTMLElement|null=null;#anchor:HTMLElement|null=null;
 readonly #surface=document.createElement('span');
 #description:{anchor:HTMLElement;attribute:string|null;references:readonly Element[];tokens:boolean}|null=null;
 #timer:ReturnType<typeof setTimeout>|null=null;#generation=0;#listeners:AbortController|null=null;
 #hover=false;#focus=false;#dismissed=false;
 readonly #availabilityOptions:MutationObserverInit={attributes:true,attributeFilter:['disabled','aria-disabled','hidden','inert','style','class']};
 readonly #position=new TransientPosition(this,()=>{HaTooltip.#opened.delete(this);this.#request(false,'unavailable');});
 readonly #children=new MutationObserver(()=>{this.#ensureSurface();this.#refreshAnchor();});
 readonly #availability=new MutationObserver(()=>{if(!this.#available()){this.#cancel();this.#close();this.#request(false,'unavailable');}else this.#sync();});
 constructor(){super();this.#surface.slot='tooltip';this.#surface.dataset.vypHaTooltipSurface='';this.#surface.role='tooltip';this.#surface.setAttribute('popover','manual');this.#surface.id='vyp-ha-tooltip-description-'+ ++HaTooltip.#nextDescription;}
 get state():TooltipState|undefined{return this.#state;}
 set state(raw:TooltipState){const next=tooltipState(raw),previous=this.#state;this.#state=next;this.#cancel();this.#sync();this.requestUpdate('state',previous);}
 /** Optional actual native descendant. Events otherwise discover the focused/hovered target. */
 get anchor():HTMLElement|null{return this.#explicit;}
 set anchor(raw:HTMLElement|null){
  if(raw!==null&&(!(raw instanceof HTMLElement)||raw===this.#surface||raw.ownerDocument!==this.ownerDocument||!this.#contains(raw)||!raw.matches('button,input,select,textarea,a[href],[tabindex],[contenteditable=true]')))throw new TooltipInputError();
  requireReflection(raw);
  if(raw===this.#explicit){this.#refreshAnchor();return;}
  this.#explicit=raw;this.#cancel();if(raw!==null)this.#setAnchor(raw);this.#refreshAnchor();
 }
 get descriptionElement():HTMLElement{return this.#surface;}
 connectedCallback():void{
  super.connectedCallback();this.#ensureSurface();this.#children.observe(this,{childList:true,subtree:true});
  const listeners=new AbortController();this.#listeners=listeners;const options={signal:listeners.signal};
  this.addEventListener('pointerover',this.#over,options);this.addEventListener('pointerout',this.#out,options);
  this.addEventListener('focusin',this.#focusIn,options);this.addEventListener('focusout',this.#focusOut,options);
  this.addEventListener('pointerdown',this.#press,{...options,capture:true});
  this.addEventListener('click',this.#press,options);
  document.addEventListener('keydown',this.#key,{...options,capture:true});document.addEventListener('pointerdown',this.#outside,options);
  document.addEventListener('pointermove',this.#move,{...options,capture:true});
  this.#surface.addEventListener('toggle',this.#toggle,options);this.#refreshAnchor();if(this.#anchor!==null)this.#availability.observe(this.#anchor,this.#availabilityOptions);this.#sync();
 }
 disconnectedCallback():void{
  super.disconnectedCallback();this.#cancel();this.#listeners?.abort();this.#listeners=null;this.#children.disconnect();this.#availability.disconnect();this.#close();this.#releaseDescription();this.#anchor=null;this.#hover=false;this.#focus=false;this.#dismissed=false;
 }
 #contains(node:Node,ancestor:Node=this):boolean{
  for(let current:Node|null=node;current;current=current.parentNode??(current instanceof ShadowRoot?current.host:null))if(current===ancestor)return true;
  return false;
 }
 #ensureSurface():void{if(this.isConnected&&this.#surface.parentNode!==this)this.append(this.#surface);}
 #candidate(event:Event):HTMLElement|null{
  for(const node of event.composedPath()){
   if(node===this||node===this.#surface)break;
   if(node instanceof HTMLElement&&node.matches('button,input,select,textarea,a[href],[tabindex],[contenteditable=true]'))return this.#contains(node)?node:null;
  }
  return null;
 }
 #eventAnchor(event:Event):HTMLElement|null{return this.#explicit!==null?this.#contains(this.#explicit)&&this.#explicit.isConnected&&event.composedPath().includes(this.#explicit)?this.#explicit:null:this.#candidate(event);}
 #inTrigger(node:Node):boolean{return this.#anchor!==null&&this.#contains(node,this.#anchor)||this.#contains(node,this.#surface);}
 #refreshAnchor():void{
  if(!this.isConnected)return;
  if(this.#explicit!==null){this.#setAnchor(this.#contains(this.#explicit)?this.#explicit:null);return;}
  if(this.#anchor!==null&&this.#contains(this.#anchor)&&this.#anchor.isConnected)return;
  // Direct native children can receive their description before the first focus event.
  const candidates=[...this.children].filter((node):node is HTMLElement=>node instanceof HTMLElement&&node!==this.#surface&&node.matches('button,input,select,textarea,a[href],[tabindex],[contenteditable=true]'));
  this.#setAnchor(candidates.length===1?candidates[0]:null);
 }
 #setAnchor(anchor:HTMLElement|null):void{
  if(anchor===this.#anchor){this.#sync();return;}
  requireReflection(anchor);
  this.#cancel();this.#close();this.#releaseDescription();this.#availability.disconnect();this.#anchor=anchor;this.#hover=false;this.#focus=false;this.#dismissed=false;
  if(anchor!==null&&this.isConnected)this.#availability.observe(anchor,this.#availabilityOptions);
  this.#sync();if(anchor===null)this.#request(false,'unavailable');
 }
 #releaseDescription():void{
  const owned=this.#description;this.#description=null;if(owned===null)return;
  if(owned.tokens){
   const attribute=owned.anchor.getAttribute('aria-describedby');
   if(attribute?.split(/\s+/u).includes(this.#surface.id)){
    const remaining=attribute.split(/\s+/u).filter(id=>id&&id!==this.#surface.id);
    if(remaining.length)owned.anchor.setAttribute('aria-describedby',remaining.join(' '));else if(owned.attribute===null)owned.anchor.removeAttribute('aria-describedby');else owned.anchor.setAttribute('aria-describedby','');
   }
   return;
  }
  const current=owned.anchor.ariaDescribedByElements??[];if(!current.includes(this.#surface))return;
  const attribute=owned.anchor.getAttribute('aria-describedby'),remaining=current.filter(element=>element!==this.#surface),unchanged=remaining.length===owned.references.length&&remaining.every((element,index)=>element===owned.references[index]);
  owned.anchor.ariaDescribedByElements=remaining.length?remaining:null;
  // Restore an unchanged original IDREF. Never overwrite application edits made while attached.
  if(unchanged&&attribute===''){
   if(owned.attribute===null)owned.anchor.removeAttribute('aria-describedby');else owned.anchor.setAttribute('aria-describedby',owned.attribute);
  }
 }
 #describe():void{
  const anchor=this.#anchor;if(anchor===null||this.#state===undefined||this.#state.disabled||!this.isConnected){this.#releaseDescription();return;}
  const references=anchor.ariaDescribedByElements??[];
  if(references.includes(this.#surface))return;
  const attribute=anchor.getAttribute('aria-describedby'),tokens=anchor.getRootNode()===this.#surface.getRootNode()&&(attribute!==null||references.length===0);
  this.#description={anchor,attribute,references:[...references],tokens};
  if(tokens){
   // Both nodes are connected and share this root: it is a Document or ShadowRoot.
   const root=anchor.getRootNode() as Document|ShadowRoot;while(root.getElementById(this.#surface.id)!==this.#surface)this.#surface.id='vyp-ha-tooltip-description-'+ ++HaTooltip.#nextDescription;
   anchor.setAttribute('aria-describedby',[...(attribute?.split(/\s+/u).filter(Boolean)??[]),this.#surface.id].join(' '));
  }else anchor.ariaDescribedByElements=[...references,this.#surface];
 }
 #available():boolean{return this.isConnected&&this.#state!==undefined&&!this.#state.disabled&&this.#anchor!==null&&this.#anchor.isConnected&&this.#contains(this.#anchor)&&!this.#anchor.matches(':disabled,[aria-disabled=true],[hidden],[inert]')&&this.#anchor.getClientRects().length>0;}
 #sync():void{
  this.#ensureSurface();
  const content=this.#state?.content??'';if(this.#surface.textContent!==content)this.#surface.textContent=content;this.#describe();
  if(this.#state?.open&&this.#available()){this.#position.show(this.#anchor!,this.#surface,this.#state.placement);HaTooltip.#opened.delete(this);HaTooltip.#opened.add(this);}else this.#close();
 }
 #close():void{HaTooltip.#opened.delete(this);this.#position.close();}
 #cancel():void{this.#generation++;if(this.#timer!==null)clearTimeout(this.#timer);this.#timer=null;}
 #schedule(open:boolean,reason:TooltipReason,delay:number):void{
  this.#cancel();if(open&&(!this.#available()||this.#dismissed)||this.#state?.open===open)return;
  const generation=this.#generation;this.#timer=setTimeout(()=>{if(generation!==this.#generation||!this.isConnected)return;this.#timer=null;this.#request(open,reason);},delay);
 }
 #request(open:boolean,reason:TooltipReason):void{
  if(!this.isConnected||this.#state===undefined||this.#state.open===open||open&&(!this.#available()||this.#dismissed))return;
  const request:TooltipRequestEvent=new CustomEvent('ha-tooltip-request',{detail:tooltipRequestDetail({open,reason}),bubbles:true,composed:true,cancelable:true});this.dispatchEvent(request);
 }
 #over=(event:PointerEvent):void=>{
  if(event.pointerType==='touch')return;
  if(event.composedPath().includes(this.#surface)){this.#hover=true;this.#cancel();return;}
  const candidate=this.#eventAnchor(event);if(candidate===null)return;
  this.#setAnchor(candidate);this.#hover=true;this.#schedule(true,'hover',350);
 };
 #out=(event:PointerEvent):void=>{
  if(event.pointerType==='touch')return;
  if(event.relatedTarget instanceof Node&&this.#inTrigger(event.relatedTarget))return;
  this.#hover=false;this.#dismissed=false;if(!this.#focus)this.#schedule(false,'leave',150);
 };
 #focusIn=(event:FocusEvent):void=>{
  const candidate=this.#eventAnchor(event);if(candidate===null)return;
  this.#setAnchor(candidate);this.#focus=true;this.#cancel();this.#request(true,'focus');
 };
 #focusOut=():void=>{
  // A following focusin cancels this queued close when focus stays in the trigger.
  this.#focus=false;this.#dismissed=false;if(!this.#hover)this.#schedule(false,'blur',0);
 };
 #press=():void=>{this.#dismissed=true;this.#cancel();this.#request(false,'press');};
 #move=(event:PointerEvent):void=>{
  if(event.pointerType==='touch'||!this.#position.opened||this.#dismissed||this.#anchor===null)return;
  const path=event.composedPath();
  if(path.includes(this.#anchor)||path.includes(this.#surface)||this.#position.containsBridge(event.clientX,event.clientY)){this.#hover=true;this.#cancel();return;}
  if(this.#hover){this.#hover=false;if(!this.#focus)this.#schedule(false,'leave',150);}
 };
 #outside=(event:PointerEvent):void=>{if(!event.composedPath().includes(this)){this.#cancel();this.#request(false,'outside');}};
 #key=(event:KeyboardEvent):void=>{if(event.key==='Escape'&&this.#position.opened&&[...HaTooltip.#opened].at(-1)===this&&!event.defaultPrevented){event.preventDefault();this.#dismissed=true;this.#cancel();this.#request(false,'escape');}};
 #toggle=():void=>{if(this.#position.opened&&!this.#surface.matches(':popover-open')){HaTooltip.#opened.delete(this);this.#request(false,'unavailable');}};
 protected updated():void{this.#sync();}
 protected render(){return html`<slot @slotchange=${this.#refreshAnchor}></slot><slot name="tooltip"></slot>`;}
}
markComponent(HaTooltip,'vyp-ha-tooltip');
export function registerTooltip(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaTooltip{
 return registerComponent(registry,'vyp-ha-tooltip',HaTooltip,'registerTooltip requires a browser CustomElementRegistry');
}
declare global{interface HTMLElementTagNameMap{'vyp-ha-tooltip':HaTooltip;}interface HTMLElementEventMap{'ha-tooltip-request':TooltipRequestEvent;}}
