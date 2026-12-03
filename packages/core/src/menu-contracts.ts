import {interactiveRowState,rowPressDetail,type RowPressDetail} from './interactive-row-contracts.js';
import {presentationText} from './presentation-text.js';

export type MenuPlacement='bottom-start'|'bottom-end'|'top-start'|'top-end';
export type MenuReason='trigger'|'keyboard'|'escape'|'outside'|'blur'|'select'|'unavailable';
export interface MenuItem {
 readonly id:string;
 readonly label:string;
 readonly description?:string;
 readonly href:string|null;
 readonly disabled:boolean;
 readonly current:boolean;
 readonly checked?:boolean;
 readonly danger:boolean;
 readonly iconPath:string|null;
 readonly separatorBefore?:true;
 readonly navigationChevron?:true;
}
export interface MenuState {readonly label:string;readonly items:readonly MenuItem[];readonly open:boolean;readonly disabled:boolean;readonly placement:MenuPlacement;readonly trigger:'icon'|'button';}
export interface MenuRequestDetail {readonly open:boolean;readonly reason:MenuReason;}
export type MenuSelectDetail=RowPressDetail;
export class MenuInputError extends Error {readonly code='invalid_menu';constructor(){super('invalid_menu');this.name='MenuInputError';}}
function guard<T>(read:()=>T):T{try{return read();}catch{throw new MenuInputError();}}
function record(raw:unknown,keys:readonly string[],required:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key))||required.some(key=>!Object.hasOwn(raw,key)))throw new MenuInputError();
 return raw as Record<string,unknown>;
}
/** An accepted command/link menu, without application routing or operations. */
export function menuState(raw:unknown):MenuState{
 return guard(()=>{
  const {label,items:source,open=false,disabled=false,placement='bottom-start',trigger='icon'}=record(raw,['label','items','open','disabled','placement','trigger'],['label','items']);
  if(!presentationText(label,256)||typeof open!=='boolean'||typeof disabled!=='boolean'||trigger!=='icon'&&trigger!=='button'||!['bottom-start','bottom-end','top-start','top-end'].includes(placement as string)||!Array.isArray(source))throw new MenuInputError();
  const length=source.length,items:MenuItem[]=[];if(!Number.isSafeInteger(length)||length<1||length>256)throw new MenuInputError();
  for(let index=0;index<length;index++){
   if(!Object.hasOwn(source,index))throw new MenuInputError();
   const {id,label:itemLabel,description,href,disabled:itemDisabled,current=false,checked,danger=false,iconPath,
    separatorBefore=false,navigationChevron=false}=record(source[index],
    ['id','label','description','href','disabled','current','checked','danger','iconPath','separatorBefore','navigationChevron'],['id','label']);
   if(typeof danger!=='boolean'||typeof separatorBefore!=='boolean'||typeof navigationChevron!=='boolean')throw new MenuInputError();
   const item=interactiveRowState({id,label:itemLabel,href,disabled:itemDisabled,current,iconPath});
   if(navigationChevron&&item.href===null)throw new MenuInputError();
   if(checked!==undefined&&(typeof checked!=='boolean'||item.href!==null))throw new MenuInputError();
   if(description!==undefined&&!presentationText(description,256))throw new MenuInputError();
   items.push(Object.freeze({id:item.id,label:item.label,href:item.href,disabled:item.disabled,current:item.current,danger,...(checked===undefined?{}:{checked}),
    ...(description===undefined?{}:{description}),
    iconPath:item.iconPath,...(separatorBefore?{separatorBefore:true}:{}),...(navigationChevron?{navigationChevron:true}:{})}));
  }
  if(new Set(items.map(item=>item.id)).size!==length||items.filter(item=>item.current).length>1||items.filter(item=>item.checked).length>1)throw new MenuInputError();
  return Object.freeze({label,items:Object.freeze(items),open,disabled,placement:placement as MenuPlacement,trigger});
 });
}
export function menuRequestDetail(raw:unknown):MenuRequestDetail{
 return guard(()=>{const {open,reason}=record(raw,['open','reason'],['open','reason']);if(typeof open!=='boolean'||!['trigger','keyboard','escape','outside','blur','select','unavailable'].includes(reason as string)||open&&reason!=='trigger'&&reason!=='keyboard')throw new MenuInputError();return Object.freeze({open,reason:reason as MenuReason});});
}
export function menuSelectDetail(raw:unknown):MenuSelectDetail{return guard(()=>rowPressDetail(raw));}
/** Preview vertical roving focus; disabled items never become destinations. */
export function moveMenuFocus(raw:unknown,current:unknown,movement:unknown):string|null{
 return guard(()=>{
  const state=menuState(raw),id=current===null?null:rowPressDetail({id:current,kind:'action'}).id;if(!['next','previous','first','last'].includes(movement as string))throw new MenuInputError();
  const available=state.items.filter(item=>!item.disabled);if(!available.length)return null;
  if(movement==='first')return available[0].id;if(movement==='last')return available.at(-1)!.id;
  const previous=movement==='previous',origin=state.items.findIndex(item=>item.id===id);if(origin<0)return previous?available.at(-1)!.id:available[0].id;
  let index=origin;do{index=(index+(previous?-1:1)+state.items.length)%state.items.length;}while(state.items[index].disabled);return state.items[index].id;
 });
}
export function findMenuItem(raw:unknown,current:unknown,query:unknown):string|null{
 return guard(()=>{
  const state=menuState(raw),id=current===null?null:rowPressDetail({id:current,kind:'action'}).id;if(!presentationText(query,256))throw new MenuInputError();
  const folded=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(),text=folded(query as string),origin=state.items.findIndex(item=>item.id===id);
  for(let step=1;step<=state.items.length;step++){const item=state.items[(origin+step+state.items.length)%state.items.length];if(!item.disabled&&folded(item.label).startsWith(text))return item.id;}
  return null;
 });
}
