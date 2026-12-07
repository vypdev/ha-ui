import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,Injector,forwardRef,inject,type OnInit,type OnChanges,type OnDestroy} from '@angular/core';
import {NG_VALUE_ACCESSOR,NG_VALIDATORS,NgControl,type ControlValueAccessor,type Validator,type AbstractControl,type ValidationErrors} from '@angular/forms';
import {radioValue,radioValidity,radioChangeDetail,type RadioState} from '@vypdev/ha-ui/radio-contracts';
import type {HaRadio,RadioChangeEvent} from '@vypdev/ha-ui/radio';
const accessors=new Set<Radio>();
/** Angular Forms uses a shared string-or-null selection, like native radio CVAs; explicit checked binding remains boolean. */
@Component({selector:'vyp-ha-radio',standalone:true,template:'',providers:[{provide:NG_VALUE_ACCESSOR,useExisting:forwardRef(()=>Radio),multi:true},{provide:NG_VALIDATORS,useExisting:forwardRef(()=>Radio),multi:true}]})
export class Radio implements ControlValueAccessor,Validator,OnInit,OnChanges,OnDestroy {
 @Input({required:true}) state!:RadioState;
 @Input() checked=false;@Input() defaultChecked=false;@Input() value='on';@Input() name='';@Input() disabled=false;@Input() form?:string;
 @Output() readonly checkedRequest=new EventEmitter<RadioChangeEvent>(false);@Output() readonly checkedChange=new EventEmitter<boolean>(false);
 readonly #host=inject<ElementRef<HaRadio>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);readonly #injector=inject(Injector);#control:NgControl|null=null;
 #modelValue:string|null=null;#change:((value:string|null)=>void)|undefined;#touched:(()=>void)|undefined;#validatorChanged:(()=>void)|undefined;
 readonly #stopChecked=this.#renderer.listen(this.#host,'ha-radio-request',(event:RadioChangeEvent)=>{
  if(event.composedPath()[0]!==this.#host)return;
  const detail=radioChangeDetail(event.detail);this.checkedRequest.emit(event);if(event.defaultPrevented)return;
  if(this.#change===undefined){this.checkedChange.emit(detail.checked);return;}
  if(detail.reason==='reset'){this.writeValue(this.#modelValue);return;}const value=detail.checked?this.value:this.#modelValue===this.value?null:this.#modelValue;this.writeValue(value);this.#change(value);
  // Angular suppresses model-to-view callbacks for the originating CVA update.
  // Refresh only accessors of that same FormControl, as native radio CVAs do.
  for(const peer of accessors)if(peer.#control!.control===this.#control!.control)peer.writeValue(value);
 });
 readonly #stopTouch=this.#renderer.listen(this.#host,'focusout',()=>this.#touched?.());
 ngOnInit():void{this.#control=this.#injector.get(NgControl,null,{self:true});if(this.#control!==null)accessors.add(this);}
 ngOnChanges():void{
  for(const [key,value] of Object.entries({state:this.state,name:this.name,value:this.value,defaultChecked:this.defaultChecked}))this.#renderer.setProperty(this.#host,key,value);
  if(this.form===undefined)this.#renderer.removeAttribute(this.#host,'form');else this.#renderer.setAttribute(this.#host,'form',this.form);
  if(this.#change===undefined){this.#renderer.setProperty(this.#host,'disabled',this.disabled);this.#renderer.setProperty(this.#host,'checked',this.checked);}else this.writeValue(this.#modelValue);this.#validatorChanged?.();
 }
 writeValue(raw:unknown):void{const value=raw==null?null:radioValue(raw);this.#modelValue=value;this.#renderer.setProperty(this.#host,'checked',value===this.value);}
 registerOnChange(fn:(value:string|null)=>void):void{this.#change=fn;}
 registerOnTouched(fn:()=>void):void{this.#touched=fn;}
 setDisabledState(disabled:boolean):void{this.#renderer.setProperty(this.#host,'disabled',disabled);}
 validate(control:AbstractControl):ValidationErrors|null{const validity=radioValidity(control.value!==null&&control.value!==undefined,this.state);return Object.values(validity.flags).some(Boolean)?{haRadio:validity.flags}:null;}
 registerOnValidatorChange(fn:()=>void):void{this.#validatorChanged=fn;}
 ngOnDestroy():void{accessors.delete(this);this.#stopChecked();this.#stopTouch();}
}
