import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {build,preview,type PreviewServer} from 'vite';
import {firefox,webkit,type Browser,type Page} from 'playwright';
import type {HaSwitch} from '@vypdev/ha-ui/switch';
import {buildOriginalControls} from '../../tooling/original-controls.mjs';
import {configureVisualSwitch,exerciseSwitchVisual} from './switch-visual.ts';
import {isolatedMacFirefoxHome} from './browser-environment.ts';

async function installedSwitchBehavior(page:Page){
 await configureVisualSwitch(page,false,{id:'behavior'});
 await page.evaluate(()=>{
  const host=document.querySelector<HaSwitch>('#measured-switch')!,form=document.createElement('form');form.id='switch-form';host.before(form);form.append(host);const submit=document.createElement('button');submit.type='submit';submit.textContent='Save switch';form.append(submit);form.addEventListener('submit',event=>{event.preventDefault();form.dataset.saved=JSON.stringify([...new FormData(form)]);});
  const fixture=document.getElementById('fixture')!;fixture.dataset.requests='0';fixture.removeAttribute('data-reject');
 });
 const control=page.locator('#measured-switch input'),host=page.locator('#measured-switch');
 const checked=(value:boolean)=>page.waitForFunction(value=>document.querySelector<HaSwitch>('#measured-switch')!.checked===value,value);
 await control.focus();await page.keyboard.press('ArrowRight');await checked(true);await page.keyboard.press('ArrowLeft');await checked(false);await page.keyboard.press('Space');await checked(true);await page.keyboard.press('Enter');
 assert.equal(await page.locator('#switch-form').getAttribute('data-saved'),null);assert.equal(await page.locator('#fixture').getAttribute('data-requests'),'3');assert.equal(await control.getAttribute('aria-checked'),'true');
 await page.getByRole('button',{name:'Save switch',exact:true}).click();assert.deepEqual(JSON.parse((await page.locator('#switch-form').getAttribute('data-saved'))!),[['alerts','on']]);
 await host.evaluate(async element=>{const host=element as HaSwitch;host.state={...host.state,required:true};host.checked=false;host.form!.addEventListener('invalid',event=>event.preventDefault(),{capture:true});await host.updateComplete;});
 assert.equal(await host.evaluate(element=>(element as HaSwitch).checkValidity()),false);
 await page.locator('#fixture').evaluate(element=>{(element as HTMLElement).dataset.reject='true';});await control.click();await page.waitForFunction(()=>document.getElementById('fixture')!.dataset.requests==='4');await checked(false);assert.equal(await control.isChecked(),false);await page.locator('#fixture').evaluate(element=>element.removeAttribute('data-reject'));
 const native=await host.evaluate(async element=>{
  const host=element as HaSwitch,form=host.form!;host.checked=true;host.disabled=true;await host.updateComplete;const disabled={native:host.shadowRoot!.querySelector('input')!.disabled,entries:[...new FormData(form)]};host.disabled=false;
  const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');form.append(fieldset);fieldset.append(legend,host);fieldset.disabled=true;await host.updateComplete;const fieldsetDisabled=host.shadowRoot!.querySelector('input')!.disabled;legend.append(host);await host.updateComplete;const firstLegendEnabled=!host.shadowRoot!.querySelector('input')!.disabled;fieldset.disabled=false;form.prepend(host);fieldset.remove();
  host.defaultChecked=true;host.checked=false;form.reset();await host.updateComplete;const reset={checked:host.checked,entries:[...new FormData(form)]};host.formStateRestoreCallback('false','restore');await host.updateComplete;const restored=host.checked;host.formStateRestoreCallback('true','autocomplete');await host.updateComplete;return{disabled,fieldsetDisabled,firstLegendEnabled,reset,restored,autocomplete:host.checked};
 });
 assert.deepEqual(native,{disabled:{native:true,entries:[]},fieldsetDisabled:true,firstLegendEnabled:true,reset:{checked:true,entries:[['alerts','on']]},restored:false,autocomplete:true});
 return{nativeSwitchRole:true,spaceAndDirectionalKeys:true,enterDoesNotSubmit:true,controlledCancellation:true,requiredValidation:true,namedForm:true,...native};
}

