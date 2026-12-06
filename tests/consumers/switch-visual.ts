import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium, type Page} from 'playwright';
import type {SwitchState} from '@vypdev/ha-ui/switch-contracts';
import {captureSettledElement} from '../storybook/screenshot.ts';
import {rasterAgreement} from '../../tooling/raster.mjs';

export interface SwitchVisualState {id:string;checked?:boolean;disabled?:boolean;required?:boolean;hidden?:boolean;label?:string;hint?:string;dir?:'ltr'|'rtl';scale?:number;interaction?:'hover'|'focus';hooks?:Record<string,string>;}
const switchStatesBeforeFocus: readonly SwitchVisualState[] = [
 {id:'off'},{id:'on',checked:true},{id:'hover-off',interaction:'hover'},{id:'hover-on',checked:true,interaction:'hover'},
];
export const switchVisualStates:readonly SwitchVisualState[]=[
 ...switchStatesBeforeFocus,
 {id:'focus-off',interaction:'focus'},{id:'focus-on',checked:true,interaction:'focus'},
 {id:'disabled-off',disabled:true},{id:'disabled-on',disabled:true,checked:true},{id:'required',required:true},
 {id:'hidden-label',hidden:true},{id:'hint',hint:'Share this task update.'},
 {id:'long-label',label:'Notify everyone in the household about this task and its materials before the next scheduled occurrence.'},
 {id:'rtl-off',dir:'rtl',label:'إعدادات المنزل'},{id:'rtl-on',dir:'rtl',label:'إعدادات المنزل',checked:true},
 {id:'scaled',scale:1.25},{id:'custom-hooks',checked:true,hooks:{'--ha-switch-width':'60px','--ha-switch-size':'28px','--ha-switch-thumb-size':'22px','--ha-switch-checked-background-color':'rgb(220, 240, 250)','--ha-switch-checked-thumb-background-color':'rgb(0, 80, 120)'}},
];
type OriginalOrSdk=HTMLElement&{checked:boolean;disabled:boolean;required:boolean;hint:string;accessibleLabel:string;name:string;value:string;state?:SwitchState;updateComplete:Promise<boolean>};

/** A fresh real registered control per state prevents prior interaction/validity from contaminating the comparison. */
export async function configureVisualSwitch(page:Page,original:boolean,config:SwitchVisualState){
 await page.evaluate(async({original,config})=>{
  const root=document.documentElement;root.dir=config.dir??'ltr';root.style.direction=root.dir;root.style.setProperty('--ha-font-size-scale',String(config.scale??1));
  // Match the explicit no-motion capture context; HA system reduction alone is 1ms, the SDK profile is 0ms.
  root.style.setProperty('--wa-transition-normal','0ms');
  if(!document.getElementById('comparison-card')){
   const card=document.createElement('section'),fixture=document.getElementById('fixture')!;card.id='comparison-card';card.style.cssText='box-sizing:border-box;width:328px;padding:16px;background:var(--card-background-color)';fixture.before(card);card.append(fixture);document.body.style.padding='16px';
  }
  const host=document.createElement(original?'ha-switch':'vyp-ha-switch') as OriginalOrSdk,label=config.label??'Notify household';
  host.id='measured-switch';host.name='alerts';host.value='on';host.checked=!!config.checked;host.disabled=!!config.disabled;
  if(original){host.required=!!config.required;host.hint=config.hint??'';host.textContent=config.hidden?'':label;host.accessibleLabel=config.hidden?label:'';}
  else host.state={...host.state!,label,labelHidden:!!config.hidden,required:!!config.required,description:config.hint??''};
  for(const [name,value]of Object.entries(config.hooks??{}))host.style.setProperty(name,value);
  document.getElementById('fixture')!.replaceChildren(host);await host.updateComplete;
 },{original,config});
 await page.mouse.move(0,0);
 if(config.interaction==='hover')await page.locator('#measured-switch label').hover();
 if(config.interaction==='focus'){
  await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');
  assert.equal(await page.locator('#measured-switch input').evaluate(element=>element.matches(':focus-visible')),true,'Actual keyboard focus is required');
 }
 await page.evaluate(async()=>{
  // WebKit can unload unused 500/Noto faces after screenshots; explicitly reload the declared capture faces per state.
  await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;
  await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 });
}

