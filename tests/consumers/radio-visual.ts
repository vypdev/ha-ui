import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Page} from 'playwright';
import type {HaRadio} from '@vypdev/ha-ui/radio';
import type {HaRadioGroup} from '@vypdev/ha-ui/radio-group';
import {captureSettledElement} from '../storybook/screenshot.ts';
import type {rasterAgreement} from '../../tooling/raster.mjs';
export interface RadioVisualState {id:string;family:'radio'|'radio-group';checked?:boolean;value?:string;disabled?:boolean;disabledOption?:string;required?:boolean;hint?:string;orientation?:'horizontal';dir?:'rtl';scale?:number;interaction?:'hover'|'focus';label?:string;custom?:boolean;}
export const radioVisualStates:readonly RadioVisualState[]=[
 ...[{id:'rest'},{id:'checked',checked:true},{id:'hover',interaction:'hover' as const},{id:'checked-hover',checked:true,interaction:'hover' as const},{id:'focus',interaction:'focus' as const},{id:'checked-focus',checked:true,interaction:'focus' as const},{id:'disabled',disabled:true},{id:'checked-disabled',checked:true,disabled:true},{id:'rtl',checked:true,dir:'rtl' as const},{id:'scaled',checked:true,scale:1.25},{id:'custom',checked:true,custom:true}].map(s=>({...s,family:'radio' as const})),
 ...[{id:'empty'},{id:'selected',value:'mentions'},{id:'hover',interaction:'hover' as const},{id:'selected-hover',value:'off',interaction:'hover' as const},{id:'focus',value:'off',interaction:'focus' as const},{id:'disabled',disabled:true,value:'mentions'},{id:'disabled-option',disabledOption:'mentions',value:'off'},{id:'required',required:true,value:'all'},{id:'hint',value:'mentions',hint:'Choose how often to receive updates.'},{id:'horizontal',orientation:'horizontal' as const,value:'mentions'},{id:'rtl',dir:'rtl' as const,value:'all'},{id:'scaled',scale:1.25,value:'mentions'},{id:'long-label',label:'Elige cómo quieres recibir las actualizaciones del hogar',value:'mentions'},{id:'custom',value:'mentions',custom:true}].map(s=>({...s,family:'radio-group' as const})),
];
type OriginalRadio=HTMLElement&{checked:boolean;disabled:boolean;value:string;updateComplete:Promise<boolean>};
type OriginalGroup=HTMLElement&{label:string;value:string;disabled:boolean;required:boolean;hint:string;orientation:string;updateComplete:Promise<boolean>};
export async function configureVisualRadio(page:Page,original:boolean,config:RadioVisualState){
 await page.evaluate(async({original,config})=>{
  const root=document.documentElement;root.dir=config.dir??'ltr';root.style.direction=root.dir;root.style.setProperty('--ha-font-size-scale',String(config.scale??1));root.style.setProperty('--wa-transition-normal','0ms');root.style.setProperty('--wa-transition-fast','0ms');
  if(!document.getElementById('comparison-card')){const card=document.createElement('section'),fixture=document.getElementById('fixture')!;card.id='comparison-card';card.style.cssText='box-sizing:border-box;width:328px;padding:16px;background:var(--card-background-color)';fixture.before(card);card.append(fixture);document.body.style.padding='16px';}
  const standalone=config.family==='radio',host=document.createElement(original?(standalone?'ha-radio-option':'ha-radio-group'):(standalone?'vyp-ha-radio':'vyp-ha-radio-group'));host.id='measured-radio';host.style.width='100%';
  if(config.custom){host.style.setProperty('--ha-radio-option-active-color','rgb(0, 117, 181)');host.style.setProperty('--ha-radio-option-checked-background-color','rgb(224, 242, 255)');}
  if(standalone){if(original){const radio=host as OriginalRadio;radio.textContent='Notify household';radio.value='notify';radio.checked=!!config.checked;radio.disabled=!!config.disabled;}else{const radio=host as HaRadio;radio.state={...radio.state,label:'Notify household'};radio.checked=!!config.checked;radio.disabled=!!config.disabled;}}
  else{
   const options=[{label:'Off',value:'off',disabled:false},{label:'Mentions only',value:'mentions',disabled:config.disabledOption==='mentions'},{label:'All updates',value:'all',disabled:false}];
   if(original){const group=host as OriginalGroup;group.label=config.label??'Notification mode';group.value=config.value??'';group.disabled=!!config.disabled;group.required=!!config.required;group.hint=config.hint??'';group.orientation=config.orientation??'vertical';for(const item of options){const radio=document.createElement('ha-radio-option') as OriginalRadio;radio.textContent=item.label;radio.value=item.value;radio.disabled=item.disabled;group.append(radio);}}
   else{const group=host as HaRadioGroup;group.state={...group.state,label:config.label??'Notification mode',options,description:config.hint??'',required:!!config.required,orientation:config.orientation??'vertical'};group.value=config.value??null;group.disabled=!!config.disabled;}
  }
  document.getElementById('fixture')!.replaceChildren(host);await (host as HaRadio).updateComplete;
  const radios=standalone?[host]:[...(original?host.querySelectorAll('ha-radio-option'):host.shadowRoot!.querySelectorAll('vyp-ha-radio'))];await Promise.all(radios.map(r=>(r as OriginalRadio).updateComplete));await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));await Promise.all(radios.map(r=>(r as OriginalRadio).updateComplete));
 },{original,config});
 await page.mouse.move(0,0);
 if(config.interaction==='hover')await page.getByRole('radio',{name:config.family==='radio'?'Notify household':'Off',exact:true}).hover();
 if(config.interaction==='focus'){await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');await page.getByRole('radio',{name:config.family==='radio'?'Notify household':'Off',exact:true}).focus();assert.equal(await page.getByRole('radio',{name:config.family==='radio'?'Notify household':'Off',exact:true}).evaluate(e=>e.matches(':focus-visible')),true,(original?'original ':'sdk ')+config.family+'/'+config.id+' keyboard focus required');}
 await page.evaluate(async()=>{await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));});
}
async function measure(page:Page,original:boolean,family:RadioVisualState['family']){
 return page.locator('#measured-radio').evaluate((host,{original,family})=>{
  const fixture=document.getElementById('fixture')!.getBoundingClientRect(),box=(e:Element)=>{const b=e.getBoundingClientRect();return{x:b.x-fixture.x,y:b.y-fixture.y,width:b.width,height:b.height};};
  const radios=family==='radio'?[host]:[...(original?host.querySelectorAll('ha-radio-option'):host.shadowRoot!.querySelectorAll('vyp-ha-radio'))];
  const items=radios.map(radio=>{const control=radio.shadowRoot!.querySelector('.control')!,label=radio.shadowRoot!.querySelector('[part~=label]')!,target=original?radio:radio.shadowRoot!.querySelector('input')!,row=original?radio:radio.shadowRoot!.querySelector('label')!,s=getComputedStyle(control),l=getComputedStyle(label);return{circle:box(control),label:box(label),target:box(target),styles:{border:s.border,borderRadius:s.borderRadius,background:s.backgroundColor,color:s.color,outline:s.outline,outlineOffset:s.outlineOffset,opacity:getComputedStyle(row).opacity,fontFamily:l.fontFamily,fontSize:l.fontSize,fontWeight:l.fontWeight,lineHeight:l.lineHeight},checked:(radio as OriginalRadio).checked,disabled:original?radio.getAttribute('aria-disabled')==='true':(target as HTMLInputElement).disabled,focus:target.matches(':focus-visible')};});
  return{items,box:box(host),labelElement:family==='radio-group'?host.shadowRoot!.querySelector('#label')!.tagName:null,registeredOriginal:customElements.get('ha-radio-group')!==undefined,registeredSdk:customElements.get('vyp-ha-radio-group')!==undefined,loadedFonts:Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>({family:f.family,weight:f.weight}))};
 },{original,family});
}
async function agreement(page:Page,a:Buffer,b:Buffer):Promise<ReturnType<typeof rasterAgreement>>{
 return page.evaluate(async urls=>{
  const compare:typeof rasterAgreement=(await import(new URL('./comparison-raster.mjs',location.href).href)).rasterAgreement;
  const data=await Promise.all(urls.map(async src=>{const img=new Image();img.src=src;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const context=canvas.getContext('2d',{willReadFrequently:true})!;context.drawImage(img,0,0);const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;return{width:canvas.width,height:canvas.height,pixels:new Uint8Array(rgba.buffer,rgba.byteOffset,rgba.byteLength)};}));
  return compare(data[0],data[1]);
 },[a,b].map(x=>'data:image/png;base64,'+x.toString('base64')));
}

