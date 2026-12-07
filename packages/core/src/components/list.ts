import {LitElement,css,html,nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {createRef,ref,type Ref} from 'lit/directives/ref.js';
import {listState,rowPressDetail,moveListFocus,type ListState,type RowPressDetail,type ListMovement} from '../interactive-row-contracts.js';
import {registerInteractiveRow,type HaInteractiveRow,type RowPressEvent} from './interactive-row.js';
import {markComponent,registerComponent} from './registration.js';
export type ListPressEvent=CustomEvent<RowPressDetail>;
function deepActive(document:Document):HTMLElement|null{let active:Element|null=document.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;return active as HTMLElement|null;}

/** A named native list reuses the shared row; primary keyboard focus and secondary controls remain distinct. */
export class HaList extends LitElement{
 static properties={state:{attribute:false,noAccessor:true}};
 static styles=css`
  :host{display:block;min-inline-size:0;max-inline-size:100%;}:host([hidden]){display:none;}
  .base{display:flex;flex-direction:column;gap:var(--ha-list-gap,0);padding:var(--ha-list-padding,0);margin:0;list-style:none;overflow-x:hidden;min-inline-size:0;}
  li{display:block;min-inline-size:0;margin:0;padding:0;}
  [data-vyp-ha-row-projection],::slotted([data-vyp-ha-row-projection]){display:contents;}
  .sidebar{
   gap:0;padding-block:var(--ha-space-2,8px);
   padding-inline:var(--ha-space-1,4px) var(--vyp-ha-sidebar-list-end-inset,var(--ha-space-1,4px));
  }
  .sidebar vyp-ha-interactive-row{
   color:var(--sidebar-text-color,var(--primary-text-color,#141414));
   --vyp-ha-row-icon-color:var(--sidebar-icon-color,var(--secondary-text-color,#595959));
   --vyp-ha-row-current-layer:opacity;
   --vyp-ha-row-min-height:var(--ha-space-10,40px);
   --vyp-ha-row-padding-block:0;
   --vyp-ha-row-padding-inline:var(--ha-space-3,12px);
  }
  .sidebar vyp-ha-interactive-row::part(headline){
   font-weight:var(--ha-font-weight-medium,500);
   clip-path:var(--vyp-ha-sidebar-label-clip,none);
  }
 `;
 #state:ListState|undefined;#renderedState:ListState|undefined;#activeId:string|null=null;#generation=0;
 readonly #rowStates=new Map<HaInteractiveRow,NonNullable<HaInteractiveRow['state']>>();
 readonly #refs=new Map<string,Ref<HaInteractiveRow>>();
 #recovery:{target:HTMLElement|null;id:string}|null=null;readonly #observer:MutationObserver;
 constructor(){super();this.#observer=new MutationObserver(()=>this.#refreshProjection());}
 get #rows():HaInteractiveRow[]{return this.state?.items.flatMap(item=>{const target=this.#refs.get(item.id)?.value;return target?[target]:[];})??[];}
 #refFor(id:string):Ref<HaInteractiveRow>{let target=this.#refs.get(id);if(!target){target=createRef<HaInteractiveRow>();this.#refs.set(id,target);}return target;}
 connectedCallback():void{super.connectedCallback();this.#observer.observe(this,{childList:true,subtree:true,characterData:true});this.requestUpdate();}
 disconnectedCallback():void{this.#observer.disconnect();this.#generation++;this.#recovery=null;this.#renderedState=undefined;this.#rowStates.clear();this.#refs.clear();super.disconnectedCallback();}
 get state():ListState|undefined{return this.#state;}
 set state(raw:ListState){
  const next=listState(raw),previous=this.#state,ownedRows=this.#rows,focused=ownedRows.find(row=>row.matches(':focus-within'));
  this.#generation++;this.#recovery=focused?{id:focused.state!.id,target:deepActive(this.ownerDocument)}:null;
  // Revoke stale native links immediately, including modified clicks that emit no intent.
  const entries=new Map(next.items.map(item=>[item.id,item]));for(const row of ownedRows)row.state=entries.get(row.state!.id)??{...row.state!,disabled:true};
  for(const id of this.#refs.keys())if(!entries.has(id))this.#refs.delete(id);this.#state=next;this.#syncEntries();this.requestUpdate('state',previous);
 }
 #syncEntries():void{
  const items=this.state?.items??[],active=items.find(item=>item.id===this.#activeId&&!item.disabled);if(!active)this.#activeId=items.find(item=>!item.disabled)?.id??null;
  for(const row of this.#rows)row.tabStop=row.state?.id===this.#activeId&&!row.state?.disabled;
 }
 #refreshProjection():void{if(this.isConnected)for(const row of this.#rows)row.refreshProjection();}
 focus(options?:FocusOptions):void{this.#syncEntries();this.#rows.find(row=>row.state?.id===this.#activeId)?.focus(options);}
 blur():void{if(this.matches(':focus-within'))deepActive(this.ownerDocument)?.blur();}
 protected updated():void{
  this.#rowStates.clear();for(const row of this.#rows)this.#rowStates.set(row,row.state!);this.#renderedState=this.state;this.#syncEntries();this.#refreshProjection();
  if(this.#recovery){const recovery=this.#recovery;this.#recovery=null;void this.#recoverFocus(recovery,this.#generation);}
 }
 async #recoverFocus(recovery:{target:HTMLElement|null;id:string},generation:number):Promise<void>{
  await Promise.all(this.#rows.map(async row=>{while(!await row.updateComplete){}}));
  if(!this.isConnected||generation!==this.#generation)return;
  const root=this.getRootNode(),active=root instanceof ShadowRoot?root.activeElement:this.ownerDocument.activeElement;
  if(active!==null&&active!==this&&active!==this.ownerDocument.body)return;
  const target=recovery.target;
  if(target?.isConnected&&target.getClientRects().length>0&&!target.matches(':disabled')&&this.state?.items.some(item=>item.id===recovery.id)){target.focus({preventScroll:true});return;}
  this.focus({preventScroll:true});
 }
 #focusIn(event:FocusEvent):void{const path=event.composedPath(),row=this.#rows.find(row=>path.includes(row));if(row?.state){this.#activeId=row.state.id;this.#syncEntries();}}
 #press(event:RowPressEvent,state:ListState):void{
  event.stopPropagation();if(event.defaultPrevented)return;
  const origin=event.composedPath()[0] as HaInteractiveRow,owned=this.#rowStates.get(origin);
  if(!this.isConnected||state!==this.state||state!==this.#renderedState||!owned||origin.state!==owned){event.preventDefault();return;}
  const detail=rowPressDetail(event.detail),item=state.items.find(item=>item.id===detail.id);
  if(!item||item.disabled||item.id!==owned.id||detail.kind!==(item.href===null?'action':'navigation')){event.preventDefault();return;}
  if(!this.dispatchEvent(new CustomEvent('ha-list-request',{detail,bubbles:true,composed:true,cancelable:true})))event.preventDefault();
 }
 #key(event:KeyboardEvent,state:ListState):void{
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.isComposing)return;
  const origin=event.composedPath()[0],row=this.#rows.find(row=>row.focusTarget===origin);if(!row)return;
  const movements:Record<string,ListMovement>={ArrowDown:'next',ArrowUp:'previous',Home:'first',End:'last',PageDown:'next-page',PageUp:'previous-page'},movement=Object.hasOwn(movements,event.key)?movements[event.key]:undefined;
  if(!movement&&event.key!==' '&&event.key!=='Enter')return;
  if(!this.isConnected||state!==this.state||state!==this.#renderedState||row.state?.disabled||this.#rowStates.get(row)!==row.state){event.preventDefault();return;}
  if(event.repeat&&(event.key==='Enter'||event.key===' ')){event.preventDefault();return;}
  if(event.key===' '&&row.state!.href!==null){event.preventDefault();row.click();return;}
  if(!movement)return;event.preventDefault();const next=moveListFocus(state,row.state!.id,movement);if(next===null||next===this.#activeId)return;this.#activeId=next;this.#syncEntries();this.#rows.find(row=>row.state!.id===next)?.focus();
 }
 protected render(){
  const state=this.state;if(!state)return nothing;
  const items=repeat(state.items,item=>item.id,item=>html`<li><vyp-ha-interactive-row .state=${item} ${ref(this.#refFor(item.id))}
   ?data-vyp-ha-row-sidebar-current=${state.appearance==='sidebar'&&(item.current||item.pressed===true)}
   exportparts="row,surface,primary,headline,supporting-text,leading,trailing,secondary,ripple,sidebar-count,sidebar-count-rail,sidebar-avatar">
   <span slot="leading" data-vyp-ha-row-projection><slot name=${'leading-'+item.id}></slot></span>
   <span slot="trailing" data-vyp-ha-row-projection><slot name=${'trailing-'+item.id}></slot></span>
   <span slot="secondary" data-vyp-ha-row-projection><slot name=${'secondary-'+item.id}></slot></span>
  </vyp-ha-interactive-row></li>`);
  const body=html`<ul class=${state.appearance==='sidebar'?'base sidebar':'base'} part="list" role="list" aria-label=${state.kind==='navigation'?nothing:state.label} @focusin=${this.#focusIn} @ha-row-request=${(event:RowPressEvent)=>this.#press(event,state)} @keydown=${(event:KeyboardEvent)=>this.#key(event,state)} @slotchange=${()=>this.#refreshProjection()}>${items}</ul>`;
  return state.kind==='navigation'?html`<nav part="nav" aria-label=${state.label}>${body}</nav>`:body;
 }
}
markComponent(HaList,'vyp-ha-list');
export function registerList(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaList{return registerComponent(registry,'vyp-ha-list',HaList,'registerList requires a browser CustomElementRegistry',()=>registerInteractiveRow(registry));}
declare global{interface HTMLElementTagNameMap{'vyp-ha-list':HaList;}interface HTMLElementEventMap{'ha-list-request':ListPressEvent;}}