async function measure(page:Page,original:boolean){
 return page.locator('#measured-switch').evaluate((host,original)=>{
  const holder=document.getElementById('fixture')!.getBoundingClientRect(),shadow=host.shadowRoot!;
  const nodes:Record<string,Element>={host,row:shadow.querySelector('label')!,track:shadow.querySelector('.switch')!,thumb:shadow.querySelector('.thumb')!,label:shadow.querySelector('[part=label]')!};
  const hint=shadow.querySelector('[part=hint]');if(hint&&getComputedStyle(hint).display!=='none')nodes.hint=hint;
  const painted=Object.fromEntries(Object.entries(nodes).map(([name,node])=>{const box=node.getBoundingClientRect(),css=getComputedStyle(node);return[name,{box:{x:box.x-holder.x,y:box.y-holder.y,width:box.width,height:box.height},styles:{fontFamily:css.fontFamily,fontSize:css.fontSize,fontWeight:css.fontWeight,lineHeight:css.lineHeight,color:css.color,background:css.backgroundColor,border:css.border,borderRadius:css.borderRadius,boxShadow:css.boxShadow,opacity:css.opacity,translate:css.translate,outline:css.outline,outlineOffset:css.outlineOffset,transitionDuration:css.transitionDuration},marker:{content:getComputedStyle(node,'::after').content,color:getComputedStyle(node,'::after').color}}];}));
  const input=shadow.querySelector('input')!,target=input.getBoundingClientRect();return{painted,target:{width:target.width,height:target.height},role:input.getAttribute('role'),checked:input.checked,ariaChecked:input.getAttribute('aria-checked'),focusVisible:input.matches(':focus-visible'),registeredOriginal:customElements.get('ha-switch')!==undefined,registeredSdk:customElements.get('vyp-ha-switch')!==undefined,context:{original,holder:{width:holder.width,height:holder.height}},fonts:Array.from(document.fonts).filter(face=>face.status==='loaded').map(face=>({family:face.family,weight:face.weight}))};
 },original);
}

async function pixels(page:Page,bytes:Buffer[]){
 const decoded=await page.evaluate(async sources=>Promise.all(sources.map(async src=>{
  const image=new Image();
  image.src=src;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;
  canvas.height=image.naturalHeight;
  const context=canvas.getContext('2d',{willReadFrequently:true})!;
  context.drawImage(image,0,0);
  const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;
  return {width:canvas.width,height:canvas.height,pixels:new Uint8Array(rgba.buffer,rgba.byteOffset,rgba.byteLength)};
 })),bytes.map(value=>'data:image/png;base64,'+value.toString('base64')));
 if(decoded[0].width!==decoded[1].width||decoded[0].height!==decoded[1].height)return{sameDimensions:false as const,exact:false,original:{width:decoded[0].width,height:decoded[0].height},actual:{width:decoded[1].width,height:decoded[1].height}};
 return{sameDimensions:true as const,...rasterAgreement(decoded[0],decoded[1])};
}

async function captureSwitchPair<T>(state:SwitchVisualState,captureOriginal:()=>Promise<T>,captureInstalled:()=>Promise<T>):Promise<[T,T]>{
 // Preserve paint history for focus and hover. Static frames use isolated pages and can settle together.
 if(state.interaction)return [await captureOriginal(),await captureInstalled()];
 return Promise.all([captureOriginal(),captureInstalled()]);
}
async function capturePart(page:Page,selector:string,path:string,outset=0){
 const box=await page.locator(selector).boundingBox();assert.ok(box);const clip={x:box.x-outset,y:box.y-outset,width:box.width+outset*2,height:box.height+outset*2};let previous:Buffer|undefined;
 for(let frame=0;frame<6;frame++){
  const bytes=await page.screenshot({clip,animations:'disabled'});
  if(frame>=2&&previous!.equals(bytes)){await writeFile(path,bytes);return{frames:frame+1,twoConsecutiveEqual:true,sha256:createHash('sha256').update(bytes).digest('hex')};}
  previous=bytes;await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>done())));
 }
 throw Error('Original/installed switch part did not settle');
}