/** Actual installed production JS/CSS/fonts and a separate original runtime in all supported engines. */
export async function exerciseInstalledSwitch(root:string,consumer:string,chromium:Browser,origin:string){
 const fixture=join(consumer,'switch');await mkdir(fixture);
 for(const name of ['client.ts','index.html'])await writeFile(join(fixture,name),await readFile(resolve(root,'tests/consumers/fixtures/switch',name)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,noEmit:true,lib:['ES2024','DOM','DOM.Iterable'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});
 await build({root:fixture,configFile:false,base:'./',logLevel:'error',build:{outDir:join(fixture,'dist'),emptyOutDir:true}});
 await mkdir(resolve(root,'build'),{recursive:true});const referenceOutput=await mkdtemp(resolve(root,'build/switch-original-')),owned:Browser[]=[];
 const isolated=process.platform==='darwin'?await isolatedMacFirefoxHome():null;let referenceServer:PreviewServer|undefined;
 const receipts=[];
 try{
  const referenceBuild=await buildOriginalControls(root,relative(root,referenceOutput)),provenance=JSON.parse(await readFile(join(referenceOutput,'source-provenance.json'),'utf8'));
  referenceServer=await preview({configFile:false,base:'/',build:{outDir:referenceOutput},preview:{host:'127.0.0.1',port:0},logLevel:'error'});const address=referenceServer.httpServer.address();assert.ok(address&&typeof address==='object');const referenceOrigin='http://127.0.0.1:'+address.port;
  const engines=[{name:'chromium',browser:chromium}];for(const [name,type]of [['firefox',firefox],['webkit',webkit]] as const){const browser=await type.launch(name==='firefox'&&isolated!==null?{env:isolated.env}:{});owned.push(browser);engines.push({name,browser});}
  for(const {name,browser}of engines){
   const original=await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'}),candidate=await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'}),errors:string[]=[],external:string[]=[];
   try{
    for(const [page,allowed]of [[original,referenceOrigin],[candidate,origin]] as const){page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',async route=>{if(route.request().url().startsWith(allowed+'/'))await route.continue();else{external.push(route.request().url());await route.abort();}});}
    const visuals=[];for(const theme of ['light','dark']){
     await original.goto(referenceOrigin+'/?theme='+theme);await candidate.goto(origin+'/switch/dist/index.html?theme='+theme);
     for(const page of [original,candidate])await page.waitForFunction(()=>document.body.dataset.ready==='true');
     visuals.push(...await exerciseSwitchVisual(original,candidate,resolve(root,'test-results'),name,theme));
    }
    const behavior=await installedSwitchBehavior(candidate);assert.deepEqual({errors,external},{errors:[],external:[]});receipts.push({engine:name,version:browser.version(),referenceBuild,provenance,visuals,behavior,errors,external});
   }finally{await original.close();await candidate.close();}
  }
  assert.equal(receipts.length,3);await writeFile(resolve(root,'test-results/packed-switch.json'),JSON.stringify({scope:'C021 binary switch; separate pinned originals and installed production renderer, unmasked exact RGBA agreement; manual/device limits remain pending',receipts},null,2)+'\n');return receipts;
 }finally{for(const browser of owned)await browser.close();await isolated?.dispose();if(referenceServer)await new Promise<void>((done,reject)=>referenceServer!.httpServer.close(error=>error?reject(error):done()));await rm(referenceOutput,{recursive:true,force:true});}
}

