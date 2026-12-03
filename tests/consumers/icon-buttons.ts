import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {build,preview,type PreviewServer} from 'vite';
import {firefox,webkit,type Browser,type Page} from 'playwright';
import type {HaIconButton} from '@vypdev/ha-ui/icon-button';
import {buildOriginalControls} from '../../tooling/original-controls.mjs';
import {configureVisualIconButton,exerciseIconButtonVisual} from './icon-button-visual.ts';
import {isolatedMacFirefoxHome} from './browser-environment.ts';
async function installedIconButtonBehavior(page:Page){
 await configureVisualIconButton(page,false,{id:'behavior',selected:false});
 await page.evaluate(()=>{
  const host=document.querySelector<HaIconButton>('#measured-icon')!,form=document.createElement('form');host.before(form);form.append(host);host.type='submit';host.name='action';host.value='pin';form.addEventListener('submit',event=>{event.preventDefault();form.dataset.saved=JSON.stringify([...new FormData(form,event.submitter as HTMLButtonElement)]);form.dataset.submitter=String(event.submitter===host.submitter);form.dataset.submits=String(Number(form.dataset.submits??'0')+1);});
  const fixture=document.getElementById('fixture')!;fixture.dataset.requests='0';fixture.removeAttribute('data-reject');
 });
 const native=page.getByRole('button',{name:'Add item',exact:true});await native.focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('form')!.dataset.submits==='1');
 assert.equal(await page.locator('form').getAttribute('data-saved'),'[["action","pin"]]');assert.equal(await page.locator('form').getAttribute('data-submitter'),'true');assert.equal(await native.getAttribute('aria-pressed'),'true');
 await page.locator('#fixture').evaluate(e=>(e as HTMLElement).dataset.reject='true');await page.keyboard.press('Space');await page.waitForFunction(()=>document.getElementById('fixture')!.dataset.requests==='2');assert.equal(await native.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('form').getAttribute('data-submits'),'1');
 await page.locator('#fixture').evaluate(e=>e.removeAttribute('data-reject'));await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('form')!.dataset.submits==='2');assert.equal(await native.getAttribute('aria-pressed'),'false');
 const states=await page.locator('#measured-icon').evaluate(async e=>{
  const host=e as HaIconButton,input=host.shadowRoot!.querySelector('button')!,form=host.form!;host.state={...host.state,loading:true};await host.updateComplete;const busy={focus:host.shadowRoot!.activeElement===input,nativeDisabled:input.disabled,ariaBusy:input.getAttribute('aria-busy')};host.click();host.state={...host.state,loading:false};host.disabled=true;await host.updateComplete;const disabled=input.disabled;host.click();host.disabled=false;
  const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');form.append(fieldset);fieldset.append(legend,host);fieldset.disabled=true;await host.updateComplete;const fieldsetDisabled=input.disabled;legend.append(host);await host.updateComplete;const firstLegendEnabled=!input.disabled;fieldset.disabled=false;form.prepend(host);fieldset.remove();
  const panel=document.createElement('section');panel.id='icon-panel';form.after(panel);host.state={...host.state,expanded:true,controlsId:panel.id};await host.updateComplete;const actualPanel=input.ariaControlsElements?.[0]===panel;host.state={...host.state,expanded:null,controlsId:''};await host.updateComplete;const cleared=(input.ariaControlsElements??[]).length===0;panel.remove();return{busy,disabled,fieldsetDisabled,firstLegendEnabled,actualPanel,cleared};
 });
 assert.deepEqual(states,{busy:{focus:true,nativeDisabled:false,ariaBusy:'true'},disabled:true,fieldsetDisabled:true,firstLegendEnabled:true,actualPanel:true,cleared:true});assert.equal(await page.locator('#fixture').getAttribute('data-requests'),'3');
 return{namedNativeButton:true,singularEnterAndSpace:true,controlledPressed:true,cancellation:true,realNativeSubmitter:true,namedForm:true,...states};
}
export async function exerciseFrameworkIconButton(page:Page){
 const host=page.locator('#bound-icon-button'),button=host.getByRole('button',{name:'Pin item',exact:true});
 const value=async(label:string,expected:string)=>page.waitForFunction(({label,expected})=>document.querySelector('output[aria-label="'+label+'"]')!.textContent===expected,{label,expected});
 await value('Icon model','false');const projection=await host.evaluate(h=>{const slot=h.shadowRoot!.querySelector<HTMLSlotElement>('slot[name=leading]')!,native=h.shadowRoot!.querySelector('button')!,b=native.getBoundingClientRect();return{icons:slot.assignedElements().length,inert:slot.parentElement!.inert,hidden:slot.parentElement!.getAttribute('aria-hidden'),target:[b.width,b.height]};});assert.equal(projection.icons,1);assert.equal(projection.inert,true);assert.equal(projection.hidden,'true');assert.ok(projection.target.every(n=>n>=44));
 const icon=host.locator('svg[viewBox="0 0 24 24"]').first(), iconBox=await icon.boundingBox(), buttonBox=await button.boundingBox();
 assert.ok(iconBox&&buttonBox);assert.deepEqual([iconBox.width,iconBox.height],[24,24]);
 assert.ok(Math.abs((iconBox.x+iconBox.width/2)-(buttonBox.x+buttonBox.width/2))<.1);
 assert.ok(Math.abs((iconBox.y+iconBox.height/2)-(buttonBox.y+buttonBox.height/2))<.1);
 await button.focus();await page.keyboard.press('Enter');await value('Icon requests','1');await value('Icon accepted','1');await value('Icon submits','1');await value('Icon model','true');await value('Saved icon','[["action","pin"]]');await value('Icon submitter','true');
 await page.getByRole('button',{name:'Reject icon changes',exact:true}).click();await button.click();await value('Icon requests','2');await value('Icon accepted','1');await value('Icon model','true');await value('Icon submits','1');await page.getByRole('button',{name:'Reject icon changes',exact:true}).click();await button.focus();await page.keyboard.press('Space');await value('Icon requests','3');await value('Icon accepted','2');await value('Icon model','false');await value('Icon submits','2');
 await page.getByRole('button',{name:'Toggle icon busy',exact:true}).click();await page.waitForFunction(()=>document.querySelector('vyp-ha-icon-button')!.shadowRoot!.querySelector('button')!.getAttribute('aria-busy')==='true');await host.evaluate(h=>(h as HaIconButton).click());await value('Icon requests','3');await page.getByRole('button',{name:'Toggle icon busy',exact:true}).click();
 await page.getByRole('button',{name:'Toggle icon disabled',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#bound-icon-button')!.shadowRoot!.querySelector('button')!.disabled);assert.equal(await button.isDisabled(),true);await host.evaluate(h=>(h as HaIconButton).click());await value('Icon requests','3');await page.getByRole('button',{name:'Toggle icon disabled',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#bound-icon-button')!.shadowRoot!.querySelector('button')!.disabled);
 const retained=await host.elementHandle();assert.ok(retained);await page.getByRole('button',{name:'Toggle icon',exact:true}).click();await host.waitFor({state:'detached'});await retained.evaluate(h=>h.dispatchEvent(new CustomEvent('ha-press-request',{detail:{type:'submit'},bubbles:true,composed:true,cancelable:true})));await value('Icon requests','3');await page.getByRole('button',{name:'Toggle icon',exact:true}).click();await button.click();await value('Icon requests','4');await value('Icon accepted','3');await value('Icon submits','3');await value('Icon model','true');
 return{actualInstalledBinding:true,decorativeInertProjection:true,centeredUnsizedSvg:true,minimumNativeTarget:44,originalRequestOnce:true,cancellation:true,controlledPressed:true,nativeKeyboard:true,namedForm:true,realNativeSubmitter:true,disabledAndLoading:true,teardownAndRemount:true};
}

/** Actual installed production JS/CSS/fonts and a separate original runtime in all supported engines. */
export async function exerciseInstalledIconButton(root:string,consumer:string,chromium:Browser,origin:string){
 const fixture=join(consumer,'icon-button');await mkdir(fixture);
 for(const name of ['client.ts','index.html'])await writeFile(join(fixture,name),await readFile(resolve(root,'tests/consumers/fixtures/icon-button',name)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,noEmit:true,lib:['ES2024','DOM','DOM.Iterable'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});
 await build({root:fixture,configFile:false,base:'./',logLevel:'error',build:{outDir:join(fixture,'dist'),emptyOutDir:true}});
 await mkdir(resolve(root,'build'),{recursive:true});const referenceOutput=await mkdtemp(resolve(root,'build/icon-button-original-')),owned:Browser[]=[];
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
     await original.goto(referenceOrigin+'/?family=icon-button&theme='+theme);await candidate.goto(origin+'/icon-button/dist/index.html?theme='+theme);
     for(const page of [original,candidate])await page.waitForFunction(()=>document.body.dataset.ready==='true');
     visuals.push(...await exerciseIconButtonVisual(original,candidate,resolve(root,'test-results'),name,theme));
    }
    const behavior=await installedIconButtonBehavior(candidate);assert.deepEqual({errors,external},{errors:[],external:[]});receipts.push({engine:name,version:browser.version(),referenceBuild,provenance,visuals,behavior,errors,external});
   }finally{await original.close();await candidate.close();}
  }
  assert.equal(receipts.length,3);await writeFile(resolve(root,'test-results/packed-icon-button.json'),JSON.stringify({scope:'C024 icon button; separate pinned originals and installed production renderer, exact unmasked RGBA agreement; manual/device limits remain pending',receipts},null,2)+'\n');return receipts;
 }finally{for(const browser of owned)await browser.close();await isolated?.dispose();if(referenceServer)await new Promise<void>((done,reject)=>referenceServer!.httpServer.close(error=>error?reject(error):done()));await rm(referenceOutput,{recursive:true,force:true});}
}

