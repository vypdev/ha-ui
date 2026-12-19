import {markComponent,registerComponent} from './registration.js';
import {LitElement,css,html,nothing} from 'lit';
import {RadioInputError,radioState,radioChecked,radioName,radioValue,radioValidity,radioRestoreState,radioRestoreValue,type RadioState,type RadioChangeReason,type RadioChangeDetail} from '../radio-contracts.js';
export type {RadioChangeReason,RadioChangeDetail} from '../radio-contracts.js';
export type RadioChangeEvent=CustomEvent<RadioChangeDetail>;
const nameAttribute={fromAttribute:(raw:string|null)=>raw??''},valueAttribute={fromAttribute:(raw:string|null)=>raw??'on'};
/** Native independent radio; accepted exclusivity is scoped by host root, form owner and nonempty name. */
export class HaRadio extends LitElement {
 static formAssociated=true;static shadowRootOptions={...LitElement.shadowRootOptions,delegatesFocus:true};
 static properties={state:{attribute:false,noAccessor:true},checked:{attribute:false,noAccessor:true},defaultChecked:{attribute:'checked',type:Boolean,noAccessor:true},name:{converter:nameAttribute,noAccessor:true},value:{converter:valueAttribute,noAccessor:true},disabled:{type:Boolean,noAccessor:true},_cardOption:{attribute:'data-card-option',type:Boolean},_illustratedOption:{attribute:'data-illustrated-option',type:Boolean},_imageSrc:{attribute:false},_imageFlip:{attribute:false}};
 declare protected _cardOption:boolean|undefined;
 declare _illustratedOption:boolean|undefined;
 declare _imageSrc:string|null;
 declare _imageFlip:boolean|undefined;
 // Geometry and public hooks adapt the attributed HA/Web Awesome radio option; no upstream runtime.
 static styles=css`
  :host{display:inline-flex;flex-direction:column;box-sizing:border-box;min-inline-size:0;max-inline-size:100%;font:var(--wa-form-control-value-font-weight,var(--ha-font-weight-normal,400)) var(--ha-font-size-m,14px)/var(--wa-form-control-value-line-height,1.2) var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));color:var(--wa-form-control-value-color,var(--vyp-ha-text,var(--primary-text-color,#141414)));-webkit-tap-highlight-color:transparent;}
  :host([hidden]){display:none;}*,*::before,*::after{box-sizing:border-box;}
  :host{margin-block:.375em;}
  /* Preserve the original option's local WA derivation, including its transparent fallback. */
  :host{--wa-form-control-background-color:var(--ha-radio-option-background-color,var(--wa-form-control-background-color));}
  label{position:relative;display:flex;align-items:flex-start;min-inline-size:44px;min-block-size:44px;cursor:pointer;user-select:none;-webkit-user-select:none;}
  .input{position:absolute;inset:0;z-index:1;inline-size:100%;block-size:100%;min-inline-size:44px;min-block-size:44px;opacity:0;margin:0;padding:0;cursor:inherit;}
  .control{flex:0 0 auto;position:relative;display:inline-flex;align-items:center;justify-content:center;inline-size:var(--ha-radio-option-toggle-size,20px);block-size:var(--ha-radio-option-toggle-size,20px);margin:var(--ha-radio-option-control-margin,var(--ha-space-3,12px) var(--ha-space-2,8px) var(--ha-space-3,12px) var(--ha-space-3,12px));border:var(--ha-radio-option-border-width,var(--ha-border-width-md,2px)) var(--wa-form-control-border-style,solid) var(--ha-radio-option-border-color,var(--ha-color-border-neutral-normal,#989898));border-radius:50%;background:var(--ha-radio-option-background-color,var(--wa-form-control-background-color,transparent));color:transparent;transition:background var(--vyp-ha-motion-duration,var(--wa-transition-normal,250ms)),border-color var(--vyp-ha-motion-duration,var(--wa-transition-fast,150ms)),box-shadow var(--vyp-ha-motion-duration,var(--wa-transition-fast,150ms)),color var(--vyp-ha-motion-duration,var(--wa-transition-fast,150ms));transition-timing-function:var(--wa-transition-easing,ease);pointer-events:none;}
  .checked-icon{display:flex;inline-size:var(--ha-radio-option-toggle-size,20px);block-size:var(--ha-radio-option-toggle-size,20px);scale:var(--ha-radio-option-checked-icon-scale,.7);fill:currentColor;}
  label:has(>.input:not(:checked)) .control circle{opacity:0;}
  label:has(>.input:checked) .control{background:var(--ha-radio-option-checked-background-color,var(--ha-color-fill-primary-normal-resting,#dff3fc));color:var(--ha-radio-option-checked-icon-color,var(--ha-radio-option-active-color,var(--ha-color-fill-primary-loud-resting,#009ac7)));border-color:currentColor;}
  label:not(.card):hover .input:not(:checked):not(:disabled) ~ .control{border-color:var(--ha-radio-option-border-color-hover,var(--ha-radio-option-border-color,var(--ha-color-border-neutral-loud,#5e5e5e)));background:var(--ha-radio-option-background-color-hover,var(--ha-color-fill-neutral-quiet-hover,#e6e6e6));}
  label:has(>.input:focus-visible) .control{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:var(--wa-focus-ring-offset,2px);}
  .label{display:inline-flex;align-items:center;align-self:stretch;min-inline-size:0;overflow-wrap:anywhere;line-height:inherit;}
  .label.hidden{display:none;}label:has(.input:disabled){opacity:.5;cursor:not-allowed;}
  .required-marker::after{content:var(--ha-radio-required-marker,var(--ha-input-required-marker,"*"));}.required-marker{margin-inline-start:var(--ha-radio-required-marker-offset,.1rem);}
  .hint,.error{display:block;overflow-wrap:anywhere;margin-block-start:.5em;}
  .hint{color:var(--wa-form-control-hint-color,inherit);font-weight:var(--wa-form-control-hint-font-weight,inherit);line-height:var(--wa-form-control-hint-line-height,inherit);font-size:var(--wa-font-size-smaller,inherit);}
  .error{font-size:var(--ha-font-size-xs,10px);line-height:1.2;color:var(--vyp-ha-danger,var(--ha-color-on-danger-quiet,var(--error-color,#b3261e)));}
  label.card{flex:1;min-inline-size:0;min-block-size:46px;padding:var(--ha-space-3,12px);
   border:1px solid var(--vyp-ha-border,var(--divider-color,#d5d5d5));border-radius:var(--ha-card-border-radius,var(--ha-border-radius-lg,12px));overflow:hidden;}
  .card-content{display:flex;align-items:flex-start;position:relative;inline-size:100%;min-inline-size:0;gap:var(--ha-space-2,8px);}
  .card::before{content:'';position:absolute;inset:0;background:transparent;opacity:.2;pointer-events:none;
   transition:background var(--vyp-ha-motion-duration,180ms) ease-in-out,opacity var(--vyp-ha-motion-duration,180ms) ease-in-out;}
  @media(hover:hover){.card:hover::before{background:var(--divider-color,#d5d5d5);}}
  .card:has(.input:checked)::before{background:var(--vyp-ha-primary,var(--primary-color,#009ac7));}
  .card:has(.input:disabled){opacity:1;}
  .card:has(.input:disabled)::before{background:var(--disabled-color,#bdbdbd);opacity:.05;}
  .card:has(.input:disabled) .card-content,.card:has(.input:disabled) .control{opacity:.5;}
  .card .control{margin:0;}
  .card .copy{display:flex;flex:1;flex-direction:column;justify-content:center;gap:var(--ha-space-1,4px);min-inline-size:0;min-block-size:var(--ha-radio-option-toggle-size,20px);}
  .card .label{display:block;color:var(--vyp-ha-text,var(--primary-text-color,#141414));font-weight:var(--ha-font-weight-normal,400);
   line-height:var(--ha-line-height-condensed,1.2);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
  .card .label.hidden{display:none;}
  .card .hint{margin:0;color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#5e5e5e));font-size:var(--ha-font-size-s,12px);
   line-height:var(--ha-line-height-condensed,1.2);font-weight:var(--ha-font-weight-normal,400);}
  .card.illustrated{flex-direction:column;align-items:center;justify-content:space-between;gap:22px;padding:var(--ha-space-3,12px);}
  @media(max-width:400px){.card.illustrated{gap:31px;}}
  .illustrated .card-content{flex:none;}
  .illustration{position:relative;display:block;max-inline-size:var(--ha-select-box-image-size,96px);max-block-size:var(--ha-select-box-image-size,96px);margin:auto;pointer-events:none;}
  :host(:dir(rtl)) .illustration.flip{transform:scaleX(-1);}
  .card:has(.input:disabled) .illustration{opacity:.5;}
  @media(prefers-reduced-motion:reduce){.control,.card::before{transition-duration:0ms;}}
  @media(forced-colors:active){.control{forced-color-adjust:none;border-color:ButtonText;}label:has(>.input:checked) .control{color:Highlight;border-color:Highlight;background:Canvas;}label:has(>.input:focus-visible) .control{outline-color:Highlight;}}
 `;
 static #members=new Set<HaRadio>();
 static #refresh():void{const visited=new Set<HaRadio>();for(const peer of HaRadio.#members){if(visited.has(peer))continue;const peers=peer.#peers();for(const member of peers){visited.add(member);member.#sync(peers);member.requestUpdate();}}}
 #internals=this.attachInternals();#state=radioState({label:'Value'});#checked=false;#defaultChecked=false;#value='on';#name='';#disabled=false;#formDisabled=false;#dirty=false;#customError='';#showValidation=false;
 #pending:{checked:boolean;reason:RadioChangeReason}|null=null;#fromAttribute=false;#restoringAttribute=false;
 #renderedState:RadioState|null=null;#activationTimer:ReturnType<typeof setTimeout>|undefined;
 #failedImageSrc:string|null=null;
 constructor(){super();this.addEventListener('invalid',this.#reveal);}
 connectedCallback():void{super.connectedCallback();HaRadio.#members.add(this);if(this.checked)this.#uncheckPeers();HaRadio.#refresh();}
 disconnectedCallback():void{if(this.#activationTimer!==undefined)clearTimeout(this.#activationTimer);this.#activationTimer=undefined;this.#renderedState=null;HaRadio.#members.delete(this);HaRadio.#refresh();super.disconnectedCallback();}
 formAssociatedCallback():void{if(this.checked)this.#uncheckPeers();HaRadio.#refresh();}
 #peers():HaRadio[]{
  if(!this.isConnected||!this.name||!HaRadio.#members.has(this))return[this];
  const root=this.getRootNode(),form=this.form;
  return [...HaRadio.#members].filter(peer=>peer.getRootNode()===root&&peer.form===form&&peer.name===this.name).sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 }
 #uncheckPeers():void{for(const peer of this.#peers())if(peer!==this&&peer.#checked){peer.#checked=false;peer.#dirty=true;peer.requestUpdate();}}
 get #unavailable():boolean{return this.disabled||this.#formDisabled;}

 attributeChangedCallback(name:string,previous:string|null,next:string|null):void{
  if(this.#restoringAttribute)return;
  try{if(name==='name')radioName(next??'');else if(name==='value')radioValue(next??'on');}catch(error){this.#restoringAttribute=true;if(previous===null)this.removeAttribute(name);else this.setAttribute(name,previous);this.#restoringAttribute=false;throw error;}
  this.#fromAttribute=true;super.attributeChangedCallback(name,previous,next);this.#fromAttribute=false;
 }
 get #input():HTMLInputElement|null{return this.shadowRoot?.querySelector('input')??null;}
 get state():RadioState{return this.#state;}
 set state(raw:RadioState){const next=radioState(raw),previous=this.#state;this.#state=next;if(next.required!==previous.required)HaRadio.#refresh();this.#sync();this.requestUpdate('state',previous);}
 get checked():boolean{return this.#checked;}
 set checked(raw:boolean){const next=radioChecked(raw),previous=this.#checked;this.#dirty=!(this.#pending?.reason==='reset'&&this.#pending.checked===next);this.#pending=null;if(next===previous)return;this.#checked=next;if(next)this.#uncheckPeers();HaRadio.#refresh();this.#sync();this.requestUpdate('checked',previous);}
 get defaultChecked():boolean{return this.#defaultChecked;}
 set defaultChecked(raw:boolean){const next=radioChecked(raw);if(next===this.#defaultChecked)return;this.#defaultChecked=next;if(!this.#dirty){this.#checked=next;if(next)this.#uncheckPeers();}if(!this.#fromAttribute)this.toggleAttribute('checked',next);HaRadio.#refresh();this.#sync();this.requestUpdate();}
 get value():string{return this.#value;}
 set value(raw:string){const next=radioValue(raw);if(next===this.#value)return;this.#value=next;if(!this.#fromAttribute)this.setAttribute('value',next);this.#sync();}
 get name():string{return this.#name;}
 set name(raw:string){const next=radioName(raw);if(next===this.#name)return;this.#name=next;if(!this.#fromAttribute)this.setAttribute('name',next);if(this.checked)this.#uncheckPeers();HaRadio.#refresh();this.#sync();}
 get disabled():boolean{return this.#disabled;}
 set disabled(raw:boolean){const next=radioChecked(raw);if(next===this.#disabled)return;this.#disabled=next;this.toggleAttribute('disabled',next);HaRadio.#refresh();this.#sync();this.requestUpdate();}
 get form():HTMLFormElement|null{return this.#internals.form;}
 get labels():NodeListOf<HTMLLabelElement>{return this.#internals.labels as NodeListOf<HTMLLabelElement>;}
 get validity():ValidityState{return this.#internals.validity;}
 get validationMessage():string{return this.#internals.validationMessage;}
 get willValidate():boolean{return this.#internals.willValidate;}
 checkValidity():boolean{this.#reveal();return this.#internals.checkValidity();}
 reportValidity():boolean{this.#reveal();return this.#internals.reportValidity();}
 setCustomValidity(message:string):void{radioValidity(this.checked,this.state,message);this.#customError=message;this.#sync();this.requestUpdate();}
 focus(options?:FocusOptions):void{this.#input?.focus(options);}
 blur():void{this.#input?.blur();}
 click():void{this.#input?.click();}
 formDisabledCallback(disabled:boolean):void{this.#formDisabled=disabled;HaRadio.#refresh();this.#sync();this.requestUpdate();}
 formResetCallback():void{this.#showValidation=false;this.#request(this.defaultChecked,'reset');this.requestUpdate();}
 formStateRestoreCallback(raw:string|File|FormData,mode:'restore'|'autocomplete'):void{if(mode!=='restore'&&mode!=='autocomplete')throw new RadioInputError();this.#request(radioRestoreValue(raw),mode);}
 #validity(peers=this.#peers()){return radioValidity(this.checked,this.state,this.#customError,peers.some(peer=>peer.checked),peers.some(peer=>peer.state.required));}
 #sync(peers=this.#peers()):void{
  const disabled=this.disabled||this.#formDisabled,control=this.#input,validity=this.#validity(peers);
  this.#internals.setFormValue(disabled||!this.checked?null:this.value,radioRestoreState(this.checked));this.#internals.setValidity(validity.flags,validity.message,control??undefined);
  if(control!==null){control.disabled=disabled;control.checked=this.checked;control.indeterminate=false;const enabled=peers.filter(peer=>!peer.#unavailable),entry=enabled.find(peer=>peer.checked)??enabled[0];control.tabIndex=entry===this?0:-1;control.setAttribute('aria-checked',String(this.checked));control.value=this.value;}
 }
 protected updated():void{this.#sync();this.#renderedState=this.state;}
 #reveal():void{this.#showValidation=true;this.#sync();this.requestUpdate();}
 #request(raw:unknown,reason:RadioChangeReason):void{try{const checked=radioChecked(raw);this.#pending={checked,reason};this.dispatchEvent(new CustomEvent('ha-radio-request',{detail:Object.freeze({checked,reason}),bubbles:true,composed:true,cancelable:true}));}finally{HaRadio.#refresh();this.#sync();}}
 #change(state:RadioState):void{if(!this.isConnected||state!==this.state||state!==this.#renderedState||this.#unavailable||!this.#input?.checked){this.#sync();return;}this.#dirty=true;this.#request(true,'change');}
 // Native canceled-click rollback happens after listeners and microtasks.
 #click():void{this.#dirty=true;if(this.#activationTimer!==undefined)clearTimeout(this.#activationTimer);this.#activationTimer=setTimeout(()=>{this.#activationTimer=undefined;HaRadio.#refresh();this.#sync();});}
 #key(event:KeyboardEvent):void{
  if(event.defaultPrevented||!event.isTrusted||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||this.#unavailable||this.state!==this.#renderedState)return;
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
  const peers=this.#peers().filter(peer=>!peer.#unavailable);
  event.preventDefault();const current=peers.findIndex(peer=>peer.checked),index=current<0?0:current,step=event.key==='ArrowUp'||event.key==='ArrowLeft'?-1:1,target=peers[(index+step+peers.length)%peers.length];
  target.focus();if(!target.checked){target.#dirty=true;target.#request(true,'change');}
 }
 protected render(){
  const state=this.state,card=this._cardOption,illustrated=this._illustratedOption,image=this._imageSrc,validity=this.#validity(),message=(this.#showValidation||state.error||this.#customError)?validity.message:'',described=[state.description?'help':'',message?'error':''].filter(Boolean).join(' ');
  const label=html`<span id="label" class=${state.labelHidden?'label hidden':'label'} part="label">${state.label}${state.required?html`<span class="required-marker" aria-hidden="true"></span>`:nothing}</span>`;
  const hint=state.description?html`<span class="hint" id="help" part="hint">${state.description}</span>`:nothing;
  const control=html`<span class="control" part="control" aria-hidden="true"><svg class="checked-icon" part="checked-icon" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8"/></svg></span>`;
  return html`<label class=${illustrated?'card illustrated':card?'card':state.required?'required':''} part="row" for="control"><input class="input" id="control" type="radio" name="choice" part="input" ?required=${state.required} aria-checked=${String(this.checked)} aria-label=${state.labelHidden?state.label:nothing} aria-labelledby=${card?'label':nothing} aria-invalid=${String(!!message)} aria-describedby=${described||nothing} @change=${()=>this.#change(state)} @click=${this.#click} @keydown=${this.#key} @blur=${this.#reveal}>
   ${card?html`<span class="card-content">${control}<span class="copy">${label}${hint}</span></span>${illustrated&&image&&this.#failedImageSrc!==image?html`<img class=${this._imageFlip?'illustration flip':'illustration'} part="image" src=${image} alt="" aria-hidden="true" @error=${()=>{if(this._imageSrc===image){this.#failedImageSrc=image;this.requestUpdate();}}}>`:nothing}`:html`${control}${label}`}</label>
   ${card?nothing:hint}${message?html`<div class="error" id="error" part="error" aria-live="polite">${message}</div>`:nothing}`;
 }
}
markComponent(HaRadio,'vyp-ha-radio');
export function registerRadio(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaRadio{
 return registerComponent(registry,'vyp-ha-radio',HaRadio,'registerRadio requires a browser CustomElementRegistry');
}
declare global{interface HTMLElementTagNameMap{'vyp-ha-radio':HaRadio;}interface HTMLElementEventMap{'ha-radio-request':RadioChangeEvent;}}
