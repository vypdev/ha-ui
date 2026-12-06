import {markComponent,registerComponent} from './registration.js';
import {LitElement,css,html,nothing} from 'lit';
import {SwitchInputError,switchState,switchChecked,switchName,switchValue,switchValidity,switchRestoreState,switchRestoreValue,type SwitchState,type SwitchChangeReason,type SwitchChangeDetail} from '../switch-contracts.js';
export type {SwitchChangeReason,SwitchChangeDetail} from '../switch-contracts.js';
export type SwitchChangeEvent=CustomEvent<SwitchChangeDetail>;
const nameAttribute={fromAttribute:(raw:string|null)=>raw??''},valueAttribute={fromAttribute:(raw:string|null)=>raw??'on'};
/** One controlled native switch; accepted state and household policy stay with the app. */
export class HaSwitch extends LitElement {
 static formAssociated=true;static shadowRootOptions={...LitElement.shadowRootOptions,delegatesFocus:true};
 static properties={state:{attribute:false,noAccessor:true},checked:{attribute:false,noAccessor:true},defaultChecked:{attribute:'checked',type:Boolean,noAccessor:true},name:{converter:nameAttribute,noAccessor:true},value:{converter:valueAttribute,noAccessor:true},disabled:{type:Boolean,noAccessor:true}};
 // Geometry and public hooks adapt the attributed HA/Web Awesome switch; no upstream runtime.
 static styles=css`
  :host{display:inline-flex;flex-direction:column;box-sizing:border-box;min-inline-size:0;max-inline-size:100%;font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/var(--wa-form-control-value-line-height,1.2) var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));color:var(--vyp-ha-text,var(--primary-text-color,#141414));-webkit-tap-highlight-color:transparent;}
  :host([hidden]){display:none;}
  *,*::before,*::after{box-sizing:border-box;}
  label{position:relative;display:flex;align-items:center;font:inherit;color:var(--wa-form-control-value-color,inherit);vertical-align:middle;cursor:pointer;}
  .switch{flex:0 0 auto;position:relative;display:flex;align-items:center;justify-content:center;width:var(--width);height:var(--wa-form-control-toggle-size);border-radius:var(--wa-form-control-toggle-size);border-style:var(--wa-form-control-border-style,solid);border-width:var(--wa-form-control-border-width,1px);transition-property:translate,background,border-color,box-shadow;transition-duration:var(--vyp-ha-motion-duration,var(--wa-transition-normal,250ms));transition-timing-function:var(--wa-transition-easing,ease);}
  .switch .thumb{aspect-ratio:1/1;width:var(--thumb-size);height:var(--thumb-size);border-radius:50%;translate:calc((var(--width) - var(--wa-form-control-toggle-size)) / -2);transition:inherit;}
  .switch .thumb:dir(rtl){translate:calc((var(--width) - var(--wa-form-control-toggle-size)) / 2);}
  .checked .switch .thumb{translate:calc((var(--width) - var(--wa-form-control-toggle-size)) / 2);}
  .checked .switch .thumb:dir(rtl){translate:calc((var(--width) - var(--wa-form-control-toggle-size)) / -2);}
  .input{position:absolute;z-index:1;inset-inline-start:0;top:50%;transform:translateY(-50%);opacity:0;padding:0;margin:0;width:max(44px,var(--width));height:max(44px,var(--ha-switch-min-touch-size,44px));min-width:44px;min-height:44px;cursor:inherit;}
  .label{display:inline-block;min-inline-size:0;line-height:var(--wa-form-control-toggle-size);margin-inline-start:.5em;user-select:none;-webkit-user-select:none;overflow-wrap:anywhere;}
  .label.hidden{display:none;}
  .required .label::after{content:var(--ha-switch-required-marker,var(--ha-input-required-marker,"*"));color:var(--wa-form-control-required-content-color,inherit);margin-inline-start:var(--ha-switch-required-marker-offset,.1rem);}
  .hint{display:block;color:var(--wa-form-control-hint-color,inherit);font-weight:var(--wa-form-control-hint-font-weight,inherit);line-height:var(--wa-form-control-hint-line-height,inherit);margin-block-start:.5em;font-size:var(--wa-font-size-smaller,inherit);overflow-wrap:anywhere;}
  .error{margin-block-start:.5em;font-size:var(--ha-font-size-xs,10px);line-height:1.2;color:var(--vyp-ha-danger,var(--ha-color-on-danger-quiet,var(--error-color,#b3261e)));overflow-wrap:anywhere;}
  @media(prefers-reduced-motion:reduce){.switch{transition-duration:0ms;}}
  @media(forced-colors:active){:checked:enabled + .switch:hover .thumb,:checked + .switch .thumb{background-color:ButtonText;}}

        :host {
          --wa-form-control-toggle-size: var(--ha-switch-size, 24px);
          --wa-form-control-required-content: var(
            --ha-switch-required-marker,
            var(--ha-input-required-marker, "*")
          );
          --wa-form-control-required-content-offset: var(
            --ha-switch-required-marker-offset,
            0.1rem
          );
          --thumb-size: var(--ha-switch-thumb-size, 18px);
          --width: var(--ha-switch-width, 48px);
        }

        label {
          position: relative;
          /* min-height so a wrapping or multi-line label grows the host */
          min-height: max(
            var(--thumb-size),
            var(--wa-form-control-toggle-size)
          );
        }
        label::before {
          content: "";
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 100%;
          height: 100%;
          min-width: var(--ha-switch-min-touch-size, 44px);
          min-height: var(--ha-switch-min-touch-size, 44px);
        }
        label.disabled::before {
          pointer-events: none;
        }

        .switch {
          background-color: var(
            --ha-switch-background-color,
            var(--ha-color-fill-disabled-quiet-resting,#f3f3f3)
          );
          border-color: var(
            --ha-switch-border-color,
            var(--ha-color-border-neutral-normal,#989898)
          );
        }
        label:not(.disabled):hover .switch,
        label:not(.disabled) .input:focus-visible ~ .switch {
          background-color: var(
            --ha-switch-background-color-hover,
            var(
              --ha-switch-background-color,
              var(--ha-color-fill-disabled-quiet-hover,#e6e6e6)
            )
          );
        }
        .checked .switch {
          background-color: var(
            --ha-switch-checked-background-color,
            var(--ha-color-fill-primary-normal-resting,#dff3fc)
          );
          border-color: var(
            --ha-switch-checked-border-color,
            var(--ha-color-border-primary-loud,#009ac7)
          );
        }
        label:not(.disabled).checked:hover .switch,
        label:not(.disabled).checked .input:focus-visible ~ .switch {
          background-color: var(
            --ha-switch-checked-background-color-hover,
            var(
              --ha-switch-checked-background-color,
              var(--ha-color-fill-primary-normal-hover,#b9e6fc)
            )
          );
          border-color: var(
            --ha-switch-checked-border-color-hover,
            var(
              --ha-switch-checked-border-color,
              var(--ha-color-border-primary-loud,#009ac7)
            )
          );
        }

        .switch .thumb {
          background-color: var(
            --ha-switch-thumb-background-color,
            var(--ha-color-on-neutral-normal,#5e5e5e)
          );
          border-color: var(
            --ha-switch-thumb-border-color,
            var(--ha-color-on-neutral-normal,#5e5e5e)
          );
          border-style: var(--wa-form-control-border-style,solid);
          border-width: var(--wa-form-control-border-width,1px);
          box-shadow: var(--ha-switch-thumb-box-shadow, var(--ha-box-shadow-s,0 1px 2px 0 rgba(0,0,0,.08),0 1px 3px 0 rgba(0,0,0,.12)));
        }
        label:not(.disabled):hover .switch .thumb,
        label:not(.disabled) .input:focus-visible ~ .switch .thumb {
          background-color: var(
            --ha-switch-thumb-background-color-hover,
            var(
              --ha-switch-thumb-background-color,
              var(--ha-color-on-neutral-normal,#5e5e5e)
            )
          );
          border-color: var(
            --ha-switch-thumb-border-color-hover,
            var(
              --ha-switch-thumb-border-color,
              var(--ha-color-on-neutral-normal,#5e5e5e)
            )
          );
        }
        .checked .switch .thumb {
          background-color: var(
            --ha-switch-checked-thumb-background-color,
            var(--ha-color-on-primary-normal,#009ac7)
          );
          border-color: var(
            --ha-switch-checked-thumb-border-color,
            var(--ha-color-on-primary-normal,#009ac7)
          );
        }
        label:not(.disabled).checked:hover .switch .thumb,
        label:not(.disabled).checked .input:focus-visible ~ .switch .thumb {
          background-color: var(
            --ha-switch-checked-thumb-background-color-hover,
            var(
              --ha-switch-checked-thumb-background-color,
              var(--ha-color-on-primary-normal,#009ac7)
            )
          );
          border-color: var(
            --ha-switch-checked-thumb-border-color-hover,
            var(
              --ha-switch-checked-thumb-border-color,
              var(--ha-color-on-primary-normal,#009ac7)
            )
          );
        }

        label.disabled {
          opacity: 1;
          cursor: not-allowed;
        }
        /* Dim only the control, so a slotted label stays legible */
        label.disabled .switch {
          opacity: var(--ha-switch-disabled-opacity, 0.3);
        }
        label.disabled [part~="label"] {
          color: var(--disabled-text-color,#ccc);
        }

        /* Focus */
        label:not(.disabled) .input:focus-visible ~ .switch .thumb {
          outline: none;
          outline-offset: none;
        }
        label:not(.disabled) .input:focus-visible ~ .switch {
          outline: var(--wa-focus-ring,solid 2px #989898);
          outline-offset: var(--wa-focus-ring-offset,2px);
        }



  /* Reserve the actual native target in normal flow, including adjacent unlabeled settings switches. */
  label{min-height:max(44px,var(--ha-switch-min-touch-size,44px),var(--thumb-size),var(--wa-form-control-toggle-size));}
 `;
 #internals=this.attachInternals();#state=switchState({label:'Value'});#checked=false;#defaultChecked=false;#value='on';#name='';#disabled=false;#formDisabled=false;#dirty=false;#customError='';#showValidation=false;
 #pending:{checked:boolean;reason:SwitchChangeReason}|null=null;#fromAttribute=false;#restoringAttribute=false;
 constructor(){super();this.addEventListener('invalid',this.#reveal);}
 attributeChangedCallback(name:string,previous:string|null,next:string|null):void{
  if(this.#restoringAttribute)return;
  try{if(name==='name')switchName(next??'');else if(name==='value')switchValue(next??'on');}catch(error){this.#restoringAttribute=true;if(previous===null)this.removeAttribute(name);else this.setAttribute(name,previous);this.#restoringAttribute=false;throw error;}
  this.#fromAttribute=true;super.attributeChangedCallback(name,previous,next);this.#fromAttribute=false;
 }
 get #input():HTMLInputElement|null{return this.shadowRoot?.querySelector('input')??null;}
 get state():SwitchState{return this.#state;}
 set state(raw:SwitchState){const next=switchState(raw),previous=this.#state;this.#state=next;this.#sync();this.requestUpdate('state',previous);}
 get checked():boolean{return this.#checked;}
 set checked(raw:boolean){const next=switchChecked(raw),previous=this.#checked;this.#dirty=!(this.#pending?.reason==='reset'&&this.#pending.checked===next);this.#checked=next;this.#pending=null;this.#sync();this.requestUpdate('checked',previous);}
 get defaultChecked():boolean{return this.#defaultChecked;}
 set defaultChecked(raw:boolean){const next=switchChecked(raw);if(next===this.#defaultChecked)return;this.#defaultChecked=next;if(!this.#dirty)this.#checked=next;if(!this.#fromAttribute)this.toggleAttribute('checked',next);this.#sync();this.requestUpdate();}
 get value():string{return this.#value;}
 set value(raw:string){const next=switchValue(raw);if(next===this.#value)return;this.#value=next;if(!this.#fromAttribute)this.setAttribute('value',next);this.#sync();}
 get name():string{return this.#name;}
 set name(raw:string){const next=switchName(raw);if(next===this.#name)return;this.#name=next;if(!this.#fromAttribute)this.setAttribute('name',next);this.#sync();}
 get disabled():boolean{return this.#disabled;}
 set disabled(raw:boolean){const next=switchChecked(raw);if(next===this.#disabled)return;this.#disabled=next;this.toggleAttribute('disabled',next);this.#sync();this.requestUpdate();}
 get form():HTMLFormElement|null{return this.#internals.form;}
 get labels():NodeListOf<HTMLLabelElement>{return this.#internals.labels as NodeListOf<HTMLLabelElement>;}
 get validity():ValidityState{return this.#internals.validity;}
 get validationMessage():string{return this.#internals.validationMessage;}
 get willValidate():boolean{return this.#internals.willValidate;}
 checkValidity():boolean{this.#reveal();return this.#internals.checkValidity();}
 reportValidity():boolean{this.#reveal();return this.#internals.reportValidity();}
 setCustomValidity(message:string):void{switchValidity(this.checked,this.state,message);this.#customError=message;this.#sync();this.requestUpdate();}
 focus(options?:FocusOptions):void{this.#input?.focus(options);}
 blur():void{this.#input?.blur();}
 click():void{this.#input?.click();}
 formDisabledCallback(disabled:boolean):void{this.#formDisabled=disabled;this.#sync();this.requestUpdate();}
 formResetCallback():void{this.#showValidation=false;this.#request(this.defaultChecked,'reset');this.requestUpdate();}
 formStateRestoreCallback(raw:string|File|FormData,mode:'restore'|'autocomplete'):void{if(mode!=='restore'&&mode!=='autocomplete')throw new SwitchInputError();this.#request(switchRestoreValue(raw),mode);}
 #sync():void{
  const disabled=this.disabled||this.#formDisabled,control=this.#input,validity=switchValidity(this.checked,this.state,this.#customError);
  this.#internals.setFormValue(disabled||!this.checked?null:this.value,switchRestoreState(this.checked));this.#internals.setValidity(validity.flags,validity.message,control??undefined);
  if(control!==null){control.disabled=disabled;control.checked=this.checked;control.indeterminate=false;control.setAttribute('aria-checked',String(this.checked));control.value=this.value;}
 }
 protected updated():void{this.#sync();}
 #reveal():void{this.#showValidation=true;this.#sync();this.requestUpdate();}
 #request(raw:unknown,reason:SwitchChangeReason):void{try{const checked=switchChecked(raw);this.#pending={checked,reason};this.dispatchEvent(new CustomEvent('ha-switch-request',{detail:Object.freeze({checked,reason}),bubbles:true,composed:true,cancelable:true}));}finally{this.#sync();}}
 #change():void{if(this.disabled||this.#formDisabled){this.#sync();return;}this.#dirty=true;this.#request(this.#input!.checked,'change');}
 // Trusted activation may checkpoint microtasks before change; resync after activation or canceled-click rollback.
 #click():void{this.#dirty=true;setTimeout(()=>this.#sync());}
 #key(event:KeyboardEvent):void{
  if(event.defaultPrevented||!event.isTrusted||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||this.disabled||this.#formDisabled)return;
  if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
  event.preventDefault();this.#dirty=true;const rtl=this.matches(':dir(rtl)');this.#request(event.key==='ArrowLeft'?rtl:!rtl,'change');
 }
 protected render(){
  const state=this.state,validity=switchValidity(this.checked,state,this.#customError),message=(this.#showValidation||state.error||this.#customError)?validity.message:'',described=[state.description?'help':'',message?'error':''].filter(Boolean).join(' '),disabled=this.disabled||this.#formDisabled;
  return html`<label class=${[disabled?'disabled':'',this.checked?'checked':'',state.required?'required':''].join(' ')} part="row" for="control"><input class="input" id="control" type="checkbox" role="switch" part="input" ?required=${state.required} aria-checked=${String(this.checked)} aria-label=${state.labelHidden?state.label:nothing} aria-invalid=${String(!!message)} aria-describedby=${described||nothing} @change=${this.#change} @click=${this.#click} @keydown=${this.#key} @blur=${this.#reveal}>
   <span class="switch" part="control" aria-hidden="true"><span class="thumb" part="thumb"></span></span><span class=${state.labelHidden?'label hidden':'label'} part="label">${state.label}</span></label>
   ${state.description?html`<div class="hint" id="help" part="hint">${state.description}</div>`:nothing}${message?html`<div class="error" id="error" part="error" aria-live="polite">${message}</div>`:nothing}`;
 }
}
markComponent(HaSwitch,'vyp-ha-switch');
export function registerSwitch(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaSwitch{
 return registerComponent(registry,'vyp-ha-switch',HaSwitch,'registerSwitch requires a browser CustomElementRegistry');
}
declare global{interface HTMLElementTagNameMap{'vyp-ha-switch':HaSwitch;}interface HTMLElementEventMap{'ha-switch-request':SwitchChangeEvent;}}
