import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm,copyFile} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {parse,stringify} from 'yaml';
import {build,preview,type PreviewServer} from 'vite';
import {chromium,firefox,webkit,type Browser,type Page} from 'playwright';
import type {HaMenu} from '@vypdev/ha-ui/menu';
import type {HaExpansion} from '@vypdev/ha-ui/expansion';
import {buildOriginalControls} from '../../tooling/original-controls.mjs';
import {isolatedMacFirefoxHome} from './browser-environment.ts';
/** Resolve the actual native backend node, including controls across ShadowRoots. */
export async function nativeTransientAX(page:Page,expression:string,expected:{name:string;description?:string;expanded:boolean}){
 const session=await page.context().newCDPSession(page);
 try{
  await session.send('Accessibility.enable');const target=await session.send('Runtime.evaluate',{expression});assert.ok(target.result.objectId);const node=await session.send('DOM.describeNode',{objectId:target.result.objectId}),tree=await session.send('Accessibility.getPartialAXTree',{backendNodeId:node.node.backendNodeId,fetchRelatives:false}),native=tree.nodes.find(item=>item.backendDOMNodeId===node.node.backendNodeId);assert.ok(native);assert.equal(native.role?.value,'button');assert.equal(native.name?.value,expected.name);if(expected.description!==undefined)assert.equal(native.description?.value,expected.description);assert.equal(native.properties?.find(property=>property.name==='expanded')?.value.value,expected.expanded);const controls=native.properties?.find(property=>property.name==='controls')?.value.relatedNodes;assert.equal(controls?.length,1);
  return{actualNativeBackendNode:true,role:native.role?.value,name:native.name?.value,description:native.description?.value,expanded:expected.expanded,actualControls:controls!.length};
 }finally{await session.detach();}
}
export async function exerciseFrameworkTransients(page:Page){
 const read=async(label:string)=>(await page.getByLabel(label,{exact:true}).textContent())!,click=async(label:string)=>page.getByRole('button',{name:label,exact:true}).click(),programmatic=async(label:string)=>page.getByRole('button',{name:label,exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
 const menu=page.locator('#bound-menu');
 await page.waitForFunction(()=>Boolean(document.querySelector<HaMenu>('#bound-menu')?.shadowRoot?.querySelector('[role=menu]'))&&Boolean(document.querySelector<HaExpansion>('#bound-expansion')?.shadowRoot?.querySelector('.summary')));
 const menuNative="document.getElementById('bound-menu').shadowRoot.querySelector('[data-trigger]').shadowRoot.querySelector('button')",expansionNative="document.getElementById('bound-expansion').shadowRoot.querySelector('.summary')";
 const relation=await menu.evaluate(host=>{const surface=host.shadowRoot!.querySelector('[role=menu]')!,native=host.shadowRoot!.querySelector('[data-trigger]')!.shadowRoot!.querySelector('button')!;return{popup:native.getAttribute('aria-haspopup'),actualControls:native.ariaControlsElements?.[0]===surface,expanded:native.ariaExpanded,pressed:native.hasAttribute('aria-pressed')};});assert.deepEqual(relation,{popup:'menu',actualControls:true,expanded:'false',pressed:false});
 await page.getByRole('button',{name:'Application actions',exact:true}).focus();await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>document.querySelector<HaMenu>('#bound-menu')!.state!.open);assert.equal(await read('Menu requests'),'1');assert.equal(await read('Menu accepted'),'1');const menuAX=await nativeTransientAX(page,menuNative,{name:'Application actions',expanded:true});
 await programmatic('Reject menu changes');await page.keyboard.press('End');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('[aria-label="Menu selections"]')!.textContent==='1');assert.equal(await read('Menu selected'),'');assert.equal(await read('Menu open'),'true');assert.equal(await read('Menu requests'),'1');
 await programmatic('Reject menu changes');await page.keyboard.press('Home');await page.keyboard.type('edi');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('[aria-label="Menu open"]')!.textContent==='false');assert.equal(await read('Menu selected'),JSON.stringify({id:'edit',kind:'action'}));assert.equal(await read('Menu selections'),'2');assert.equal(await read('Menu requests'),'2');assert.equal(await read('Menu accepted'),'2');
 await click('Reject menu changes');await click('Application actions');await page.waitForFunction(()=>document.querySelector('[aria-label="Menu requests"]')!.textContent==='3');assert.equal(await read('Menu open'),'false');assert.equal(await read('Menu accepted'),'2');await click('Reject menu changes');await click('Toggle menu disabled');await page.waitForFunction(()=>document.querySelector<HaMenu>('#bound-menu')!.shadowRoot!.querySelector('[data-trigger]')!.shadowRoot!.querySelector('button')!.disabled);assert.equal(await menu.evaluate(host=>host.shadowRoot!.querySelector('[data-trigger]')!.shadowRoot!.querySelector('button')!.disabled),true);await click('Toggle menu disabled');await click('Menu Spanish');await page.getByRole('button',{name:'Acciones de la aplicación',exact:true}).waitFor();assert.equal(await menu.getAttribute('lang'),'es');
 const retainedMenu=await menu.elementHandle();assert.ok(retainedMenu);await click('Toggle menu');await menu.waitFor({state:'detached'});await retainedMenu.evaluate(host=>{host.dispatchEvent(new CustomEvent('ha-menu-request',{detail:{open:true,reason:'trigger'},cancelable:true}));host.dispatchEvent(new CustomEvent('ha-menu-select',{detail:{id:'stale',kind:'action'},cancelable:true}));});assert.equal(await read('Menu requests'),'3');assert.equal(await read('Menu selected'),JSON.stringify({id:'edit',kind:'action'}));await retainedMenu.dispose();await click('Toggle menu');
 await page.getByRole('button',{name:'Acciones de la aplicación',exact:true}).focus();await page.keyboard.press('ArrowDown');await page.getByRole('menuitem',{name:'Detalles',exact:true}).waitFor();await page.keyboard.type('det');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('[aria-label="Menu selected"]')!.textContent===JSON.stringify({id:'details',kind:'navigation'}));assert.equal(new URL(page.url()).hash,'#menu-details');assert.equal(await read('Menu open'),'false');assert.equal(await read('Menu selections'),'3');await page.evaluate(()=>history.replaceState(null,'',location.pathname+location.search));
 await page.getByRole('button',{name:'Acciones de la aplicación',exact:true}).focus();await page.keyboard.press('ArrowDown');await page.getByRole('menuitem',{name:'Editar',exact:true}).waitFor();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelector('[aria-label="Menu open"]')!.textContent==='false');assert.equal(await read('Menu requests'),'7');assert.equal(await read('Menu accepted'),'6');
 const expansion=page.locator('#bound-expansion'),nativeSummary=expansion.locator('.summary');await nativeSummary.focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector<HaExpansion>('#bound-expansion')!.state!.expanded);assert.equal(await read('Expansion requests'),'1');assert.equal(await read('Expansion accepted'),'1');const expansionAX=await nativeTransientAX(page,expansionNative,{name:'Advanced preferences',description:'Application-owned controls',expanded:true});
 const draft=expansion.getByRole('textbox',{name:'Expansion draft',exact:true}),input=await draft.elementHandle();assert.ok(input);await draft.fill('Draft <b>literal</b> 🧹');await click('Expansion secondary action');await page.waitForFunction(()=>document.querySelector('[aria-label="Expansion secondary"]')!.textContent==='1');assert.equal(await read('Expansion secondary'),'1');assert.equal(await read('Expansion requests'),'1');assert.equal(await read('Expansion expanded'),'true');await nativeSummary.focus();await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('[aria-label="Expansion expanded"]')!.textContent==='false');assert.equal(await expansion.locator('.content').evaluate(element=>(element as HTMLElement).inert),true);await nativeSummary.focus();await page.keyboard.press('Enter');await draft.waitFor();assert.equal(await draft.inputValue(),'Draft <b>literal</b> 🧹');assert.equal(await input.evaluate(element=>element===document.querySelector('#bound-expansion input')),true);await input.dispose();
 await nativeSummary.click();await page.waitForFunction(()=>document.querySelector('[aria-label="Expansion expanded"]')!.textContent==='false');await click('Reject expansion changes');await nativeSummary.click();await page.waitForFunction(()=>document.querySelector('[aria-label="Expansion requests"]')!.textContent==='5');assert.equal(await read('Expansion accepted'),'4');assert.equal(await read('Expansion expanded'),'false');await click('Reject expansion changes');await click('Toggle expansion disabled');await page.waitForFunction(()=>document.querySelector<HaExpansion>('#bound-expansion')!.shadowRoot!.querySelector<HTMLButtonElement>('.summary')!.disabled);assert.equal(await nativeSummary.isDisabled(),true);await click('Toggle expansion disabled');await click('Expansion Spanish');await expansion.getByRole('button',{name:'Preferencias avanzadas',exact:true}).waitFor();assert.equal(await expansion.getAttribute('lang'),'es');
 const retainedExpansion=await expansion.elementHandle();assert.ok(retainedExpansion);await click('Toggle expansion');await expansion.waitFor({state:'detached'});await retainedExpansion.evaluate(host=>host.dispatchEvent(new CustomEvent('ha-expansion-request',{detail:{expanded:true},cancelable:true})));assert.equal(await read('Expansion requests'),'5');await retainedExpansion.dispose();await click('Toggle expansion');await expansion.locator('.summary').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('[aria-label="Expansion expanded"]')!.textContent==='true');assert.equal(await read('Expansion requests'),'6');assert.equal(await read('Expansion accepted'),'5');const spanishExpansionAX=await nativeTransientAX(page,expansionNative,{name:'Preferencias avanzadas',description:'Controles de la aplicación',expanded:true});
 return{menu:{actualNativeRelation:relation,actualBackendAX:menuAX,keyboard:true,selectionCancellation:true,openingCancellation:true,nativeDisabled:true,nativeNavigation:true,spanishAndDark:true,teardownAndRemount:true,singularCallbacks:true},expansion:{actualBackendAX:expansionAX,spanishBackendAX:spanishExpansionAX,keyboard:true,controlledAndCanceled:true,nativeDisabled:true,independentSecondary:true,retainedApplicationInput:true,spanishAndDark:true,teardownAndRemount:true,singularCallbacks:true}};
}

