import {LitElement,css,html,nothing} from 'lit';
import {markComponent,registerComponent} from './registration.js';
import {registerRadio,type HaRadio,type RadioChangeEvent} from './radio.js';
import {RadioInputError,radioState,radioChecked,radioName,radioChangeDetail,radioGroupState,radioSelection,radioGroupValidity,radioGroupEntries,radioGroupRestoreState,radioGroupRestoreValue,type RadioGroupState,type RadioSelection,type RadioChangeReason,type RadioValueDetail} from '../radio-contracts.js';
export type RadioValueEvent=CustomEvent<RadioValueDetail>;
/** One typed exclusive form value; every option uses the independent shared native radio renderer. */
export class HaRadioGroup extends LitElement {
 static formAssociated=true;static shadowRootOptions={...LitElement.shadowRootOptions,delegatesFocus:true};
 static properties={state:{attribute:false,noAccessor:true},value:{attribute:false,noAccessor:true},defaultValue:{attribute:false,noAccessor:true},name:{converter:{fromAttribute:(raw:string|null)=>raw??''},noAccessor:true},disabled:{type:Boolean,noAccessor:true}};
 static styles=css`
  :host{display:flex;flex-direction:column;min-inline-size:0;max-inline-size:100%;font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/var(--ha-line-height-normal,1.6) var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));color:var(--vyp-ha-text,var(--primary-text-color,#141414));}
  :host([hidden]){display:none;}fieldset{display:contents;border:0;padding:0;margin:0;min-inline-size:0;}
  legend{display:inline-flex;align-self:flex-start;max-inline-size:100%;padding:0;margin:0 0 .5em;color:var(--wa-form-control-label-color,inherit);font-weight:var(--wa-form-control-label-font-weight,inherit);line-height:var(--wa-form-control-label-line-height,inherit);overflow-wrap:anywhere;}
  .required-marker::after{content:var(--ha-radio-group-required-marker,var(--ha-input-required-marker,"*"));}.required-marker{margin-inline-start:var(--ha-radio-group-required-marker-offset,.1rem);color:var(--wa-form-control-required-content-color,inherit);}
  .options{display:flex;flex-direction:column;flex-wrap:wrap;gap:0;min-inline-size:0;}
  vyp-ha-radio{margin-block:.375em;min-inline-size:0;max-inline-size:100%;}
  vyp-ha-radio:first-child{margin-block-start:0;}vyp-ha-radio:last-child{margin-block-end:0;}
  .horizontal{flex-direction:row;}.horizontal vyp-ha-radio{margin-block:0;margin-inline:.5em;}.horizontal vyp-ha-radio:first-child{margin-inline-start:0;}.horizontal vyp-ha-radio:last-child{margin-inline-end:0;}
  .options.cards,.options.illustrated{display:grid;grid-template-columns:repeat(var(--_columns),minmax(0,1fr));gap:var(--ha-space-3,12px);}
  fieldset:has(.cards,.illustrated) legend{margin-block-end:var(--ha-space-2,8px);}
  fieldset:has(.illustrated) legend{margin-block-end:2px;}
  .cards vyp-ha-radio,.illustrated vyp-ha-radio{margin:0;}
  .hint,.error{display:block;min-inline-size:0;margin-block-start:.5em;overflow-wrap:anywhere;}
  .hint{color:var(--wa-form-control-hint-color,inherit);font-weight:var(--wa-form-control-hint-font-weight,inherit);line-height:var(--wa-form-control-hint-line-height,inherit);font-size:var(--wa-font-size-smaller,inherit);}
  .error{font-size:var(--ha-font-size-xs,10px);line-height:1.2;color:var(--vyp-ha-danger,var(--ha-color-on-danger-quiet,var(--error-color,#b3261e)));}
 `;
 #internals=this.attachInternals();#state=radioGroupState({label:'Value',options:[]});#renderedState:RadioGroupState|null=null;
 #value:RadioSelection=null;#defaultValue:RadioSelection=null;#name='';#disabled=false;#formDisabled=false;#dirty=false;#showValidation=false;#customError='';
 #pending:{reason:RadioChangeReason;serialized:string}|null=null;#fromAttribute=false;#restoringAttribute=false;
 constructor(){super();this.addEventListener('invalid',this.#reveal);this.addEventListener('focusout',this.#reveal);}
 attributeChangedCallback(name:string,previous:string|null,next:string|null):void{
  if(this.#restoringAttribute)return;
  try{if(name==='name')radioName(next??'');}catch(error){this.#restoringAttribute=true;if(previous===null)this.removeAttribute(name);else this.setAttribute(name,previous);this.#restoringAttribute=false;throw error;}
  this.#fromAttribute=true;super.attributeChangedCallback(name,previous,next);this.#fromAttribute=false;
 }
 get #radios():HaRadio[]{return [...(this.shadowRoot?.querySelectorAll('vyp-ha-radio')??[])];}
 get #control():HTMLInputElement|null{const radios=this.#radios,entry=radios.find(radio=>radio.checked&&!radio.disabled)??radios.find(radio=>!radio.disabled);return entry?.shadowRoot?.querySelector('input')??null;}
 get state():RadioGroupState{return this.#state;}
 set state(raw:RadioGroupState){const next=radioGroupState(raw),previous=this.#state;this.#state=next;this.#sync();this.requestUpdate('state',previous);}
 get value():RadioSelection{return this.#value;}
 set value(raw:RadioSelection){const next=radioSelection(raw),previous=this.#value;this.#dirty=!(this.#pending?.reason==='reset'&&this.#pending.serialized===radioGroupRestoreState(next));this.#value=next;this.#pending=null;this.#sync();this.requestUpdate('value',previous);}
 get defaultValue():RadioSelection{return this.#defaultValue;}
 set defaultValue(raw:RadioSelection){const next=radioSelection(raw);if(radioGroupRestoreState(next)===radioGroupRestoreState(this.#defaultValue))return;this.#defaultValue=next;if(!this.#dirty){this.#value=next;this.#sync();this.requestUpdate();}}
 get name():string{return this.#name;}
 set name(raw:string){const next=radioName(raw);if(next===this.#name)return;this.#name=next;if(!this.#fromAttribute)this.setAttribute('name',next);this.#sync();}
 get disabled():boolean{return this.#disabled;}
 set disabled(raw:boolean){const next=radioChecked(raw);if(next===this.#disabled)return;this.#disabled=next;this.toggleAttribute('disabled',next);this.#sync();this.requestUpdate();}
 get form():HTMLFormElement|null{return this.#internals.form;}
 get labels():NodeListOf<HTMLLabelElement>{return this.#internals.labels as NodeListOf<HTMLLabelElement>;}
 get validity():ValidityState{return this.#internals.validity;}
 get validationMessage():string{return this.#internals.validationMessage;}
 get willValidate():boolean{return this.#internals.willValidate;}
 checkValidity():boolean{this.#reveal();return this.#internals.checkValidity();}
 reportValidity():boolean{this.#reveal();return this.#internals.reportValidity();}
 setCustomValidity(message:string):void{radioGroupValidity(this.value,this.state,message);this.#customError=message;this.#sync();this.requestUpdate();}
 focus(options?:FocusOptions):void{this.#control?.focus(options);}
 blur():void{(this.shadowRoot?.activeElement as HTMLElement|null)?.blur();}
 formDisabledCallback(disabled:boolean):void{this.#formDisabled=disabled;this.#sync();this.requestUpdate();}
 formResetCallback():void{this.#showValidation=false;this.#request(this.defaultValue,'reset');this.requestUpdate();}
 formStateRestoreCallback(raw:string|File|FormData,mode:'restore'|'autocomplete'):void{if(mode!=='restore'&&mode!=='autocomplete')throw new RadioInputError();this.#request(radioGroupRestoreValue(raw),mode);}
 #sync():void{
  const disabled=this.disabled||this.#formDisabled,entries=radioGroupEntries(this.value,this.state),restoration=radioGroupRestoreState(this.value);
  this.#internals.setFormValue(disabled||!this.name||entries.length===0?null:entries[0],restoration);
  for(const [index,radio] of this.#radios.entries()){
   const option=this.state.options[index];radio.disabled=disabled||option===undefined||option.disabled;radio.checked=option!==undefined&&option.value===this.value;
  }
  const validity=radioGroupValidity(this.value,this.state,this.#customError);this.#internals.setValidity(validity.flags,validity.message,this.#control??undefined);
 }
 protected updated():void{this.#sync();this.#renderedState=this.state;}
 disconnectedCallback():void{this.#renderedState=null;super.disconnectedCallback();}
 #reveal():void{this.#showValidation=true;this.#sync();this.requestUpdate();}
 #request(raw:unknown,reason:RadioChangeReason):void{
  try{const value=radioSelection(raw);this.#pending={reason,serialized:radioGroupRestoreState(value)};this.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:Object.freeze({value,reason}),bubbles:true,composed:true,cancelable:true}));}finally{this.#sync();}
 }
 #change(event:RadioChangeEvent,state:RadioGroupState,value:RadioSelection):void{
  event.stopPropagation();const index=this.#radios.indexOf(event.composedPath()[0] as HaRadio),option=state.options[index];
  if(!this.isConnected||this.disabled||this.#formDisabled||state!==this.state||state!==this.#renderedState||value!==this.value||option===undefined||option.disabled||!radioChangeDetail(event.detail).checked){this.#sync();return;}
  if(option.value===this.value){this.#sync();return;}this.#dirty=true;this.#request(option.value,'change');
 }
 protected render(){
  const state=this.state,value=this.value,cards=state.appearance==='cards',illustrated=state.appearance==='illustrated',validity=radioGroupValidity(value,state,this.#customError),message=(this.#showValidation||state.error||this.#customError)?validity.message:'',described=[state.description?'help':'',message?'error':''].filter(Boolean).join(' ');
  return html`<fieldset class=${state.required?'required':''} part="form-control" role="radiogroup" aria-labelledby="label" aria-describedby=${described||nothing} aria-required=${String(state.required)} aria-invalid=${String(!!message)} aria-disabled=${String(this.disabled||this.#formDisabled)} aria-orientation=${cards?nothing:state.orientation}>
   <legend id="label" part="form-control-label">${state.label}${state.required?html`<span class="required-marker" aria-hidden="true"></span>`:nothing}</legend>
   <div class=${cards?'options cards':illustrated?'options illustrated':state.orientation==='horizontal'?'options horizontal':'options'} style=${cards||illustrated?'--_columns:'+Math.min(state.columns??3,state.options.length||1):nothing} part="radios" @ha-radio-request=${(event:RadioChangeEvent)=>this.#change(event,state,value)}>
    ${state.options.map((option,index)=>html`<vyp-ha-radio part="option" ?data-card-option=${cards||illustrated} ?data-illustrated-option=${illustrated} ._imageSrc=${illustrated?(state.theme==='dark'?option.image?.src_dark??option.image?.src:option.image?.src)??null:null} ._imageFlip=${illustrated&&option.image?.flip_rtl===true} .state=${radioState({label:option.label,description:option.description})} name="group" .value=${String(index)} .checked=${option.value===value} .disabled=${option.disabled||this.disabled||this.#formDisabled}></vyp-ha-radio>`)}
   </div>
   ${state.options.length===0?html`<span role="status">${state.emptyMessage}</span>`:nothing}
   ${state.description?html`<div class="hint" id="help" part="hint">${state.description}</div>`:nothing}${message?html`<div class="error" id="error" part="error" aria-live="polite">${message}</div>`:nothing}
  </fieldset>`;
 }
}
markComponent(HaRadioGroup,'vyp-ha-radio-group');
export function registerRadioGroup(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaRadioGroup{return registerComponent(registry,'vyp-ha-radio-group',HaRadioGroup,'registerRadioGroup requires a browser CustomElementRegistry',()=>registerRadio(registry));}
declare global{interface HTMLElementTagNameMap{'vyp-ha-radio-group':HaRadioGroup;}interface HTMLElementEventMap{'ha-radio-group-request':RadioValueEvent;}}