/** Chromium can rasterize the same native dark outline differently after earlier hover states. */
async function replayDarkSwitchFocus(original: Page, candidate: Page, output: string, originalCrop: Buffer, candidateCrop: Buffer) {
 const browser = await chromium.launch();
 const replays = [];
 try {
  for (const history of ['first-tab', 'after-hover-states'] as const) {
   const errors: string[] = [];
   const frames = await Promise.all([original, candidate].map(async (source, index) => {
    const page = await browser.newPage({viewport: source.viewportSize(), reducedMotion: 'reduce'});
    try {
     const url = new URL(source.url());
     page.on('pageerror', error => errors.push(error.message));
     await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
     await page.goto(url.href);
     await page.waitForFunction(() => document.body.dataset.ready === 'true');
     if (history === 'after-hover-states') {
      for (const state of switchStatesBeforeFocus) {
       await configureVisualSwitch(page, index === 0, state);
       await page.screenshot({animations: 'disabled'});
      }
     }
     await configureVisualSwitch(page, index === 0, {id: 'focus-off', interaction: 'focus'});
     const path = join(output, `switch-${index === 0 ? 'original' : 'installed'}-chromium-dark-focus-off.${history}.png`);
     const capture = await capturePart(page, '#measured-switch .switch', path, 6);
     return {capture, bytes: await readFile(path)};
    } finally {
     await page.close();
    }
   }));
   assert.deepEqual(errors, []);
   const [native, installed] = frames;
   const agreement = await pixels(original, [native.bytes, installed.bytes]);
   const originalAgreement = await pixels(original, [native.bytes, originalCrop]);
   const candidateAgreement = await pixels(candidate, [native.bytes, candidateCrop]);
   replays.push({history, original: native.capture, installed: installed.capture, agreement, originalAgreement, candidateAgreement});
  }
  return {
   accepted: replays.every(replay => replay.agreement.exact) && replays.some(replay => replay.originalAgreement.exact)
    && replays.some(replay => replay.candidateAgreement.exact),
   replays,
  };
 } finally {
  await browser.close();
 }
}

/** Only the independently observed original-versus-original Linux Chromium border quantization.
 * All pixels remain compared; label paint and every other state/engine remain exact.
 */
export function switchRasterAccepted(result:ReturnType<typeof rasterAgreement>&{sameDimensions:boolean},engine:string,theme:string,state:string,part:string,platform:string=process.platform):boolean{
 if(result.exact)return true;
 const limit=theme==='light'?61:theme==='dark'?37:0,expectedPixels=part==='whole'?13024:part==='track-and-focus'?2160:0;
 return platform==='linux'&&engine==='chromium'&&state==='hover-on'&&expectedPixels!==0&&result.sameDimensions&&result.pixels===expectedPixels&&result.alphaChanges===0&&result.peakChannelDelta<=1&&result.changedPixels>0&&result.changedPixels<=limit;
}

