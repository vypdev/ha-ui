import {presentationIconPath,presentationText} from './presentation-text.js';
export type SelectValue=string|number|boolean;
export type SelectSelection=SelectValue|null|readonly SelectValue[];
export type SelectMode='auto'|'dropdown'|'list';
export type SelectChipLayout='stacked'|'inline';
export interface SelectOption {
 readonly value:SelectValue;readonly label:string;readonly disabled:boolean;
 readonly iconPath?:string;readonly color?:string;readonly category?:string;
}
export interface SelectCategoryFilter {
 readonly label:string;
 readonly options:readonly {readonly id:string;readonly label:string}[];
}
export interface SelectCreateOption {
 readonly label:string;
 readonly suggestion?:string;
}
export type SelectActionDetail={readonly kind:'create';readonly query:string}|{readonly kind:'edit';readonly value:SelectValue};
export interface SelectState {
 readonly label:string;readonly options:readonly SelectOption[];readonly description:string;readonly placeholder:string;
 readonly emptyMessage:string;readonly error:string;readonly required:boolean;readonly multiple:boolean;readonly size:number;
 readonly requiredMessage:string;readonly unavailableMessage:string;readonly clearable:boolean;readonly clearLabel:string;
 readonly mode:SelectMode;readonly searchLabel:string;readonly searchPlaceholder:string;readonly notFoundMessage:string;readonly removeLabel:string;
 readonly chipLayout?:SelectChipLayout;
 readonly actionLabel?:string;
 readonly reorderable?:boolean;
 readonly moveLabel?:string;
 readonly closeLabel?:string;
 readonly createOption?:SelectCreateOption;
 readonly editChipLabel?:string;
 readonly categoryFilter?:SelectCategoryFilter;
}
export class SelectInputError extends Error {readonly code='invalid_select';constructor(){super('invalid_select');this.name='SelectInputError';}}
function invalid():never{throw new SelectInputError();}
function object(raw:unknown,keys:readonly string[],required:readonly string[]):Record<string,unknown>{
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||required.some(key=>!Object.hasOwn(raw,key))||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key)))invalid();
 return raw as Record<string,unknown>;
}
function array(raw:unknown):readonly unknown[]{
 if(!Array.isArray(raw)||raw.length>256||Reflect.ownKeys(raw).some(key=>key!=='length'&&(typeof key!=='string'||!/^(0|[1-9]\d*)$/u.test(key)||Number(key)>=raw.length)))invalid();
 return raw;
}
function primitive(raw:unknown):SelectValue{
 if(typeof raw==='boolean'||(typeof raw==='number'&&Number.isFinite(raw)))return raw;
 if(typeof raw==='string'&&raw.length<=1024&&raw.isWellFormed())return raw;
 return invalid();
}
function boolean(raw:unknown):boolean{if(raw===undefined)return false;if(typeof raw!=='boolean')invalid();return raw;}
function text(raw:unknown,maximum:number,empty:boolean,fallback:string):string{const value=raw===undefined?fallback:raw;if(!presentationText(value,maximum,empty))invalid();return value;}
/** Closed immutable options/configuration; selection has its own independently ordered model port. */
export function selectState(raw:unknown):SelectState{
 const source=object(raw,['label','options','description','placeholder','emptyMessage','error','required','multiple','size','requiredMessage','unavailableMessage','clearable','clearLabel','mode','searchLabel','searchPlaceholder','notFoundMessage','removeLabel','chipLayout','actionLabel','reorderable','moveLabel','closeLabel','createOption','editChipLabel','categoryFilter'],['label','options']);
 const categoryFilter=source.categoryFilter===undefined?undefined:selectCategoryFilter(source.categoryFilter);
 const categoryIds=new Set(categoryFilter?.options.map(option=>option.id));
 const seen=new Set<SelectValue>(),options:SelectOption[]=[];
 for(const item of array(source.options)){
  const option=object(item,['value','label','disabled','iconPath','color','category'],['value','label']),value=primitive(option.value);
  if(seen.has(value))invalid();seen.add(value);
  const {color,iconPath,category}=option;
  if(color!=null&&(typeof color!=='string'||color.length!==7||!/^#[0-9a-f]{6}$/iu.test(color)))invalid();
  if(iconPath!=null&&!presentationIconPath(iconPath))invalid();
  if(category!==undefined&&(typeof category!=='string'||!categoryIds.has(category)))invalid();
  options.push(Object.freeze({value,label:text(option.label,256,false,''),disabled:boolean(option.disabled),
   ...(iconPath==null?{}:{iconPath}),...(color==null?{}:{color}),...(category===undefined?{}:{category})}));
 }
 const multiple=boolean(source.multiple),size=source.size===undefined?(multiple?4:1):source.size;
 if(typeof size!=='number'||!Number.isSafeInteger(size)||size<1||size>20)invalid();
 const mode=source.mode===undefined?'auto':source.mode;if(typeof mode!=='string'||!['auto','dropdown','list'].includes(mode))invalid();
 const {chipLayout}=source;
 if(chipLayout!==undefined&&chipLayout!=='stacked'&&chipLayout!=='inline')invalid();
 const reorderable=boolean(source.reorderable);
 if(reorderable&&(!multiple||mode!=='dropdown'||chipLayout!=='inline'||source.editChipLabel!==undefined))invalid();
 if(source.moveLabel!==undefined&&!reorderable)invalid();
 const {createOption,editChipLabel}=source;
 return Object.freeze({label:text(source.label,256,false,''),options:Object.freeze(options),description:text(source.description,512,true,''),placeholder:text(source.placeholder,256,true,'Select an option'),emptyMessage:text(source.emptyMessage,512,false,'No options available.'),error:text(source.error,512,true,''),required:boolean(source.required),multiple,size,requiredMessage:text(source.requiredMessage,512,false,'Select an option.'),unavailableMessage:text(source.unavailableMessage,512,false,'Select an available option.'),clearable:source.clearable===undefined?true:boolean(source.clearable),clearLabel:text(source.clearLabel,256,false,'Clear selection'),mode:mode as SelectMode,searchLabel:text(source.searchLabel,256,false,'Search options'),searchPlaceholder:text(source.searchPlaceholder,256,true,'Search'),notFoundMessage:text(source.notFoundMessage,512,false,'No matching options.'),removeLabel:text(source.removeLabel,256,false,'Remove'),...(chipLayout===undefined?{}:{chipLayout}),...(source.actionLabel===undefined?{}:{actionLabel:text(source.actionLabel,256,false,'')}),...(reorderable?{reorderable:true,moveLabel:text(source.moveLabel,256,false,'Move')}:{}),...(source.closeLabel===undefined?{}:{closeLabel:text(source.closeLabel,256,false,'')}),...(createOption===undefined?{}:{createOption:selectCreateOption(createOption)}),...(editChipLabel===undefined?{}:{editChipLabel:text(editChipLabel,256,false,'')}),...(categoryFilter===undefined?{}:{categoryFilter})});
}
function selectCategoryFilter(raw:unknown):SelectCategoryFilter{
 const source=object(raw,['label','options'],['label','options']);
 const ids=new Set<string>();
 const options=array(source.options).map(rawOption=>{
  const option=object(rawOption,['id','label'],['id','label']);
  const id=text(option.id,80,false,'');
  if(ids.has(id))invalid();
  ids.add(id);
  return Object.freeze({id,label:text(option.label,128,false,'')});
 });
 if(!options.length)invalid();
 return Object.freeze({label:text(source.label,256,false,''),options:Object.freeze(options)});
}
function selectCreateOption(raw:unknown):SelectCreateOption{
 const {label,suggestion}=object(raw,['label','suggestion'],['label']);
 return Object.freeze({label:text(label,256,false,''),...(suggestion===undefined?{}:{suggestion:text(suggestion,256,false,'')})});
}
export function selectSelection(raw:unknown):SelectSelection{
 if(raw===null)return null;
 if(!Array.isArray(raw))return primitive(raw);
 const values:SelectValue[]=[],seen=new Set<SelectValue>();
 for(const item of array(raw)){const value=primitive(item);if(seen.has(value))invalid();seen.add(value);values.push(value);}
 return Object.freeze(values);
}
export function selectName(raw:unknown):string{if(!presentationText(raw,128,true))invalid();return raw;}
function values(value:SelectSelection):readonly SelectValue[]{return value===null?[]:typeof value==='object'?value:[value];}
function wrongMode(value:SelectSelection,state:SelectState):boolean{return value!==null&&Array.isArray(value)!==state.multiple;}
export interface SelectValidity {readonly flags:Readonly<{valueMissing:boolean;customError:boolean}>;readonly message:string;}
export function selectValidity(rawValue:unknown,rawState:unknown,rawCustomError:unknown=''):SelectValidity{
 const value=selectSelection(rawValue),state=selectState(rawState),custom=text(rawCustomError,512,true,''),selected=values(value);
 const available=new Set(state.options.filter(option=>!option.disabled).map(option=>option.value));
 const unavailable=wrongMode(value,state)||selected.some(item=>!available.has(item));
 const valueMissing=state.required&&selected.length===0,customError=!!(custom||state.error||unavailable);
 return Object.freeze({flags:Object.freeze({valueMissing,customError}),message:custom||state.error||(unavailable?state.unavailableMessage:valueMissing?state.requiredMessage:'')});
}
/** Successful native entries keep option order unless the chips are explicitly reorderable. */
export function selectEntries(rawValue:unknown,rawState:unknown):readonly string[]{
 const value=selectSelection(rawValue),state=selectState(rawState);if(wrongMode(value,state))return Object.freeze([]);
 const selected=new Set(values(value));const available=state.options.filter(option=>!option.disabled&&selected.has(option.value));
 if(!state.reorderable)return Object.freeze(available.map(option=>String(option.value)));
 const byValue=new Map(available.map(option=>[option.value,option]));
 return Object.freeze(values(value).filter(item=>byValue.has(item)).map(item=>String(byValue.get(item)!.value)));
}
export type SelectValueReason='change'|'reset'|'restore'|'autocomplete';
export interface SelectValueDetail {readonly value:SelectSelection;readonly reason:SelectValueReason;}
export function selectValueDetail(raw:unknown):SelectValueDetail{
 const source=object(raw,['value','reason'],['value','reason']),value=selectSelection(source.value),reason=source.reason as SelectValueReason;
 if(!['change','reset','restore','autocomplete'].includes(reason))invalid();return Object.freeze({value,reason});
}
export function selectRestoreState(raw:unknown):string{return JSON.stringify(selectSelection(raw));}
export function selectRestoreValue(raw:unknown):SelectSelection{
 if(typeof raw!=='string'||raw.length>2000000||!raw.isWellFormed())invalid();
 let value:unknown;try{value=JSON.parse(raw);}catch{invalid();}return selectSelection(value);
}