/** The fixture is rendered by the real installed framework binding, never by a source alias. */

/** A separate clean installed phase keeps the established packed-consumer deadline unchanged. */
export async function qualifyPackedIconButton(root:string){
 const {parse,stringify}=await import('yaml'),{createHash}=await import('node:crypto'),{createServer}=await import('vite');
 const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex'),record=JSON.parse(await readFile(resolve(root,'test-results/packed-cohort.json'),'utf8'));
 assert.equal(record.reproducible,true);const sourceBytes=await readFile(resolve(root,'pnpm-lock.yaml'));assert.equal(sha(sourceBytes),record.sourceLockSha256);const source=parse(sourceBytes.toString()),manifest=JSON.parse(await readFile(resolve(root,'packages/core/package.json'),'utf8'));
 const archive=resolve(root,'test-results/packages/vypdev-ha-ui-'+manifest.version+'.tgz'),bytes=await readFile(archive),qualified=record.cohort.find((entry:{coordinate:string})=>entry.coordinate===manifest.name);assert.equal(sha(bytes),qualified.sha256);assert.equal(bytes.length,qualified.bytes);
 const scratch=await mkdtemp(join(tmpdir(),'ha-ui-icon-button-installed-')),consumer=join(scratch,'consumer');await mkdir(consumer);let server:Awaited<ReturnType<typeof createServer>>|undefined,browser:Browser|undefined,passed=false;
 try{
  const direct=source.importers['packages/core'].dependencies as Record<string,{specifier:string;version:string}>,runtime:Record<string,string>={},packages:Record<string,unknown>={},snapshots:Record<string,unknown>={};
  for(const [name,pin]of Object.entries(direct)){assert.equal(pin.specifier,manifest.dependencies[name]);runtime[name]=pin.version;}
  const pending=Object.entries(runtime).map(([name,version])=>name+'@'+version);for(const key of pending){if(Object.hasOwn(snapshots,key))continue;assert.ok(Object.hasOwn(source.packages,key)&&Object.hasOwn(source.snapshots,key));packages[key]=source.packages[key];snapshots[key]=source.snapshots[key];for(const [name,version]of Object.entries(source.snapshots[key].dependencies??{}))pending.push(name+'@'+String(version));}
  // Keep the verified archive beside the consumer: macOS /var is a /private/var alias.
  const installedArchive=join(scratch,'candidate.tgz');await writeFile(installedArchive,bytes);
  const specifier='file:'+installedArchive,version='file:'+relative(consumer,installedArchive).replaceAll('\\','/'),key=manifest.name+'@'+version;
  packages[key]={resolution:{integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64'),tarball:version},version:manifest.version};snapshots[key]={dependencies:runtime};
  const frozen=stringify({lockfileVersion:source.lockfileVersion,settings:source.settings,importers:{'.':{dependencies:{[manifest.name]:{specifier,version},lit:{specifier:manifest.dependencies.lit,version:runtime.lit}}}},packages,snapshots});
  await writeFile(join(consumer,'package.json'),JSON.stringify({name:'installed-icon-button-proof',private:true,type:'module',packageManager:'pnpm@10.34.0',dependencies:{[manifest.name]:specifier,lit:manifest.dependencies.lit}}));await writeFile(join(consumer,'pnpm-lock.yaml'),frozen);await writeFile(join(consumer,'pnpm-workspace.yaml'),stringify({packages:[],autoInstallPeers:false,cacheDir:join(scratch,'empty-cache')}));
  await promisify(execFile)('pnpm',['install','--frozen-lockfile','--offline','--ignore-scripts'],{cwd:consumer});assert.equal(await readFile(join(consumer,'pnpm-lock.yaml'),'utf8'),frozen);
  server=await createServer({root:consumer,configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0}});await server.listen();const address=server.httpServer!.address();assert.ok(address&&typeof address==='object');browser=await (await import('playwright')).chromium.launch();
  const receipts=await exerciseInstalledIconButton(root,consumer,browser,'http://127.0.0.1:'+address.port);assert.equal(receipts.length,3);passed=true;
 }finally{await browser?.close();await server?.close();if(passed)await rm(scratch,{recursive:true,force:true});else console.error('Failed installed icon-button fixture retained at '+scratch);}
}
