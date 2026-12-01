import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {build,preview,type PreviewServer} from 'vite';
import {firefox,webkit,type Browser,type Page} from 'playwright';
import type {HaList} from '@vypdev/ha-ui/list';
import type {HaInteractiveRow} from '@vypdev/ha-ui/interactive-row';
import {buildOriginalControls} from '../../tooling/original-controls.mjs';
import {exerciseInteractiveListVisual,configureVisualInteractiveList,type InteractiveListVisualState} from './interactive-list-visual.ts';
import {isolatedMacFirefoxHome} from './browser-environment.ts';
export async function exerciseInstalledInteractiveListBehavior(page:Page){
 await configureVisualInteractiveList(page,false,{id:'behavior',family:'list',link:true,selected:true});
 const list=page.locator('vyp-ha-list');
 await list.evaluate(host=>{
  const list=host as HaList;list.dataset.requests='0';list.addEventListener('ha-list-request',event=>{event.preventDefault();list.dataset.requests=String(Number(list.dataset.requests)+1);if(list.dataset.reject==='true')return;list.state={...list.state!,items:list.state!.items.map(item=>({...item,current:item.id===event.detail.id}))};});
  const secondary=document.createElement('button');secondary.type='button';secondary.slot='secondary-item-2';secondary.textContent='Secondary options';secondary.addEventListener('click',()=>{list.dataset.secondary=String(Number(list.dataset.secondary??0)+1);});list.append(secondary);
 });
 const first=list.getByRole('link',{name:'General',exact:true}),last=list.getByRole('link',{name:'Areas',exact:true});
 const nativeDescription=await first.evaluate(node=>{const reference=node.getAttribute('aria-describedby'),target=(node.getRootNode() as ShadowRoot).getElementById(reference!);return{native:node.localName,visibleLabel:(node.getRootNode() as ShadowRoot).querySelector('.headline')?.textContent?.trim(),description:target?.textContent};});assert.deepEqual(nativeDescription,{native:'a',visibleLabel:'General',description:'Configure this application'});
 let chromiumAX:{nativeBackendTarget:true;name:string;description:string}|null=null;
 if(page.context().browser()!.browserType().name()==='chromium'){
  const session=await page.context().newCDPSession(page);try{
   const {result}=await session.send('Runtime.evaluate',{expression:'document.querySelector("vyp-ha-list").shadowRoot.querySelector("vyp-ha-interactive-row").focusTarget'});assert.ok(result.objectId);const {node}=await session.send('DOM.describeNode',{objectId:result.objectId}),{nodes}=await session.send('Accessibility.getFullAXTree'),actual=nodes.find(item=>!item.ignored&&item.backendDOMNodeId===node.backendNodeId);assert.ok(actual);assert.equal(actual.role?.value,'link');assert.equal(actual.name?.value,'General');assert.equal(actual.description?.value,'Configure this application');chromiumAX={nativeBackendTarget:true,name:actual.name!.value,description:actual.description!.value};
  }finally{await session.detach();}
 }

 await first.focus();await page.keyboard.press('ArrowDown');assert.equal(await last.evaluate(e=>e.matches(':focus-visible')),true);assert.equal(await list.getAttribute('data-requests'),'0');assert.equal(await first.getAttribute('aria-current'),'page');
 await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector<HaList>('vyp-ha-list')!.state!.items[2].current);assert.equal(await list.getAttribute('data-requests'),'1');assert.equal(new URL(page.url()).hash,'');
 await list.evaluate(e=>(e as HTMLElement).dataset.reject='true');await first.click();assert.equal(await list.getAttribute('data-requests'),'2');assert.equal(await list.evaluate(e=>(e as HaList).state!.items[2].current),true);
 const secondary=list.getByRole('button',{name:'Secondary options',exact:true});await secondary.focus();await page.keyboard.press('Space');assert.equal(await list.getAttribute('data-secondary'),'1');assert.equal(await list.getAttribute('data-requests'),'2');assert.equal(await secondary.evaluate(e=>e===document.activeElement),true,'Secondary is an independent native light-DOM button');
 await first.focus();await page.keyboard.press('ArrowDown');assert.equal(await last.evaluate(e=>e.matches(':focus-visible')),true,'Keyboard stimulus before reorder');await list.evaluate(async host=>{const list=host as HaList;list.state={...list.state!,items:[...list.state!.items].reverse()};await list.updateComplete;await Promise.all([...list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(row=>row.updateComplete));});await page.waitForFunction(()=>[...document.querySelector<HaList>('vyp-ha-list')!.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].find(row=>row.state!.id==='item-2')!.focusTarget!.matches(':focus'));assert.equal(await last.evaluate(e=>e.matches(':focus-visible')),true,'Reorder preserves actual native focus');
 await list.evaluate(async host=>{const list=host as HaList;list.state={...list.state!,items:list.state!.items.filter(item=>item.id!=='item-2')};await list.updateComplete;await Promise.all([...list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(row=>row.updateComplete));});await page.waitForFunction(()=>{const list=document.querySelector<HaList>('vyp-ha-list')!;return [...list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].find(row=>row.state!.id==='item-0')!.focusTarget!.matches(':focus-visible');});
 await list.evaluate(e=>(e as HTMLElement).dir='rtl');await first.focus();await page.keyboard.press('ArrowDown');assert.equal(await first.evaluate(e=>e.matches(':focus-visible')),true,'Last enabled item clamps without wrapping');
 const retained=await list.elementHandle();assert.ok(retained);const count=await list.getAttribute('data-requests');await retained.evaluate(e=>e.remove());await retained.evaluate(e=>(e as HaList).shadowRoot!.querySelector<HaInteractiveRow>('vyp-ha-interactive-row')!.click());assert.equal(await retained.evaluate(e=>(e as HTMLElement).dataset.requests),count);
 return{actualNativeTargets:true,nativeDescription,chromiumAX,rovingSkipsDisabled:true,focusDoesNotSelect:true,spaceSingularIntent:true,cancellation:true,secondarySibling:true,reorderPreservesFocus:true,removedItemRecoversFocus:true,rtlVerticalOrder:true,detachedNativeClickRejected:true};
}
export async function exerciseInstalledInteractiveList(root:string,consumer:string,chromium:Browser,origin:string,family:InteractiveListVisualState['family']){
 const fixture=join(consumer,'interactive-list');await mkdir(fixture,{recursive:true});
 for(const name of ['client.ts','index.html'])await writeFile(join(fixture,name),await readFile(resolve(root,'tests/consumers/fixtures/interactive-list',name)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,noEmit:true,lib:['ES2024','DOM','DOM.Iterable'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});
 await build({root:fixture,configFile:false,base:'./',logLevel:'error',build:{outDir:join(fixture,'dist'),emptyOutDir:true}});
 // Compare decoded RGBA in the same browser using the unchanged, fully tested pure comparator.
 // Only metrics cross the protocol; screenshot files and every pixel remain unmodified.
 await writeFile(join(fixture,'dist/comparison-raster.mjs'),await readFile(resolve(root,'tooling/raster.mjs')));
 await mkdir(resolve(root,'build'),{recursive:true});const referenceOutput=await mkdtemp(resolve(root,'build/row-original-')),owned:Browser[]=[];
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
     await original.goto(referenceOrigin+'/?family='+family+'&theme='+theme);await candidate.goto(origin+'/interactive-list/dist/index.html?family='+family+'&theme='+theme);
     for(const page of [original,candidate])await page.waitForFunction(()=>document.body.dataset.ready==='true');
     visuals.push(...await exerciseInteractiveListVisual(original,candidate,resolve(root,'test-results'),name,theme,family));
    }
    const behavior=await exerciseInstalledInteractiveListBehavior(candidate);assert.deepEqual({errors,external},{errors:[],external:[]});receipts.push({engine:name,version:browser.version(),referenceBuild,provenance,visuals,behavior,errors,external});console.log('Packed '+family+' '+name+': '+visuals.length+' exact frames and native behavior passed');
   }finally{await original.close();await candidate.close();}
  }
  assert.equal(receipts.length,3);await writeFile(resolve(root,'test-results/packed-'+family+'.json'),JSON.stringify({scope:'C023 interactive rows and lists; separate pinned originals and installed production renderer, exact unmasked RGBA agreement; manual/device limits remain pending',receipts},null,2)+'\n');return receipts;
 }finally{for(const browser of owned)await browser.close();await isolated?.dispose();if(referenceServer)await new Promise<void>((done,reject)=>referenceServer!.httpServer.close(error=>error?reject(error):done()));await rm(referenceOutput,{recursive:true,force:true});}
}

