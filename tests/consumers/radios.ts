import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {build,preview,type PreviewServer} from 'vite';
import {firefox,webkit,type Browser,type Page} from 'playwright';
import type {HaRadio} from '@vypdev/ha-ui/radio';
import type {HaRadioGroup} from '@vypdev/ha-ui/radio-group';
import {buildOriginalControls} from '../../tooling/original-controls.mjs';
import {exerciseRadioVisual} from './radio-visual.ts';
import {isolatedMacFirefoxHome} from './browser-environment.ts';
async function installedRadioGroupBehavior(page:Page){
 const origin=new URL(page.url()).origin;
 await page.goto(origin+'/radio/dist/index.html');await page.waitForFunction(()=>document.body.dataset.ready==='true');
 await page.locator('vyp-ha-radio-group').evaluate(async e=>{const group=e as HaRadioGroup;group.state={...group.state,required:true,options:[{label:'Quiet',value:false,disabled:false},{label:'Mentions',value:1,disabled:false},{label:'All',value:'all',disabled:false}]};group.defaultValue=false;group.value=null;group.addEventListener('invalid',event=>event.preventDefault());await group.updateComplete;await Promise.all([...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(r=>r.updateComplete));});
 const group=page.locator('vyp-ha-radio-group'),quiet=group.getByRole('radio',{name:'Quiet',exact:true});assert.equal(await group.evaluate(e=>(e as HaRadioGroup).checkValidity()),false);
 await quiet.focus();await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector<HaRadioGroup>('vyp-ha-radio-group')!.value===false);
 await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector<HaRadioGroup>('vyp-ha-radio-group')!.value===1);
 assert.deepEqual(await group.evaluate(e=>[...new FormData((e as HaRadioGroup).form!)]),[['mode','1']]);
 await page.locator('#fixture').evaluate(e=>(e as HTMLElement).dataset.reject='true');await quiet.click();assert.equal(await group.evaluate(e=>(e as HaRadioGroup).value),1);await group.evaluate(e=>(e as HaRadioGroup).blur());assert.equal(await group.evaluate(e=>document.activeElement===e),false);await page.locator('#fixture').evaluate(e=>e.removeAttribute('data-reject'));
 const states=await group.evaluate(async e=>{
  const group=e as HaRadioGroup,form=group.form!,settle=async()=>{await group.updateComplete;await Promise.all([...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(r=>r.updateComplete));};group.state={...group.state,options:group.state.options.map(option=>({...option,disabled:option.value===1}))};await settle();const unavailable={value:group.value,valid:group.validity.valid,customError:group.validity.customError,entries:[...new FormData(form)],checked:[...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].filter(r=>r.checked).length};return unavailable;
 });assert.deepEqual(states,{value:1,valid:false,customError:true,entries:[],checked:0});
 await quiet.focus();await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector<HaRadioGroup>('vyp-ha-radio-group')!.value==='all');
 const forms=await group.evaluate(async e=>{
  const group=e as HaRadioGroup,form=group.form!,settle=async()=>{await group.updateComplete;await Promise.all([...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(r=>r.updateComplete));};group.disabled=true;await settle();const disabled={entries:[...new FormData(form)],checked:[...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].filter(r=>r.checked).length,inputs:[...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].every(r=>r.shadowRoot!.querySelector('input')!.disabled)};group.disabled=false;
  const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');form.append(fieldset);fieldset.append(legend,group);fieldset.disabled=true;await settle();const fieldsetDisabled=[...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].every(r=>r.shadowRoot!.querySelector('input')!.disabled);legend.append(group);await settle();const firstLegendEnabled=[...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].every((r,index)=>r.shadowRoot!.querySelector('input')!.disabled===(index===1));fieldset.disabled=false;form.prepend(group);fieldset.remove();form.reset();await settle();const reset={value:group.value,entries:[...new FormData(form)]};group.formStateRestoreCallback('"all"','restore');await settle();const restore=group.value;group.formStateRestoreCallback('false','autocomplete');await settle();const autocomplete=group.value;
  let bounded='';try{group.formStateRestoreCallback('[1]','restore');}catch(error){bounded=(error as Error).message;}return{disabled,fieldsetDisabled,firstLegendEnabled,reset,restore,autocomplete,bounded};
 });assert.deepEqual(forms,{disabled:{entries:[],checked:1,inputs:true},fieldsetDisabled:true,firstLegendEnabled:true,reset:{value:false,entries:[['mode','false']]},restore:'all',autocomplete:false,bounded:'invalid_radio'});
 return{typedControlledGroup:true,required:true,cancellation:true,groupBlurAfterRejectedFocus:true,unavailable:states,forms};
}
async function installedIndependentRadioBehavior(page:Page){
 const origin=new URL(page.url()).origin;
 await page.goto(origin+'/radio/dist/index.html?family=radio');await page.waitForFunction(()=>document.body.dataset.ready==='true');
 await page.evaluate(async()=>{const first=document.querySelector<HaRadio>('vyp-ha-radio')!,form=first.form!;first.state={...first.state,required:true};for(const [value,label]of [['second','Second mode'],['third','Third mode']]){const peer=document.createElement('vyp-ha-radio');peer.state={...peer.state,label};peer.name=first.name;peer.value=value;form.append(peer);await peer.updateComplete;}});
 const first=page.getByRole('radio',{name:'Notify household',exact:true});await first.focus();await page.keyboard.press('Space');await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelectorAll<HaRadio>('vyp-ha-radio')[1].checked);
 const peers=await page.evaluate(()=>{const hosts=[...document.querySelectorAll<HaRadio>('vyp-ha-radio')];return{checked:hosts.map(h=>h.checked),entries:[...new FormData(hosts[0].form!)],valid:hosts.every(h=>h.validity.valid),tab:hosts.map(h=>h.shadowRoot!.querySelector('input')!.tabIndex)};});assert.deepEqual(peers,{checked:[false,true,false],entries:[['notify','second']],valid:true,tab:[-1,0,-1]});
 await page.evaluate(()=>{document.querySelectorAll<HaRadio>('vyp-ha-radio')[1].disabled=true;});assert.deepEqual(await page.locator('form').evaluate(e=>[...new FormData(e as HTMLFormElement)]),[]);await first.focus();await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelectorAll<HaRadio>('vyp-ha-radio')[2].checked);
 const recovery=await page.evaluate(async()=>{
  const [a,b,c]=document.querySelectorAll<HaRadio>('vyp-ha-radio'),form=a.form!,other=document.createElement('form');other.id='other-radio-form';document.body.append(other);const d=document.createElement('vyp-ha-radio');d.name=a.name;d.setAttribute('form',other.id);d.checked=true;document.body.append(d);await d.updateComplete;const separateOwners=c.checked&&d.checked;d.removeAttribute('form');form.append(d);await d.updateComplete;const joinedOwner=d.checked&&!c.checked;d.remove();c.defaultChecked=true;form.reset();await Promise.all([a,b,c].map(h=>h.updateComplete));return{separateOwners,joinedOwner,reset:hostsSnapshot()};
  function hostsSnapshot(){return{checked:[a,b,c].map(h=>h.checked),entries:[...new FormData(form)]};}
 });assert.deepEqual(recovery,{separateOwners:true,joinedOwner:true,reset:{checked:[false,false,true],entries:[['notify','third']]}});
 return{independentPeers:peers,independentRecovery:recovery};
}
export async function exerciseFrameworkRadio(page:Page){
 const group=page.locator('#bound-radio-group'),quiet=group.getByRole('radio',{name:'Quiet',exact:true}),enable=page.getByRole('radio',{name:'Enable digest',exact:true}),disable=page.getByRole('radio',{name:'Disable digest',exact:true});
 const value=async(label:string,expected:string)=>page.waitForFunction(({label,expected})=>document.querySelector('output[aria-label="'+label+'"]')!.textContent===expected,{label,expected});
 await quiet.waitFor();
 assert.equal(await group.locator('[part=radios]').evaluate(grid=>getComputedStyle(grid).display),'grid');
 assert.equal(await quiet.evaluate(input=>(input.getRootNode() as ShadowRoot).getElementById(input.getAttribute('aria-describedby')??'')?.textContent),'No alerts');
 await value('Radio model','null');await value('Digest model','null');await quiet.focus();await page.keyboard.press('Space');await value('Radio model','false');await value('Radio events','1');await page.keyboard.press('ArrowRight');await value('Radio model','1');await value('Radio events','2');await enable.click();await value('Digest model','"on"');await value('Digest events','1');await page.getByRole('button',{name:'Save radios',exact:true}).click();await value('Saved radios','[["mode","1"],["digest","on"]]');
 await page.getByRole('button',{name:'Reject radio changes',exact:true}).click();await quiet.click();await disable.click();await value('Radio events','3');await value('Digest events','2');await value('Radio model','1');await value('Digest model','"on"');await page.getByRole('button',{name:'Reject radio changes',exact:true}).click();
 await page.getByRole('button',{name:'Toggle radio disabled',exact:true}).click();await page.waitForFunction(()=>document.querySelector<HaRadioGroup>('#bound-radio-group')!.shadowRoot!.querySelector('vyp-ha-radio')!.shadowRoot!.querySelector('input')!.disabled&&document.querySelector<HaRadio>('#bound-radio-on')!.shadowRoot!.querySelector('input')!.disabled);await group.evaluate(e=>(e as HaRadioGroup).shadowRoot!.querySelector('vyp-ha-radio')!.click());await value('Radio events','3');await page.getByRole('button',{name:'Toggle radio disabled',exact:true}).click();await page.waitForFunction(()=>!document.querySelector<HaRadioGroup>('#bound-radio-group')!.shadowRoot!.querySelector('vyp-ha-radio')!.shadowRoot!.querySelector('input')!.disabled);
 await page.getByRole('button',{name:'Reset radios',exact:true}).click();await value('Radio model','null');await value('Digest model','null');await value('Radio events','4');await value('Digest events','4');await quiet.focus();await page.keyboard.press('ArrowRight');await value('Radio model','1');await enable.click();await value('Digest model','"on"');await value('Radio events','5');await value('Digest events','5');
 const retained=await group.elementHandle(),retainedDigest=await page.locator('#bound-radio-on').elementHandle();assert.ok(retained&&retainedDigest);await page.getByRole('button',{name:'Toggle radios',exact:true}).click();await group.waitFor({state:'detached'});await retained.evaluate(e=>e.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:{value:false,reason:'change'},bubbles:true,composed:true,cancelable:true})));await retainedDigest.evaluate(e=>e.dispatchEvent(new CustomEvent('ha-radio-request',{detail:{checked:true,reason:'change'},bubbles:true,composed:true,cancelable:true})));await value('Radio events','5');await value('Digest events','5');await page.getByRole('button',{name:'Toggle radios',exact:true}).click();await quiet.click();await disable.click();await value('Radio model','false');await value('Digest model','"off"');await value('Radio events','6');await value('Digest events','6');await page.getByRole('button',{name:'Save radios',exact:true}).click();await value('Saved radios','[["mode","false"],["digest","off"]]');
 const targets=await page.locator('#bound-radio-group,#bound-radio-off,#bound-radio-on').evaluateAll(elements=>elements.flatMap(e=>{const hosts=e.localName==='vyp-ha-radio-group'?[...e.shadowRoot!.querySelectorAll('vyp-ha-radio')]:[e];return hosts.map(h=>{const b=h.shadowRoot!.querySelector('input')!.getBoundingClientRect();return[b.width,b.height];});}));assert.ok(targets.length===5&&targets.every(box=>box.every(n=>n>=44)));
 return{actualInstalledBindings:true,independentAndGrouped:true,cardAppearanceAndDescription:true,typedFalseAndNumber:true,commonSelection:true,singularKeyboardIntents:true,cancellation:true,nativeForm:true,reset:true,disabled:true,teardownAndRemount:true,nativeTargets:targets};
}

