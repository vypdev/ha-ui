import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join,relative} from 'node:path';
import type {Browser,Page} from 'playwright';
import {captureSettledElement} from '../storybook/screenshot.ts';
import type {rasterAgreement} from '../../tooling/raster.mjs';
export interface TransientView {narrow?:boolean;rtl?:boolean;scale?:number;anchorBottom?:boolean;}
interface RetainedOriginalFrame {
 file:string;
 capture:Awaited<ReturnType<typeof captureSettledElement>>;
}
/** Shared page context only. Each runtime retains its own component paint. */
export async function transientView(page:Page,config:TransientView){
 await page.setViewportSize({width:config.narrow?320:960,height:400});
 await page.evaluate(config=>{
  document.documentElement.style.colorScheme=new URLSearchParams(location.search).get('theme')==='dark'?'dark':'light';document.documentElement.dir=config.rtl?'rtl':'ltr';document.documentElement.style.direction=document.documentElement.dir;document.documentElement.style.setProperty('--direction',document.documentElement.dir);document.documentElement.style.height='400px';document.documentElement.style.setProperty('--ha-font-size-scale',String(config.scale??1));
  const fixture=document.getElementById('fixture')!;fixture.style.width='min(296px,100%)';fixture.style.marginTop=config.anchorBottom?'260px':'0px';
  const before=document.getElementById('before')!;before.style.cssText='position:fixed;right:4px;bottom:4px;box-sizing:border-box;height:40px;padding:0 12px;border:1px solid var(--divider-color);border-radius:4px;background:var(--card-background-color);color:var(--primary-text-color);font:inherit;appearance:none';
 },config);
 await page.mouse.move(0,0);
 await page.evaluate(()=>{let active:Element|null=document.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;if(active instanceof HTMLElement)active.blur();});
 await page.evaluate(()=>Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]));await page.evaluate(()=>document.fonts.ready);
}
/** Capture live original references and one installed frame.
 * Original-only probes reproduce rounded-edge cache-history variation. Accept
 * an ENTIRE original frame. Exact is default. The explicit Chromium dark
 * translucent-border policy permits only one RGB quantization level in at most
 *128 pixels, unchanged alpha; original-only repetitions demonstrate that channel
 * variation. Retained originals can supplement live captures when the first
 * live original matches a retained frame exactly. */
export async function transientFrames(original:Page,candidate:Page,output:string,family:string,engine:string,theme:string,state:string,details:unknown,renderOriginal?:()=>Promise<void>,alphaBorderQuantization=false,retainedOriginals:readonly RetainedOriginalFrame[]=[]){
 const count=renderOriginal===undefined?1:3;
 const references:(RetainedOriginalFrame&{url:string})[]=[];
 for(let index=0;index<count;index++){
  if(index>0)await renderOriginal!();
  const file=join(output,family+'-original-'+engine+'-'+theme+'-'+state+(index===0?'':'.reference-'+index)+'.png'),capture=await captureSettledElement(original,'html',file);
  references.push({file,capture,url:'data:image/png;base64,'+(await readFile(file)).toString('base64')});
 }
 for(const {file,capture} of retainedOriginals){
  const bytes=Buffer.from(await readFile(file,'utf8'),'base64');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),capture.sha256,'Retained original frame changed: '+file);
  references.push({file,capture,url:'data:image/png;base64,'+bytes.toString('base64')});
 }
 const file=join(output,family+'-installed-'+engine+'-'+theme+'-'+state+'.png'),candidateImage=await captureSettledElement(candidate,'html',file),candidateURL='data:image/png;base64,'+(await readFile(file)).toString('base64');
 const comparisons=await candidate.evaluate(async({references,candidateURL,count})=>{
  const compare:typeof rasterAgreement=(await import(new URL('./comparison-raster.mjs',location.href).href)).rasterAgreement;
  const decode=async(src:string)=>{const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const context=canvas.getContext('2d',{willReadFrequently:true})!;context.drawImage(image,0,0);const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;return{width:canvas.width,height:canvas.height,pixels:new Uint8Array(rgba.buffer,rgba.byteOffset,rgba.byteLength)};};
  const installed=await decode(candidateURL),originals=await Promise.all(references.map(decode));
  const live=originals[0];
  const anchored=originals.slice(count).some(reference=>reference.width===live.width&&reference.height===live.height&&compare(live,reference).exact);
  const eligible=anchored?originals:originals.slice(0,count);
  return eligible.map((reference,index)=>({index,pixels:compare(reference,installed),originalAgreement:compare(live,reference)}));
 },{references:references.map(reference=>reference.url),candidateURL,count});
 const match=comparisons.find(comparison=>comparison.pixels.exact)??(alphaBorderQuantization?comparisons.slice(0,count).find(({pixels})=>pixels.alphaChanges===0&&pixels.peakChannelDelta<=1&&pixels.changedPixels<=128):undefined);
 const originalVariants=comparisons.map(comparison=>{
  const {file,capture}=references[comparison.index];
  return {file:relative(process.cwd(),file).replaceAll('\\','/'),capture,...comparison};
 });
 const retainedEvidence=retainedOriginals.length===0?{}:{retainedOriginalsAnchored:comparisons.length>count};
 if(match===undefined)await writeFile(join(output,family+'-'+engine+'-'+theme+'-'+state+'.failure.json'),JSON.stringify({details,originalVariants,...retainedEvidence,pixels:comparisons[0].pixels},null,2)+'\n');
 assert.ok(match,engine+'/'+theme+'/'+state+' must match a complete original frame under the declared exact/alpha-border precision policy');
 return{originalImage:references[match.index].capture,candidateImage,pixels:match.pixels,matchedOriginal:match.index,precision:match.pixels.exact?'exact':'chromium-dark-alpha-border: maximum1 RGB level in128 whole-frame pixels, alpha unchanged',originalVariants,...retainedEvidence};
}
/** Each state gets its own document/context; original-only probes demonstrate
 * cache-history differences in Chromium rounded-border/outline rasterization.
 * Do not turn those differences into a product pixel allowance. */
export async function isolatedTransientState<T>(reference:Page,candidate:Page,exercise:(original:Page,installed:Page)=>Promise<T>,browser?:Browser):Promise<T>{
 const originals=browser??reference.context().browser()!,installed=browser??candidate.context().browser()!,pages:Page[]=[],errors:string[]=[],external:string[]=[];
 try{
  for(const [browser,url]of [[originals,reference.url()],[installed,candidate.url()]] as const){
   const page=await browser.newPage({viewport:{width:960,height:400},reducedMotion:'reduce'});pages.push(page);page.on('pageerror',error=>errors.push(error.message));const origin=new URL(url).origin;
   await page.route('**/*',async route=>{if(route.request().url().startsWith(origin+'/'))await route.continue();else{external.push(route.request().url());await route.abort();}});const initial=new URL(url);initial.searchParams.set('open','0');await page.goto(initial.href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  }
  const result=await exercise(pages[0],pages[1]);assert.deepEqual({errors,external},{errors:[],external:[]});return result;
 }finally{for(const page of pages)await page.close();}
}
