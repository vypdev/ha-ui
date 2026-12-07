import assert from 'node:assert/strict';
import type {Page} from 'playwright';
import type {HaExpansion} from '@vypdev/ha-ui/expansion';
import type {HaIconButton} from '@vypdev/ha-ui/icon-button';
import {transientView,transientFrames,isolatedTransientState,type TransientView} from './transient-visual.ts';
export interface ExpansionVisualState extends TransientView {id:string;expanded?:boolean;outlined?:boolean;leftChevron?:boolean;description?:boolean;leading?:boolean;actions?:boolean;long?:boolean;focus?:boolean;}
export const expansionVisualStates:readonly ExpansionVisualState[]=[
 {id:'collapsed'},{id:'expanded',expanded:true},{id:'outlined',outlined:true},{id:'outlined-expanded',outlined:true,expanded:true},
 {id:'without-description',expanded:true,description:false},{id:'left-chevron',leftChevron:true},{id:'left-chevron-expanded',expanded:true,leftChevron:true},
 {id:'leading-icon',expanded:true,leading:true},{id:'secondary-actions',expanded:true,leading:true,actions:true},
 {id:'long-narrow',expanded:true,outlined:true,long:true,narrow:true},{id:'rtl',expanded:true,rtl:true,leftChevron:true,leading:true},
 {id:'scaled',expanded:true,outlined:true,scale:1.25},{id:'focus',focus:true},{id:'focus-expanded',expanded:true,focus:true},
];
type OriginalExpansion=HTMLElement&{header:string;secondary:string;expanded:boolean;outlined:boolean;leftChevron:boolean;updateComplete:Promise<boolean>};
type OriginalIcon=HTMLElement&{label:string;path:string;updateComplete:Promise<boolean>};
export async function configureVisualExpansion(page:Page,original:boolean,config:ExpansionVisualState){
 await transientView(page,config);
 await page.evaluate(async({original,config})=>{
  const fixture=document.getElementById('fixture')!;fixture.replaceChildren();const host=document.createElement(original?'ha-expansion-panel':'vyp-ha-expansion');host.id='measured-expansion';
  const label=config.long?'Advanced preferences for the appearance and behavior of this application':'Advanced preferences',description=config.description===false?'':'Application-owned controls';
  if(original){const reference=host as OriginalExpansion;reference.header=label;reference.secondary=description;reference.expanded=config.expanded===true;reference.outlined=config.outlined===true;reference.leftChevron=config.leftChevron===true;}
  else(host as HaExpansion).state={label,description,expanded:config.expanded===true,outlined:config.outlined===true,leftChevron:config.leftChevron===true,disabled:false};
  const glyph=()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('width','24');svg.setAttribute('height','24');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','currentColor');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');path.setAttribute('d','M19 11H13V5H11V11H5V13H11V19H13V13H19Z');svg.append(path);return svg;};
  if(config.leading){const svg=glyph();svg.setAttribute('slot','leading-icon');host.append(svg);}
  let action:OriginalIcon|HaIconButton|undefined;
  if(config.actions){if(original){action=document.createElement('ha-icon-button') as OriginalIcon;action.label='Secondary action';action.path='M19 11H13V5H11V11H5V13H11V19H13V13H19Z';action.slot='icons';}else{const button=document.createElement('vyp-ha-icon-button');button.state={...button.state,label:'Secondary action'};const svg=glyph();svg.setAttribute('slot','leading');button.append(svg);button.slot='actions';action=button;}host.append(action);}
  const content=document.createElement('p');content.textContent='Application-owned content';host.append(content);fixture.append(host);await(host as OriginalExpansion|HaExpansion).updateComplete;if(action!==undefined)await action.updateComplete;await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 },{original,config});
 // HA releases its initial expansion overflow through its owned300ms timer.
 // Measure the settled state after that real callback, rather than a transient
 // margin-containment state that screenshot animation disabling cannot settle.
 if(original&&config.expanded)await page.waitForFunction(()=>getComputedStyle(document.getElementById('measured-expansion')!.shadowRoot!.querySelector('.container')!).overflow!=='hidden');
 if(config.focus){await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');assert.equal(await page.locator('#measured-expansion').locator(original?'#summary':'.summary').evaluate(element=>element.matches(':focus-visible')),true);}
}
async function measure(page:Page,original:boolean){
 return page.evaluate(original=>{
  const host=document.getElementById('measured-expansion')!,summary=host.shadowRoot!.querySelector<HTMLElement>(original?'#summary':'.summary')!,region=host.shadowRoot!.querySelector<HTMLElement>(original?'.container':'.content')!,chevron=host.shadowRoot!.querySelector(original?'.summary-icon':'.chevron')!,label=host.shadowRoot!.querySelector('.header')!,properties=['fontFamily','fontSize','fontWeight','lineHeight','borderWidth','borderColor','borderRadius','backgroundColor','color','boxShadow'] as const;
  const paint=(element:Element)=>{const style=getComputedStyle(element);return Object.fromEntries(properties.map(key=>[key,style[key]]));},box=(element:Element)=>{const value=element.getBoundingClientRect();return{x:value.x,y:value.y,width:value.width,height:value.height};};
  return{host:{box:box(host),styles:paint(host)},header:{box:box(label),styles:paint(label)},chevron:{box:box(chevron),fill:getComputedStyle(chevron).fill,transform:getComputedStyle(chevron).transform},region:{box:box(region),styles:paint(region),hidden:region.getAttribute('aria-hidden')},nativeSummary:{tag:summary.localName,controlsActualRegion:summary.ariaControlsElements?.[0]===region,expanded:summary.ariaExpanded,targetHeight:summary.getBoundingClientRect().height},registeredOriginal:customElements.get('ha-expansion-panel')!==undefined,registeredSDK:customElements.get('vyp-ha-expansion')!==undefined,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 },original);
}
export async function exerciseExpansionVisual(original:Page,candidate:Page,output:string,engine:string,theme:string){
 const receipts=[];
 for(const state of expansionVisualStates){
  receipts.push(await isolatedTransientState(original,candidate,async(original,candidate)=>{
  await configureVisualExpansion(original,true,state);await configureVisualExpansion(candidate,false,state);const reference=await measure(original,true),actual=await measure(candidate,false),label=engine+'/'+theme+'/'+state.id,alphaBorder=engine==='chromium'&&theme==='dark'&&state.outlined===true,frames=await transientFrames(original,candidate,output,'expansion',engine,theme,state.id,{reference,actual},alphaBorder?()=>configureVisualExpansion(original,true,state):undefined,alphaBorder);
  assert.equal(reference.registeredOriginal&&!reference.registeredSDK,true);assert.equal(actual.registeredSDK&&!actual.registeredOriginal,true);
  for(const part of ['host','header','region'] as const){assert.deepEqual(actual[part].styles,reference[part].styles,label+' '+part+' paint');for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(actual[part].box[key]-reference[part].box[key])<=.1,label+' '+part+' '+key);}
  assert.deepEqual(actual.chevron,reference.chevron,label+' actual chevron');assert.equal(actual.region.hidden,reference.region.hidden);assert.equal(actual.nativeSummary.tag,'button');assert.equal(actual.nativeSummary.controlsActualRegion,true);assert.equal(actual.nativeSummary.expanded,String(state.expanded===true));assert.ok(actual.nativeSummary.targetHeight>=48);assert.equal(actual.scrollWidth,actual.viewport,label+' document overflow');
  return{engine,theme,state:state.id,reference,actual,...frames,policy:'Separate immutable-original and installed renderers. Unmasked full frames; exact except the explicitly bounded Chromium dark translucent-border quantization recorded per frame. Native button/real region relation and independent actions intentionally improve original semantics; original DIV controls points at an absent sect1 id.'};
  }));
 }
 return receipts;
}