export async function exerciseRadioVisual(original:Page,candidate:Page,output:string,engine:string,theme:string,family:RadioVisualState['family']){
 const receipts=[];
 for(const state of radioVisualStates.filter(state=>state.family===family)){
  await configureVisualRadio(original,true,state);await configureVisualRadio(candidate,false,state);const reference=await measure(original,true,state.family),actual=await measure(candidate,false,state.family),prefix=engine+'/'+theme+'/'+state.family+'/'+state.id;
  assert.equal(reference.registeredOriginal,true);assert.equal(reference.registeredSdk,false);assert.equal(actual.registeredOriginal,false);assert.equal(actual.registeredSdk,true);assert.equal(actual.labelElement,state.family==='radio-group'?'LEGEND':null);
  assert.equal(actual.items.length,reference.items.length);
  for(const [index,item] of actual.items.entries()){
   const expected=reference.items[index];assert.deepEqual(item.styles,expected.styles,prefix+' option '+index+' paint styles');assert.equal(item.checked,expected.checked);assert.equal(item.disabled,expected.disabled);assert.equal(item.focus,expected.focus);assert.ok(item.target.width>=44&&item.target.height>=44,prefix+' actual native target');
   for(const name of ['circle','label'] as const)for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(item[name][key]-expected[name][key])<=.1,prefix+' '+index+' '+name+' '+key+' '+item[name][key]+' vs '+expected[name][key]);
  }
  for(const record of [reference,actual])for(const weight of ['400','500'])assert.ok(record.loadedFonts.some(f=>(f.family==='Roboto'||f.family==='"Roboto"')&&f.weight===weight),prefix+' loaded Roboto '+weight);
  const a=join(output,'radio-original-'+engine+'-'+theme+'-'+state.family+'-'+state.id+'.png'),b=join(output,'radio-installed-'+engine+'-'+theme+'-'+state.family+'-'+state.id+'.png'),originalImage=await captureSettledElement(original,'#fixture',a),candidateImage=await captureSettledElement(candidate,'#fixture',b),pixels=await agreement(candidate,await readFile(a),await readFile(b));assert.equal(pixels.exact,true,prefix+' complete independent original paint');
  receipts.push({engine,theme,state:state.id,family:state.family,reference,actual,originalImage,candidateImage,pixels,captureContext:'Separate original and installed pages; same 296px card, 16px surroundings, local fonts, system reduced motion and zero-motion public tokens; focus frames use a Tab stimulus followed by the public focus API on both controls, because an unchecked original standalone option has tabindex=-1; raw unmasked pixels, no resampling or edits',intentionalDifferences:['SDK uses actual native radio targets, minimum 44px.','SDK group uses a real LEGEND instead of the original LABEL.']});
 }
 return receipts;
}