/** The fixture is rendered by the real installed framework binding, never by a source alias. */
export async function exerciseFrameworkSwitch(page:Page){
 const host=page.locator('#bound-switch'),control=host.locator('input'),model=(value:boolean)=>page.waitForFunction(value=>document.querySelector('[aria-label="Switch model"]')!.textContent===String(value),value),events=(value:number)=>page.waitForFunction(value=>document.querySelector('[aria-label="Switch events"]')!.textContent===String(value),value);
 await model(false);assert.equal(await control.getAttribute('role'),'switch');await control.click();await model(true);await events(1);await page.getByRole('button',{name:'Save switch',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[aria-label="Saved switch"]')!.textContent==='[["alerts","on"]]');
 await control.focus();await page.keyboard.press('ArrowLeft');await model(false);await events(2);await page.getByRole('button',{name:'Reject switch changes',exact:true}).click();await control.click();await events(3);await model(false);assert.equal(await control.isChecked(),false);await page.getByRole('button',{name:'Reject switch changes',exact:true}).click();
 await page.getByRole('button',{name:'Toggle switch disabled',exact:true}).click();assert.equal(await control.isDisabled(),true);await page.getByRole('button',{name:'Toggle switch disabled',exact:true}).click();await control.focus();await page.keyboard.press('Space');await model(true);await events(4);await page.getByRole('button',{name:'Reset switch',exact:true}).click();await model(false);await events(5);
 const retained=await host.elementHandle();assert.ok(retained);await page.getByRole('button',{name:'Toggle switch',exact:true}).click();await host.waitFor({state:'detached'});await retained.evaluate(element=>element.dispatchEvent(new CustomEvent('ha-switch-request',{detail:{checked:true,reason:'change'},cancelable:true})));await events(5);await model(false);
 await page.getByRole('button',{name:'Toggle switch',exact:true}).click();await control.click();await model(true);await events(6);
 return{actualInstalledBinding:true,originalRequestOnce:true,controlledCancellation:true,nativeKeyboard:true,namedForm:true,disabled:true,reset:true,teardownAndRemount:true};
}

/** A separate clean installed phase keeps the established packed-consumer deadline unchanged. */
export async function qualifyPackedSwitch(root:string){
 const {parse,stringify}=await import('yaml'),{createHash}=await import('node:crypto'),{createServer}=await import('vite');
 const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex'),record=JSON.parse(await readFile(resolve(root,'test-results/packed-cohort.json'),'utf8'));
 assert.equal(record.reproducible,true);const sourceBytes=await readFile(resolve(root,'pnpm-lock.yaml'));assert.equal(sha(sourceBytes),record.sourceLockSha256);const source=parse(sourceBytes.toString()),manifest=JSON.parse(await readFile(resolve(root,'packages/core/package.json'),'utf8'));
 const archive=resolve(root,'test-results/packages/vypdev-ha-ui-'+manifest.version+'.tgz'),bytes=await readFile(archive),qualified=record.cohort.find((entry:{coordinate:string})=>entry.coordinate===manifest.name);assert.equal(sha(bytes),qualified.sha256);assert.equal(bytes.length,qualified.bytes);
 const scratch=await mkdtemp(join(tmpdir(),'ha-ui-switch-installed-')),consumer=join(scratch,'consumer');await mkdir(consumer);let server:Awaited<ReturnType<typeof createServer>>|undefined,browser:Browser|undefined,passed=false;
 try{
  const direct=source.importers['packages/core'].dependencies as Record<string,{specifier:string;version:string}>,runtime:Record<string,string>={},packages:Record<string,unknown>={},snapshots:Record<string,unknown>={};
  for(const [name,pin]of Object.entries(direct)){assert.equal(pin.specifier,manifest.dependencies[name]);runtime[name]=pin.version;}
  const pending=Object.entries(runtime).map(([name,version])=>name+'@'+version);for(const key of pending){if(Object.hasOwn(snapshots,key))continue;assert.ok(Object.hasOwn(source.packages,key)&&Object.hasOwn(source.snapshots,key));packages[key]=source.packages[key];snapshots[key]=source.snapshots[key];for(const [name,version]of Object.entries(source.snapshots[key].dependencies??{}))pending.push(name+'@'+String(version));}
  // Keep the verified archive beside the consumer: macOS /var is a /private/var alias.
  const installedArchive=join(scratch,'candidate.tgz');await writeFile(installedArchive,bytes);
  const specifier='file:'+installedArchive,version='file:'+relative(consumer,installedArchive).replaceAll('\\','/'),key=manifest.name+'@'+version;
  packages[key]={resolution:{integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64'),tarball:version},version:manifest.version};snapshots[key]={dependencies:runtime};
  const frozen=stringify({lockfileVersion:source.lockfileVersion,settings:source.settings,importers:{'.':{dependencies:{[manifest.name]:{specifier,version},lit:{specifier:manifest.dependencies.lit,version:runtime.lit}}}},packages,snapshots});
  await writeFile(join(consumer,'package.json'),JSON.stringify({name:'installed-switch-proof',private:true,type:'module',packageManager:'pnpm@10.34.0',dependencies:{[manifest.name]:specifier,lit:manifest.dependencies.lit}}));await writeFile(join(consumer,'pnpm-lock.yaml'),frozen);await writeFile(join(consumer,'pnpm-workspace.yaml'),stringify({packages:[],autoInstallPeers:false,cacheDir:join(scratch,'empty-cache')}));
  await promisify(execFile)('pnpm',['install','--frozen-lockfile','--offline','--ignore-scripts'],{cwd:consumer});assert.equal(await readFile(join(consumer,'pnpm-lock.yaml'),'utf8'),frozen);
  server=await createServer({root:consumer,configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0}});await server.listen();const address=server.httpServer!.address();assert.ok(address&&typeof address==='object');browser=await (await import('playwright')).chromium.launch();
  const receipts=await exerciseInstalledSwitch(root,consumer,browser,'http://127.0.0.1:'+address.port);assert.equal(receipts.length,3);passed=true;
 }finally{await browser?.close();await server?.close();if(passed)await rm(scratch,{recursive:true,force:true});else console.error('Failed installed switch fixture retained at '+scratch);}
}
