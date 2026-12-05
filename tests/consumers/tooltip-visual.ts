import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Page} from 'playwright';
import type {HaTooltip} from '@vypdev/ha-ui/tooltip';
import type {TooltipPlacement} from '@vypdev/ha-ui/tooltip-contracts';
import {captureSettledElement} from '../storybook/screenshot.ts';
import type {rasterAgreement} from '../../tooling/raster.mjs';
interface VisualState {id:string;placement:TooltipPlacement;long?:boolean;rtl?:boolean;scale?:number;interaction?:'focus'|'hover';narrow?:boolean;}
export const tooltipVisualStates:readonly VisualState[]=[
 ...(['top','top-start','top-end','bottom','bottom-start','bottom-end','left','left-start','left-end','right','right-start','right-end'] as const).map(placement=>({id:placement,placement})),
 {id:'long-rtl',placement:'top-end',long:true,rtl:true},{id:'scaled',placement:'bottom',scale:1.25},
 {id:'focus-open',placement:'top',interaction:'focus'},{id:'hover-open-narrow',placement:'bottom',interaction:'hover',narrow:true},
];
type OriginalTooltip=HTMLElement&{for:string|null;open:boolean;placement:TooltipPlacement;updateComplete:Promise<boolean>};
/** Only shared page/trigger context is authored here; popup paint comes from separate runtimes. */
export async function configureVisualTooltip(page:Page,original:boolean,config:VisualState){
 await page.setViewportSize({width:config.narrow?320:960,height:400});
 await page.evaluate(async({original,config})=>{
  document.documentElement.dir=config.rtl?'rtl':'ltr';document.documentElement.style.direction=document.documentElement.dir;document.documentElement.style.height='400px';document.documentElement.style.setProperty('--ha-font-size-scale',String(config.scale??1));
  let context=document.getElementById('tooltip-reference-context');if(context===null){context=document.createElement('style');context.id='tooltip-reference-context';document.head.append(context);}context.textContent='#fixture{margin:96px auto 0;width:min(296px,100%);justify-content:center}#tooltip-anchor,#before{box-sizing:border-box;height:40px;padding:0 12px;border:1px solid var(--divider-color);border-radius:4px;background:var(--card-background-color);color:var(--primary-text-color);font:inherit}#tooltip-anchor:focus-visible,#before:focus-visible{outline:2px solid #989898;outline-offset:2px}#before{position:fixed;right:4px;bottom:4px}';
  let before=document.getElementById('before');if(before===null){before=document.createElement('button');before.id='before';before.textContent='Before control';document.body.prepend(before);}
  const fixture=document.getElementById('fixture')!;fixture.replaceChildren();fixture.dataset.requests='0';const button=document.createElement('button');button.id='tooltip-anchor';button.type='button';button.textContent='More information';
  const tooltip=document.createElement(original?'ha-tooltip':'vyp-ha-tooltip'),wrapper=original?document.createElement('div'):tooltip;wrapper.style.cssText='display:inline-block;vertical-align:middle';wrapper.append(button);fixture.append(wrapper);
  const content=config.long?'Información adicional para revisar las preferencias de esta aplicación y mantener los ajustes de las demás aplicaciones.':'Additional information';tooltip.id='measured-tooltip';
  if(original){const reference=tooltip as OriginalTooltip;reference.for=button.id;reference.placement=config.placement;reference.textContent=content;wrapper.append(tooltip);await reference.updateComplete;reference.open=!config.interaction;await reference.updateComplete;}
  else{const candidate=tooltip as HaTooltip;candidate.state={content,open:!config.interaction,placement:config.placement,disabled:false};candidate.anchor=button;candidate.addEventListener('ha-tooltip-request',event=>{fixture.dataset.requests=String(Number(fixture.dataset.requests)+1);if(fixture.dataset.reject==='true'){event.preventDefault();return;}candidate.state={...candidate.state!,open:event.detail.open};});await candidate.updateComplete;}
  await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
 },{original,config});
 await page.mouse.move(0,0);
 if(config.interaction==='focus'){await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');assert.equal(await page.locator('#tooltip-anchor').evaluate(e=>e.matches(':focus-visible')),true);}
 if(config.interaction==='hover')await page.locator('#tooltip-anchor').hover();
 await page.waitForFunction(original=>{const tooltip=document.getElementById('measured-tooltip')!;return original?(tooltip as OriginalTooltip).open&&(tooltip.shadowRoot!.querySelector('.body')!.getBoundingClientRect().width>0):(tooltip as HaTooltip).descriptionElement.matches(':popover-open');},original);
}
async function measure(page:Page,original:boolean){
 return page.evaluate(original=>{
  const tooltip=document.getElementById('measured-tooltip')!,surface=original?tooltip.shadowRoot!.querySelector<HTMLElement>('.body')!:(tooltip as HaTooltip).descriptionElement,style=getComputedStyle(surface),box=surface.getBoundingClientRect(),native=document.getElementById('tooltip-anchor')!;
  return{box:{x:box.x,y:box.y,width:box.width,height:box.height},text:original?tooltip.textContent:surface.textContent,styles:{fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,lineHeight:style.lineHeight,padding:style.padding,borderWidth:style.borderWidth,borderRadius:style.borderRadius,background:style.backgroundColor,color:style.color,shadow:style.boxShadow,boxSizing:style.boxSizing},originalRegistered:customElements.get('ha-tooltip')!==undefined,sdkRegistered:customElements.get('vyp-ha-tooltip')!==undefined,nativeDescription:!original&&native.ariaDescribedByElements?.includes(surface),scrollWidth:document.documentElement.scrollWidth,viewport:window.innerWidth,loadedFonts:Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>({family:f.family,weight:f.weight}))};
 },original);
}
async function agreement(page:Page,a:Buffer,b:Buffer):Promise<ReturnType<typeof rasterAgreement>>{
 return page.evaluate(async urls=>{
  const compare:typeof rasterAgreement=(await import(new URL('./comparison-raster.mjs',location.href).href)).rasterAgreement,data=await Promise.all(urls.map(async src=>{const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const context=canvas.getContext('2d',{willReadFrequently:true})!;context.drawImage(image,0,0);const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;return{width:canvas.width,height:canvas.height,pixels:new Uint8Array(rgba.buffer,rgba.byteOffset,rgba.byteLength)};}));return compare(data[0],data[1]);
 },[a,b].map(bytes=>'data:image/png;base64,'+bytes.toString('base64')));
}
export async function exerciseTooltipVisual(original:Page,candidate:Page,output:string,engine:string,theme:string){
 const receipts=[];
 for(const state of tooltipVisualStates){
  await configureVisualTooltip(original,true,state);await configureVisualTooltip(candidate,false,state);const reference=await measure(original,true),actual=await measure(candidate,false),label=engine+'/'+theme+'/'+state.id;
  assert.equal(reference.originalRegistered,true);assert.equal(reference.sdkRegistered,false);assert.equal(actual.originalRegistered,false);assert.equal(actual.sdkRegistered,true);assert.equal(actual.nativeDescription,true);assert.deepEqual(actual.styles,reference.styles,label+' effective original paint');assert.equal(actual.text,reference.text);
  for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(actual.box[key]-reference.box[key])<=.1,label+' actual tooltip '+key+' '+actual.box[key]+' vs '+reference.box[key]);
  assert.ok(actual.box.x>=8&&actual.box.x+actual.box.width<=actual.viewport-8,label+' visible viewport');assert.equal(actual.scrollWidth,actual.viewport,label+' no document overflow');
  for(const value of [reference,actual])assert.ok(value.loadedFonts.some(font=>(font.family==='Roboto'||font.family==='"Roboto"')&&font.weight==='400'),label+' loaded font');
  const a=join(output,'tooltip-original-'+engine+'-'+theme+'-'+state.id+'.png'),b=join(output,'tooltip-installed-'+engine+'-'+theme+'-'+state.id+'.png'),originalImage=await captureSettledElement(original,'html',a),candidateImage=await captureSettledElement(candidate,'html',b),pixels=await agreement(candidate,await readFile(a),await readFile(b));if(!pixels.exact)await writeFile(join(output,'tooltip-'+engine+'-'+theme+'-'+state.id+'.failure.json'),JSON.stringify({reference,actual,pixels},null,2)+'\n');assert.equal(pixels.exact,true,label+' exact independent unmasked whole frame');
  receipts.push({engine,theme,state:state.id,reference,actual,originalImage,candidateImage,pixels,context:'Separate original and installed runtimes; common authored native trigger/page context only; popup paint untouched. Whole raw HTML viewport, including shadow; no mask, resampling or new tolerance.'});
 }
 return receipts;
}
