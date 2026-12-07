import {presentationText} from './presentation-text.js';

export type TooltipPlacement='top'|'top-start'|'top-end'|'bottom'|'bottom-start'|'bottom-end'|'left'|'left-start'|'left-end'|'right'|'right-start'|'right-end';
export type TooltipReason='hover'|'focus'|'leave'|'blur'|'escape'|'press'|'outside'|'unavailable';
export interface TooltipState {
 readonly content:string;
 readonly placement:TooltipPlacement;
 readonly open:boolean;
 readonly disabled:boolean;
}
export interface TooltipRequestDetail {readonly open:boolean;readonly reason:TooltipReason;}
export class TooltipInputError extends Error {
 readonly code='invalid_tooltip';
 constructor(){super('invalid_tooltip');this.name='TooltipInputError';}
}
function guard<T>(read:()=>T):T{try{return read();}catch{throw new TooltipInputError();}}
function record(raw:unknown,keys:readonly string[],required:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key))||required.some(key=>!Object.hasOwn(raw,key)))throw new TooltipInputError();
 return raw as Record<string,unknown>;
}
/** Literal supplemental help only. The application's accepted snapshot owns visibility. */
export function tooltipState(raw:unknown):TooltipState{
 return guard(()=>{
  const {content,placement='top',open=false,disabled=false}=record(raw,['content','placement','open','disabled'],['content']);
  if(!presentationText(content,1024)||typeof open!=='boolean'||typeof disabled!=='boolean'||!['top','top-start','top-end','bottom','bottom-start','bottom-end','left','left-start','left-end','right','right-start','right-end'].includes(placement as string))throw new TooltipInputError();
  return Object.freeze({content,placement:placement as TooltipPlacement,open,disabled});
 });
}
export function tooltipRequestDetail(raw:unknown):TooltipRequestDetail{
 return guard(()=>{
  const {open,reason}=record(raw,['open','reason'],['open','reason']);
  if(typeof open!=='boolean'||!['hover','focus','leave','blur','escape','press','outside','unavailable'].includes(reason as string)||(open?!['hover','focus'].includes(reason as string):['hover','focus'].includes(reason as string)))throw new TooltipInputError();
  return Object.freeze({open,reason:reason as TooltipReason});
 });
}