export async function qualifyPackedInteractiveList(root:string,family:InteractiveListVisualState['family']){
 const {parse,stringify}=await import('yaml'),{createHash}=await import('node:crypto'),{createServer}=await import('vite');
 const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex'),record=JSON.parse(await readFile(resolve(root,'test-results/packed-cohort.json'),'utf8'));
 assert.equal(record.reproducible,true);const sourceBytes=await readFile(resolve(root,'pnpm-lock.yaml'));assert.equal(sha(sourceBytes),record.sourceLockSha256);const source=parse(sourceBytes.toString()),manifest=JSON.parse(await readFile(resolve(root,'packages/core/package.json'),'utf8'));
 const archive=resolve(root,'test-results/packages/vypdev-ha-ui-'+manifest.version+'.tgz'),bytes=await readFile(archive),qualified=record.cohort.find((entry:{coordinate:string})=>entry.coordinate===manifest.name);assert.equal(sha(bytes),qualified.sha256);assert.equal(bytes.length,qualified.bytes);
 const scratch=await mkdtemp(join(tmpdir(),'ha-ui-interactive-list-installed-')),consumer=join(scratch,'consumer');await mkdir(consumer);let server:Awaited<ReturnType<typeof createServer>>|undefined,browser:Browser|undefined,passed=false;
 try{
  const direct=source.importers['packages/core'].dependencies as Record<string,{specifier:string;version:string}>,runtime:Record<string,string>={},packages:Record<string,unknown>={},snapshots:Record<string,unknown>={};
  for(const [name,pin]of Object.entries(direct)){assert.equal(pin.specifier,manifest.dependencies[name]);runtime[name]=pin.version;}
  const pending=Object.entries(runtime).map(([name,version])=>name+'@'+version);for(const key of pending){if(Object.hasOwn(snapshots,key))continue;assert.ok(Object.hasOwn(source.packages,key)&&Object.hasOwn(source.snapshots,key));packages[key]=source.packages[key];snapshots[key]=source.snapshots[key];for(const [name,version]of Object.entries(source.snapshots[key].dependencies??{}))pending.push(name+'@'+String(version));}
  // Keep the verified archive beside the consumer: macOS /var is a /private/var alias.
  const installedArchive=join(scratch,'candidate.tgz');await writeFile(installedArchive,bytes);
  const specifier='file:'+installedArchive,version='file:'+relative(consumer,installedArchive).replaceAll('\\','/'),key=manifest.name+'@'+version;
  packages[key]={resolution:{integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64'),tarball:version},version:manifest.version};snapshots[key]={dependencies:runtime};
  const frozen=stringify({lockfileVersion:source.lockfileVersion,settings:source.settings,importers:{'.':{dependencies:{[manifest.name]:{specifier,version},lit:{specifier:manifest.dependencies.lit,version:runtime.lit}}}},packages,snapshots});
  await writeFile(join(consumer,'package.json'),JSON.stringify({name:'installed-interactive-list-proof',private:true,type:'module',packageManager:'pnpm@10.34.0',dependencies:{[manifest.name]:specifier,lit:manifest.dependencies.lit}}));await writeFile(join(consumer,'pnpm-lock.yaml'),frozen);await writeFile(join(consumer,'pnpm-workspace.yaml'),stringify({packages:[],autoInstallPeers:false,cacheDir:join(scratch,'empty-cache')}));
  await promisify(execFile)('pnpm',['install','--frozen-lockfile','--offline','--ignore-scripts'],{cwd:consumer});assert.equal(await readFile(join(consumer,'pnpm-lock.yaml'),'utf8'),frozen);
  server=await createServer({root:consumer,configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0}});await server.listen();const address=server.httpServer!.address();assert.ok(address&&typeof address==='object');browser=await (await import('playwright')).chromium.launch();
  const receipts=await exerciseInstalledInteractiveList(root,consumer,browser,'http://127.0.0.1:'+address.port,family);assert.equal(receipts.length,3);passed=true;
 }finally{await browser?.close();await server?.close();if(passed)await rm(scratch,{recursive:true,force:true});else console.error('Failed installed interactive-list fixture retained at '+scratch);}
}

/** Four actual installed bindings share the core renderer and application-owned state. */
export async function exerciseFrameworkInteractiveList(page:Page){
 const output=(label:string)=>page.locator('output[aria-label="'+label+'"]'),row=page.locator('#bound-interactive-row'),list=page.locator('#bound-interactive-list');
 const count=async(label:string,expected:number)=>{await page.waitForFunction(({label,expected})=>document.querySelector('output[aria-label="'+label+'"]')?.textContent===String(expected),{label,expected});assert.equal(await output(label).textContent(),String(expected));};
 const settle=async()=>{await page.evaluate(async()=>{for(const host of document.querySelectorAll<HaInteractiveRow|HaList>('#bound-interactive-row,#bound-interactive-list')){while(!await host.updateComplete){}if(host.localName==='vyp-ha-list')await Promise.all([...host.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(async row=>{while(!await row.updateComplete){}}));}});};
 await row.waitFor();await settle();await row.getByRole('button',{name:'Open preferences',exact:true}).focus();await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('output[aria-label="Row pressed"]')!.textContent==='true');
 await count('List requests',1);await count('List accepted',1);await settle();
 await list.getByRole('link',{name:'First section',exact:true}).focus();await page.keyboard.press('ArrowDown');assert.equal(await list.getByRole('link',{name:'Second section',exact:true}).evaluate(e=>e.matches(':focus-visible')),true);assert.equal(await output('List current').textContent(),'first');
 await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('output[aria-label="List current"]')!.textContent==='second');await count('List requests',2);await count('List accepted',2);assert.equal(new URL(page.url()).hash,'#second');await settle();
 await row.getByRole('button',{name:'Row secondary',exact:true}).click();await list.getByRole('button',{name:'List secondary',exact:true}).click();await count('List secondary',2);await count('List requests',2);
 await page.getByRole('button',{name:'Reject list changes',exact:true}).click();await settle();await row.getByRole('button',{name:'Open preferences',exact:true}).click();await settle();await list.getByRole('link',{name:'First section',exact:true}).click();await count('List requests',4);await count('List accepted',2);assert.equal(await output('Row pressed').textContent(),'true');assert.equal(await output('List current').textContent(),'second');assert.equal(new URL(page.url()).hash,'#second');
 await page.getByRole('button',{name:'Toggle list disabled',exact:true}).click();await page.waitForFunction(()=>document.querySelector<HaInteractiveRow>('#bound-interactive-row')!.state!.disabled);await settle();assert.equal(await row.getByRole('button',{name:'Open preferences',exact:true}).isDisabled(),true);assert.equal(await list.getByRole('link',{name:'First section',exact:true}).getAttribute('aria-disabled'),'true');assert.equal(await row.getByRole('button',{name:'Row secondary',exact:true}).isDisabled(),false);
 await row.evaluate(e=>(e as HaInteractiveRow).click());await count('List requests',4);await page.getByRole('button',{name:'Toggle list disabled',exact:true}).click();await page.waitForFunction(()=>!document.querySelector<HaInteractiveRow>('#bound-interactive-row')!.state!.disabled);await settle();
 const retained=await row.elementHandle();assert.ok(retained);await page.getByRole('button',{name:'Toggle interactive list',exact:true}).click();await row.waitFor({state:'detached'});await retained.evaluate(e=>e.dispatchEvent(new CustomEvent('ha-row-request',{detail:{id:'action',kind:'action'},bubbles:true,composed:true,cancelable:true})));await count('List requests',4);
 await page.getByRole('button',{name:'Toggle interactive list',exact:true}).click();await row.waitFor();await page.getByRole('button',{name:'Reject list changes',exact:true}).click();await page.getByRole('button',{name:'Translate list',exact:true}).click();await page.waitForFunction(()=>document.querySelector<HaList>('#bound-interactive-list')!.state!.label==='Configuración');await settle();assert.equal(await list.getByRole('navigation',{name:'Configuración',exact:true}).count(),1);await row.getByRole('button',{name:'Abrir preferencias',exact:true}).focus();await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('output[aria-label="Row pressed"]')!.textContent==='false');await count('List requests',5);await count('List accepted',3);
 const targets=await page.locator('#bound-interactive-row,#bound-interactive-list').evaluateAll(elements=>elements.flatMap(host=>{const rows=host.localName==='vyp-ha-list'?[...host.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')]:[host];return rows.map(row=>{const box=row.shadowRoot!.querySelector('.primary')!.getBoundingClientRect();return[box.width,box.height];});}));assert.equal(targets.length,3);assert.ok(targets.every(box=>box.every(n=>n>=44)));
 return{actualInstalledBindings:true,nativeRouteHash:true,controlledActionAndNavigation:true,rovingFocusDoesNotSelect:true,spaceSingularIntents:true,cancellation:true,secondarySiblings:true,disabledNativePrimaries:true,unmountReleasesCallbacks:true,remount:true,spanishLabels:true,targets};
}
