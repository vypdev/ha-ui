import {switchRasterAccepted} from './consumers/switch-visual.ts';
import {afterEach,test,expect} from 'vitest';
import {cp,mkdtemp,mkdir,readFile,writeFile,rm,symlink,access,readdir} from 'node:fs/promises';
import {join,resolve,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {preview} from 'vite';
import {chromium} from 'playwright';
import {verifyOriginalControls,buildOriginalControls,checkOriginalControls} from '../tooling/original-controls.mjs';
const root=process.cwd(),owned=[];
afterEach(async()=>{for(const path of owned.splice(0))await rm(path,{recursive:true,force:true});});
async function fixture(){
 const target=await mkdtemp(join(tmpdir(),'ha-ui-original-control-'));owned.push(target);
 await cp(join(root,'tests/original-controls'),join(target,'tests/original-controls'),{recursive:true,filter:path=>!path.includes('node_modules')&&!path.includes('/.vite')});
 await symlink(join(root,'tests/original-controls/node_modules'),join(target,'tests/original-controls/node_modules'),'dir');
 const noto='stories/assets/NotoSansArabic-Regular.ttf';await mkdir(dirname(join(target,noto)),{recursive:true});await cp(join(root,noto),join(target,noto));
 return target;
}
async function changeManifest(target,update){const path=join(target,'tests/original-controls/manifest.json'),value=JSON.parse(await readFile(path,'utf8'));update(value);await writeFile(path,JSON.stringify(value));}
test('pins the unmodified frontend, dependency lock and complete loaded-font bytes',async()=>{
 const accepted=await verifyOriginalControls(root);expect(accepted.frontend).toBe('20261028.8');expect(accepted.sources).toHaveLength(45);
 expect(accepted.packages).toEqual({'@home-assistant/webawesome':'3.14.0-ha.2','@mdi/js':'7.4.47',lit:'3.3.3','roboto-fontface':'0.10.0',tinykeys:'4.0.1'});
});
test('rejects malformed or incomplete original manifests',async()=>{
 const target=await fixture(),path=join(target,'tests/original-controls/manifest.json');
 for(const raw of ['not json','null',JSON.stringify({format:99})]){await writeFile(path,raw);await expect(verifyOriginalControls(target)).rejects.toThrow('invalid_original_reference_manifest');}
});
test('rejects a changed compiler, original source, lock, dependency or font instead of accepting new originals',async()=>{
 for(const kind of ['compiler','source','lock','patch','package','font']){
  const target=await fixture();
  if(kind==='compiler')await changeManifest(target,x=>x.compiler.typescript='0');
  if(kind==='source')await writeFile(join(target,'tests/original-controls/upstream/components/ha-switch.ts'),'changed source');
  if(kind==='lock')await writeFile(join(target,'tests/original-controls/pnpm-lock.yaml'),'changed lock');
  if(kind==='patch')await writeFile(join(target,'tests/original-controls/patches/tinykeys@4.0.1.patch'),'changed patch');
  if(kind==='package')await changeManifest(target,x=>x.packages.lit='0');
  if(kind==='font')await changeManifest(target,x=>x.fonts[0].sha256='0'.repeat(64));
  await expect(verifyOriginalControls(target)).rejects.toThrow('original_reference_'+kind+'_changed');
 }
});
test('rejects traversal and unrelated source roots before reading them',async()=>{
 const target=await fixture(),manifestPath=join(target,'tests/original-controls/manifest.json'),originalManifest=await readFile(manifestPath);
 // Only manifest fields change in these cases. Restore exact bytes between
 // probes instead of copying the complete reference/font tree seven times.
 for(const path of ['other.ts','upstream/../private.ts','upstream//private.ts','upstream/./private.ts','upstream/\\private.ts']){
  await writeFile(manifestPath,originalManifest);await changeManifest(target,x=>x.sources[0].path=path);await expect(verifyOriginalControls(target)).rejects.toThrow('invalid_original_reference_path');
 }
 await writeFile(manifestPath,originalManifest);await changeManifest(target,x=>x.patches[0].path='other');await expect(verifyOriginalControls(target)).rejects.toThrow('invalid_original_reference_path');
 await writeFile(manifestPath,originalManifest);await changeManifest(target,x=>x.fonts[0].source='other');await expect(verifyOriginalControls(target)).rejects.toThrow('invalid_original_reference_path');
});
test('rejects output outside build and changed originals before creating reference output',async()=>{
 await expect(buildOriginalControls(root,'../outside')).rejects.toThrow('invalid_original_reference_output');
 const target=await fixture();await writeFile(join(target,'tests/original-controls/upstream/components/ha-switch.ts'),'changed');
 await expect(buildOriginalControls(target,'build/reference')).rejects.toThrow('original_reference_source_changed');await expect(access(join(target,'build'))).rejects.toThrow();
});
test('builds and renders the real original with no SDK registration or external requests',{timeout:30000},async()=>{
 await mkdir(join(root,'build'),{recursive:true});const output=await mkdtemp(join(root,'build/original-controls-test-'));owned.push(output);
 const result=await buildOriginalControls(root,relative(root,output));expect(result.frontend).toBe('20261028.8');
 const manifest=JSON.parse(await readFile(join(output,'source-provenance.json'),'utf8'));expect(manifest.sources).toHaveLength(45);
 const before=await readFile(join(root,'tests/original-controls/upstream/components/ha-switch.ts'));
 expect(createHash('sha256').update(before).digest('hex')).toBe(manifest.sources.find(x=>x.path==='upstream/components/ha-switch.ts').sha256);
 expect((await readdir(join(output,'assets'))).some(path=>path.endsWith('.woff2'))).toBe(true);
 expect(await readFile(join(output,'NOTICE'),'utf8')).toContain('Home Assistant contributors');
 expect((await readdir(join(output,'LICENSES'))).sort()).toEqual(['Home-Assistant-Apache-2.0.txt','Lit-BSD-3-Clause.txt','Noto-Sans-Arabic-OFL-1.1.txt','Third-party-notices.txt','WebAwesome-MIT.txt','ha-ui-MIT.txt','mdi-js-Apache-2.0.txt','tinykeys-MIT.txt']);
 const server=await preview({configFile:false,base:'/',build:{outDir:output},preview:{host:'127.0.0.1',port:0},logLevel:'error'}),browser=await chromium.launch();
 try{
  const address=server.httpServer.address(),origin='http://127.0.0.1:'+address.port,page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',async route=>{if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());await route.abort();}else await route.continue();});
  await page.goto(origin);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const original=await page.locator('ha-switch').evaluate(host=>({registered:customElements.get('ha-switch')===host.constructor,sdk:customElements.get('vyp-ha-switch')!==undefined,track:host.shadowRoot.querySelector('.switch').getBoundingClientRect().toJSON(),thumb:host.shadowRoot.querySelector('.thumb').getBoundingClientRect().toJSON(),font:getComputedStyle(host).fontFamily}));
  expect(original.registered).toBe(true);expect(original.sdk).toBe(false);expect(original.track.width).toBe(48);expect(original.track.height).toBe(24);expect(original.thumb.width).toBe(18);expect(original.font).toContain('Roboto');expect(errors).toEqual([]);expect(external).toEqual([]);
  await page.goto(origin+'/?family=icon-button');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const icon=await page.locator('ha-icon-button').evaluate(host=>{const inner=host.shadowRoot.querySelector('ha-button'),native=inner.shadowRoot.querySelector('button');return{original:customElements.get('ha-icon-button')===host.constructor,sdk:customElements.get('vyp-ha-icon-button')!==undefined,nativeLabel:native.getAttribute('aria-label'),target:[native.getBoundingClientRect().width,native.getBoundingClientRect().height],focusOffset:getComputedStyle(native).outlineOffset};});
  expect(icon).toEqual({original:true,sdk:false,nativeLabel:'Add item',target:[48,48],focusOffset:'-4px'});expect(errors).toEqual([]);expect(external).toEqual([]);
  await page.goto(origin+'/?family=radio&checked=1');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const radio=await page.getByRole('radio',{name:'Notify household',exact:true}).evaluate(host=>({original:customElements.get('ha-radio-option')===host.constructor,sdk:customElements.get('vyp-ha-radio')!==undefined,checked:host.checked,circle:[host.shadowRoot.querySelector('.control').getBoundingClientRect().width,host.shadowRoot.querySelector('.control').getBoundingClientRect().height]}));
  expect(radio).toEqual({original:true,sdk:false,checked:true,circle:[20,20]});
  await page.goto(origin+'/?family=radio-group&value=mentions');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  expect(await page.getByRole('radiogroup',{name:'Notification mode',exact:true}).count()).toBe(1);await page.getByRole('radio',{name:'Mentions only',exact:true}).focus();await page.keyboard.press('ArrowRight');
  expect(await page.locator('ha-radio-group').evaluate(host=>host.value)).toBe('all');expect(errors).toEqual([]);expect(external).toEqual([]);
  await page.goto(origin+'/?family=list');await page.waitForFunction(()=>document.body.dataset.ready==='true');const first=page.locator('ha-list-item-button').first();await first.focus();await page.keyboard.press('ArrowDown');expect(await page.locator('ha-list-item-button').last().evaluate(host=>host===document.activeElement)).toBe(true);expect(await page.evaluate(()=>customElements.get('vyp-ha-list')===undefined)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
  await page.goto(origin+'/?family=menu');await page.waitForFunction(()=>document.body.dataset.ready==='true');expect(await page.getByRole('menuitem',{name:'Edit',exact:true}).count()).toBe(1);expect(await page.locator('ha-dropdown-item').evaluateAll(items=>items.map(item=>item.getBoundingClientRect().height))).toEqual([40,40,40,40]);expect(await page.evaluate(()=>customElements.get('vyp-ha-menu')===undefined)).toBe(true);
  await page.goto(origin+'/?family=expansion&expanded=1');await page.waitForFunction(()=>document.body.dataset.ready==='true');expect(await page.getByRole('button',{name:'Advanced preferences Application-owned controls',exact:true}).getAttribute('aria-expanded')).toBe('true');expect(await page.getByRole('region').count()).toBe(1);expect(await page.evaluate(()=>customElements.get('vyp-ha-expansion')===undefined)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
  await page.goto(origin+'/?family=slider');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const slider=page.getByRole('slider',{name:'Brightness',exact:true});
  await slider.press('ArrowRight');expect(await slider.getAttribute('aria-valuenow')).toBe('1');
  expect(await page.evaluate(()=>customElements.get('vyp-ha-slider')===undefined)).toBe(true);
  await page.goto(origin+'/?family=toast');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  expect(await page.locator('ha-toast .toast').evaluate(panel=>panel.matches(':popover-open'))).toBe(true);
  expect(await page.evaluate(()=>customElements.get('vyp-ha-toast')===undefined)).toBe(true);
 }finally{await browser.close();await new Promise((done,reject)=>server.httpServer.close(error=>error?reject(error):done()));}
});

test('limits the observed original-only border quantization to its exact platform, state, region and bound',()=>{
 const observed={sameDimensions:true,pixels:13024,changedPixels:61,peakChannelDelta:1,meanChannelDelta:.002,changedFraction:61/13024,alphaChanges:0,exact:false,accepted:true};
 expect(switchRasterAccepted(observed,'chromium','light','hover-on','whole','linux')).toBe(true);
 expect(switchRasterAccepted({...observed,pixels:2160},'chromium','light','hover-on','track-and-focus','linux')).toBe(true);
 expect(switchRasterAccepted({...observed,changedPixels:37},'chromium','dark','hover-on','whole','linux')).toBe(true);
 expect(switchRasterAccepted({...observed,exact:true},'firefox','light','off','label','darwin')).toBe(true);
 for(const patch of [{sameDimensions:false},{pixels:13025},{changedPixels:62},{changedPixels:0},{peakChannelDelta:2},{alphaChanges:1}])expect(switchRasterAccepted({...observed,...patch},'chromium','light','hover-on','whole','linux')).toBe(false);
 expect(switchRasterAccepted(observed,'chromium','dark','hover-on','whole','linux')).toBe(false);
 expect(switchRasterAccepted(observed,'chromium','unknown','hover-on','whole','linux')).toBe(false);
 expect(switchRasterAccepted(observed,'chromium','light','off','whole','linux')).toBe(false);
 expect(switchRasterAccepted(observed,'firefox','light','hover-on','whole','linux')).toBe(false);
 expect(switchRasterAccepted(observed,'chromium','light','hover-on','whole','darwin')).toBe(false);
 expect(switchRasterAccepted(observed,'chromium','light','hover-on','label','linux')).toBe(false);
 expect(switchRasterAccepted({...observed,pixels:2161},'chromium','light','hover-on','track-and-focus','linux')).toBe(false);
});

test('strict original checking preserves the runtime bytes',{timeout:30000},async()=>{
 const accepted=await checkOriginalControls(root);
 expect(accepted).toMatchObject({strict:true,skipLibCheck:false,originalSourcesUnmodified:true,diagnostics:0,compilerOnlyAnnotation:{runtimeBytesIdentical:true}});
 expect(accepted.compilerOnlyAnnotations).toContainEqual({file:'node_modules/@home-assistant/webawesome/dist/components/slider/slider.d.ts',runtimeBytesIdentical:true});
 expect(accepted.compilerOnlyAnnotations).toHaveLength(3);
 expect(accepted.compilerOnlyAnnotations.every(annotation=>annotation.runtimeBytesIdentical)).toBe(true);
});

test('strict original checking rejects invalid compiler settings and type errors',{timeout:30000},async()=>{
 const target=await fixture();
 const configPath=join(target,'tests/original-controls/tsconfig.json');
 const config=await readFile(configPath,'utf8');
 const invalidConfigs=[
  'not json',
  JSON.stringify({compilerOptions:{strict:true,skipLibCheck:false,notACompilerOption:true}}),
  JSON.stringify({compilerOptions:{strict:false,skipLibCheck:false}}),
  JSON.stringify({compilerOptions:{strict:true,skipLibCheck:true}}),
  JSON.stringify({compilerOptions:{strict:true,skipLibCheck:false,noImplicitAny:false}}),
 ];
 for(const source of invalidConfigs){
  await writeFile(configPath,source);
  await expect(checkOriginalControls(target)).rejects.toThrow('invalid_original_reference_typecheck_config');
 }
 await writeFile(configPath,config);
 await writeFile(join(target,'tests/original-controls/entry.ts'),'const broken: string = 1;');
 await expect(checkOriginalControls(target)).rejects.toThrow('TS2322');
});

test('compiler-only annotations reject changes to the measured original sources',{timeout:30000},async()=>{
 for(const name of ['upstream/common/dom/compare-node-order.ts','upstream/components/ha-expansion-panel.ts']){
  const target=await fixture();
  const file=join(target,'tests/original-controls',name);
  const changed=(await readFile(file,'utf8'))+'\n';
  await writeFile(file,changed);
  await changeManifest(target,manifest=>{
   manifest.sources.find(item=>item.path===name).sha256=createHash('sha256').update(changed).digest('hex');
  });
  await expect(checkOriginalControls(target)).rejects.toThrow('original_reference_annotation_source_changed');
 }
});
