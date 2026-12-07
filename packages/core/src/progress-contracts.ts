import {presentationText} from './presentation-text.js';
export class ProgressInputError extends Error{
 readonly code='invalid_progress';constructor(){super('invalid_progress');this.name='ProgressInputError';}
}
export interface ProgressState{
 readonly label:string;readonly value:number|null;readonly max:number;
 readonly valueText:string;readonly loading:boolean;
}
function invalid():never{throw new ProgressInputError();}
/** A finite application value, or explicit indeterminate progress; never an operation. */
export function progressState(raw:unknown):ProgressState{
 const keys=['label','value','max','valueText','loading'];
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key)))invalid();
 const {label,value=null,max=100,valueText='',loading=false}=raw as Record<string,unknown>;
 if(!presentationText(label,256)||!presentationText(valueText,512,true)||typeof max!=='number'||!Number.isFinite(max)||max<=0
  ||value!==null&&(typeof value!=='number'||!Number.isFinite(value)||value<0||value>max)||typeof loading!=='boolean')invalid();
 return Object.freeze({label,value,max,valueText,loading});
}
