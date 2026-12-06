import {presentationText} from './presentation-text.js';

export class SettingsInputError extends Error {
 readonly code='invalid_settings';
 constructor(){super('invalid_settings');this.name='SettingsInputError';}
}
function invalid():never{throw new SettingsInputError();}
function source(raw:unknown,keys:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key)))invalid();
 return raw as Record<string,unknown>;
}
function text(value:unknown,maximum:number,empty=false):string{if(!presentationText(value,maximum,empty))invalid();return value;}
function flag(value:unknown):boolean{if(typeof value!=='boolean')invalid();return value;}
export interface SettingsSectionState {
 readonly heading:string;readonly description:string;readonly level:2|3|4|5|6;
}
export function settingsSectionState(raw:unknown):SettingsSectionState{
 const {heading,description='',level=2}=source(raw,['heading','description','level']);
 if(typeof level!=='number'||!Number.isInteger(level)||level<2||level>6)invalid();
 return Object.freeze({heading:text(heading,256),description:text(description,1024,true),level:level as SettingsSectionState['level']});
}
export interface FormRowState {
 readonly heading:string;readonly description:string;readonly error:string;
 readonly layout:'auto'|'inline'|'stacked';readonly slim:boolean;readonly threeLine:boolean;
 readonly empty?:boolean;
}
export function formRowState(raw:unknown):FormRowState{
 const {heading,description='',error='',layout='auto',slim=false,threeLine=false,empty}=source(raw,['heading','description','error','layout','slim','threeLine','empty']);
 if(layout!=='auto'&&layout!=='inline'&&layout!=='stacked')invalid();
 return Object.freeze({heading:text(heading,256),description:text(description,1024,true),error:text(error,1024,true),layout,slim:flag(slim),threeLine:flag(threeLine),...(empty===undefined?{}:{empty:flag(empty)})});
}
export interface PageActionsState {readonly label:string;readonly sticky:boolean;}
export function pageActionsState(raw:unknown):PageActionsState{
 const {label,sticky=false}=source(raw,['label','sticky']);
 return Object.freeze({label:text(label,256),sticky:flag(sticky)});
}
