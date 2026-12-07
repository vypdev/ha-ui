import {LitElement,css,html,nothing,type PropertyValues} from 'lit';
import {expansionState,expansionRequestDetail,type ExpansionState,type ExpansionRequestDetail} from '../expansion-contracts.js';
import {markComponent,registerComponent} from './registration.js';

export type ExpansionRequestEvent=CustomEvent<ExpansionRequestDetail>;
/** A native disclosure and real owned region; projected actions are independent siblings. */
export class HaExpansion extends LitElement {
 static #nextId=0;
 static properties={state:{attribute:false,noAccessor:true}};
 static styles=css`
  :host{display:block;}
  :host([data-outlined]){box-shadow:none;border:1px solid var(--outline-color,#d5d5d5);border-radius:var(--ha-card-border-radius,var(--ha-border-radius-lg,12px));}
  .top{display:flex;align-items:center;padding:var(--expansion-panel-summary-padding,0 8px);border-radius:var(--ha-card-border-radius,var(--ha-border-radius-lg,12px));}
  .top.expanded{border-bottom-left-radius:0;border-bottom-right-radius:0;}
  .top:has(.summary:focus){background:var(--input-fill-color,#f5f5f5);}
  /* The inset native button must preserve LCD glyph ink outside its text box. */
  .summary{box-sizing:border-box;flex:1;display:flex;align-items:center;min-width:0;min-height:48px;padding:0;border:0;border-radius:0;background:transparent;color:inherit;font:inherit;font-weight:var(--ha-font-weight-medium,500);text-align:start;cursor:pointer;overflow:visible;outline:none;}
  .summary:disabled{cursor:default;opacity:.5;}
  .header{flex:1;min-width:0;overflow-wrap:anywhere;color:var(--primary-text-color,#212121);}
  .secondary{display:block;color:var(--secondary-text-color,#727272);font-size:var(--ha-font-size-s,12px);}
  .chevron{direction:var(--direction,inherit);display:inline-flex;align-items:center;justify-content:center;position:relative;vertical-align:middle;flex-shrink:0;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:var(--icon-primary-color,currentColor);border-radius:var(--ha-border-radius-circle,50%);margin-inline-start:8px;transition:transform var(--vyp-ha-motion-duration,150ms) cubic-bezier(.4,0,.2,1);}
  .chevron svg{display:block;width:100%;height:100%;pointer-events:none;}
  .chevron.left{margin-inline-start:0;margin-inline-end:8px;}
  .chevron.expanded{transform:rotate(180deg);}
  .summary:focus-visible .chevron{background-color:var(--ha-color-fill-neutral-normal-active,#e6e6e6);}
  .leading{display:none;align-items:center;flex-shrink:0;margin-inline-end:8px;}
  .leading.present{display:flex;}
  ::slotted([data-vyp-ha-projection]){display:contents;}
  .content{box-sizing:content-box;padding:var(--expansion-panel-content-padding,0 8px);height:0;overflow:hidden;transition:height var(--vyp-ha-motion-duration,300ms) cubic-bezier(.4,0,.2,1);}
 `;
 readonly #id='vyp-ha-expansion-'+ ++HaExpansion.#nextId;
 #state:ExpansionState|undefined;#rendered=false;#expanded=false;#from=0;#generation=0;#leading=false;
 #frame:number|null=null;#timer:ReturnType<typeof setTimeout>|null=null;
 get state():ExpansionState|undefined{return this.#state;}
 set state(raw:ExpansionState){
  const next=expansionState(raw),previous=this.#state,body=this.#content;this.#from=body?.getBoundingClientRect().height??0;
  if(previous?.expanded&&!next.expanded&&this.#contentFocused())this.shadowRoot!.querySelector<HTMLElement>(next.disabled?'.top':'.summary')!.focus();
  if(body!==null){body.inert=!next.expanded;body.setAttribute('aria-hidden',String(!next.expanded));}
  this.#state=next;this.toggleAttribute('data-outlined',next.outlined);this.requestUpdate('state',previous);
 }
 get #content():HTMLElement|null{return this.shadowRoot?.querySelector('.content')??null;}
 #contentFocused():boolean{
  let active:Element|null=this.ownerDocument.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
  for(let node:Node|null=active;node;node=node instanceof Element&&node.assignedSlot?node.assignedSlot:node.parentNode??(node instanceof ShadowRoot?node.host:null))if(node===this.#content)return true;
  return false;
 }
 focus(options?:FocusOptions):void{this.shadowRoot?.querySelector<HTMLButtonElement>('.summary')?.focus(options);}
 #cancel():void{this.#generation++;if(this.#frame!==null)cancelAnimationFrame(this.#frame);if(this.#timer!==null)clearTimeout(this.#timer);this.#frame=null;this.#timer=null;}
 #settle(body:HTMLElement):void{this.#cancel();body.style.height=this.#expanded?'auto':'0px';body.style.overflow=this.#expanded?'visible':'hidden';}
 protected updated(_changes:PropertyValues):void{
  const state=this.#state,body=this.#content;if(state===undefined||body===null)return;
  if(this.#rendered&&state.expanded===this.#expanded)return;
  const animate=this.#rendered;this.#rendered=true;this.#expanded=state.expanded;this.#cancel();
  // CSSOM serializes computed transition durations in seconds.
  const duration=getComputedStyle(body).transitionDuration.split(',').reduce((max,value)=>Math.max(max,Number.parseFloat(value)*1000),0);
  if(!animate||duration===0){this.#settle(body);return;}
  const target=state.expanded?body.scrollHeight:0;body.style.overflow='hidden';body.style.height=this.#from+'px';const generation=this.#generation;
  this.#frame=requestAnimationFrame(()=>{if(generation!==this.#generation||!this.isConnected)return;this.#frame=null;body.style.height=target+'px';this.#timer=setTimeout(()=>{if(generation!==this.#generation||!this.isConnected)return;this.#timer=null;this.#settle(body);},duration);});
 }
 #transition=(event:TransitionEvent):void=>{const body=this.#content;if(event.target===body&&event.propertyName==='height')this.#settle(body!);};
 #leadingChanged=(event:Event):void=>{this.#leading=(event.currentTarget as HTMLSlotElement).assignedElements({flatten:true}).length>0;this.requestUpdate();};
 #toggle=():void=>{const state=this.#state;if(!this.isConnected||state===undefined||state.disabled)return;this.dispatchEvent(new CustomEvent('ha-expansion-request',{detail:expansionRequestDetail({expanded:!state.expanded}),bubbles:true,composed:true,cancelable:true}));};
 connectedCallback():void{super.connectedCallback();this.requestUpdate();}
 disconnectedCallback():void{super.disconnectedCallback();this.#cancel();this.#rendered=false;}
 #chevron(left:boolean){return html`<span class="chevron ${left?'left':''} ${this.#state!.expanded?'expanded':''}" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><g><path d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z"></path></g></svg></span>`;}
 protected render(){
  const state=this.#state;if(state===undefined)return nothing;
  return html`<div class="top ${state.expanded?'expanded':''}" tabindex="-1" role=${state.disabled?'group':nothing} aria-label=${state.disabled?state.label:nothing}>
   <button class="summary" part="summary" type="button" id=${this.#id+'-summary'} ?disabled=${state.disabled} aria-expanded=${String(state.expanded)} aria-controls=${this.#id+'-content'} aria-describedby=${state.description?this.#id+'-description':nothing} @click=${this.#toggle}>
    ${state.leftChevron?this.#chevron(true):nothing}<span class="leading ${this.#leading?'present':''}" aria-hidden="true" inert><slot name="leading-icon" @slotchange=${this.#leadingChanged}></slot></span>
    <span class="header" part="header">${state.label}${state.description?html`<span class="secondary" part="description" id=${this.#id+'-description'} aria-hidden="true">${state.description}</span>`:nothing}</span>${state.leftChevron?nothing:this.#chevron(false)}
   </button><slot name="actions"></slot>
  </div><div class="content" part="content" id=${this.#id+'-content'} role="region" aria-labelledby=${this.#id+'-summary'} aria-hidden=${String(!state.expanded)} .inert=${!state.expanded} @transitionend=${this.#transition}><slot></slot></div>`;
 }
}
markComponent(HaExpansion,'vyp-ha-expansion');
export function registerExpansion(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaExpansion{return registerComponent(registry,'vyp-ha-expansion',HaExpansion,'registerExpansion requires a browser CustomElementRegistry');}
declare global{interface HTMLElementTagNameMap{'vyp-ha-expansion':HaExpansion;}interface HTMLElementEventMap{'ha-expansion-request':ExpansionRequestEvent;}}
