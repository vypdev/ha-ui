import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Page} from 'playwright';
import type {IconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {captureSettledElement} from '../storybook/screenshot.ts';
import {rasterAgreement} from '../../tooling/raster.mjs';
export interface IconButtonVisualState {id:string;selected?:boolean;disabled?:boolean;size?:number;iconSize?:number;dir?:'ltr'|'rtl';scale?:number;interaction?:'hover'|'focus'|'active';color?:string;}
export const iconButtonVisualStates:readonly IconButtonVisualState[]=[
 {id:'rest'},{id:'hover',interaction:'hover'},{id:'focus',interaction:'focus'},{id:'active',interaction:'active'},
 {id:'selected',selected:true},{id:'selected-hover',selected:true,interaction:'hover'},{id:'selected-focus',selected:true,interaction:'focus'},
 {id:'disabled',disabled:true},{id:'selected-disabled',selected:true,disabled:true},{id:'rtl',dir:'rtl'},
 {id:'scaled',scale:1.25},{id:'compact',size:32},{id:'large',size:56},{id:'custom-color',selected:true,color:'rgb(0, 117, 181)'},{id:'icon20',iconSize:20},{id:'rtl-compact',size:32,dir:'rtl'},
];
type OriginalOrSdk=HTMLElement&{label:string;path:string;selected:boolean;disabled:boolean;state:IconButtonState;updateComplete:Promise<boolean>};
/** Both controls occupy the same app-owned toolbar cell; compact original targets remain measured separately. */
export async function configureVisualIconButton(page:Page,original:boolean,config:IconButtonVisualState){
 await page.evaluate(async({original,config})=>{
  const root=document.documentElement;root.dir=config.dir??'ltr';root.style.direction=root.dir;root.style.setProperty('--ha-font-size-scale',String(config.scale??1));root.style.setProperty('--wa-transition-normal','0ms');
  if(!document.getElementById('comparison-card')){const card=document.createElement('section'),fixture=document.getElementById('fixture')!;card.id='comparison-card';card.style.cssText='box-sizing:border-box;width:328px;padding:16px;background:var(--card-background-color)';fixture.before(card);card.append(fixture);document.body.style.padding='16px';}
  const host=document.createElement(original?'ha-icon-button':'vyp-ha-icon-button') as OriginalOrSdk;host.id='measured-icon';host.disabled=!!config.disabled;host.style.setProperty('--ha-icon-button-size',String(config.size??48)+'px');host.style.setProperty('--mdc-icon-size',String(config.iconSize??24)+'px');
  if(original){host.label='Add item';host.path='M19 11H13V5H11V11H5V13H11V19H13V13H19Z';host.selected=!!config.selected;}
  else{host.state={...host.state,label:'Add item',pressed:config.selected===undefined?null:config.selected};const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('slot','leading');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','currentColor');svg.setAttribute('focusable','false');svg.setAttribute('aria-hidden','true');svg.style.display='block';const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M19 11H13V5H11V11H5V13H11V19H13V13H19Z');svg.append(path);host.append(svg);}
  const cell=document.createElement('span');cell.id='toolbar-cell';cell.style.cssText='display:inline-flex;align-items:center;justify-content:center;flex:none;width:'+Math.max(44,config.size??48)+'px;height:'+Math.max(44,config.size??48)+'px';cell.style.color=config.color??'';cell.append(host);document.getElementById('fixture')!.replaceChildren(cell);await host.updateComplete;if(original)await (host.shadowRoot!.querySelector('ha-button') as HTMLElement&{updateComplete:Promise<boolean>}).updateComplete;await host.updateComplete;
 },{original,config});
 await page.mouse.move(0,0);
 if(config.interaction==='hover'||config.interaction==='active')await page.locator('#measured-icon').hover();
 if(config.interaction==='active')await page.mouse.down();
 if(config.interaction==='focus'){await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');assert.equal(await page.getByRole('button',{name:'Add item',exact:true}).evaluate(e=>e.matches(':focus-visible')),true,'Actual keyboard focus required');}
 await page.evaluate(async()=>{await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));});
}
async function measure(page:Page,original:boolean){
 return page.locator('#measured-icon').evaluate((host,original)=>{
  const fixture=document.getElementById('fixture')!.getBoundingClientRect(),inner=original?host.shadowRoot!.querySelector('ha-button')!:host,control=inner.shadowRoot!.querySelector('button')!,surface=original?control:inner.shadowRoot!.querySelector('.surface')!,icon=original?host.shadowRoot!.querySelector('ha-svg-icon')!:host.querySelector('svg')!;
  const box=(e:Element)=>{const b=e.getBoundingClientRect();return{x:b.x-fixture.x,y:b.y-fixture.y,width:b.width,height:b.height};},s=getComputedStyle(surface),after=getComputedStyle(inner,'::after');
  // A pseudo-element with content:none contributes no paint regardless of its computed opacity.
  const layer={opacity:after.content==='none'?'0':after.opacity,color:after.backgroundColor,borderRadius:after.borderRadius,width:after.width,height:after.height};
  return{groupOpacity:getComputedStyle(inner).opacity,nativeTarget:box(control),paint:box(surface),icon:box(icon),styles:{fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,color:s.color,background:s.backgroundColor,border:s.border,borderRadius:s.borderRadius,boxShadow:s.boxShadow,opacity:s.opacity,outline:s.outline,outlineOffset:s.outlineOffset},layer,role:control.tagName,label:control.getAttribute('aria-label'),title:control.title,disabled:control.disabled,focus:control.matches(':focus-visible'),registeredOriginal:customElements.get('ha-icon-button')!==undefined,registeredSdk:customElements.get('vyp-ha-icon-button')!==undefined,loadedFonts:Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>({family:f.family,weight:f.weight}))};
 },original);
}
async function agreement(page:Page,a:Buffer,b:Buffer){
 const data=await page.evaluate(async urls=>Promise.all(urls.map(async src=>{const img=new Image();img.src=src;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const context=canvas.getContext('2d',{willReadFrequently:true})!;context.drawImage(img,0,0);return{width:canvas.width,height:canvas.height,pixels:Array.from(context.getImageData(0,0,canvas.width,canvas.height).data)};})),[a,b].map(x=>'data:image/png;base64,'+x.toString('base64')));
 assert.deepEqual([data[0].width,data[0].height],[data[1].width,data[1].height]);return rasterAgreement({...data[0],pixels:Uint8Array.from(data[0].pixels)},{...data[1],pixels:Uint8Array.from(data[1].pixels)});
}
export async function exerciseIconButtonVisual(original:Page,candidate:Page,output:string,engine:string,theme:string){
 const receipts=[];
 for(const state of iconButtonVisualStates){
  try{
   await configureVisualIconButton(original,true,state);await configureVisualIconButton(candidate,false,state);const reference=await measure(original,true),actual=await measure(candidate,false),prefix=engine+'/'+theme+'/'+state.id;
   assert.equal(reference.registeredOriginal,true);assert.equal(reference.registeredSdk,false);assert.equal(actual.registeredOriginal,false);assert.equal(actual.registeredSdk,true);assert.equal(actual.role,'BUTTON');assert.equal(actual.label,'Add item');assert.equal(actual.title,reference.title);assert.equal(actual.disabled,!!state.disabled);assert.ok(actual.nativeTarget.width>=44&&actual.nativeTarget.height>=44,prefix+' native target');
   assert.equal(actual.groupOpacity,reference.groupOpacity,prefix+' disabled group opacity');assert.deepEqual(actual.styles,reference.styles,prefix+' paint styles');assert.deepEqual(actual.layer,reference.layer,prefix+' state layer');assert.equal(actual.focus,reference.focus,prefix+' focus');
   for(const name of ['paint','icon'] as const)for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(actual[name][key]-reference[name][key])<=.1,prefix+' '+name+' '+key+' '+actual[name][key]+' vs '+reference[name][key]);
   for(const record of [reference,actual])for(const weight of ['400','500'])assert.ok(record.loadedFonts.some(f=>(f.family==='Roboto'||f.family==='"Roboto"')&&f.weight===weight),prefix+' loaded Roboto '+weight);
   const a=join(output,'icon-original-'+engine+'-'+theme+'-'+state.id+'.png'),b=join(output,'icon-installed-'+engine+'-'+theme+'-'+state.id+'.png'),originalImage=await captureSettledElement(original,'#fixture',a),candidateImage=await captureSettledElement(candidate,'#fixture',b),pixels=await agreement(candidate,await readFile(a),await readFile(b));assert.equal(pixels.exact,true,prefix+' complete independent original paint');
   receipts.push({engine,theme,state:state.id,reference,actual,originalImage,candidateImage,pixels,captureContext:'Separate original and installed pages; same 296px card, minimum-44px app-owned toolbar cell, local fonts, system reduced motion and explicit zero-motion public token; all raw pixels retained, no masking or pixel edits',intentionalDifference:{minimumNativeTarget:44,originalNativeTarget:reference.nativeTarget,compactFlowReservation:Math.max(0,44-(state.size??48))}});
  }finally{if(state.interaction==='active'){await original.mouse.up();await candidate.mouse.up();}}
 }
 return receipts;
}
