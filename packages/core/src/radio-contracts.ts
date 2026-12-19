import {switchState,switchChecked,switchName,switchValue,switchChangeDetail,switchRestoreState,switchRestoreValue,switchValidity,type SwitchState,type SwitchChangeReason,type SwitchChangeDetail,type SwitchValidity} from './switch-contracts.js';
import {selectState,selectSelection,selectValidity,selectEntries,type SelectValue,type SelectOption} from './select-contracts.js';
import {presentationText} from './presentation-text.js';
export type RadioState=SwitchState;
export type RadioChangeReason=SwitchChangeReason;
export type RadioChangeDetail=SwitchChangeDetail;
export type RadioValidity=SwitchValidity;
export type RadioValue=SelectValue;
export type RadioSelection=RadioValue|null;
export interface RadioGroupImage {readonly src:string;readonly src_dark?:string;readonly flip_rtl?:boolean;}
export interface RadioGroupOption extends SelectOption {readonly description?:string;readonly image?:RadioGroupImage;}
export interface RadioGroupState {
 readonly label:string;readonly options:readonly RadioGroupOption[];readonly description:string;readonly error:string;
 readonly required:boolean;readonly requiredMessage:string;readonly unavailableMessage:string;readonly emptyMessage:string;
 readonly orientation:'vertical'|'horizontal';readonly appearance?:'cards'|'illustrated';readonly columns?:1|2|3;readonly theme?:'light'|'dark';
}
export class RadioInputError extends Error {readonly code='invalid_radio';constructor(){super('invalid_radio');this.name='RadioInputError';}}
function guard<T>(read:()=>T):T{try{return read();}catch{throw new RadioInputError();}}
export function radioState(raw:unknown):RadioState{return guard(()=>{const state=switchState(raw);return Object.freeze({...state,requiredMessage:(raw as Record<string,unknown>).requiredMessage===undefined?'Select this option.':state.requiredMessage});});}
export function radioChecked(raw:unknown):boolean{return guard(()=>switchChecked(raw));}
export function radioName(raw:unknown):string{return guard(()=>switchName(raw));}
export function radioValue(raw:unknown):string{return guard(()=>switchValue(raw));}
export function radioChangeDetail(raw:unknown):RadioChangeDetail{return guard(()=>switchChangeDetail(raw));}
export function radioRestoreState(raw:unknown):string{return guard(()=>switchRestoreState(raw));}
export function radioRestoreValue(raw:unknown):boolean{return guard(()=>switchRestoreValue(raw));}
/** Native named-radio required validity depends on the whole group, including a disabled checked peer. */
export function radioValidity(checked:unknown,state:unknown,custom:unknown='',groupChecked:unknown=checked,groupRequired?:unknown):RadioValidity{
 return guard(()=>{const config=radioState(state);radioChecked(checked);const required=groupRequired===undefined?config.required:radioChecked(groupRequired);return switchValidity(radioChecked(groupChecked),{...config,required},custom);});
}
export function radioSelection(raw:unknown):RadioSelection{return guard(()=>{const value=selectSelection(raw);if(Array.isArray(value))throw new RadioInputError();return value as RadioSelection;});}
function imageSource(raw:unknown):string{
 if(typeof raw!=='string'||raw.length===0||raw.length>8192||!raw.isWellFormed()||/[\u0000-\u001f\u007f-\u009f]/u.test(raw))throw new RadioInputError();
 const url=URL.parse(raw,'https://ha-ui.invalid/');
 if(url===null||!(url.protocol==='http:'||url.protocol==='https:'||url.protocol==='data:'&&/^data:image\/(?:svg\+xml|png|jpeg|webp)[;,]/iu.test(raw))||url.username||url.password)throw new RadioInputError();
 return raw;
}
function groupImage(raw:unknown):RadioGroupImage{
 if(typeof raw==='string')return Object.freeze({src:imageSource(raw)});
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||!Object.hasOwn(raw,'src')||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!['src','src_dark','flip_rtl'].includes(key)))throw new RadioInputError();
 const source=raw as Record<string,unknown>,src=imageSource(source.src),dark=source.src_dark===undefined?undefined:imageSource(source.src_dark);
 if(source.flip_rtl!==undefined&&typeof source.flip_rtl!=='boolean')throw new RadioInputError();
 return Object.freeze({src,...(dark===undefined?{}:{src_dark:dark}),...(source.flip_rtl===undefined?{}:{flip_rtl:source.flip_rtl})});
}
function separatePresentation(raw:unknown){
 if(!Array.isArray(raw)||raw.length>256||Reflect.ownKeys(raw).some(key=>key!=='length'&&(typeof key!=='string'||!/^(0|[1-9]\d*)$/u.test(key)||Number(key)>=raw.length)))throw new RadioInputError();
 const descriptions=new Map<number,string>(),images=new Map<number,RadioGroupImage>();
 const options=raw.map((option:unknown,index)=>{
  if(typeof option!=='object'||option===null||Array.isArray(option)||!Object.hasOwn(option,'description')&&!Object.hasOwn(option,'image'))return option;
  const {description,image,...fields}=Object.getOwnPropertyDescriptors(option);
  if(description!==undefined){const value=Reflect.get(option,'description');if(!presentationText(value,512,true))throw new RadioInputError();descriptions.set(index,value);}
  if(image!==undefined)images.set(index,groupImage(Reflect.get(option,'image')));
  return Object.defineProperties({},fields);
 });
 return {options,descriptions,images};
}
export function radioGroupState(raw:unknown):RadioGroupState{
 return guard(()=>{
  if(typeof raw!=='object'||raw===null||Array.isArray(raw))throw new RadioInputError();
  const source=raw as Record<string,unknown>,keys=['label','options','description','error','required','requiredMessage','unavailableMessage','emptyMessage','orientation','appearance','columns','theme'];
  if(Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key)))throw new RadioInputError();
  const {orientation='vertical',appearance,columns,theme,options:rawOptions,...configuration}=source;
  if(orientation!=='vertical'&&orientation!=='horizontal')throw new RadioInputError();
  if(appearance!==undefined&&appearance!=='cards'&&appearance!=='illustrated')throw new RadioInputError();
  if(columns!==undefined&&(appearance===undefined||(columns!==1&&columns!==2&&columns!==3)))throw new RadioInputError();
  if(theme!==undefined&&(appearance!=='illustrated'||theme!=='light'&&theme!=='dark'))throw new RadioInputError();
  const {options,descriptions,images}=separatePresentation(rawOptions),state=selectState({...configuration,options});
  if(images.size>0&&appearance!=='illustrated')throw new RadioInputError();
  const groupOptions=Object.freeze(state.options.map((option,index)=>Object.freeze({...option,...(descriptions.has(index)?{description:descriptions.get(index)!}:{}),...(images.has(index)?{image:images.get(index)!}:{})})));
  return Object.freeze({label:state.label,options:groupOptions,description:state.description,error:state.error,required:state.required,requiredMessage:state.requiredMessage,unavailableMessage:state.unavailableMessage,emptyMessage:state.emptyMessage,orientation,...(appearance?{appearance}:{}),...(columns?{columns}:{}),...(theme?{theme}:{})});
 });
}
function asSelect(state:RadioGroupState){
 const {orientation,appearance,columns,theme,options,...configuration}=state;
 return {...configuration,options:options.map(({description,image,...option})=>option)};
}
export function radioGroupValidity(value:unknown,state:unknown,custom:unknown=''):RadioValidity{return guard(()=>selectValidity(radioSelection(value),asSelect(radioGroupState(state)),custom));}
export function radioGroupEntries(value:unknown,state:unknown):readonly string[]{return guard(()=>selectEntries(radioSelection(value),asSelect(radioGroupState(state))));}
export interface RadioValueDetail {readonly value:RadioSelection;readonly reason:RadioChangeReason;}
export function radioValueDetail(raw:unknown):RadioValueDetail{
 return guard(()=>{
  if(typeof raw!=='object'||raw===null||Array.isArray(raw)||!Object.hasOwn(raw,'value')||!Object.hasOwn(raw,'reason')||Reflect.ownKeys(raw).some(key=>key!=='value'&&key!=='reason'))throw new RadioInputError();
  const source=raw as Record<string,unknown>,reason=radioChangeDetail({checked:false,reason:source.reason}).reason;
  return Object.freeze({value:radioSelection(source.value),reason});
 });
}
export function radioGroupRestoreState(raw:unknown):string{return JSON.stringify(radioSelection(raw));}
export function radioGroupRestoreValue(raw:unknown):RadioSelection{
 return guard(()=>{if(typeof raw!=='string'||raw.length>16384||!raw.isWellFormed())throw new RadioInputError();return radioSelection(JSON.parse(raw));});
}
