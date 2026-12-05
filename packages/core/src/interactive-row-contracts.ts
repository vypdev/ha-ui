import {navigationState} from './contracts.js';
import {rowState} from './layout-contracts.js';
import {presentationText} from './presentation-text.js';

export interface SidebarCount {
 readonly text:string;
 readonly description:string;
}
export interface SidebarAvatar {
 readonly initials:string;
 readonly image?:string;
}

export interface InteractiveRowState {
 readonly id:string;
 readonly label:string;
 readonly description:string;
 readonly href:string|null;
 readonly disabled:boolean;
 readonly current:boolean;
 readonly pressed:boolean|null;
 readonly iconPath:string|null;
 readonly sidebarCount?:SidebarCount;
 readonly sidebarAvatar?:SidebarAvatar;
}
export interface ListState {
 readonly kind:'list'|'navigation';
 readonly label:string;
 readonly items:readonly InteractiveRowState[];
 readonly wrapFocus:boolean;
 readonly appearance?:'sidebar';
}
export interface RowPressDetail {readonly id:string;readonly kind:'action'|'navigation';}
export type ListMovement='next'|'previous'|'first'|'last'|'next-page'|'previous-page';
export type RowListErrorCode='invalid_interactive_row'|'invalid_list';
export class RowListInputError extends Error {
 constructor(readonly code:RowListErrorCode){super(code);this.name='RowListInputError';}
}
function guard<T>(read:()=>T,code:RowListErrorCode):T{try{return read();}catch{throw new RowListInputError(code);}}
function source(raw:unknown,keys:readonly string[],required:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key))||required.some(key=>!Object.hasOwn(raw,key)))throw new RowListInputError('invalid_interactive_row');
 return raw as Record<string,unknown>;
}
function identifier(raw:unknown):string{
 return navigationState({kind:'panels',label:'Item',selected:null,items:[{id:raw,label:'Item'}]}).items[0].id;
}

function sidebarCountState(raw:unknown):SidebarCount {
 const {text,description}=source(raw,['text','description'],['text','description']);
 if(!presentationText(text,8)||!presentationText(description,256))throw new RowListInputError('invalid_interactive_row');
 return Object.freeze({text,description});
}

function sidebarAvatarState(raw:unknown):SidebarAvatar {
 const {initials,image}=source(raw,['initials','image'],['initials']);
 if(!presentationText(initials,12))throw new RowListInputError('invalid_interactive_row');
 if(image===undefined)return Object.freeze({initials});
 const resource=navigationState({kind:'navigation',label:'Avatar',selected:null,items:[{id:'avatar',label:'Avatar',href:image}]}).items[0].href!;
 return Object.freeze({initials,image:resource});
}
/** Current navigation-row presentation; the retained passive Row has its own unchanged contract. */
export function interactiveRowState(raw:unknown):InteractiveRowState{
 return guard(()=>{
  const {id,label,description,href,disabled,iconPath,current=false,pressed=null,sidebarCount,sidebarAvatar}=source(raw,
   ['id','label','description','href','disabled','current','pressed','iconPath','sidebarCount','sidebarAvatar'],['id','label']);
  const text=rowState({label,description});
  const item=navigationState({kind:href==null?'panels':'navigation',label:'Item',selected:null,items:[{id,label:text.label,href,disabled,iconPath}]}).items[0];
  if(typeof current!=='boolean'||pressed!==null&&typeof pressed!=='boolean'||item.href===null&&current||item.href!==null&&pressed!==null)throw new RowListInputError('invalid_interactive_row');
  return Object.freeze({id:item.id,label:text.label,description:text.description,href:item.href,disabled:item.disabled,current,pressed,
   iconPath:item.iconPath??null,...(sidebarCount===undefined?{}:{sidebarCount:sidebarCountState(sidebarCount)}),
   ...(sidebarAvatar===undefined?{}:{sidebarAvatar:sidebarAvatarState(sidebarAvatar)})});
 },'invalid_interactive_row');
}
/** A bounded list snapshots row data; routing, accepted current/pressed state and operations stay app-owned. */
export function listState(raw:unknown):ListState{
 return guard(()=>{
  const {kind='list',label:rawLabel,items:rawItems,wrapFocus=false,appearance}=source(raw,['kind','label','items','wrapFocus','appearance'],['label','items']);
  if(kind!=='list'&&kind!=='navigation'||typeof wrapFocus!=='boolean'||!Array.isArray(rawItems))throw new RowListInputError('invalid_list');
  if(appearance!==undefined&&appearance!=='sidebar')throw new RowListInputError('invalid_list');
  const length=rawItems.length;if(!Number.isSafeInteger(length)||length<0||length>256)throw new RowListInputError('invalid_list');
  const label=rowState({label:rawLabel}).label,items:InteractiveRowState[]=[];
  for(let index=0;index<length;index++){if(!Object.hasOwn(rawItems,index))throw new RowListInputError('invalid_list');items.push(interactiveRowState(rawItems[index]));}
  if(new Set(items.map(item=>item.id)).size!==items.length||items.filter(item=>item.current).length>1||kind==='navigation'&&items.some(item=>item.href===null))throw new RowListInputError('invalid_list');
  return Object.freeze({kind,label,items:Object.freeze(items),wrapFocus,...(appearance===undefined?{}:{appearance})});
 },'invalid_list');
}
export function rowPressDetail(raw:unknown):RowPressDetail{
 return guard(()=>{
  const {id,kind}=source(raw,['id','kind'],['id','kind']);if(kind!=='action'&&kind!=='navigation')throw new RowListInputError('invalid_interactive_row');
  return Object.freeze({id:identifier(id),kind});
 },'invalid_interactive_row');
}
/** Data-only vertical focus preview. It never accepts a value, changes a route or activates a row. */
export function moveListFocus(raw:unknown,current:unknown,movement:unknown):string|null{
 return guard(()=>{
  const state=listState(raw),id=current===null?null:identifier(current);
  if(!['next','previous','first','last','next-page','previous-page'].includes(movement as string))throw new RowListInputError('invalid_list');
  const available=state.items.filter(item=>!item.disabled);if(available.length===0)return null;
  if(movement==='first')return available[0].id;if(movement==='last')return available[available.length-1].id;
  const previous=movement==='previous'||movement==='previous-page',origin=state.items.findIndex(item=>item.id===id);
  if(origin<0||state.items[origin].disabled)return previous?available[available.length-1].id:available[0].id;
  const delta=previous?-1:1,count=movement==='next-page'||movement==='previous-page'?10:1;let index=origin,last=origin,landed=0;
  for(let step=0;step<state.items.length&&landed<count;step++){
   index+=delta;if(index<0||index>=state.items.length){if(!state.wrapFocus)break;index=(index+state.items.length)%state.items.length;}
   if(!state.items[index].disabled){last=index;landed++;}
  }
  return state.items[last].id;
 },'invalid_list');
}