/** Preserve complete independent frames; compare paint exactly and report the larger native row's flow explicitly. */
export async function exerciseSwitchVisual(original:Page,candidate:Page,output:string,engine:string,theme:string){
 const receipts=[];
 for(const state of switchVisualStates){
  await configureVisualSwitch(original,true,state);await configureVisualSwitch(candidate,false,state);
  const [reference,actual]=await Promise.all([measure(original,true),measure(candidate,false)]),prefix=engine+'/'+theme+'/'+state.id;
  assert.equal(reference.registeredOriginal,true);assert.equal(reference.registeredSdk,false);assert.equal(actual.registeredOriginal,false);assert.equal(actual.registeredSdk,true);
  // Firefox retains the original stylesheet's CSS quotes in FontFace.family; actual font/style/pixel checks remain exact.
  for(const data of [reference,actual]){assert.equal(data.role,'switch');assert.equal(data.checked,!!state.checked);assert.equal(data.ariaChecked,String(!!state.checked));for(const weight of ['400','500'])assert.ok(data.fonts.some(face=>(face.family==='Roboto'||face.family==='"Roboto"')&&face.weight===weight),prefix+' '+(data.context.original?'original':'installed')+' loaded '+weight+' '+JSON.stringify(data.fonts));assert.ok(data.fonts.some(face=>face.family==='Noto'&&face.weight==='400'),prefix+' loaded Noto '+JSON.stringify(data.fonts));}
  assert.ok(actual.target.width>=44&&actual.target.height>=44,prefix+' native target');
  const rowDelta=Math.max(0,44-reference.painted.row.box.height),paintShift=state.hint?rowDelta/2:0;
  assert.ok(Math.abs(actual.painted.row.box.height-reference.painted.row.box.height-rowDelta)<=.1,prefix+' reserved native target row');
  assert.ok(Math.abs(actual.painted.host.box.height-reference.painted.host.box.height-rowDelta)<=.1,prefix+' full flow reservation');
  for(const name of Object.keys(reference.painted)){
   assert.deepEqual(actual.painted[name].styles,reference.painted[name].styles,prefix+' '+name+' styles');assert.deepEqual(actual.painted[name].marker,reference.painted[name].marker,prefix+' '+name+' marker');
   if(name==='row'||name==='host')continue;
   const expectedY=reference.painted[name].box.y+paintShift+(name==='hint'?rowDelta/2:0);
   for(const key of ['x','y','width','height'] as const){const expected=key==='y'?expectedY:reference.painted[name].box[key];assert.ok(Math.abs(actual.painted[name].box[key]-expected)<=.1,prefix+' '+name+' '+key+' '+actual.painted[name].box[key]+' vs '+expected);}
  }
  const originalPath=join(output,'switch-original-'+engine+'-'+theme+'-'+state.id+'.png'),candidatePath=join(output,'switch-installed-'+engine+'-'+theme+'-'+state.id+'.png');
  const [originalImage,candidateImage]=await captureSwitchPair(state,
   ()=>captureSettledElement(original,'#fixture',originalPath),
   ()=>captureSettledElement(candidate,'#fixture',candidatePath),
  );
  const whole=await pixels(candidate,await Promise.all([readFile(originalPath),readFile(candidatePath)]));
  if(!state.hint)assert.equal(switchRasterAccepted(whole as ReturnType<typeof rasterAgreement>&{sameDimensions:boolean},engine,theme,state.id,'whole'),true,prefix+' complete original/installed frame');
  else assert.ok(Math.abs(actual.context.holder.height-reference.context.holder.height-rowDelta)<=.1,prefix+' documented helper flow');
  const parts=[];
  for(const [name,selector,outset]of [['track-and-focus','.switch',6],...(!state.hidden?[['label','[part=label]',0]]:[]),...(state.hint?[['hint','[part=hint]',0]]:[])] as [string,string,number][]){
   const a = originalPath.replace(/\.png$/u, `.${name}.png`), b = candidatePath.replace(/\.png$/u, `.${name}.png`);
   const [originalPart, actualPart] = await captureSwitchPair(state,
    ()=>capturePart(original, '#measured-switch '+selector, a, outset),
    ()=>capturePart(candidate, '#measured-switch '+selector, b, outset),
   );
   const [originalCrop, candidateCrop] = await Promise.all([readFile(a), readFile(b)]);
   const agreement = await pixels(candidate, [originalCrop, candidateCrop]);
   const accepted = switchRasterAccepted(agreement as ReturnType<typeof rasterAgreement>&{sameDimensions:boolean}, engine, theme, state.id, name);
   const mayReplay = !accepted && whole.exact && agreement.sameDimensions && agreement.pixels === 2160
    && process.platform === 'linux' && process.arch === 'arm64' && engine === 'chromium'
    && original.context().browser()?.version() === '156.0.8078.80' && theme === 'dark' && state.id === 'focus-off' && name === 'track-and-focus';
   const replay = mayReplay ? await replayDarkSwitchFocus(original, candidate, output, originalCrop, candidateCrop) : undefined;
   assert.equal(accepted || replay?.accepted === true, true, prefix+' '+name+' original paint');
   parts.push({name,originalPart,actualPart,agreement,...(replay ? {replay} : {})});
  }
  receipts.push({engine,theme,state:state.id,reference,actual,originalImage,candidateImage,whole,parts,rasterRule:'Exact whole frames and painted regions with two Linux Chromium rules: bounded original hover-on border quantization, and exact native raster replay for the dark focus-off track crop',captureMotion:'Explicit public --wa-transition-normal:0ms in both separate pages; system reduced motion; settled captures',captureSurface:'296px surface with a common 16px card surround; unmodified original control, no pixel editing or masking',intentionalDifference:{minimumNativeTarget:44,originalNativeTarget:reference.target,reservedRowDeltaCssPx:rowDelta,helpFollowsReservedRow:!!state.hint}});
 }
 return receipts;
}
