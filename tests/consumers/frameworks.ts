import {exerciseFrameworkSettings} from './settings.ts';
import {exerciseFrameworkCompact} from './chips-badges.ts';
import {exerciseFrameworkTooltip} from './tooltips.ts';
import {exerciseFrameworkTransients} from './transients.ts';
import {exerciseFrameworkInteractiveList} from './interactive-lists.ts';
import {exerciseFrameworkRadio} from './radios.ts';
import {exerciseFrameworkIconButton} from './icon-buttons.ts';
import {exerciseFrameworkSwitch} from './switches.ts';
import {exerciseFrameworkDisclosure} from './framework-disclosure.ts';
import {exerciseFrameworkTextArea} from './textareas.ts';
import {exerciseFrameworkFeedback} from './feedback.ts';
import {exerciseFrameworkLayout} from './layouts.ts';
import {exerciseFrameworkCard} from './cards.ts';
import {assertBoundNavigationIcons} from './navigation-icons.ts';
import {fixtureFonts} from './fonts.ts';
import {exerciseFrameworkCheckbox} from './checkboxes.ts';
import {exerciseFrameworkSelect} from './selects.ts';
import {exerciseFrameworkDialog} from './dialogs.ts';
import {exerciseFrameworkButton} from './framework-buttons.ts';
import {exerciseField} from './fields.ts';
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir,cp,mkdir} from 'node:fs/promises';
import {resolve,join,dirname,relative} from 'node:path';
import {promisify} from 'node:util';
import {globSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {parse,stringify} from 'yaml';
import {createServer,type Plugin} from 'vite';
import {svelte} from '@sveltejs/vite-plugin-svelte';
import {transformAsync} from '@babel/core';
import linker from '@angular/compiler-cli/linker/babel';
import {needsLinking} from '@angular/compiler-cli/linker';
import type {Browser,Page} from 'playwright';
import type {HaTabs} from '@vypdev/ha-ui/tabs';
import type {HaButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';

const execute=promisify(execFile);

async function exerciseDashboardSidebar(page: Page) {
  const view = page.locator('#bound-sections-sidebar');
  const fixture = page.locator('#sections-sidebar-fixture');
  await fixture.evaluate(element => {element.removeAttribute('hidden');});
  try {
    await view.scrollIntoViewIfNeeded();
    const mainOption = view.getByRole('radio', {name: 'Main panel'});
    const sideOption = view.getByRole('radio', {name: 'Side panel'});
    const main = view.getByLabel('Installed main draft');
    const side = view.getByLabel('Installed sidebar draft');
    await mainOption.waitFor();
    assert.equal(await mainOption.getAttribute('aria-checked'), 'true');
    await main.fill('Main draft');
    const initialURL = page.url();
    await main.evaluate(input => input.dispatchEvent(new CustomEvent('ha-sections-view-panel-change', {
      detail: {panel: 'sidebar'}, bubbles: true, composed: true,
    })));
    assert.equal(await mainOption.getAttribute('aria-checked'), 'true');
    await mainOption.focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await sideOption.evaluate(radio => radio.matches(':focus')), true);
    assert.equal(await sideOption.getAttribute('aria-checked'), 'false');
    await sideOption.press('Enter');
    await side.waitFor();
    assert.equal(await sideOption.getAttribute('aria-checked'), 'true');
    assert.equal(await main.isVisible(), false);
    await side.fill('Sidebar draft');
    await view.evaluate(host => {host.style.width = '736px';});
    await main.waitFor();
    assert.equal(await sideOption.count(), 0);
    assert.equal(await side.evaluate(input => input.matches(':focus')), true);
    await view.evaluate(host => {host.style.width = '320px';});
    await sideOption.waitFor();
    assert.equal(await sideOption.getAttribute('aria-checked'), 'true');
    assert.equal(await side.inputValue(), 'Sidebar draft');
    await mainOption.click();
    await main.waitFor();
    assert.equal(await main.inputValue(), 'Main draft');
    assert.equal(await side.isVisible(), false);
    assert.equal(page.url(), initialURL);
    return {controlledSelection:true, projectedDrafts:true, logicalArrowFocus:true, responsive:true, historyOwnedByApp:true};
  } finally {await fixture.evaluate(element => {element.setAttribute('hidden', '');});}
}

export async function exerciseFrameworks(root:string,scratch:string,browser:Browser) {
  const sourceLock=parse(await readFile(join(root,'pnpm-lock.yaml'),'utf8'));
  const frameworks=['react','vue','angular','svelte'];
  const prepare=async(framework:string)=>{
    const started=performance.now();
    const folder=join(scratch,'consumer-'+framework);
    await cp(join(root,'tests/consumers/fixtures',framework),folder,{recursive:true});
    await cp(join(root,'tests/consumers/data-table-fixture.ts'),join(folder,'data-table-fixture.ts'));
    await cp(join(root,'tests/consumers/search-filters-fixture.ts'),join(folder,'search-filters-fixture.ts'));
    await cp(join(root,'tests/consumers/picker-fixture.ts'),join(folder,'picker-fixture.ts'));
    await cp(join(root,'tests/consumers/dashboard-fixture.ts'),join(folder,'dashboard-fixture.ts'));
    await cp(join(root,'tests/consumers/toggle-group-model.ts'),join(folder,'toggle-group-model.ts'));
    await fixtureFonts(root,folder);
    const lock=parse(await readFile(join(folder,'pnpm-lock.yaml'),'utf8'));
    const candidateArchives=[];
    for (const [key,description] of Object.entries(lock.packages) as [string,{resolution:{tarball?:string;integrity:string}}][]) {
      if (description.resolution.tarball) {
        assert.ok(key.startsWith('@vypdev/ha-ui'));
        const archive=resolve(folder,description.resolution.tarball.slice('file:'.length));
        assert.equal(dirname(archive),join(scratch,'pack-1'));
        const bytes=await readFile(archive);
        description.resolution.integrity='sha512-'+createHash('sha512').update(bytes).digest('base64');
        candidateArchives.push({file:description.resolution.tarball,sha256:createHash('sha256').update(bytes).digest('hex')});
      } else assert.deepEqual(description,sourceLock.packages[key],'Registry resolution must match the reviewed source lock: '+key);
    }
    const frozen=stringify(lock);await writeFile(join(folder,'pnpm-lock.yaml'),frozen);
    const config=parse(await readFile(join(folder,'pnpm-workspace.yaml'),'utf8'));
    config.cacheDir=join(folder,'empty-metadata-cache');await writeFile(join(folder,'pnpm-workspace.yaml'),stringify(config));
    await execute('pnpm',['install','--frozen-lockfile','--offline','--ignore-scripts'],{cwd:folder});
    assert.equal(await readFile(join(folder,'pnpm-lock.yaml'),'utf8'),frozen);
    const installedRoot=join(folder,'node_modules/@vypdev/ha-ui-'+framework);
    const published=JSON.parse(await readFile(join(installedRoot,'package.json'),'utf8'));
    assert.equal(published.version,'0.1.0');
    assert.equal(published.dependencies['@vypdev/ha-ui'],'0.1.0');
    assert.doesNotMatch(JSON.stringify(published),/workspace:|file:/u,'Published metadata cannot retain fixture or workspace references');
    for (const source of globSync('packages/'+framework+'/src/**/*.{ts,svelte}',{cwd:root}))
      assert.deepEqual(await readFile(join(installedRoot,relative(join(root,'packages',framework),join(root,source)))),await readFile(join(root,source)),'Installed authored source must match '+source);
    const installed=await readdir(join(folder,'node_modules/.pnpm'));
    const identities={react:/^(react@|react-dom@)/u,vue:/^vue@/u,angular:/^@angular\+/u,svelte:/^svelte@/u};
    for (const [other,pattern] of Object.entries(identities)) if (other!==framework)
      assert.equal(installed.some(name=>pattern.test(name)),false,'A selected adapter must not install '+other);
    const compiler=framework==='svelte'?join(root,'node_modules/svelte-check/bin/svelte-check'):framework==='angular'?join(root,'node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js'):join(folder,'node_modules/typescript/bin/tsc');
    const args=framework==='svelte'?['--tsconfig','tsconfig.json']:['-p','tsconfig.json'];
    await execute(process.execPath,[compiler,...args],{cwd:folder});
    console.log('Prepared installed '+framework+' and strict compiler in '+Math.round(performance.now()-started)+'ms');
    return{framework,folder,candidateArchives};
  };
  // Frozen offline inputs and compiler outputs are independent per consumer.
  const prepared:Awaited<ReturnType<typeof prepare>>[]=[];
  for(let offset=0;offset<frameworks.length;offset+=2){
    const batch=await Promise.allSettled(frameworks.slice(offset,offset+2).map(prepare));
    const failed=batch.find(result=>result.status==='rejected');
    if(failed?.status==='rejected')throw failed.reason;
    for(const result of batch)if(result.status==='fulfilled')prepared.push(result.value);
  }
  const exercise=async({framework,folder,candidateArchives}:typeof prepared[number],browser:Browser)=>{
    const started=performance.now();
    const timingsMs:Record<string,number>={};
    const measure=async<T>(name:string,run:()=>Promise<T>):Promise<T>=>{const before=performance.now();try{return await run();}finally{timingsMs[name]=performance.now()-before;}};
    const plugins:Plugin[]=framework==='angular'?[{
      name:'official-angular-linker',enforce:'pre',
      async transform(code,id) {
        if (!needsLinking(id.split('?')[0],code)) return;
        const output=await transformAsync(code,{filename:id,configFile:false,babelrc:false,plugins:[linker],sourceMaps:true});
        assert.ok(output?.code);return {code:output.code,map:output.map?JSON.stringify(output.map):null};
      },
    }]:framework==='svelte'?svelte({configFile:false,compilerOptions:{dev:false}}):[];
    const server=await createServer({root:folder,configFile:false,plugins,logLevel:'error',optimizeDeps:framework==='angular'?{noDiscovery:true}:{},server:{host:'127.0.0.1',port:0}});
    const page=await browser.newPage({viewport:{width:360,height:640},reducedMotion:'reduce'});
    const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
    try {
      await server.listen();const address=server.httpServer!.address();assert.ok(address&&typeof address==='object');
      await page.goto('http://127.0.0.1:'+address.port);
      await page.evaluate(()=>document.fonts.ready);
      let nativeHostAttributes;
      if(framework==='vue'){
        nativeHostAttributes=await page.evaluate(()=>[...document.querySelectorAll('vyp-ha-tabs,vyp-ha-field,vyp-ha-button,vyp-ha-select,vyp-ha-checkbox')].map(element=>{
          const host=element as HTMLElement&{form?:HTMLFormElement|null},owner=host.form;
          const entries=()=>owner?[...new FormData(owner)]:null,before=entries();host.hidden=true;
          const hidden=getComputedStyle(host).display,whileHidden=entries();host.hidden=false;
          return{tag:host.localName,title:host.title,description:host.getAttribute('aria-description'),proof:host.getAttribute('data-host-attributes'),hidden,visibleHeight:host.getBoundingClientRect().height,before,whileHidden};
        }));
        assert.deepEqual([...new Set(nativeHostAttributes.map(row=>row.tag))].sort(),['vyp-ha-tabs','vyp-ha-field','vyp-ha-button','vyp-ha-select','vyp-ha-checkbox'].sort());
        for(const row of nativeHostAttributes){assert.equal(row.title,'Vue host attributes');assert.equal(row.description,'Installed Vue host attributes');assert.equal(row.proof,'forwarded');assert.equal(row.hidden,'none');assert.ok(row.visibleHeight>0);assert.deepEqual(row.whileHidden,row.before);}
      }
      const textField=await measure('textField',()=>exerciseField(page));
      const button=await measure('button',()=>exerciseFrameworkButton(page,root,framework));
      const disclosure=await measure('disclosure',()=>exerciseFrameworkDisclosure(page));
      const select=await measure('select',()=>exerciseFrameworkSelect(page,root,framework));
      const checkbox=await measure('checkbox',()=>exerciseFrameworkCheckbox(page,root,framework));
      const binarySwitch=await measure('binarySwitch',()=>exerciseFrameworkSwitch(page));
      const iconButton=await measure('iconButton',()=>exerciseFrameworkIconButton(page));
      const radio=await measure('radio',()=>exerciseFrameworkRadio(page));
      await measure('buttonToggleGroup', async () => {
        const group = page.locator('#bound-toggle-group');
        const month = group.getByRole('button', {name:'Month', exact:true});
        const week = group.getByRole('button', {name:'Week', exact:true});
        const day = group.getByRole('button', {name:'Day', exact:true});
        const list = group.getByRole('button', {name:'List', exact:true});
        await month.waitFor();
        assert.equal(await month.getAttribute('aria-pressed'),'true');
        await week.press('Space');
        await page.waitForFunction(() => document.querySelector<HaButtonToggleGroup>('#bound-toggle-group')?.value === '1');
        assert.equal(await week.getAttribute('aria-pressed'),'true');
        await day.click();
        await page.waitForFunction(() => document.querySelector<HaButtonToggleGroup>('#bound-toggle-group')?.value === false);
        assert.equal(await day.getAttribute('aria-pressed'),'true');
        let requestCanceled = false;
        const listener = await group.evaluateHandle(host => {
          const outcome = {canceled:false};
          host.addEventListener('ha-button-toggle-request', event => { outcome.canceled = event.defaultPrevented; }, {once:true});
          return outcome;
        });
        try {
          await list.press('Enter');
          requestCanceled = (await listener.jsonValue()).canceled;
        } finally {
          await listener.dispose();
        }
        assert.equal(requestCanceled,true);
        assert.equal(await day.getAttribute('aria-pressed'),'true');
        assert.equal(await group.getAttribute('value'),null);
      });
      const interactiveList=await measure('interactiveList',()=>exerciseFrameworkInteractiveList(page));
      const tooltip=await measure('tooltip',()=>exerciseFrameworkTooltip(page));
      const transients=await measure('transients',()=>exerciseFrameworkTransients(page));
      const compact=await measure('compact',()=>exerciseFrameworkCompact(page));
      const settings=await measure('settings',()=>exerciseFrameworkSettings(page));
      const dashboardSidebar=await measure('dashboard-sidebar',()=>exerciseDashboardSidebar(page));
      const dialog=await measure('dialog',()=>exerciseFrameworkDialog(page,root,framework));
      const card=await measure('card',()=>exerciseFrameworkCard(page,root,framework));
      const layout=await measure('layout',()=>exerciseFrameworkLayout(page,root,framework));
      const feedback=await measure('feedback',()=>exerciseFrameworkFeedback(page,root,framework));
      const colorPicker=await measure('colorPicker',async()=>{
        const trigger=page.getByRole('button',{name:/^Installed color picker/u});
        await trigger.click();
        const palette=page.getByRole('dialog',{name:'Installed color picker',exact:true});
        const search=palette.getByRole('combobox',{name:'Search',exact:true});
        await search.fill('transparent');
        await palette.getByRole('status').filter({hasText:'No matching colors found'}).waitFor();
        assert.equal(await palette.getByRole('option').count(),0);
        await palette.getByRole('button',{name:'Clear search',exact:true}).press('Enter');
        assert.equal(await search.inputValue(),'');
        assert.equal(await search.evaluate(input=>input.matches(':focus')),true);
        await search.fill('rgb(34, 51, 68)');
        await palette.getByRole('option',{name:/Custom color.*rgb/u}).waitFor();
        await search.press('Enter');
        await palette.waitFor({state:'hidden'});
        await page.getByRole('button',{name:'Installed color picker #223344',exact:true}).waitFor();
        return {emptyStatus:true,clearRestoresFocus:true,controlledCustomColor:true};
      });
      const iconPicker=await measure('iconPicker',async()=>{
        const icon=page.locator('vyp-ha-picker [data-kind=icon]');
        await icon.locator('.trigger').click();
        const picker=icon.getByRole('dialog',{name:'Installed icon picker',exact:true});
        const search=picker.getByRole('combobox',{name:'Search',exact:true});
        await picker.locator('.group-title').filter({hasText:'Suggested'}).waitFor();
        await picker.getByRole('option',{name:'local:porch',exact:true}).waitFor();
        await page.emulateMedia({forcedColors:'active'});
        try {
          assert.equal(await picker.evaluate(el=>getComputedStyle(el).borderTopWidth),'1px');
          assert.deepEqual(await picker.getByRole('option',{name:'local:porch',exact:true}).evaluate(option=>{
            const style=getComputedStyle(option);
            return [style.outlineWidth,style.outlineOffset,style.borderRadius,style.outlineColor===style.color];
          }),['2px','-2px','4px',true]);
          await search.fill('lam');
          const lamp=picker.getByRole('option',{name:'Lamp',exact:true});
          await lamp.waitFor();
          await search.press('Home');
          assert.equal(await search.getAttribute('aria-activedescendant'),await lamp.getAttribute('id'));
          assert.equal(await search.evaluate(el=>el.matches(':focus')),true);
          assert.deepEqual(await lamp.evaluate(option=>{
            const style=getComputedStyle(option);
            const svg=option.querySelector('svg');
            if (!svg) throw new Error('The active option must render its supplied icon');
            return [style.outlineWidth,style.outlineOffset,style.outlineColor===style.color,
              getComputedStyle(svg).fill===style.color];
          }),['2px','-2px',true,true]);
          await search.fill('local');
          const clear=picker.getByRole('button',{name:'Clear search',exact:true});
          assert.deepEqual(await clear.evaluate(el=>{
            const ring=getComputedStyle(el,'::before');
            return [ring.height,ring.borderTopWidth,ring.borderTopStyle];
          }),['24px','1px','solid']);
          await picker.locator('.sheet-close').focus();
          assert.deepEqual(await picker.locator('.search').evaluate(el=>{
            const style=getComputedStyle(el);
            return [style.outlineWidth,style.outlineOffset];
          }),['2px','2px']);
          await clear.press('Enter');
          await picker.waitFor({state:'hidden'});
          assert.equal(await icon.locator('.trigger').evaluate(el=>el.matches(':focus')),true);
        } finally {
          await page.emulateMedia({forcedColors:null});
        }
        await icon.locator('.trigger').click();
        await picker.waitFor({state:'visible'});
        await search.fill('local');
        await picker.getByRole('option',{name:'local',exact:true}).waitFor();
        assert.equal(await picker.locator('.group-title').count(),0);
        assert.equal(await picker.getByRole('option',{name:'local:porch',exact:true}).count(),0);
        await search.fill('Blocked icon');
        await picker.getByRole('option',{name:'Blocked icon',exact:true}).waitFor();
        await search.press('Enter');
        assert.equal(await search.evaluate(input=>input.matches(':focus')),true);
        assert.equal(await search.inputValue(),'Blocked icon');
        await search.fill('Back arrow');
        await picker.getByRole('option',{name:'Back arrow',exact:true}).waitFor();
        await search.press('Enter');
        await picker.waitFor({state:'hidden'});
        await page.getByRole('button',{name:'Installed icon picker Back arrow',exact:true}).waitFor();
        return {literalIntent:true,vetoKeepsFocus:true,controlledValue:true,suggestions:true,forcedColors:true};
      });
      const navigationIcons=await assertBoundNavigationIcons(page);
      const nestedSelection=await page.locator('vyp-ha-tabs').evaluate(async host=>{
        const nested=document.createElement('vyp-ha-tabs');let bubbled=0;
        nested.slot=(host as HaTabs).state.selected!;
        nested.state={kind:'panels',label:'Nested package sections',selected:'start',items:[{id:'start',label:'Nested start',disabled:false,href:null},{id:'end',label:'Nested end',disabled:false,href:null}]};
        const observe=(event:Event)=>{if(event.composedPath()[0]===nested)bubbled++;};
        host.addEventListener('ha-selection-request',observe);
        try{host.append(nested);await nested.updateComplete;nested.shadowRoot!.querySelector<HTMLButtonElement>('#tab-end')!.click();return bubbled;}
        finally{host.removeEventListener('ha-selection-request',observe);nested.remove();}
      });
      assert.equal(nestedSelection,1);assert.equal(await page.getByLabel('Selection events').textContent(),'0');
      await page.getByRole('tab',{name:'Tasks',exact:true}).click();
      await page.getByRole('button',{name:'Add task',exact:true}).waitFor({state:'visible'});
      assert.equal(await page.getByLabel('Selection events').textContent(),'1');
      assert.equal(await page.locator('vyp-ha-tabs').getAttribute('state'),null);
      await page.getByRole('button',{name:'Switch language',exact:true}).click();
      await page.getByRole('tab',{name:'Tareas',exact:true}).waitFor({state:'visible'});
      await assertBoundNavigationIcons(page,true);
      assert.equal(await page.getByRole('tab',{name:'Tareas',exact:true}).getAttribute('aria-selected'),'true');
      await page.getByRole('button',{name:'Toggle theme',exact:true}).click();
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('vyp-ha-tabs')!.shadowRoot!.querySelector('.frame')!).backgroundColor==='rgb(20, 20, 20)');
      await page.getByRole('button',{name:'Toggle disabled',exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('vyp-ha-tabs')!.shadowRoot!.querySelector<HTMLButtonElement>('#tab-tasks')!.disabled);
      assert.equal(await page.getByRole('tab',{name:'Tareas',exact:true}).isDisabled(),true);
      assert.equal(await page.getByLabel('Selection events').textContent(),'1');
      await page.getByRole('button',{name:'Toggle disabled',exact:true}).click();
      await page.getByRole('tab',{name:'Resumen',exact:true}).focus();await page.keyboard.press('End');await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('output[aria-label="Selection events"]')!.textContent==='2');
      const retained=await page.locator('vyp-ha-tabs').elementHandle();assert.ok(retained);
      await page.getByRole('button',{name:'Toggle component',exact:true}).click();
      await page.locator('vyp-ha-tabs').waitFor({state:'detached'});
      await retained.evaluate(element=>element.shadowRoot!.querySelector<HTMLButtonElement>('#tab-tasks')!.click());
      assert.equal(await page.getByLabel('Selection events').textContent(),'2','Unmounted adapter must not invoke a retained callback');
      await page.getByRole('button',{name:'Toggle component',exact:true}).click();
      await page.getByRole('tab',{name:'Resumen',exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('output[aria-label="Selection events"]')!.textContent==='3');
      await page.getByRole('tab',{name:'Tareas',exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('output[aria-label="Selection events"]')!.textContent==='4');
      await page.getByRole('button',{name:'Add task',exact:true}).waitFor({state:'visible'});
      await mkdir(join(root,'test-results'),{recursive:true});
      await page.locator('vyp-ha-tabs').screenshot({path:join(root,'test-results','packed-'+framework+'-dark-es.png')});
      const textbox=page.getByRole('textbox',{name:'Nombre de la tarea',exact:true});
      assert.equal(await textbox.inputValue(),'Kitchen');
      assert.equal(await textbox.evaluate(control=>getComputedStyle(control).color),'rgb(235, 235, 235)');
      await page.locator('vyp-ha-field').screenshot({path:join(root,'test-results','packed-'+framework+'-field-dark-es.png')});
      await page.locator('#bound-submit').getByRole('button',{name:'Guardar tarea',exact:true}).waitFor();
      await page.locator('#bound-submit').screenshot({path:join(root,'test-results','packed-'+framework+'-button-dark-es.png')});
      await page.getByRole('combobox',{name:'Categoría',exact:true}).waitFor();
      await page.locator('#bound-category').screenshot({path:join(root,'test-results','packed-'+framework+'-select-dark-es.png')});
      await page.getByRole('button',{name:'Toggle category mode',exact:true}).click();await page.getByRole('button',{name:'Eliminar Mantenimiento',exact:true}).waitFor();
      await page.locator('#bound-category').screenshot({path:join(root,'test-results','packed-'+framework+'-select-multiple-dark-es.png')});
      await page.getByRole('button',{name:'Categoría',exact:true}).click();await page.getByRole('combobox',{name:'Buscar categorías',exact:true}).fill('comp');await page.getByRole('option',{name:'Compra',exact:true}).waitFor();await page.screenshot({path:join(root,'test-results','packed-'+framework+'-select-search-dark-es.png')});await page.keyboard.press('Escape');
      await page.getByRole('checkbox',{name:'Avisar al hogar',exact:true}).waitFor();
      await page.locator('#bound-checkbox').screenshot({path:join(root,'test-results','packed-'+framework+'-checkbox-dark-es.png')});
      await page.getByRole('button',{name:'Toggle partial',exact:true}).click();
      await page.waitForFunction(()=>Boolean((document.querySelector('#bound-checkbox') as HTMLElement).shadowRoot!.querySelector<HTMLInputElement>('input')!.indeterminate));
      await page.locator('#bound-checkbox').screenshot({path:join(root,'test-results','packed-'+framework+'-checkbox-partial-dark-es.png')});
      await textbox.fill('');await page.getByRole('button',{name:'Guardar tarea',exact:true}).click();
      assert.equal(await page.getByText('Introduce un valor.',{exact:true}).isVisible(),true);
      assert.equal(await page.locator('vyp-ha-field #error').evaluate(element=>getComputedStyle(element).color),'rgb(242, 139, 130)');
      await page.locator('vyp-ha-field').screenshot({path:join(root,'test-results','packed-'+framework+'-field-error-dark-es.png')});
      const notePage=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
      let textArea;
      try{
        notePage.on('pageerror',error=>errors.push(error.message));
        await notePage.goto('http://127.0.0.1:'+address.port+'/textarea.html');
        textArea=await exerciseFrameworkTextArea(notePage);
        await notePage.locator('vyp-ha-textarea').screenshot({path:join(root,'test-results','packed-'+framework+'-textarea-dark-es-390.png')});
      }finally{await notePage.close();}
      assert.deepEqual(errors,[]);
      console.log('Packed '+framework+' compiler, bindings and real Chromium lifecycle passed in '+Math.round(performance.now()-started)+'ms');
      return {framework,timingsMs,compiled:true,frozenOfflineInstall:true,noForeignFramework:true,candidateArchives,props:true,events:true,slots:true,disabled:true,runtimeSpanishAndTheme:true,keyboard:true,teardownAndRemount:true,nativeHostAttributes,navigationIcons,nestedSelectionIsolated:true,textArea,textField,button,disclosure,select,checkbox,binarySwitch,iconButton,radio,interactiveList,tooltip,transients,compact,settings,dashboardSidebar,dialog,card,layout,feedback,colorPicker,iconPicker,browser:browser.version(),errors};
    } finally {await page.close();await server.close();}
  };
  // Separate browser processes keep the two real keyboard and focus journeys isolated.
  const second=await browser.browserType().launch();
  try{
    const results=[];
    for(let offset=0;offset<prepared.length;offset+=2){
      const batch=await Promise.allSettled(prepared.slice(offset,offset+2).map((fixture,index)=>
        exercise(fixture,index===0?browser:second)));
      const failed=batch.find(result=>result.status==='rejected');
      if(failed?.status==='rejected')throw failed.reason;
      for(const result of batch)if(result.status==='fulfilled')results.push(result.value);
    }
    return results;
  }finally{
    await second.close();
  }
}
