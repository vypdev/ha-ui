import {LitElement,css,html,nothing} from 'lit';
import {keyed} from 'lit/directives/keyed.js';
import {interactiveRowState,rowPressDetail,RowListInputError,type InteractiveRowState,type RowPressDetail,type SidebarAvatar} from '../interactive-row-contracts.js';
import {markComponent,registerComponent} from './registration.js';
import {RippleController,rippleStyles,rippleTemplate} from './ripple.js';

export type RowPressEvent=CustomEvent<RowPressDetail>;
const projections=['leading','trailing','secondary'] as const;
function meaningful(node:Node):boolean{
 if(node instanceof HTMLSlotElement)return node.assignedNodes({flatten:true}).some(meaningful);
 if(node.nodeType===Node.TEXT_NODE)return Boolean(node.textContent?.trim());
 if(node.nodeType!==Node.ELEMENT_NODE)return false;
 const element=node as Element;return element.hasAttribute('data-vyp-ha-row-projection')?[...element.childNodes].some(meaningful):true;
}
/** Current HA density with one native primary control and independent secondary siblings. */
export class HaInteractiveRow extends LitElement{
 static properties={state:{attribute:false,noAccessor:true},tabStop:{attribute:false,noAccessor:true}};
 static styles=[css`
  :host{display:block;min-inline-size:0;max-inline-size:100%;font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/var(--ha-line-height-normal,1.6) var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));color:var(--vyp-ha-text,var(--primary-text-color,#141414));--ha-ripple-color:var(--vyp-ha-text,var(--primary-text-color,#141414));}:host([hidden]){display:none;}
  .row{display:flex;flex-wrap:wrap;min-inline-size:0;}
  .primary{display:flex;flex:1 1 0%;align-items:flex-start;inline-size:100%;min-block-size:44px;min-inline-size:44px;max-inline-size:100%;border:0;padding:0;margin:0;background:transparent;color:inherit;font:inherit;text-align:inherit;text-decoration:none;appearance:none;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;}
  .paint{position:relative;display:flex;inline-size:100%;min-inline-size:0;border-radius:var(--ha-list-item-focus-radius,var(--ha-border-radius-sm,4px));}
  .surface{position:relative;display:flex;align-items:center;inline-size:100%;min-inline-size:0;gap:var(--vyp-ha-row-gap,var(--ha-row-item-gap,var(--ha-space-4,16px)));padding-block:var(--vyp-ha-row-padding-block,var(--ha-row-item-padding-block,var(--ha-space-3,12px)));padding-inline:var(--vyp-ha-row-padding-inline,var(--ha-row-item-padding-inline,var(--ha-space-4,16px)));min-block-size:var(--vyp-ha-row-min-height,var(--ha-row-item-min-height,48px));box-sizing:border-box;border-radius:var(--ha-list-item-focus-radius,var(--ha-border-radius-sm,4px));outline:var(--ha-list-item-focus-width,2px) solid transparent;outline-offset:var(--vyp-ha-row-focus-offset,var(--ha-list-item-focus-offset,-2px));transition:outline-color var(--vyp-ha-motion-duration,var(--ha-animation-duration-fast,150ms)) ease-out,background-color var(--vyp-ha-motion-duration,var(--ha-animation-duration-fast,150ms)) ease-out;}
  .content{flex:1 1 auto;min-inline-size:0;display:flex;flex-direction:column;justify-content:center;}.headline,.supporting{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.supporting{color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#595959));font-size:var(--ha-font-size-s,12px);}
  .leading,.trailing{display:flex;align-items:center;flex:0 0 auto;min-inline-size:0;max-inline-size:100%;}.leading{color:var(--vyp-ha-row-icon-color,inherit);}.trailing{color:var(--vyp-ha-row-meta-color,inherit);}.leading svg{display:block;inline-size:var(--mdc-icon-size,24px);block-size:var(--mdc-icon-size,24px);fill:currentColor;flex:none;}
  .leading:has(> .icon){display:var(--vyp-ha-row-icon-container-display,flex);}
  .icon{display:var(--vyp-ha-row-icon-display,contents);vertical-align:middle;}
  .surface.profile{padding-inline:var(--ha-space-2,8px) 0;}
  .avatar{position:relative;display:grid;place-items:center;inline-size:32px;block-size:32px;overflow:hidden;border-radius:var(--ha-picture-border-radius,var(--ha-border-radius-lg,12px));background:var(--light-primary-color,#e1f4fa);color:var(--text-light-primary-color,var(--primary-text-color,#141414));font-size:var(--ha-font-size-m,14px);}
  .avatar.long-initials{font-size:var(--ha-font-size-s,12px);}
  .avatar:has(> img:not([hidden])){background:transparent;}
  .avatar:has(> img:not([hidden]))>bdi{visibility:hidden;}
  .avatar img{position:absolute;inset:0;display:block;inline-size:100%;block-size:100%;object-fit:cover;object-position:0% 0%;}
  .avatar img[hidden]{display:none;}
  .sidebar-count{flex:none;justify-content:center;align-items:center;overflow:hidden;white-space:nowrap;pointer-events:none;background:var(--accent-color,#ff9800);color:var(--text-accent-color,var(--text-primary-color,#fff));font-weight:normal;}
  .sidebar-count-inline{display:var(--vyp-ha-sidebar-count-inline,inline-flex);min-inline-size:8px;border-radius:var(--ha-border-radius-xl,16px);line-height:normal;padding:2px 6px;}
  .sidebar-count-rail{display:var(--vyp-ha-sidebar-count-rail,none);position:absolute;inset-block-start:4px;left:26px;min-inline-size:16px;max-inline-size:calc(100% - 26px);box-sizing:border-box;border-radius:var(--ha-border-radius-md,8px);font-size:.65em;line-height:var(--ha-line-height-expanded,2);padding-inline:4px;}
  @media(forced-colors:active){.sidebar-count,.avatar{outline:1px solid CanvasText;outline-offset:-1px;}}
  slot{display:contents;}slot[hidden],.leading[hidden],.trailing[hidden],.secondary[hidden]{display:none;}::slotted(*){max-inline-size:100%;}::slotted([data-vyp-ha-row-projection]){display:contents;}
  .secondary{box-sizing:border-box;display:flex;align-items:center;flex-wrap:wrap;gap:var(--vyp-ha-row-secondary-gap,4px);max-inline-size:100%;padding-inline-end:var(--vyp-ha-row-padding-inline,var(--ha-row-item-padding-inline,var(--ha-space-4,16px)));}
  .primary[aria-disabled=true]{color:var(--disabled-text-color,#a6a6a6);cursor:default;}.primary[aria-disabled=true] .ripple{display:none;}
  .selected .headline,.selected .leading{color:var(--vyp-ha-row-selected-color,var(--sidebar-selected-icon-color,var(--primary-color,#009ac7)));}
  .current-layer,:host([data-vyp-ha-row-sidebar-current])::before{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:var(--vyp-ha-row-selected-color,var(--sidebar-selected-icon-color,var(--primary-color,#009ac7)));opacity:var(--vyp-ha-row-selected-opacity,var(--dark-divider-opacity,.12));will-change:var(--vyp-ha-row-current-layer,auto);}
  @supports (inset-block-end: anchor(--vyp-ha-sidebar-painted-row end)) {
   :host([data-vyp-ha-row-sidebar-current]) {position:relative;border-radius:var(--ha-list-item-focus-radius,var(--ha-border-radius-sm,4px));}
   :host([data-vyp-ha-row-sidebar-current]) .surface {anchor-name:--vyp-ha-sidebar-painted-row;}
   :host([data-vyp-ha-row-sidebar-current]) .current-layer {display:none;}
   /* Paint at the host like HA, following the surface without clipping the hit target or projections. */
   :host([data-vyp-ha-row-sidebar-current])::before {
    content:'';
    inset-block-start:anchor(--vyp-ha-sidebar-painted-row start);
    inset-block-end:anchor(--vyp-ha-sidebar-painted-row end);
    clip-path:inset(0 round var(--ha-list-item-focus-radius,var(--ha-border-radius-sm,4px)));
   }
  }
  .primary:focus-visible .surface{outline:var(--vyp-ha-focus-ring,var(--ha-list-item-focus-width,2px) solid var(--ha-color-focus,#989898));background:var(--vyp-ha-row-focus-background,var(--ha-list-item-focus-background,var(--ha-color-fill-neutral-quiet-hover,#e6e6e6)));animation:row-focus-in var(--vyp-ha-motion-duration,var(--ha-animation-duration-normal,250ms)) ease-in;}
  @keyframes row-focus-in{from{outline-width:var(--ha-list-item-focus-width-start,var(--ha-space-2,8px));outline-offset:calc(-1 * var(--ha-list-item-focus-width-start,var(--ha-space-2,8px)));}to{outline-width:var(--ha-list-item-focus-width,2px);outline-offset:var(--vyp-ha-row-focus-offset,var(--ha-list-item-focus-offset,-2px));}}
  @media(prefers-reduced-motion:reduce){.surface{transition:none!important;animation:none!important;}}
  @media(forced-colors:active){.current-layer,:host([data-vyp-ha-row-sidebar-current])::before{display:none;}.selected .headline,.selected .leading{color:Highlight;}.primary:focus-visible .surface{outline-color:Highlight;}.primary[aria-disabled=true]{color:GrayText;}}
 `,rippleStyles];
 #state:InteractiveRowState|undefined;#renderedState:InteractiveRowState|undefined;#tabStop=true;
 readonly #slots={leading:false,trailing:false,secondary:false};readonly #observer:MutationObserver;
 readonly #ripple=new RippleController(this,{control:()=>this.focusTarget,disabled:()=>this.state?.disabled??true});
 constructor(){super();this.#observer=new MutationObserver(()=>this.refreshProjection());this.addEventListener('slotchange',()=>this.refreshProjection());}
 connectedCallback():void{super.connectedCallback();this.#observer.observe(this,{childList:true,subtree:true,characterData:true});this.refreshProjection();this.requestUpdate();}
 disconnectedCallback():void{this.#observer.disconnect();this.#renderedState=undefined;super.disconnectedCallback();}
 get state():InteractiveRowState|undefined{return this.#state;}
 set state(raw:InteractiveRowState){const next=interactiveRowState(raw),previous=this.#state;this.#state=next;this.#syncNative();this.requestUpdate('state',previous);}
 get tabStop():boolean{return this.#tabStop;}
 set tabStop(raw:boolean){if(typeof raw!=='boolean')throw new RowListInputError('invalid_interactive_row');if(raw===this.#tabStop)return;this.#tabStop=raw;this.#syncNative();}
 get focusTarget():HTMLButtonElement|HTMLAnchorElement|null{return this.shadowRoot?.querySelector('.primary')??null;}
 focus(options?:FocusOptions):void{this.focusTarget?.focus(options);}
 blur():void{this.focusTarget?.blur();}
 click():void{this.focusTarget?.click();}
 /** A forwarding parent can refresh after mutations outside this host's light subtree. */
 refreshProjection():void{
  if(!this.isConnected)return;let changed=false;
  for(const name of projections){const next=this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="'+name+'"]')?.assignedNodes({flatten:true}).some(meaningful)??false;if(next!==this.#slots[name]){this.#slots[name]=next;changed=true;}}
  if(changed)this.requestUpdate();
 }
 #syncNative():void{const control=this.focusTarget,state=this.state;if(!control||!state)return;control.tabIndex=state.disabled||!this.tabStop?-1:0;control.setAttribute('aria-disabled',String(state.disabled));if(control instanceof HTMLButtonElement)control.disabled=state.disabled;else if(state.disabled)control.removeAttribute('href');}
 protected updated():void{this.#syncNative();this.#renderedState=this.state;this.refreshProjection();}
 #press(event:MouseEvent,state:InteractiveRowState):void{
  if(event.defaultPrevented)return;
  const control=this.focusTarget;
  if(!this.isConnected||state!==this.state||state!==this.#renderedState||state.disabled||event.currentTarget!==control||control?.matches(':disabled')){event.preventDefault();return;}
  if(event.button!==0||state.href!==null&&(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey))return;
  const detail=rowPressDetail({id:state.id,kind:state.href===null?'action':'navigation'});
  if(!this.dispatchEvent(new CustomEvent('ha-row-request',{detail,bubbles:true,composed:true,cancelable:true})))event.preventDefault();
 }
 #avatarImage(image:SidebarAvatar['image']):string|null{
  if(!image)return null;
  const document=this.ownerDocument;
  const url=URL.parse(image,document.baseURI);
  return url&&url.origin===new URL(document.URL).origin?url.href:null;
 }
 #avatar(avatar:SidebarAvatar){
  const image=this.#avatarImage(avatar.image);
  const initialsClass=Array.from(avatar.initials).length>2?'avatar long-initials':'avatar';
  const portrait=image===null?nothing:keyed(image,html`<img alt="" src=${image} hidden referrerpolicy="no-referrer"
   @load=${(event:Event)=>{(event.currentTarget as HTMLImageElement).hidden=false;}}>`);
  return html`<span class=${initialsClass} part="sidebar-avatar"><bdi>${avatar.initials}</bdi>${portrait}</span>`;
 }
 protected render(){
  const state=this.state;if(!state)return nothing;const selected=state.current||state.pressed===true;
  const {sidebarAvatar,sidebarCount}=state;
  const leading=this.#slots.leading?nothing:sidebarAvatar?this.#avatar(sidebarAvatar):state.iconPath?html`
   <span class="icon"><svg viewBox="0 0 24 24" focusable="false"><path d=${state.iconPath}></path></svg></span>`:nothing;
  const surfaceClass='surface'+(selected?' selected':'')+(sidebarAvatar&&!this.#slots.leading?' profile':'');
  const descriptionIds=[state.description&&'description',sidebarCount&&'sidebar-count-description'].filter(Boolean).join(' ');
  const describedBy=descriptionIds||nothing;
  const content=html`<span class="paint"><span class="current-layer" ?hidden=${!selected}></span><span class=${surfaceClass} part="surface">${rippleTemplate()}
   <span class="leading" part="leading" ?hidden=${!this.#slots.leading&&leading===nothing} inert aria-hidden="true"><slot name="leading" ?hidden=${!this.#slots.leading}></slot>${leading}</span>
   <span class="content"><span class="headline" part="headline">${state.label}</span>${state.description?html`<span class="supporting" part="supporting-text" id="description" aria-hidden="true">${state.description}</span>`:nothing}
    ${sidebarCount?html`<span id="sidebar-count-description" hidden>${sidebarCount.description}</span>`:nothing}</span>
   ${sidebarCount?html`<span class="sidebar-count sidebar-count-inline" part="sidebar-count" aria-hidden="true"><bdi>${sidebarCount.text}</bdi></span><span class="sidebar-count sidebar-count-rail" part="sidebar-count-rail" aria-hidden="true"><bdi>${sidebarCount.text}</bdi></span>`:nothing}
   <span class="trailing" part="trailing" ?hidden=${!this.#slots.trailing} inert aria-hidden="true"><slot name="trailing"></slot></span></span></span>`;
  return html`<div class="row" part="row">${state.href===null?html`<button class="primary" part="primary" type="button" ?disabled=${state.disabled} aria-disabled=${String(state.disabled)} aria-describedby=${describedBy} aria-pressed=${state.pressed===null?nothing:String(state.pressed)} @click=${(event:MouseEvent)=>this.#press(event,state)}>${content}</button>`:html`<a class="primary" part="primary" role="link" href=${state.disabled?nothing:state.href} aria-disabled=${String(state.disabled)} aria-describedby=${describedBy} aria-current=${state.current?'page':nothing} @click=${(event:MouseEvent)=>this.#press(event,state)}>${content}</a>`}
   <span class="secondary" part="secondary" ?hidden=${!this.#slots.secondary}><slot name="secondary"></slot></span></div>`;
 }
}
markComponent(HaInteractiveRow,'vyp-ha-interactive-row');
export function registerInteractiveRow(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaInteractiveRow{return registerComponent(registry,'vyp-ha-interactive-row',HaInteractiveRow,'registerInteractiveRow requires a browser CustomElementRegistry');}
declare global{interface HTMLElementTagNameMap{'vyp-ha-interactive-row':HaInteractiveRow;}interface HTMLElementEventMap{'ha-row-request':RowPressEvent;}}