export type TransientFamily='menu'|'expansion'|'chip'|'badge'|'settings-row'|'progress'|'slider'|'toast';
type VisualExercise=(original:Page,candidate:Page,output:string,engine:string,theme:string)=>Promise<unknown[]>;
type SupplementalVisualExercise=(original:Page,candidate:Page,output:string,engine:string,theme:string)=>Promise<unknown>;
type BehaviorExercise=(page:Page,engine:string)=>Promise<unknown>;
function previewOrigin(server: PreviewServer) {
 const address = server.httpServer.address();
 assert.ok(address && typeof address === 'object');
 return 'http://127.0.0.1:' + address.port;
}
/** Shared lifecycle only; each family retains its own independent visual/behavior assertions. */
export async function exerciseInstalledTransient(root:string,consumer:string,chromium:Browser,family:TransientFamily,visual:VisualExercise,behavior:BehaviorExercise,supplementalVisual?:SupplementalVisualExercise){
 const fixture=join(consumer,family);await mkdir(fixture);
 const candidateOutput = join(fixture, 'dist');
 const candidateBase = '/' + family + '/dist/';
 for(const name of ['client.ts','index.html'])await writeFile(join(fixture,name),await readFile(resolve(root,'tests/consumers/fixtures',family,name)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,noEmit:true,lib:['ES2024','DOM','DOM.Iterable'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});await build({root:fixture,configFile:false,base:'./',logLevel:'error',build:{outDir:candidateOutput,emptyOutDir:true}});await copyFile(resolve(root,'tooling/raster.mjs'),join(candidateOutput,'comparison-raster.mjs'));
 await mkdir(resolve(root,'build'),{recursive:true});const referenceOutput=await mkdtemp(resolve(root,'build/'+family+'-original-')),owned:Browser[]=[],isolated=process.platform==='darwin'?await isolatedMacFirefoxHome():null,receipts=[];let referenceServer:PreviewServer|undefined,candidateServer:PreviewServer|undefined;
 try{
  const referenceBuild=await buildOriginalControls(root,relative(root,referenceOutput)),provenance=JSON.parse(await readFile(join(referenceOutput,'source-provenance.json'),'utf8'));await writeFile(resolve(root,'test-results',family+'-original-provenance.json'),JSON.stringify(provenance,null,2)+'\n');referenceServer=await preview({configFile:false,base:'/',build:{outDir:referenceOutput},preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  const referenceOrigin = previewOrigin(referenceServer);
  candidateServer = await preview({configFile:false,base:candidateBase,build:{outDir:candidateOutput},preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  const origin = previewOrigin(candidateServer);
  const candidateEntry = origin + candidateBase + 'index.html';
  const response = await fetch(candidateEntry);
  assert.equal(response.status, 200);
  assert.ok(Buffer.from(await response.arrayBuffer()).equals(await readFile(join(candidateOutput, 'index.html'))),
   'Serve the exact built HTML without development scripts');
  const engines = [{name:'chromium',browser:chromium}];
  for(const[name,type]of [['firefox',firefox],['webkit',webkit]] as const){const browser=await type.launch(name==='firefox'&&isolated!==null?isolated.options:{});owned.push(browser);engines.push({name,browser});}
  for(const {name,browser}of engines){const original=await browser.newPage({viewport:{width:960,height:400},reducedMotion:'reduce'}),candidate=await browser.newPage({viewport:{width:960,height:400},reducedMotion:'reduce'}),errors:string[]=[],external:string[]=[];
   try{for(const[page,allowed]of [[original,referenceOrigin],[candidate,origin]] as const){page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',async route=>{if(route.request().url().startsWith(allowed+'/'))await route.continue();else{external.push(route.request().url());await route.abort();}});}
    const visuals=[],supplementalVisuals=[],output=resolve(root,'test-results');
    for(const theme of ['light','dark']){
     await original.goto(referenceOrigin+'/?family='+family+'&theme='+theme);await candidate.goto(candidateEntry+'?theme='+theme);
     for(const page of [original,candidate])await page.waitForFunction(()=>document.body.dataset.ready==='true');
     visuals.push(...await visual(original,candidate,output,name,theme));
     if(supplementalVisual&&name==='chromium'&&process.platform==='linux')supplementalVisuals.push(await supplementalVisual(original,candidate,output,name,theme));
    }
    const interactions=await behavior(candidate,name);assert.deepEqual({errors,external},{errors:[],external:[]});receipts.push({engine:name,version:browser.version(),referenceBuild,provenance,visuals,...(supplementalVisuals.length?{supplementalVisuals}:{}),behavior:interactions,errors,external});
    console.log(`Packed ${family} ${name}: ${visuals.length} reference frames and native behavior passed`);
   }finally{await original.close();await candidate.close();}
  }
  assert.equal(receipts.length,3);await writeFile(resolve(root,'test-results/packed-'+family+'.json'),JSON.stringify({scope:family+': clean installed renderer versus independent unmodified originals. Whole-frame original comparison with explicit per-frame precision; native keyboard, actual Chromium AX, lifecycle and ownership. Human/device qualification remains pending.',receipts},null,2)+'\n');return receipts;
 }finally{
  for(const browser of owned)await browser.close();
  await isolated?.dispose();
  for(const server of [referenceServer,candidateServer])if(server)await new Promise<void>((done,reject)=>server.httpServer.close(error=>error?reject(error):done()));
  await rm(referenceOutput,{recursive:true,force:true});
 }
}
/** Fresh frozen offline installation of the exact previously qualified core archive. */
export async function qualifyPackedTransient(root:string,family:TransientFamily,exercise:(root:string,consumer:string,browser:Browser)=>Promise<unknown>){
 const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex'),record=JSON.parse(await readFile(resolve(root,'test-results/packed-cohort.json'),'utf8'));assert.equal(record.reproducible,true);const sourceBytes=await readFile(resolve(root,'pnpm-lock.yaml'));assert.equal(sha(sourceBytes),record.sourceLockSha256);const source=parse(sourceBytes.toString()),manifest=JSON.parse(await readFile(resolve(root,'packages/core/package.json'),'utf8'));
 const archive=resolve(root,'test-results/packages/vypdev-ha-ui-'+manifest.version+'.tgz'),bytes=await readFile(archive),qualified=record.cohort.find((entry:{coordinate:string})=>entry.coordinate===manifest.name);assert.equal(sha(bytes),qualified.sha256);assert.equal(bytes.length,qualified.bytes);
 const scratch=await mkdtemp(join(tmpdir(),'ha-ui-'+family+'-installed-')),consumer=join(scratch,'consumer');await mkdir(consumer);let browser:Browser|undefined,passed=false;
 try{
  const direct=source.importers['packages/core'].dependencies as Record<string,{specifier:string;version:string}>,runtime:Record<string,string>={},packages:Record<string,unknown>={},snapshots:Record<string,unknown>={};for(const[name,pin]of Object.entries(direct)){assert.equal(pin.specifier,manifest.dependencies[name]);runtime[name]=pin.version;}
  const pending=Object.entries(runtime).map(([name,version])=>name+'@'+version);for(const key of pending){if(Object.hasOwn(snapshots,key))continue;assert.ok(Object.hasOwn(source.packages,key)&&Object.hasOwn(source.snapshots,key));packages[key]=source.packages[key];snapshots[key]=source.snapshots[key];for(const[name,version]of Object.entries(source.snapshots[key].dependencies??{}))pending.push(name+'@'+String(version));}
  const installedArchive=join(scratch,'candidate.tgz');await writeFile(installedArchive,bytes);const specifier='file:'+installedArchive,version='file:'+relative(consumer,installedArchive).replaceAll('\\','/'),key=manifest.name+'@'+version;packages[key]={resolution:{integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64'),tarball:version},version:manifest.version};snapshots[key]={dependencies:runtime};
  const frozen=stringify({lockfileVersion:source.lockfileVersion,settings:source.settings,importers:{'.':{dependencies:{[manifest.name]:{specifier,version},lit:{specifier:manifest.dependencies.lit,version:runtime.lit}}}},packages,snapshots});await writeFile(join(consumer,'package.json'),JSON.stringify({name:'installed-'+family+'-proof',private:true,type:'module',packageManager:'pnpm@10.34.0',dependencies:{[manifest.name]:specifier,lit:manifest.dependencies.lit}}));await writeFile(join(consumer,'pnpm-lock.yaml'),frozen);await writeFile(join(consumer,'pnpm-workspace.yaml'),stringify({packages:[],autoInstallPeers:false,cacheDir:join(scratch,'empty-cache')}));await promisify(execFile)('pnpm',['install','--frozen-lockfile','--offline','--ignore-scripts'],{cwd:consumer});assert.equal(await readFile(join(consumer,'pnpm-lock.yaml'),'utf8'),frozen);
  browser=await chromium.launch();await exercise(root,consumer,browser);passed=true;
 }finally{await browser?.close();if(passed)await rm(scratch,{recursive:true,force:true});else console.error('Failed installed '+family+' fixture retained at '+scratch);}
}