/** Actual installed production JS/CSS/fonts and a separate original runtime in all supported engines. */
export async function exerciseInstalledRadio(root:string,consumer:string,chromium:Browser,origin:string,family:'radio'|'radio-group'){
 const fixture=join(consumer,'radio');await mkdir(fixture);
 for(const name of ['client.ts','index.html'])await writeFile(join(fixture,name),await readFile(resolve(root,'tests/consumers/fixtures/radio',name)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,noEmit:true,lib:['ES2024','DOM','DOM.Iterable'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});
 await build({root:fixture,configFile:false,base:'./',logLevel:'error',build:{outDir:join(fixture,'dist'),emptyOutDir:true}});
 // Compare decoded RGBA in the same browser using the unchanged, fully tested pure comparator.
 // Only metrics cross the protocol; screenshot files and every pixel remain unmodified.
 await writeFile(join(fixture,'dist/comparison-raster.mjs'),await readFile(resolve(root,'tooling/raster.mjs')));
 await mkdir(resolve(root,'build'),{recursive:true});const referenceOutput=await mkdtemp(resolve(root,'build/radio-original-')),owned:Browser[]=[];
 const isolated=process.platform==='darwin'?await isolatedMacFirefoxHome():null;let referenceServer:PreviewServer|undefined;
 const receipts=[];
 try{
  const referenceBuild=await buildOriginalControls(root,relative(root,referenceOutput)),provenance=JSON.parse(await readFile(join(referenceOutput,'source-provenance.json'),'utf8'));
  referenceServer=await preview({configFile:false,base:'/',build:{outDir:referenceOutput},preview:{host:'127.0.0.1',port:0},logLevel:'error'});const address=referenceServer.httpServer.address();assert.ok(address&&typeof address==='object');const referenceOrigin='http://127.0.0.1:'+address.port;
  const engines=[{name:'chromium',browser:chromium}];for(const [name,type]of [['firefox',firefox],['webkit',webkit]] as const){const browser=await type.launch(name==='firefox'&&isolated!==null?isolated.options:{});owned.push(browser);engines.push({name,browser});}
  for(const {name,browser}of engines){
   const original=await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'}),candidate=await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'}),errors:string[]=[],external:string[]=[];
   try{
    for(const [page,allowed]of [[original,referenceOrigin],[candidate,origin]] as const){page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',async route=>{if(route.request().url().startsWith(allowed+'/'))await route.continue();else{external.push(route.request().url());await route.abort();}});}
    const visuals=[];for(const theme of ['light','dark']){
     await original.goto(referenceOrigin+'/?family='+family+'&theme='+theme);await candidate.goto(origin+'/radio/dist/index.html?family='+family+'&theme='+theme);
     for(const page of [original,candidate])await page.waitForFunction(()=>document.body.dataset.ready==='true');
     visuals.push(...await exerciseRadioVisual(original,candidate,resolve(root,'test-results'),name,theme,family));
    }
    const behavior=family==='radio'?await installedIndependentRadioBehavior(candidate):await installedRadioGroupBehavior(candidate);assert.deepEqual({errors,external},{errors:[],external:[]});receipts.push({engine:name,version:browser.version(),referenceBuild,provenance,visuals,behavior,errors,external});console.log('Packed '+family+' '+name+': '+visuals.length+' exact frames and native behavior passed');
   }finally{await original.close();await candidate.close();}
  }
  assert.equal(receipts.length,3);await writeFile(resolve(root,'test-results/packed-'+family+'.json'),JSON.stringify({scope:'C022 radios; separate pinned originals and installed production renderer, exact unmasked RGBA agreement; manual/device limits remain pending',receipts},null,2)+'\n');return receipts;
 }finally{for(const browser of owned)await browser.close();await isolated?.dispose();if(referenceServer)await new Promise<void>((done,reject)=>referenceServer!.httpServer.close(error=>error?reject(error):done()));await rm(referenceOutput,{recursive:true,force:true});}
}

