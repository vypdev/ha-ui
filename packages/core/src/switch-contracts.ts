import {presentationText} from './presentation-text.js';
export interface SwitchState {readonly label:string;readonly description:string;readonly error:string;readonly required:boolean;readonly labelHidden:boolean;readonly requiredMessage:string;}
export class SwitchInputError extends Error {readonly code='invalid_switch';constructor(){super('invalid_switch');this.name='SwitchInputError';}}
function invalid():never{throw new SwitchInputError();}
function object(raw:unknown,keys:readonly string[],required:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||required.some(key=>!Object.hasOwn(raw,key))||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key)))invalid();return raw as Record<string,unknown>;
}
function text(raw:unknown,maximum:number,empty:boolean,fallback:string):string{const value=raw===undefined?fallback:raw;if(!presentationText(value,maximum,empty))invalid();return value;}
export function switchChecked(raw:unknown):boolean{if(typeof raw!=='boolean')invalid();return raw;}
export function switchState(raw:unknown):SwitchState{
 const source=object(raw,['label','description','error','required','labelHidden','requiredMessage'],['label']);
 return Object.freeze({label:text(source.label,256,false,''),description:text(source.description,512,true,''),error:text(source.error,512,true,''),required:source.required===undefined?false:switchChecked(source.required),labelHidden:source.labelHidden===undefined?false:switchChecked(source.labelHidden),requiredMessage:text(source.requiredMessage,512,false,'Turn on this switch.')});
}
export function switchName(raw:unknown):string{if(!presentationText(raw,128,true))invalid();return raw;}
export function switchValue(raw:unknown):string{if(typeof raw!=='string'||raw.length>16384||!raw.isWellFormed())invalid();return raw;}
export interface SwitchValidity {readonly flags:Readonly<{valueMissing:boolean;customError:boolean}>;readonly message:string;}
export function switchValidity(rawChecked:unknown,rawState:unknown,rawCustom:unknown=''):SwitchValidity{
 const checked=switchChecked(rawChecked),state=switchState(rawState),custom=text(rawCustom,512,true,''),valueMissing=state.required&&!checked;
 return Object.freeze({flags:Object.freeze({valueMissing,customError:!!(custom||state.error)}),message:custom||state.error||(valueMissing?state.requiredMessage:'')});
}
export type SwitchChangeReason='change'|'reset'|'restore'|'autocomplete';
export interface SwitchChangeDetail {readonly checked:boolean;readonly reason:SwitchChangeReason;}
export function switchChangeDetail(raw:unknown):SwitchChangeDetail{
 const source=object(raw,['checked','reason'],['checked','reason']),checked=switchChecked(source.checked),reason=source.reason as SwitchChangeReason;
 if(!['change','reset','restore','autocomplete'].includes(reason))invalid();return Object.freeze({checked,reason});
}
export function switchRestoreState(raw:unknown):string{return switchChecked(raw)?'true':'false';}
export function switchRestoreValue(raw:unknown):boolean{if(raw!=='true'&&raw!=='false')invalid();return raw==='true';}
