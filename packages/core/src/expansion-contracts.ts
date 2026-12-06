import {presentationText} from './presentation-text.js';

export interface ExpansionState {readonly label:string;readonly description:string;readonly expanded:boolean;readonly disabled:boolean;readonly outlined:boolean;readonly leftChevron:boolean;}
export interface ExpansionRequestDetail {readonly expanded:boolean;}
export class ExpansionInputError extends Error {readonly code='invalid_expansion';constructor(){super('invalid_expansion');this.name='ExpansionInputError';}}
function guard<T>(read:()=>T):T{try{return read();}catch{throw new ExpansionInputError();}}
function record(raw:unknown,keys:readonly string[],required:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key))||required.some(key=>!Object.hasOwn(raw,key)))throw new ExpansionInputError();return raw as Record<string,unknown>;
}
/** A literal named disclosure. Application-projected content and accepted expansion stay app-owned. */
export function expansionState(raw:unknown):ExpansionState{
 return guard(()=>{const {label,description='',expanded=false,disabled=false,outlined=false,leftChevron=false}=record(raw,['label','description','expanded','disabled','outlined','leftChevron'],['label']);if(!presentationText(label,256)||description!==''&&!presentationText(description,1024)||[expanded,disabled,outlined,leftChevron].some(value=>typeof value!=='boolean'))throw new ExpansionInputError();return Object.freeze({label,description:description as string,expanded:expanded as boolean,disabled:disabled as boolean,outlined:outlined as boolean,leftChevron:leftChevron as boolean});});
}
export function expansionRequestDetail(raw:unknown):ExpansionRequestDetail{
 return guard(()=>{const {expanded}=record(raw,['expanded'],['expanded']);if(typeof expanded!=='boolean')throw new ExpansionInputError();return Object.freeze({expanded});});
}
