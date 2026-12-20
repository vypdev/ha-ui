import {css,html,svg,nothing,type ReactiveController,type ReactiveControllerHost} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import type {SelectActionDetail,SelectSelection,SelectState,SelectValue} from '../select-contracts.js';
import {changeMultipleSelection,multipleSelectOptions} from '../select-multiple.js';
import {moveSelectOption} from '../select-navigation.js';
import {SelectionDialog} from './selection-dialog.js';
import {preserveSelectionFocus} from './selection-events.js';
import {SelectionSheetSwipe} from './selection-sheet.js';
type Host=ReactiveControllerHost&HTMLElement&{readonly state:SelectState;readonly value:SelectSelection;readonly disabled:boolean};
type Frame={state:SelectState;value:SelectSelection;disabled:boolean};
type ChipDrag={frame:Frame;index:number;pointerId:number;handle:HTMLButtonElement;chip:HTMLElement;
 startX:number;startY:number;active:boolean;centers:readonly {x:number;y:number}[]};
const closePath='M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z';
const addPath='M3 16H10V14H3M18 14V10H16V14H12V16H16V20H18V16H22V14M14 6H3V8H14M14 10H3V12H14V10Z';
const dragPath='M21 11H3V9H21V11M21 13H3V15H21V13Z';
const plusPath='M19 13H13V19H11V13H5V11H11V5H13V11H19Z';
const checkPath='M21 7L9 19L3.5 13.5L4.91 12.09L9 16.17L19.59 5.59L21 7Z';
const searchPath='M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z';
const icon=(path:string)=>html`<span class="multi-icon">${svg`<svg viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" focusable="false" role="img" aria-hidden="true"><g><path class="primary-path" d=${path}></path></g></svg>`}</span>`;
function chipTextColor(color:string):string{
 const channel=(start:number)=>{
  const value=Number.parseInt(color.slice(start,start+2),16)/255;
  return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;
 };
 const luminance=.2126*channel(1)+.7152*channel(3)+.0722*channel(5);
 return luminance>=Math.sqrt(.05*1.05)-.05?'#000000':'#ffffff';
}
export const selectChipsStyles=css`
 .multiple-field{min-width:0;padding-block-end:var(--ha-select-multiple-padding-bottom,12px);font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/1.6 var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));}
 .multiple-paint{min-width:0;}
 .multi-icon{display:inline-flex;vertical-align:middle;fill:currentColor;justify-content:center;align-items:center;position:relative;flex:none;width:24px;height:24px;}.multi-icon svg{pointer-events:none;display:block;width:100%;height:100%;}.multi-icon path{opacity:1;}
 .multi{min-width:0;}.multi-chips{display:flex;flex-wrap:wrap;gap:8px;padding-block:8px;}
 .multi-chip{--_chip-label-inset:16px;position:relative;display:flex;align-items:center;box-sizing:border-box;min-width:0;max-width:100%;height:32px;padding-inline:var(--_chip-label-inset) 34px;border-radius:16px;color:var(--_select-chip-text,var(--vyp-ha-text,var(--primary-text-color,#141414)));}
 .multi-chip::before{content:'';position:absolute;inset:0;border-radius:inherit;background:var(--_select-option-color,var(--md-input-chip-selected-container-color,rgba(var(--rgb-primary-text-color,33,33,33),.15)));opacity:var(--ha-input-chip-selected-container-opacity,1);pointer-events:none;}
 .multi-chip:has(.multi-chip-leading){--_chip-label-inset:var(--ha-space-2,8px);}
 .multi-chip-leading{position:relative;display:flex;flex:none;margin-inline-end:var(--ha-space-2,8px);}
 .multi-chip-leading .multi-icon{width:var(--ha-input-chip-icon-size,18px);height:var(--ha-input-chip-icon-size,18px);}
 .multi-chip:has(.multi-drag){min-inline-size:88px;}
 .multi-chip-leading:has(.multi-drag){inline-size:18px;block-size:18px;}
 .multi-drag{position:absolute;z-index:1;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;inline-size:44px;block-size:44px;padding:0;border:0;background:transparent;color:inherit;cursor:grab;touch-action:none;}
 .multi-drag:active{cursor:grabbing;}.multi-drag:focus-visible{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:2px;}
 .multi-chip[data-dragging]{z-index:5;pointer-events:none;opacity:.85;}
 .multi-chip-label{position:relative;display:block;min-width:0;padding-block:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/20px var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));}
 .multi-chip:has(.multi-edit){min-inline-size:min(100%,88px);}
 .multi-edit{position:relative;display:flex;flex:1;align-items:center;min-width:0;height:44px;padding:0;padding-inline-start:var(--_chip-label-inset);margin-inline-start:calc(-1 * var(--_chip-label-inset));border:0;border-radius:inherit;background:transparent;color:inherit;cursor:pointer;}
 .multi-edit:focus-visible{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:2px;}
 .multi-edit:disabled{cursor:not-allowed;}
 .multi-remove{position:absolute;display:flex;align-items:center;justify-content:flex-end;inset-inline-end:0;top:-6px;box-sizing:border-box;width:44px;height:44px;padding:0;padding-inline-end:8px;border:0;background:transparent;color:inherit;cursor:pointer;outline:0;}
 .multi-remove .multi-icon{width:18px;height:18px;}
 .multi-remove-paint{position:absolute;display:flex;align-items:center;justify-content:center;inset-block:6px;inset-inline-end:0;width:34px;}
 .multi-remove::before{content:'';position:absolute;inset-block:6px;inset-inline-end:0;width:34px;border-start-end-radius:16px;border-end-end-radius:16px;background:currentColor;opacity:0;pointer-events:none;}
 .multi-remove:hover:not(:disabled)::before{opacity:.08;}.multi-remove:active:not(:disabled)::before{opacity:.12;}
 .multi-remove:focus-visible::before{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:2px;opacity:1;background:transparent;}
 .multi-chip[data-disabled]::before{background:var(--primary-text-color,#141414);opacity:.12;}.multi-chip[data-disabled] .multi-chip-label,.multi-chip[data-disabled] svg{opacity:.38;}
 .multi-remove:disabled{cursor:not-allowed;}.multi-add-wrap{position:relative;min-width:0;height:32px;}
 .multi-add{position:absolute;inset-block-start:0;display:inline-flex;align-items:flex-start;box-sizing:border-box;max-width:100%;min-width:44px;height:44px;padding:0;margin:0;border:0;background:transparent;color:inherit;cursor:pointer;outline:0;}
 .multi-add-paint{display:inline-flex;align-items:center;box-sizing:border-box;min-width:0;min-height:32px;padding-inline:8px 12px;gap:4px;border:1px solid transparent;border-radius:9999px;background:var(--vyp-ha-chip-action-surface,var(--ha-color-fill-primary-normal-resting,#dff3fc));color:var(--vyp-ha-primary,var(--ha-color-on-primary-normal,#00639c));font:var(--ha-font-weight-action,500) var(--ha-font-size-m,14px)/14px var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));}
 .multi-add-label{display:block;min-width:0;padding-block:4px;overflow:hidden;overflow-wrap:anywhere;text-align:center;}.multi-add .multi-icon{width:24px;height:24px;}
 .multi-add:hover:not(:disabled) .multi-add-paint{background:var(--ha-color-fill-primary-normal-hover,#b9e6fc);}.multi-add:active:not(:disabled) .multi-add-paint{background:var(--ha-color-fill-primary-normal-active,#dff3fc);}
 .multi-add:focus-visible .multi-add-paint{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:2px;}
 .multi-add:disabled{cursor:not-allowed;}.multi-add:disabled .multi-add-paint{background:var(--ha-color-fill-disabled-normal-resting,#f3f3f3);color:var(--ha-color-on-disabled-normal,#b1b1b1);opacity:.5;}
 .multi[data-inline]{display:flex;flex-wrap:wrap;gap:var(--ha-space-2,8px);}
 .multi[data-inline] .multi-chip::before{background:var(--_select-option-color,var(--ha-input-chip-selected-container-color,light-dark(rgba(var(--rgb-primary-text-color,33,33,33),.15),color-mix(in srgb,var(--vyp-ha-text,var(--primary-text-color,#e1e1e1)) 15%,transparent))));}
 .multi[data-inline] .multi-chip[data-disabled]::before{background:var(--primary-text-color,#141414);}
 .multi[data-inline] .multi-chip::after{content:'';position:absolute;inset:0;border:1px solid var(--outline-color,#d5d5d5);border-radius:inherit;pointer-events:none;}
 .multi[data-inline] .multi-chip-label{font-size:var(--ha-chip-label-size,12.25px);line-height:var(--ha-chip-label-line-height,17.5px);}
 .multi[data-inline] .multi-add-wrap{max-width:100%;}
 .multi[data-inline] .multi-add{position:relative;}
 .multi-dialog{position:fixed;inset:0;box-sizing:border-box;width:100dvw;height:100dvh;max-width:none;max-height:none;padding:0;margin:0;border:0;background:transparent;color:inherit;outline:0;}
 .multi-dialog:not([open]){display:none;}.multi-dialog::backdrop{background:transparent;}
 /* Keep the open painted surface in a separate compositor layer, like HA's popover. */
 .multi-dialog[open] .multi-popup{will-change:transform;}
 .multi-popup{position:fixed;display:flex;flex-direction:column;isolation:isolate;box-sizing:border-box;width:320px;min-width:0;padding:0;border:1px solid var(--vyp-ha-border,var(--wa-color-surface-border,#e6e6e6));border-radius:8px;background:var(--vyp-ha-surface-raised,var(--card-background-color,#fff));color:var(--vyp-ha-text,var(--primary-text-color,#141414));box-shadow:var(--wa-shadow-m,0 3px 6px -1px #0000001a,0 8px 16px -2px #00000026);overflow:hidden;overscroll-behavior:contain;font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/1.6 var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));}
 .multi-popup[data-placement=sheet]{
  --_sheet-top:max(var(--ha-space-12,48px),var(--safe-area-inset-top,env(safe-area-inset-top,0px)));
  inset:auto 0 var(--_selection-viewport-bottom,0px);margin-inline:auto;
  inline-size:min(100%,var(--ha-bottom-sheet-max-width,600px));
  block-size:max(0px,calc(var(--_selection-viewport-height,100dvh) - var(--_sheet-top)));
  padding:0 var(--safe-area-inset-right,env(safe-area-inset-right,0px))
   var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) var(--safe-area-inset-left,env(safe-area-inset-left,0px));
  border:0;border-radius:var(--ha-bottom-sheet-border-radius,var(--ha-border-radius-2xl,20px))
   var(--ha-bottom-sheet-border-radius,var(--ha-border-radius-2xl,20px)) 0 0;
  background:var(--ha-bottom-sheet-surface-background,var(--vyp-ha-surface-raised,var(--card-background-color,#fff)));
  overflow:visible;translate:0 var(--_sheet-offset,0px);
  transition:translate var(--vyp-ha-motion-duration,300ms) ease-out;
 }
 .multi-popup[data-placement=sheet][data-dragging]{transition:none;}
 @media(prefers-reduced-motion:reduce){.multi-popup[data-placement=sheet]{transition:none;}}
 .multi-dialog:has(.multi-popup[data-placement=sheet])::backdrop{
  background:var(--ha-bottom-sheet-scrim-color,var(--mdc-dialog-scrim-color,transparent));
  backdrop-filter:var(--ha-bottom-sheet-scrim-backdrop-filter,var(--ha-dialog-scrim-backdrop-filter,var(--dialog-backdrop-filter,brightness(68%))));
 }
 .multi-sheet-close{display:none;}
 .multi-popup[data-placement=sheet] .multi-sheet-close{
  position:absolute;inset-block-start:-28px;left:50%;translate:-50% 0;
  box-sizing:border-box;inline-size:56px;block-size:44px;display:grid;place-items:end center;
  padding:0 0 6px;border:0;border-radius:var(--ha-border-radius-md,8px);
  background:transparent;color:inherit;cursor:pointer;touch-action:none;
 }
 .multi-sheet-close::before{content:'';inline-size:40px;block-size:4px;border-radius:var(--ha-border-radius-md,8px);background:var(--ha-bottom-sheet-handle-color,var(--divider-color,#d5d5d5));}
 .multi-sheet-close:focus-visible{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:-2px;}
 #multi-options{min-height:0;overflow:auto;overscroll-behavior:contain;}
 .multi-popup[data-placement=sheet] #multi-options:not(:empty){flex:1;}
 .multi-popup[data-placement=sheet] .multi-search-wrap{padding-inline:var(--ha-space-4,16px);}
 .multi-search-wrap{flex:none;padding:16px 12px 12px;}.multi-search-box{position:relative;display:flex;align-items:center;box-sizing:border-box;width:100%;height:40px;padding-inline:8px;border:1px solid var(--vyp-ha-primary,var(--primary-color,#00639c));border-radius:8px;background:var(--vyp-ha-surface-raised,var(--card-background-color,#fff));font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/1.2 var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));}
 .multi-search-box .multi-icon{width:18px;height:18px;}.multi-search-input{box-sizing:border-box;flex:1;min-width:0;width:100%;height:38px;padding:0;padding-inline-start:4px;border:0;outline:0;background:transparent;color:inherit;font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/1.2 var(--vyp-ha-font-family,var(--ha-font-family-body,var(--primary-font-family,Roboto,Noto,sans-serif)));}
 .multi-search-input::placeholder{color:var(--vyp-ha-search-placeholder,var(--ha-color-text-disabled,#989898));opacity:1;}
 .multi-search-clear-space{flex:none;width:24px;}.multi-search-clear{position:absolute;inset-inline-end:-2px;top:-3px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;padding:0;border:0;background:transparent;color:var(--vyp-ha-search-placeholder,var(--wa-form-control-placeholder-color,#5e5e5e));cursor:pointer;}.multi-search-clear:focus-visible{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:-4px;}
 .multi-categories{display:flex;align-items:flex-start;flex:none;gap:var(--ha-space-2,8px);min-block-size:46px;padding:2px var(--ha-space-3,12px) 12px;box-sizing:border-box;overflow:auto;scrollbar-width:none;}
 .multi-popup[data-placement=sheet] .multi-categories{padding-inline:var(--ha-space-4,16px);}
 .multi-category{display:inline-flex;align-items:center;flex:none;gap:var(--ha-space-2,8px);box-sizing:border-box;min-block-size:32px;padding-inline:var(--ha-space-4,16px);border:1px solid var(--outline-color,#d5d5d5);border-radius:var(--ha-border-radius-pill,9999px);background:transparent;color:var(--vyp-ha-text,var(--primary-text-color,#141414));font:inherit;white-space:nowrap;cursor:pointer;}
 .multi-category[aria-pressed=true]{padding-inline-start:var(--ha-space-2,8px);background:var(--ha-color-fill-primary-normal-hover,#b9e6fc);color:var(--ha-color-on-primary-normal,#00639c);}
 .multi-category:hover:not([aria-pressed=true]){background:var(--ha-color-fill-neutral-quiet-hover,rgba(0,0,0,.08));}
 .multi-category:focus-visible{outline:var(--vyp-ha-focus-ring,var(--wa-focus-ring,solid 2px #989898));outline-offset:-2px;}
 .multi-category .multi-icon{width:var(--ha-chip-icon-size,18px);height:var(--ha-chip-icon-size,18px);}
 .multi-option{box-sizing:border-box;display:flex;align-items:center;min-height:48px;padding-inline:16px;cursor:pointer;overflow:hidden;}.multi-option-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
 .multi-option:has(.multi-option-color),.multi-option:has(.multi-option-leading){gap:var(--ha-space-4,16px);}
 .multi-option-leading{display:flex;flex:none;color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#5e5e5e));}
 .multi-option-color{box-sizing:border-box;flex:none;inline-size:var(--ha-space-5,20px);block-size:var(--ha-space-5,20px);border:1px solid var(--outline-color,#d5d5d5);border-radius:var(--ha-border-radius-md,8px);background:var(--_select-option-color);}
 .multi-option[data-active],.multi-option:hover:not([aria-disabled=true]){background:var(--ha-color-fill-neutral-normal-resting,#e6e6e6);}.multi-option[aria-disabled=true]{opacity:.38;cursor:not-allowed;}
 .multi-empty{box-sizing:border-box;display:flex;align-items:center;gap:16px;min-height:48px;padding:12px 16px;line-height:24px;}.multi-empty .multi-icon{width:24px;height:24px;color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#5e5e5e));}.multi-empty-label{flex:1;min-width:0;line-height:22.4px;}
`;
/** Core-owned chip/search presentation. The owner remains the sole native-form and controlled-value bridge. */
export class SelectChips implements ReactiveController {
 #frame:Frame|null=null;#rendered:Frame|null=null;#opened=false;#query='';#active=-1;#dialog:SelectionDialog;
 #category:string|null=null;
 #drag:ChipDrag|null=null;
 #sheetSwipe=new SelectionSheetSwipe(()=>this.#dismiss());
 constructor(private readonly host:Host,private readonly propose:(value:readonly SelectValue[])=>void,private readonly enabled:()=>boolean){host.addController(this);this.#dialog=new SelectionDialog(host,()=>this.#dismiss());}
 get #root():ShadowRoot{return this.host.shadowRoot!;}
 #valid(frame:Frame):boolean{return this.host.isConnected&&this.#frame===frame&&this.#rendered===frame&&frame.state===this.host.state&&frame.value===this.host.value&&!frame.disabled&&this.enabled();}
 #values(frame:Frame):readonly SelectValue[]{return typeof frame.value==='object'?frame.value??[]:[];}
 #choices(frame:Frame):readonly number[]{
  const {options,createOption}=frame.state;
  const search=multipleSelectOptions(options,frame.value,this.#query);
  const matches=this.#category===null?search:search.filter(index=>options[index].category===this.#category);
  return createOption?[...matches,options.length]:matches;
 }
 #suggestedQuery(state:SelectState):string{
  const query=this.#query.trim().slice(0,256).toWellFormed();
  return state.options.some(option=>option.label.toLowerCase()===query.toLowerCase())?'':query;
 }
 #unavailable(frame:Frame,index:number):boolean{return !!frame.state.options[index]?.disabled||this.#values(frame).length>=256;}
 #requestAction(detail:SelectActionDetail):void{
  this.host.dispatchEvent(new CustomEvent('ha-select-action-request',{detail:Object.freeze(detail),bubbles:true,composed:true,cancelable:true}));
 }
 close():void{this.#clearDrag();this.#dialog.close();if(this.#opened||this.#query){this.#opened=false;this.#query='';this.#active=-1;this.host.requestUpdate();}}
 #dismiss=():void=>{
  const restore=this.host.state.chipLayout==='inline'&&this.#root.querySelector('#multi-dialog')?.contains(this.#root.activeElement);
  this.close();
  if(restore&&this.host.isConnected&&this.enabled())this.#root.querySelector<HTMLButtonElement>('#control')?.focus({preventScroll:true});
 };
 focus(options?:FocusOptions):boolean{if(!this.#opened)return false;this.#root.querySelector<HTMLInputElement>('#multi-search')?.focus(options);return true;}
 #show(frame:Frame,origin:EventTarget|null):void{
  if(!this.#valid(frame)||origin!==this.#root.querySelector('#control'))return;
  this.#opened=true;this.#query='';this.#active=-1;this.host.requestUpdate();
 }
 #input(frame:Frame,event:Event):void{
  if(!this.#valid(frame)||!this.#opened||event.currentTarget!==this.#root.querySelector('#multi-search'))return;
  this.#query=(event.currentTarget as HTMLInputElement).value;this.#active=-1;this.host.requestUpdate();
 }
 #clear(frame:Frame,origin:EventTarget|null):void{
  if(!this.#valid(frame)||!this.#opened||origin!==this.#root.querySelector('.multi-search-clear'))return;
  this.#root.querySelector<HTMLInputElement>('#multi-search')!.focus();if(!this.#valid(frame))return;
  this.#query='';this.#active=-1;this.host.requestUpdate();
 }
 #toggleCategory(frame:Frame,category:string):void{
  if(!this.#valid(frame)||!this.#dialog.opened)return;
  this.#category=this.#category===category?null:category;
  this.#active=-1;
  this.#root.getElementById('multi-options')?.scrollTo({top:0});
  this.host.requestUpdate();
 }
 #renderCategories(frame:Frame){
  const categories=frame.state.categoryFilter;
  if(!categories)return nothing;
  return html`<div class="multi-categories" part="categories" role="group" aria-label=${categories.label}>
   ${repeat(categories.options,option=>option.id,option=>html`<button class="multi-category" part="category" type="button"
    aria-pressed=${String(this.#category===option.id)} aria-controls="multi-options" ?disabled=${frame.disabled}
    @pointerdown=${preserveSelectionFocus} @click=${()=>this.#toggleCategory(frame,option.id)}>
    ${this.#category===option.id?icon(checkPath):nothing}${option.label}</button>`)}
  </div>`;
 }
 #remove(frame:Frame,index:number,origin:EventTarget|null):void{
  if(!this.#valid(frame)||origin!==this.#root.getElementById('multi-remove-'+index))return;
  // A current rendered removal index belongs to this immutable model snapshot.
  const next=changeMultipleSelection(frame.value,this.#values(frame)[index],'remove')!;
  this.#root.querySelector<HTMLButtonElement>('#control')!.focus();if(this.#valid(frame))this.propose(next);
 }
 #edit(frame:Frame,index:number,value:SelectValue,origin:EventTarget|null):void{
  if(!this.#valid(frame)||origin!==this.#root.getElementById('multi-edit-'+index))return;
  (origin as HTMLButtonElement).focus({preventScroll:true});
  if(this.#valid(frame))this.#requestAction({kind:'edit',value});
 }
 #clearDrag():ChipDrag|null{
  const drag=this.#drag;if(!drag)return null;
  this.#drag=null;drag.chip.style.removeProperty('transform');drag.chip.removeAttribute('data-dragging');
  if(drag.handle.hasPointerCapture(drag.pointerId))drag.handle.releasePointerCapture(drag.pointerId);
  return drag;
 }
 #moveSelection(frame:Frame,from:number,to:number):void{
  if(!this.#valid(frame)||from===to||to<0||to>=this.#values(frame).length)return;
  const next=[...this.#values(frame)];next.splice(to,0,next.splice(from,1)[0]);this.propose(next);
 }
 #startDrag(frame:Frame,index:number,event:PointerEvent):void{
  if(!this.#valid(frame)||this.#drag||event.button!==0||!event.isPrimary)return;
  const handle=event.currentTarget as HTMLButtonElement,chip=handle.closest<HTMLElement>('.multi-chip');
  if(!chip||handle.disabled)return;
  const centers=[...this.#root.querySelectorAll<HTMLElement>('.multi-chip')].map(element=>{
   const rect=element.getBoundingClientRect();return{x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  });
  handle.setPointerCapture(event.pointerId);
  this.#drag={frame,index,pointerId:event.pointerId,handle,chip,startX:event.clientX,startY:event.clientY,active:false,centers};
 }
 #moveDrag(event:PointerEvent):void{
  const drag=this.#drag;if(!drag||event.pointerId!==drag.pointerId||!this.#valid(drag.frame))return;
  const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
  if(!drag.active&&Math.hypot(dx,dy)<4)return;
  drag.active=true;drag.chip.setAttribute('data-dragging','');drag.chip.style.transform=`translate(${dx}px, ${dy}px)`;
 }
 #finishDrag(event:PointerEvent):void{
  const drag=this.#drag;if(!drag||event.pointerId!==drag.pointerId)return;
  const valid=this.#valid(drag.frame),bounds=this.#root.querySelector('.multi')?.getBoundingClientRect();
  this.#clearDrag();
  if(!valid||!drag.active||!bounds||event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)return;
  let target=drag.index,distance=Infinity;
  for(const [index,center] of drag.centers.entries()){
   const next=Math.hypot(event.clientX-center.x,event.clientY-center.y);
   if(next<distance){target=index;distance=next;}
  }
  this.#moveSelection(drag.frame,drag.index,target);
 }
 #keyDrag(frame:Frame,index:number,event:KeyboardEvent):void{
  if(!this.#valid(frame)||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const rtl=getComputedStyle(this.host).direction==='rtl';
  const direction=event.key==='ArrowLeft'?(rtl?1:-1):event.key==='ArrowRight'?(rtl?-1:1):
   event.key==='ArrowUp'?-1:event.key==='ArrowDown'?1:0;
  if(!direction)return;
  event.preventDefault();event.stopPropagation();this.#moveSelection(frame,index,index+direction);
 }
 #choose(frame:Frame,index:number,origin?:EventTarget|null):void{
  if(!this.#valid(frame)||!this.#opened||!this.#dialog.opened||!this.#choices(frame).includes(index)||this.#unavailable(frame,index))return;
  if(origin!==undefined&&origin!==this.#root.getElementById('multi-option-'+index))return;
  const option=frame.state.options[index];
  if(option===undefined){
   const query=this.#suggestedQuery(frame.state);
   this.#dismiss();
   if(this.#valid(frame))this.#requestAction({kind:'create',query});
   return;
  }
  // The current results exclude selected values and the availability check enforces capacity.
  const next=changeMultipleSelection(frame.value,option.value,'add')!;
  this.#dismiss();if(this.#valid(frame))this.propose(next);
 }
 #key(frame:Frame,event:KeyboardEvent):void{
  if(!this.#valid(frame)||!this.#opened||event.currentTarget!==this.#root.querySelector('#multi-search')||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='Enter'){event.preventDefault();if(this.#active>=0)this.#choose(frame,this.#active);return;}
  const movement=event.key==='ArrowDown'?'next':event.key==='ArrowUp'?'previous':event.key==='Home'&&this.#active>=0?'first':event.key==='End'&&this.#active>=0?'last':null;
  if(movement===null)return;event.preventDefault();const choices=this.#choices(frame),options=choices.map(index=>({disabled:this.#unavailable(frame,index)}));
  const selected=moveSelectOption(options,choices.indexOf(this.#active),movement);this.#active=selected<0?-1:choices[selected];this.host.requestUpdate();
 }
 hostUpdate():void{this.#clearDrag();}
 hostUpdated():void{
  this.#rendered=this.#frame;if(!this.#opened)return;
  if(!this.#dialog.opened){
   const inline=this.host.state.chipLayout==='inline',anchor=inline?'.multi':'.multi-add-wrap';
   this.#dialog.show(this.#root.querySelector(anchor)!,this.#root.querySelector('#multi-dialog')!,this.#root.querySelector('.multi-popup')!,inline?this.#sheetSwipe:undefined);
  }else this.#dialog.position();
  this.#root.getElementById('multi-option-'+this.#active)?.scrollIntoView({block:'nearest'});
 }
 hostConnected():void{this.host.requestUpdate();}
 hostDisconnected():void{this.close();this.#rendered=null;this.#category=null;}
 render(state:SelectState,value:SelectSelection,disabled:boolean,described:string,invalid:boolean){
  const categories=state.categoryFilter;
  if(this.#category!==null&&!categories?.options.some(option=>option.id===this.#category))this.#category=null;
  const frame:Frame={state,value,disabled};this.#frame=frame;const values=this.#values(frame),choices=this.#choices(frame);
  described=[described,state.required?'multi-required':''].filter(Boolean).join(' ');
  const inline=state.chipLayout==='inline';
  const chips=values.map((item,index)=>({item,index,option:state.options.find(option=>option.value===item)}));
  const renderChip=({index,option}:typeof chips[number])=>{
   const label=option?.label??state.unavailableMessage;
   const color=option?.color;
   const content=html`${state.reorderable?html`<span class="multi-chip-leading" part="chip-icon"><button class="multi-drag" part="move-chip" type="button"
     aria-label=${`${state.moveLabel} ${label}`} aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
     ?disabled=${disabled} @pointerdown=${(event:PointerEvent)=>this.#startDrag(frame,index,event)}
     @pointermove=${(event:PointerEvent)=>this.#moveDrag(event)} @pointerup=${(event:PointerEvent)=>this.#finishDrag(event)}
     @pointercancel=${()=>this.#clearDrag()} @lostpointercapture=${()=>this.#clearDrag()}
     @keydown=${(event:KeyboardEvent)=>this.#keyDrag(frame,index,event)}>${icon(dragPath)}</button></span>`:
     option?.iconPath===undefined?nothing:html`<span class="multi-chip-leading" part="chip-icon" aria-hidden="true">${icon(option.iconPath)}</span>`}
    <span class="multi-chip-label">${label}</span>`;
   return html`
    <div class="multi-chip" part="chip" role=${inline?nothing:'listitem'} ?data-disabled=${disabled}
      style=${color===undefined?nothing:styleMap({'--_select-option-color':color,'--_select-chip-text':chipTextColor(color)})}>
     ${state.editChipLabel&&option&&!option.disabled?html`<button class="multi-edit" part="edit-chip" id=${'multi-edit-'+index} type="button" ?disabled=${disabled} aria-label=${state.editChipLabel+' '+label} aria-haspopup="dialog" @click=${(event:MouseEvent)=>this.#edit(frame,index,option.value,event.currentTarget)}>${content}</button>`:content}
     <button class="multi-remove" part="remove" id=${'multi-remove-'+index} type="button" ?disabled=${disabled} aria-label=${state.removeLabel+' '+label} @click=${(event:MouseEvent)=>this.#remove(frame,index,event.currentTarget)}><span class="multi-remove-paint" part="remove-surface">${icon(closePath)}</span></button>
    </div>`;
  };
  if(inline&&!state.reorderable){
   const order=new Map(state.options.map((option,index)=>[option.value,index]));
   chips.sort((a,b)=>(order.get(a.item)??order.size)-(order.get(b.item)??order.size));
  }
  return html`<div class="multi" part="multiple" ?data-inline=${inline} role="group" aria-label=${state.label} aria-disabled=${String(disabled)} aria-invalid=${String(invalid)} aria-describedby=${described||nothing}>
   <label class="accessible-label" for="control">${state.label}</label>
   ${state.required?html`<span class="accessible-label" id="multi-required">${state.requiredMessage}</span>`:nothing}
   ${inline?repeat(chips,chip=>chip.item,renderChip):values.length?html`<div class="multi-chips" part="chips" role="list" aria-label=${state.label}>${chips.map(renderChip)}</div>`:nothing}
   <div class="multi-add-wrap"><button class="multi-add" id="control" part="select" type="button" ?disabled=${disabled} aria-label=${state.actionLabel??state.label} aria-haspopup="dialog" aria-expanded=${String(this.#opened)} aria-controls="multi-dialog" aria-invalid=${String(invalid)} aria-describedby=${described||nothing} @click=${(event:MouseEvent)=>this.#show(frame,event.currentTarget)}><span class="multi-add-paint" part="action">${icon(addPath)}<span class="multi-add-label">${state.actionLabel??state.label}</span></span></button></div>
   <dialog class="multi-dialog" id="multi-dialog" aria-label=${state.label} aria-modal="true"><div class="multi-popup" part="popup"
    @touchstart=${inline?(event:TouchEvent)=>{
     if((event.currentTarget as HTMLElement).dataset.placement==='sheet')this.#sheetSwipe.start(event,this.#root.getElementById('multi-options'));
    }:nothing} @touchmove=${inline?this.#sheetSwipe.move:nothing} @touchend=${inline?this.#sheetSwipe.finish:nothing}
    @touchcancel=${inline?this.#sheetSwipe.reset:nothing}>
    ${inline?html`<button class="multi-sheet-close" part="sheet-close" type="button" aria-label=${state.closeLabel??'Close'} @click=${this.#dismiss}></button>`:nothing}
    <div class="multi-search-wrap"><div class="multi-search-box">${icon(searchPath)}<input class="multi-search-input" id="multi-search" part="search" type="text" role="combobox" aria-label=${state.searchLabel} aria-describedby=${described||nothing} aria-required=${String(state.required&&values.length===0)} placeholder=${state.searchPlaceholder} maxlength="256" autocomplete="off" autofocus aria-autocomplete="list" aria-expanded=${String(this.#opened)} aria-controls="multi-options" aria-activedescendant=${this.#active>=0?'multi-option-'+this.#active:nothing} .value=${this.#query} @input=${(event:Event)=>this.#input(frame,event)} @keydown=${(event:KeyboardEvent)=>this.#key(frame,event)}>${this.#query?html`<span class="multi-search-clear-space"></span><button class="multi-search-clear" type="button" aria-label=${state.clearLabel} @click=${(event:MouseEvent)=>this.#clear(frame,event.currentTarget)}>${icon(closePath)}</button>`:nothing}</div></div>
    ${this.#renderCategories(frame)}
    <div id="multi-options" role="listbox" aria-label=${state.label}>${choices.map(index=>{
     const option=state.options[index];
     const query=option===undefined?this.#suggestedQuery(state):'';
     const create=state.createOption;
     const label=option?.label??(query&&create?.suggestion?create.suggestion.replace('{query}',()=>query):create?.label);
     const path=option===undefined?plusPath:option.iconPath;
     return html`<div class="multi-option" part="option" id=${'multi-option-'+index} role="option" aria-selected="false" aria-disabled=${String(this.#unavailable(frame,index))} ?data-active=${this.#active===index} @pointerdown=${preserveSelectionFocus} @click=${(event:MouseEvent)=>this.#choose(frame,index,event.currentTarget)}>
      ${path===undefined?nothing:html`<span class="multi-option-leading" part="option-icon" aria-hidden="true">${icon(path)}</span>`}
      <span class="multi-option-label">${label}</span>
      ${option?.color===undefined?nothing:html`<span class="multi-option-color" part="option-color" aria-hidden="true" style=${styleMap({'--_select-option-color':option.color})}></span>`}
     </div>`;
    })}</div>
    ${choices.length===0?html`<div class="multi-empty" role="status">${icon(searchPath)}<span class="multi-empty-label">${this.#query?state.notFoundMessage:state.emptyMessage}</span></div>`:nothing}
   </div></dialog>
  </div>`;
 }
}
