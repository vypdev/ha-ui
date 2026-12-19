import {LitElement,css,html,nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {menuState,menuRequestDetail,menuSelectDetail,moveMenuFocus,findMenuItem,type MenuState,type MenuItem,type MenuReason,type MenuRequestDetail,type MenuSelectDetail} from '../menu-contracts.js';
import {buttonState,type ButtonState} from '../button-contracts.js';
import {iconButtonState} from '../icon-button-contracts.js';
import {presentationText} from '../presentation-text.js';
import {HaButton,registerButton,type ButtonPressEvent} from './button.js';
import {registerIconButton} from './icon-button.js';
import {markComponent,registerComponent} from './registration.js';
import {TransientPosition} from './transient-position.js';

export type MenuRequestEvent=CustomEvent<MenuRequestDetail>;
export type MenuSelectEvent=CustomEvent<MenuSelectDetail>;
/** One owned native menu and a compatible shared trigger. Routing and operations remain app-owned. */
export class HaMenu extends LitElement {
 static #nextId=0;
 static properties={state:{attribute:false,noAccessor:true}};
 static styles=css`
  :host{display:inline-block;vertical-align:middle;}
  vyp-ha-icon-button[data-menu-open]:not([data-unavailable])::after{content:"";}
  .popup{box-sizing:border-box;position:absolute;isolation:isolate;inset:auto;width:max-content;max-width:var(--vyp-ha-transient-width,calc(100vw - 20px));margin:0;padding:0;border:0;background:transparent;color:inherit;overflow:visible;z-index:200;}
  .popup:not(:popover-open){display:none;}
  .menu{box-sizing:border-box;display:flex;flex-direction:column;width:max-content;max-height:inherit;max-width:min(var(--vyp-ha-transient-width,calc(100vw - 20px)),calc(var(--safe-width,100vw) - var(--ha-space-5,20px)));margin:0;padding:var(--ha-space-1,4px);border:1px solid var(--ha-color-border-neutral-quiet,var(--divider-color,#d5d5d5));border-radius:var(--ha-border-radius-md,8px);background:var(--card-background-color,#fff);color:var(--primary-text-color,#212121);box-shadow:var(--ha-box-shadow-m,0 3px 6px -1px #0000000d,0 8px 16px -2px #0000001a);font-family:var(--vyp-ha-font-family,var(--ha-font-family-body,Roboto,Noto,sans-serif));font-size:var(--ha-dropdown-font-size,var(--ha-font-size-m,14px));font-weight:var(--ha-font-weight-normal,400);line-height:var(--ha-line-height-normal,1.6);text-align:start;user-select:none;-webkit-user-select:none;overflow:auto;outline:none;}
  .item{appearance:none;box-sizing:border-box;display:flex;align-items:center;position:relative;isolation:isolate;flex-shrink:0;width:100%;min-width:0;min-height:var(--vyp-ha-menu-item-min-height,var(--ha-space-10,40px));margin:0;padding:.5em 1em;border:0;border-radius:var(--ha-border-radius-sm,4px);background:transparent;color:inherit;font:inherit;line-height:var(--ha-line-height-condensed,1.2);text-align:start;text-decoration:none;overflow-wrap:break-word;cursor:pointer;outline:none;transition:background-color var(--vyp-ha-motion-duration,var(--ha-animation-duration-instant,75ms)) var(--ha-animation-easing,ease),color var(--vyp-ha-motion-duration,var(--ha-animation-duration-instant,75ms)) var(--ha-animation-easing,ease);}
  .item:focus-visible{z-index:1;outline:var(--ha-focus-ring-width,2px) solid var(--ha-focus-ring-color,var(--ha-color-focus,#989898));outline-offset:0;background:var(--ha-color-fill-neutral-normal-resting,#e6e6e6);}
  .item.danger{color:var(--ha-color-on-danger-quiet,#d92f2f);}
  .item.danger:focus-visible{background:var(--ha-color-fill-danger-normal-resting,#d92f2f);color:var(--ha-color-on-danger-normal,#fff);}
  .item.current,.item[aria-checked=true]{font-weight:var(--ha-font-weight-medium,500);color:var(--primary-color,#03a9f4);background:var(--ha-color-fill-primary-quiet-resting,#e6f6fe);}
  .item[aria-checked=true]{border:1px solid currentColor;}
  .item[aria-disabled=true]{opacity:.5;cursor:not-allowed;}
  @media(hover:hover){.item:hover:not([aria-disabled=true]){background:var(--ha-color-fill-neutral-normal-resting,#e6e6e6);}.item.danger:hover:not([aria-disabled=true]){background:var(--ha-color-fill-danger-normal-resting,#d92f2f);color:var(--ha-color-on-danger-normal,#fff);}.item.current:hover:not([aria-disabled=true]){background:var(--ha-color-fill-primary-quiet-hover,#d4eefe);}}
  .label{flex:1;min-width:0;}
  .icon{display:flex;flex:0 0 auto;align-items:center;width:24px;height:24px;margin-inline-end:.75em;color:var(--ha-color-on-neutral-normal,currentColor);}
  .danger .icon{color:var(--ha-color-on-danger-quiet,#d92f2f);}.current .icon{color:var(--primary-color,#03a9f4);}
  .icon svg{width:24px;height:24px;fill:currentColor;}
  .separator{display:grid;align-items:center;flex:none;block-size:var(--ha-space-2,8px);}
  .separator::before{content:'';border-block-start:1px solid var(--wa-color-surface-border,var(--ha-color-border-neutral-quiet,#e6e6e6));}
  .navigation-chevron{flex:none;inline-size:24px;block-size:24px;margin-inline-start:.75em;fill:var(--ha-color-text-secondary,var(--secondary-text-color,#5e5e5e));}
  .navigation-chevron:dir(ltr) [data-direction=rtl],.navigation-chevron:dir(rtl) [data-direction=ltr]{display:none;}
 `;
 readonly #id='vyp-ha-menu-'+ ++HaMenu.#nextId;
 #state:MenuState|undefined;#triggerState:ButtonState|undefined;#active:string|null=null;#edge:'first'|'last'='first';#focusNeeded=false;#generation=0;
 #listeners:AbortController|null=null;#closeReason:MenuReason|null=null;
 #query='';#typingGeneration=0;#typingTimer:ReturnType<typeof setTimeout>|null=null;
 readonly #position=new TransientPosition(this,()=>this.#request(false,'unavailable'),{gap:0,inset:10,constrainToSide:true,documentCoordinates:true,clipToFrame:true});
 get state():MenuState|undefined{return this.#state;}
 set state(raw:MenuState){
  const next=menuState(raw),previous=this.#state,focused=this.#hasMenuFocus();this.#generation++;
  if(!previous?.open&&next.open){this.#active=moveMenuFocus(next,null,this.#edge);this.#edge='first';this.#focusNeeded=true;}
  else if(!next.items.some(item=>item.id===this.#active&&!item.disabled)){this.#active=moveMenuFocus(next,this.#active,'next');this.#focusNeeded=focused;}
  else if(focused)this.#focusNeeded=true;
  this.#state=next;const props={label:next.label,expanded:next.open&&!next.disabled,controlsId:this.#id};this.#triggerState=next.trigger==='icon'?iconButtonState(props):buttonState(props);this.#revokeLinks();
  if(!next.open||next.disabled){this.#position.close();this.#cancelTyping();this.#focusNeeded=false;if(focused&&!next.disabled&&this.#closeReason!=='outside'&&this.#closeReason!=='blur')this.focus({preventScroll:true});}
  this.#closeReason=null;this.requestUpdate('state',previous);
 }
 get #trigger():HaButton|null{return this.shadowRoot?.querySelector<HaButton>('[data-trigger]')??null;}
 get #surface():HTMLElement|null{return this.shadowRoot?.querySelector('.menu')??null;}
 get #popup():HTMLElement|null{return this.shadowRoot?.querySelector('.popup')??null;}
 #hasMenuFocus():boolean{const active=this.shadowRoot?.activeElement;return active!==null&&active!==undefined&&this.#surface?.contains(active)===true;}
 #revokeLinks():void{
  for(const node of this.shadowRoot?.querySelectorAll<HTMLAnchorElement>('a[data-item]')??[]){const item=this.#state!.items.find(item=>item.id===node.dataset.item);if(this.#state!.disabled||item===undefined||item.disabled||item.href!==node.getAttribute('href'))node.removeAttribute('href');}
 }
 #cancelTyping():void{this.#typingGeneration++;if(this.#typingTimer!==null)clearTimeout(this.#typingTimer);this.#typingTimer=null;this.#query='';}
 connectedCallback():void{
  super.connectedCallback();const listeners=new AbortController();this.#listeners=listeners;
  this.addEventListener('keydown',this.#key,{signal:listeners.signal});this.addEventListener('focusout',this.#blur,{signal:listeners.signal});
  this.ownerDocument.addEventListener('pointerdown',this.#outside,{signal:listeners.signal});this.requestUpdate();
 }
 disconnectedCallback():void{super.disconnectedCallback();this.#generation++;this.#listeners?.abort();this.#listeners=null;this.#position.close();this.#cancelTyping();this.#focusNeeded=false;}
 focus(options?:FocusOptions):void{this.#trigger?.focus(options);}
 protected updated():void{void this.#sync();}
 async #sync():Promise<void>{
  const trigger=this.#trigger,surface=this.#surface,popup=this.#popup,generation=this.#generation;if(trigger===null||surface===null||popup===null)return;
  await trigger.updateComplete;if(!this.isConnected||generation!==this.#generation)return;
  const native=trigger.shadowRoot!.querySelector('button')!;native.setAttribute('aria-haspopup','menu');
  if(!this.#state!.open||this.#state!.disabled||native.disabled){this.#position.close();return;}
  // The text button keeps a 44px native hit target around its 40px HA paint.
  // Position from that public paint part while native ARIA/focus stays on button.
  const anchor=this.#state!.trigger==='button'?trigger.shadowRoot!.querySelector<HTMLElement>('[part=surface]')!:native;
  this.#position.show(anchor,popup,this.#state!.placement,surface);
  if(this.#position.opened&&this.#focusNeeded){this.#focusNeeded=false;this.#focusItem();}
 }
 #focusItem():void{
  const surface=this.#surface!,item=[...surface.querySelectorAll<HTMLElement>('[data-item]')].find(item=>item.dataset.item===this.#active);
  if(item===undefined){surface.focus({preventScroll:true});return;}
  item.focus({preventScroll:true});
  // Keep the focused item visible inside the popup without panning an embedded host.
  if(surface.scrollHeight<=surface.clientHeight)return;
  const zoom='currentCSSZoom' in surface?surface.currentCSSZoom:1;
  const top=surface.getBoundingClientRect().top+surface.clientTop*zoom;
  const bottom=top+surface.clientHeight*zoom;
  const bounds=item.getBoundingClientRect();
  if(bounds.top<top)surface.scrollTop+=(bounds.top-top)/zoom;
  else if(bounds.bottom>bottom)surface.scrollTop+=(bounds.bottom-bottom)/zoom;
 }
 #request(open:boolean,reason:MenuReason):void{
  if(!this.isConnected||this.#state===undefined||this.#state.open===open||open&&this.#state.disabled)return;
  this.#closeReason=reason;const event:MenuRequestEvent=new CustomEvent('ha-menu-request',{detail:menuRequestDetail({open,reason}),bubbles:true,composed:true,cancelable:true});this.dispatchEvent(event);if(event.defaultPrevented)this.#closeReason=null;
 }
 #triggerPress=(event:ButtonPressEvent):void=>{if(event.composedPath()[0]!==this.#trigger)return;event.preventDefault();event.stopPropagation();this.#edge='first';this.#request(!this.#state!.open,'trigger');};
 #outside=(event:PointerEvent):void=>{if(this.#position.opened&&!event.composedPath().includes(this))this.#request(false,'outside');};
 #blur=(event:FocusEvent):void=>{
  // DOM moves can blur a focused keyed item during reconciliation. Keep its owned
  // recovery, while an explicit move to another control cancels that recovery.
  if(event.relatedTarget instanceof Node&&!this.#surface?.contains(event.relatedTarget))this.#focusNeeded=false;
  const generation=this.#generation;queueMicrotask(()=>{if(generation===this.#generation&&this.isConnected&&this.#state?.open&&!this.#state.disabled&&!this.#focusNeeded&&!this.#hasMenuFocus())this.#request(false,'blur');});
 };
 #select=(event:MouseEvent):void=>{
  const target=event.currentTarget as HTMLElement,state=this.#state!,item=state.items.find(item=>item.id===target.dataset.item);
  if(!this.isConnected||!state.open||state.disabled||item===undefined||item.disabled||item.href!==null&&target.getAttribute('href')!==item.href){event.preventDefault();return;}
  if(event.button!==0||item.href!==null&&(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey))return;
  const intent:MenuSelectEvent=new CustomEvent('ha-menu-select',{detail:menuSelectDetail({id:item.id,kind:item.href===null?'action':'navigation'}),bubbles:true,composed:true,cancelable:true});this.dispatchEvent(intent);
  if(intent.defaultPrevented){event.preventDefault();return;}this.#request(false,'select');
 };
 #focus=(event:FocusEvent):void=>{this.#active=(event.currentTarget as HTMLElement).dataset.item!;this.requestUpdate();};
 #key=(event:KeyboardEvent):void=>{
  const state=this.#state;if(state===undefined||state.disabled||event.defaultPrevented||event.isComposing)return;
  const inMenu=event.composedPath().includes(this.#surface!);
  if(!inMenu){if(event.composedPath().includes(this.#trigger!)&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();this.#edge=event.key==='ArrowUp'?'last':'first';if(state.open){this.#active=moveMenuFocus(state,null,this.#edge);this.#edge='first';this.#focusItem();}else this.#request(true,'keyboard');}return;}
  if(!state.open)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.#request(false,'escape');return;}
  if(event.key==='Tab')return;
  const moves:Record<string,string>={ArrowDown:'next',ArrowUp:'previous',Home:'first',End:'last'};
  if(Object.hasOwn(moves,event.key)){event.preventDefault();this.#cancelTyping();this.#active=moveMenuFocus(state,this.#active,moves[event.key]);this.#focusItem();this.requestUpdate();return;}
  if(event.key===' '){const target=event.composedPath()[0];if(target instanceof HTMLAnchorElement){event.preventDefault();target.click();}return;}
  if(event.altKey||event.ctrlKey||event.metaKey||!presentationText(event.key,1))return;
  event.preventDefault();let query=this.#query+event.key;if(Array.from(query).length>256)query=event.key;
  const characters=Array.from(query);if(characters.every(character=>character.toLowerCase()===event.key.toLowerCase()))query=event.key;
  if(this.#typingTimer!==null)clearTimeout(this.#typingTimer);this.#query=query;const generation=++this.#typingGeneration;this.#typingTimer=setTimeout(()=>{if(generation!==this.#typingGeneration||!this.isConnected)return;this.#typingTimer=null;this.#query='';},1000);
  const index=state.items.findIndex(item=>item.id===this.#active),origin=Array.from(query).length>1?index>0?state.items[index-1].id:null:this.#active,match=findMenuItem(state,origin,query);
  if(match!==null){this.#active=match;this.#focusItem();this.requestUpdate();}
 };
 #contents(item:MenuItem){
  // Material Design Icons by Pictogrammers, Apache 2.0. See packages/core/NOTICE.
  const chevron=item.navigationChevron?html`<svg class="navigation-chevron" part="navigation-chevron"
    viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path data-direction="ltr"
      d="M8.59 16.59L13.17 12L8.59 7.41L10 6L16 12L10 18L8.59 16.59Z"></path><path data-direction="rtl"
      d="M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z"></path></svg>`:nothing;
  return html`${item.iconPath===null?nothing:html`<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d=${item.iconPath}></path></svg></span>`}<span class="label">${item.label}</span>${chevron}`;
 }
 protected render(){
  const state=this.#state;if(state===undefined)return nothing;
  return html`${state.trigger==='icon'?html`<vyp-ha-icon-button data-trigger part="trigger" .state=${this.#triggerState} .disabled=${state.disabled} ?data-menu-open=${state.open&&!state.disabled} @ha-press-request=${this.#triggerPress}><svg slot="leading" width="24" height="24" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z"></path></svg></vyp-ha-icon-button>`:html`
    <vyp-ha-button data-trigger part="trigger" exportparts="button: trigger-button, surface: trigger-surface" .state=${this.#triggerState}
     .disabled=${state.disabled} @ha-press-request=${this.#triggerPress}><slot name="trigger-leading" slot="leading"></slot><slot name="trigger-trailing" slot="trailing"></slot></vyp-ha-button>`}
   <div class="popup" popover="manual"><div class="menu" part="menu" id=${this.#id} role="menu" aria-label=${state.label} tabindex="-1">${repeat(state.items,item=>item.id,item=>{
    const disabled=state.disabled||item.disabled,classes='item '+(item.danger?'danger ':'')+(item.current?'current':''),tabindex=state.open&&!disabled&&item.id===this.#active?0:-1;
    const description=item.description??nothing;
    const control=item.href===null?html`<button class=${classes} part="item" type="button" role=${item.checked===undefined?'menuitem':'menuitemradio'} aria-checked=${item.checked===undefined?nothing:String(item.checked)} aria-description=${description} data-item=${item.id} ?disabled=${disabled} aria-disabled=${String(disabled)} tabindex=${tabindex} @focus=${this.#focus} @click=${this.#select}>${this.#contents(item)}</button>`:html`<a class=${classes} part="item" role="menuitem" data-item=${item.id} href=${disabled?nothing:item.href} aria-current=${item.current?'page':nothing} aria-description=${description} aria-disabled=${String(disabled)} tabindex=${tabindex} @focus=${this.#focus} @click=${this.#select}>${this.#contents(item)}</a>`;
    return html`${item.separatorBefore?html`<div class="separator" part="separator" role="separator"></div>`:nothing}${control}`;
   })}</div></div>`;
 }
}
markComponent(HaMenu,'vyp-ha-menu');
export function registerMenu(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaMenu{return registerComponent(registry,'vyp-ha-menu',HaMenu,'registerMenu requires a browser CustomElementRegistry',()=>{registerIconButton(registry);registerButton(registry);});}
declare global{interface HTMLElementTagNameMap{'vyp-ha-menu':HaMenu;}interface HTMLElementEventMap{'ha-menu-request':MenuRequestEvent;'ha-menu-select':MenuSelectEvent;}}
