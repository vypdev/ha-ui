import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,forwardRef,inject,type OnChanges,type OnDestroy} from '@angular/core';
import {NG_VALUE_ACCESSOR,NG_VALIDATORS,type ControlValueAccessor,type Validator,type AbstractControl,type ValidationErrors} from '@angular/forms';
import {radioSelection,radioGroupValidity,radioValueDetail,type RadioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import type {HaRadioGroup,RadioValueEvent} from '@vypdev/ha-ui/radio-group';
/** Angular Forms or explicit two-way value binding; the core remains the only native/visual controller. */
@Component({selector:'vyp-ha-radio-group',standalone:true,template:'',providers:[{provide:NG_VALUE_ACCESSOR,useExisting:forwardRef(()=>RadioGroup),multi:true},{provide:NG_VALIDATORS,useExisting:forwardRef(()=>RadioGroup),multi:true}]})
export class RadioGroup implements ControlValueAccessor,Validator,OnChanges,OnDestroy {
 @Input({required:true}) state!:RadioGroupState;
 @Input() value:RadioSelection=null;@Input() name='';@Input() defaultValue:RadioSelection=null;@Input() disabled=false;@Input() form?:string;
 @Output() readonly valueRequest=new EventEmitter<RadioValueEvent>(false);
 @Output() readonly valueChange=new EventEmitter<RadioSelection>(false);
 readonly #host=inject<ElementRef<HaRadioGroup>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 #modelValue:RadioSelection=null;#change:((value:RadioSelection)=>void)|undefined;#touched:(()=>void)|undefined;#validatorChanged:(()=>void)|undefined;
 readonly #stopValue=this.#renderer.listen(this.#host,'ha-radio-group-request',(event:RadioValueEvent)=>{
  if(event.composedPath()[0]!==this.#host)return;
  const detail=radioValueDetail(event.detail);this.valueRequest.emit(event);if(event.defaultPrevented)return;
  if(this.#change===undefined){this.valueChange.emit(detail.value);return;}
  // The Angular form directive has already reset its nullable/nonnullable model before this native callback.
  if(detail.reason==='reset'){this.writeValue(this.#modelValue);return;}this.writeValue(detail.value);this.#change(detail.value);
 });
 readonly #stopTouch=this.#renderer.listen(this.#host,'focusout',()=>this.#touched?.());
 ngOnChanges():void{
  for(const [key,value] of Object.entries({state:this.state,name:this.name,defaultValue:this.defaultValue}))this.#renderer.setProperty(this.#host,key,value);
  if(this.form===undefined)this.#renderer.removeAttribute(this.#host,'form');else this.#renderer.setAttribute(this.#host,'form',this.form);
  if(this.#change===undefined){this.#renderer.setProperty(this.#host,'disabled',this.disabled);this.writeValue(this.value);}this.#validatorChanged?.();
 }
 writeValue(raw:unknown):void{const value=radioSelection(raw??null);this.#modelValue=value;this.#renderer.setProperty(this.#host,'value',value);}
 registerOnChange(fn:(value:RadioSelection)=>void):void{this.#change=fn;}
 registerOnTouched(fn:()=>void):void{this.#touched=fn;}
 setDisabledState(disabled:boolean):void{this.#renderer.setProperty(this.#host,'disabled',disabled);}
 validate(control:AbstractControl):ValidationErrors|null{const validity=radioGroupValidity(control.value??null,this.state);return Object.values(validity.flags).some(Boolean)?{haRadioGroup:validity.flags}:null;}
 registerOnValidatorChange(fn:()=>void):void{this.#validatorChanged=fn;}
 ngOnDestroy():void{this.#stopValue();this.#stopTouch();}
}