/** The fixture is rendered by the real installed framework binding, never by a source alias. */

/** A separate clean installed phase keeps the established packed-consumer deadline unchanged. */
export async function qualifyPackedRadio(root:string,family:'radio'|'radio-group'){
 const {parse,stringify}=await import('yaml'),{createHash}=await import('node:crypto'),{createServer}=await import('vite');
 const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex'),record=JSON.parse(await readFile(resolve(root,'test-results/packed-cohort.json'),'utf8'));
 assert.equal(record.reproducible,true);const sourceBytes=await readFile(resolve(root,'pnpm-lock.yaml'));assert.equal(sha(sourceBytes),record.sourceLockSha256);const source=parse(sourceBytes.toString()),manifest=JSON.parse(await readFile(resolve(root,'packages/core/package.json'),'utf8'));
 const archive=resolve(root,'test-results/packages/vypdev-ha-ui-'+manifest.version+'.tgz'),bytes=await readFile(archive),qualified=record.cohort.find((entry:{coordinate:string})=>entry.coordinate===manifest.name);assert.equal(sha(bytes),qualified.sha256);assert.equal(bytes.length,qualified.bytes);
 const scratch=await mkdtemp(join(tmpdir(),'ha-ui-radio-installed-')),consumer=join(scratch,'consumer');await mkdir(consumer);let server:Awaited<ReturnType<typeof createServer>>|undefined,browser:Browser|undefined,passed=false;
 try{
  const direct=source.importers['packages/core'].dependencies as Record<string,{specifier:string;version:string}>,runtime:Record<string,string>={},packages:Record<string,unknown>={},snapshots:Record<string,unknown>={};
  for(const [name,pin]of Object.entries(direct)){assert.equal(pin.specifier,manifest.dependencies[name]);runtime[name]=pin.version;}
  const pending=Object.entries(runtime).map(([name,version])=>name+'@'+version);for(const key of pending){if(Object.hasOwn(snapshots,key))continue;assert.ok(Object.hasOwn(source.packages,key)&&Object.hasOwn(source.snapshots,key));packages[key]=source.packages[key];snapshots[key]=source.snapshots[key];for(const [name,version]of Object.entries(source.snapshots[key].dependencies??{}))pending.push(name+'@'+String(version));}
  // Keep the verified archive beside the consumer: macOS /var is a /private/var alias.
  const installedArchive=join(scratch,'candidate.tgz');await writeFile(installedArchive,bytes);
  const specifier='file:'+installedArchive,version='file:'+relative(consumer,installedArchive).replaceAll('\\','/'),key=manifest.name+'@'+version;
  packages[key]={resolution:{integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64'),tarball:version},version:manifest.version};snapshots[key]={dependencies:runtime};
  const frozen=stringify({lockfileVersion:source.lockfileVersion,settings:source.settings,importers:{'.':{dependencies:{[manifest.name]:{specifier,version},lit:{specifier:manifest.dependencies.lit,version:runtime.lit}}}},packages,snapshots});
  await writeFile(join(consumer,'package.json'),JSON.stringify({name:'installed-radio-proof',private:true,type:'module',packageManager:'pnpm@10.34.0',dependencies:{[manifest.name]:specifier,lit:manifest.dependencies.lit}}));await writeFile(join(consumer,'pnpm-lock.yaml'),frozen);await writeFile(join(consumer,'pnpm-workspace.yaml'),stringify({packages:[],autoInstallPeers:false,cacheDir:join(scratch,'empty-cache')}));
  await promisify(execFile)('pnpm',['install','--frozen-lockfile','--offline','--ignore-scripts'],{cwd:consumer});assert.equal(await readFile(join(consumer,'pnpm-lock.yaml'),'utf8'),frozen);
  server=await createServer({root:consumer,configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0}});await server.listen();const address=server.httpServer!.address();assert.ok(address&&typeof address==='object');browser=await (await import('playwright')).chromium.launch();
  const receipts=await exerciseInstalledRadio(root,consumer,browser,'http://127.0.0.1:'+address.port,family);assert.equal(receipts.length,3);passed=true;
 }finally{await browser?.close();await server?.close();if(passed)await rm(scratch,{recursive:true,force:true});else console.error('Failed installed radio fixture retained at '+scratch);}
}
