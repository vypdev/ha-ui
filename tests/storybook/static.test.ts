import {exerciseFeedbackVisual} from './feedback-visual.ts';
import {exerciseInstalledFeedback} from '../consumers/feedback.ts';
import {exerciseLayoutVisual} from './layout-visual.ts';
import {exerciseInstalledLayout} from '../consumers/layouts.ts';
import {exerciseCardVisual} from './card-visual.ts';
import {exerciseInstalledCard} from '../consumers/cards.ts';
import {exerciseFieldVisual} from './field-visual.ts';
import {exerciseSelectVisual} from './select-visual.ts';
import {exerciseSelectMultipleAccessibility,exerciseSelectMultipleVisual} from './select-multiple-visual.ts';
import {exerciseSelectListVisual} from './select-list-visual.ts';
import {exerciseDialogVisual} from './dialog-visual.ts';
import {exerciseInstalledDialog} from '../consumers/dialogs.ts';
import {exerciseCatalogForms} from './form-lifecycle.ts';
import {exerciseButtonVisual} from './button-visual.ts';
import {exerciseNavigationOverflowVisual} from './navigation-overflow-visual.ts';
import {exerciseNavigationIconsVisual} from './navigation-icons-visual.ts';
import {waitForCatalogStory} from './lifecycle.ts';
import {exerciseNavigationVisual} from './navigation-visual.ts';
import {exerciseCheckboxVisual} from './checkbox-visual.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {preview} from 'vite';
import {chromium,type Locator,type Page} from 'playwright';
import {SET_CURRENT_STORY} from 'storybook/internal/core-events';
import type {Channel} from 'storybook/internal/channels';
import type {AxeResults} from 'axe-core';
import type {HaCheckbox} from '@vypdev/ha-ui/checkbox';
import type {HaTabs} from '@vypdev/ha-ui/tabs';
import type {HaSelect} from '@vypdev/ha-ui/select';
import type {HaTextField} from '@vypdev/ha-ui/field';

const require=createRequire(import.meta.url);

function auditCatalog(scope: Locator) {
  return scope.evaluate(async element => {
    const axe=(window as unknown as {axe:{reset:()=>void;run:(element:Element)=>Promise<AxeResults>}}).axe;
    axe.reset();
    const result=await axe.run(element);
    return {
      violations:result.violations.map(({id,help,nodes})=>({id,help,targets:nodes.map(node=>node.target)})),
      incomplete:result.incomplete.map(({id,nodes})=>({id,nodes:nodes.length})),
    };
  });
}

test('the complete static catalog works at the repository subpath with local assets and real production controls',{timeout:750_000},async t=>{
  const root=resolve(process.env.STORYBOOK_OUTPUT_DIR??'build/storybook'),output=resolve('test-results/storybook');await mkdir(output,{recursive:true});
  const index=JSON.parse(await readFile(resolve(root,'index.json'),'utf8'));
  const entries=Object.values(index.entries) as {id:string;type:string}[];
  assert.equal(entries.filter(entry=>entry.type==='story').length,311);assert.equal(entries.filter(entry=>entry.type==='docs').length,36);
  const fontFiles=(await readdir(resolve(root,'assets'))).filter(name=>/^NotoSansArabic-Regular-[A-Za-z0-9_-]+\.ttf$/u.test(name));
  assert.equal(fontFiles.length,1,'One local Arabic fallback is required');
  const font=JSON.parse(await readFile(resolve('docs/evidence/ha-card-reference.json'),'utf8')).arabicFont;
  assert.equal(createHash('sha256').update(await readFile(resolve(root,'assets',fontFiles[0]))).digest('hex'),font.sha256);
  const server=await preview({configFile:false,base:'/ha-ui/',appType:'mpa',build:{outDir:root},preview:{host:'127.0.0.1',port:0,headers:{'Cache-Control':'max-age=3600'}},logLevel:'error'});
  const denyExternal=createServer((_request,response)=>response.writeHead(403).end());
  denyExternal.on('connect',(_request,socket)=>socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'));
  let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
  try {
  const address=server.httpServer.address();assert.ok(address&&typeof address==='object');const origin='http://127.0.0.1:'+address.port;
  await once(denyExternal.listen(0,'127.0.0.1'),'listening');
  const proxyAddress=denyExternal.address();assert.ok(proxyAddress&&typeof proxyAddress==='object');
  // Keep the HTTP cache enabled while denying network traffic outside this exact preview origin.
  browser=await chromium.launch({proxy:{server:'http://127.0.0.1:'+proxyAddress.port,bypass:'<-loopback>,'+origin}});
  const errors:string[]=[],external:string[]=[],badAssets:string[]=[];
  const createContext=async()=>{const context=await browser!.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  context.on('request',request=>{const url=new URL(request.url());if(url.origin!==origin)external.push(url.origin+url.pathname);});
  context.on('page',page=>{page.on('pageerror',error=>errors.push(error.message));page.on('response',response=>{if(response.status()>=400)badAssets.push(response.status()+' '+new URL(response.url()).pathname);});});
  return context;};
  const context=await createContext();
  type Completion=Awaited<ReturnType<typeof waitForCatalogStory>>;
  const page=await context.newPage();const results:{story:string;locale:string;theme:string;width:number;a11yViolations:number;a11yIncomplete?:{id:string;nodes:number}[];automatic:Completion}[]=[];
  let interactionEvidence:{sameStoryRerender:{firstRun:Completion;secondRun:Completion;thirdRun:Completion};catalogForms:Awaited<ReturnType<typeof exerciseCatalogForms>>;dialog:Awaited<ReturnType<typeof exerciseInstalledDialog>>;card:Awaited<ReturnType<typeof exerciseInstalledCard>>;layout:Awaited<ReturnType<typeof exerciseInstalledLayout>>;feedback:Awaited<ReturnType<typeof exerciseInstalledFeedback>>}|undefined;
  let visualEvidence:{checkboxVisual:Awaited<ReturnType<typeof exerciseCheckboxVisual>>;navigationVisual:Awaited<ReturnType<typeof exerciseNavigationVisual>>;navigationIconsVisual:Awaited<ReturnType<typeof exerciseNavigationIconsVisual>>;navigationOverflowVisual:Awaited<ReturnType<typeof exerciseNavigationOverflowVisual>>;buttonVisual:Awaited<ReturnType<typeof exerciseButtonVisual>>;fieldVisual:Awaited<ReturnType<typeof exerciseFieldVisual>>;selectVisual:Awaited<ReturnType<typeof exerciseSelectVisual>>}|undefined;
  let selectMultipleVisual:Awaited<ReturnType<typeof exerciseSelectMultipleVisual>>|undefined;
  let selectListVisual:Awaited<ReturnType<typeof exerciseSelectListVisual>>|undefined;
  let dialogVisual:Awaited<ReturnType<typeof exerciseDialogVisual>>|undefined;
  let cardVisual:Awaited<ReturnType<typeof exerciseCardVisual>>|undefined;
  let feedbackVisual:Awaited<ReturnType<typeof exerciseFeedbackVisual>>|undefined;
  let layoutVisual:Awaited<ReturnType<typeof exerciseLayoutVisual>>|undefined;
    await t.test('all locale/theme/width accessibility combinations',{timeout:300_000},async()=>{
    // Two isolated contexts retain actual focus while bounding total matrix time.
    const dimensions:{locale:string;theme:string;width:number}[]=[];for(const locale of ['en','es'])for(const theme of ['light','dark'])for(const width of [360,960])dimensions.push({locale,theme,width});
    const matrixStories=['navigation-household-sections--long-labels','tabs-local-panels--unselected','forms-text-field--read-only','forms-text-field--error','forms-text-field--empty-optional','forms-text-field--focused-optional','home-assistant-dashboard-presentation--horizontal','home-assistant-dashboard-presentation--vertical','home-assistant-dashboard-presentation--unavailable','home-assistant-dashboard-presentation--heading-with-badge','home-assistant-dashboard-presentation--units','home-assistant-dashboard-presentation--right-to-left','home-assistant-pickers--entity','home-assistant-pickers--area','home-assistant-pickers--icon','home-assistant-pickers--color','home-assistant-pickers--missing-area','home-assistant-pickers--regional','tables-search-and-filters--default','tables-search-and-filters--active','tables-search-and-filters--open','tables-search-and-filters--loading','tables-search-and-filters--empty','tables-search-and-filters--error','tables-data-table--grouped','tables-data-table--selection','tables-data-table--compact','tables-data-table--empty','forms-date-range--empty','forms-date-range--open-calendar','forms-date-range--timed-range','forms-date-range--history-toolbar','forms-date-range--validation-error','forms-time-field--default','forms-time-field--empty','forms-time-field--milliseconds','forms-time-field--read-only','forms-time-field--error','forms-date-field--default','forms-date-field--empty','forms-date-field--open-calendar','forms-date-field--right-to-left','forms-date-field--error','forms-number-field--default','forms-number-field--error','forms-number-field--read-only','forms-slider--default','forms-slider--disabled','forms-slider--right-to-left','buttons-actions--variants','buttons-actions--loading','buttons-actions--disclosure','forms-select--default','forms-select--multiple','forms-select--single-list','forms-select--multiple-list','forms-checkbox--partial','forms-checkbox--long-label','forms-radio--default','forms-radio--independent','forms-radio--horizontal','lists-interactive-row--default','lists-interactive-row--with-secondary','lists-interactive-row--long-label','lists-list--default','lists-list--with-secondary','lists-list--long-label','forms-switch--default','forms-switch--long-label','forms-switch--hidden-label','buttons-icon-button--default','buttons-icon-button--toggle','buttons-icon-button--compact','navigation-household-sections--mixed','tabs-local-panels--icon-only','navigation-household-sections--overflow','tabs-local-panels--overflow','overlays-tooltip--default','overlays-tooltip--open','overlays-tooltip--long-help','overlays-menu--default','overlays-menu--open','overlays-menu--long-label','surfaces-expansion--default','surfaces-expansion--expanded','surfaces-expansion--with-actions','primitives-chip--status','primitives-chip--default','primitives-chip--input','primitives-chip--toolbar','primitives-badge--default','primitives-badge--command','primitives-badge--icon-only','overlays-dialog--alert','overlays-dialog--busy','surfaces-card--default','surfaces-card--with-actions','layout-row--with-action','layout-grid--default','feedback-status--error-notice','feedback-status--empty','feedback-status--loading','feedback-toast--inline','feedback-toast--viewport','feedback-toast--recovery','composition-settings--default','composition-settings--narrow','composition-settings--right-to-left','composition-settings--validation-error','composition-settings--pending','composition-settings--slim','feedback-progress--default','feedback-progress--empty','feedback-progress--complete','feedback-progress--indeterminate','feedback-progress--loading','feedback-progress--reduced-motion','composition-sections--default','composition-sections--masonry','composition-sections--double-width','composition-sections--narrow','composition-sections--rtl','composition-sections--dashboard','composition-sections--dense-dashboard','composition-sections--card-size','composition-sections--card-editor-layout','composition-application-shell--standalone','composition-application-shell--embedded','composition-application-shell--narrow','composition-application-cards--default','controls-button-toggle-group--icons','controls-button-toggle-group--full-width'];
    matrixStories.push('composition-general-settings--default','composition-sections--card-editor','composition-sections--card-editor-visibility','composition-sections--editable-dashboard','composition-sections--editable-dashboard-rtl');
    let next=0;
    const worker=async()=>{const matrixContext=await createContext();try{
    await matrixContext.addInitScript({path:require.resolve('axe-core/axe.min.js')});
    const page=await matrixContext.newPage();
    for(let job=next++;job<dimensions.length;job=next++){const {locale,theme,width}=dimensions[job];
    await page.setViewportSize({width,height:900});
    let previousRevision:number|undefined;
    for(const story of matrixStories) {
      if(previousRevision===undefined){
        await page.goto(origin+'/ha-ui/iframe.html?id='+story+'&viewMode=story&globals=locale:'+locale+';theme:'+theme+';width:'+(width===360?'narrow':'wide')+';motion:reduced');
      }else{
        // Use the manager's story selection event with the current preview globals.
        await page.evaluate(({event,storyId})=>{
          window.scrollTo(0,0);
          const preview=window as typeof window&{__STORYBOOK_ADDONS_CHANNEL__:Pick<Channel,'emit'>};
          preview.__STORYBOOK_ADDONS_CHANNEL__.emit(event,{storyId});
        },{event:SET_CURRENT_STORY,storyId:story});
      }
      const automatic=await waitForCatalogStory(page,story,previousRevision);
      previousRevision=automatic.revision;
      const frame=page.locator('.catalog-frame');await frame.waitFor();assert.equal(await frame.getAttribute('lang'),locale);assert.equal(await frame.getAttribute('data-theme'),theme);
      if(story.startsWith('composition-sections--editable-dashboard')) {
        assert.equal(await frame.locator('vyp-ha-sections[slot=section-3] vyp-ha-tile').count(),1);
        assert.equal(await frame.getByRole('button',{name:locale==='es'?'Crear sección':'Create section',exact:true}).count(),1);
      }
      let auditScope=frame;
      if(story==='composition-general-settings--default') {
        const generalAccessibility=await auditCatalog(frame);
        assert.deepEqual(generalAccessibility.violations,[],`${story} launch ${locale} ${theme} ${width}`);
        await frame.getByRole('button',{name:locale==='es'?'Editar':'Edit',exact:true}).click();
        auditScope=page.getByRole('dialog',{name:locale==='es'?'Editar Hogar de ejemplo':'Edit Example home',exact:true});
        assert.equal(await auditScope.evaluate(dialog=>dialog.matches(':modal')),true);
      }
      const cardEditor=story==='composition-sections--card-editor'||story==='composition-sections--card-editor-layout'||story==='composition-sections--card-editor-visibility';
      if(cardEditor) {
       await page.evaluate(()=>Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]));
       const launchAccessibility=await auditCatalog(frame);
       assert.deepEqual(launchAccessibility.violations,[],`${story} launch ${locale} ${theme} ${width}`);
       await page.getByRole('button',{name:locale==='es'?'Editar mosaico':'Edit tile',exact:true}).click();
       auditScope=page.getByRole('dialog',{name:locale==='es'?'Configuración de tarjeta Mosaico':'Tile card configuration',exact:true});
       // A native modal makes the background inert. Audit the launcher separately while it is active.
       assert.equal(await auditScope.evaluate(dialog=>dialog.matches(':modal')),true);
       if(story==='composition-sections--card-editor'){
        const groups=locale==='es'?['Contenido','Interacciones','Funcionalidades']:['Content','Interactions','Features'];
        for(const name of groups){
         const disclosure=page.getByRole('button',{name,exact:true});
         await disclosure.press('Enter');
         assert.equal(await disclosure.getAttribute('aria-expanded'),'true');
        }
       }
       if(story==='composition-sections--card-editor-visibility'){
        const conditions=locale==='es'?['Entidad de estado numérico','Pantalla','Hora','Usuario','Ubicación','Plantilla','Sol','Zona','Dispositivo']:
         ['Numeric entity state','Screen','Time','User','Location','Template','Sun','Zone','Device'];
        for(const name of conditions){
         await page.getByRole('button',{name:locale==='es'?'Añadir condición':'Add condition',exact:true}).press('Enter');
         await page.getByRole('menuitem',{name,exact:true}).click();
        }
        assert.equal(await page.getByRole('combobox',{name:locale==='es'?'Atributo':'Attribute',exact:true}).isDisabled(),true);
        assert.equal(await page.getByRole('checkbox',{name:locale==='es'?'Móvil':'Mobile',exact:true}).count(),1);
        assert.equal(await page.getByRole('switch',{name:locale==='es'?'Ausente':'Away',exact:true}).count(),1);
        const editorName=locale==='es'?'Valor de la plantilla':'Template value';
        const editors=frame.locator('vyp-catalog-template-editor');
        const requiredTemplate=editors.filter({has:page.getByRole('textbox',{name:editorName,exact:true}).and(page.locator('[aria-required=true]'))});
        const optionalTemplate=editors.filter({has:page.getByRole('textbox',{name:editorName,exact:true}).and(page.locator('[aria-required=false]'))});
        await optionalTemplate.getByRole('textbox',{name:editorName,exact:true}).waitFor();
        await requiredTemplate.getByRole('textbox',{name:editorName,exact:true}).fill('{{ true }}');
        await requiredTemplate.getByRole('button',{name:locale==='es'?'Activar las pruebas':'Enable testing',exact:true}).press('Enter');
        assert.equal(await page.getByRole('status',{name:locale==='es'?'Resultado de la plantilla':'Template result',exact:true}).innerText(),'true');
        assert.equal(await page.getByRole('combobox',{name:locale==='es'?'Condición':'Condition',exact:true}).isDisabled(),true);
       }
      }
      await page.waitForFunction(()=>{const controls=[...document.querySelectorAll('vyp-ha-tabs,vyp-ha-field,vyp-ha-date-field,vyp-ha-date-range-field,vyp-ha-tile,vyp-ha-heading,vyp-ha-state-display,vyp-ha-picker,vyp-ha-search-filters,vyp-ha-data-table,vyp-ha-time-field,vyp-ha-number-field,vyp-ha-slider,vyp-ha-toast,vyp-ha-button,vyp-ha-select,vyp-ha-checkbox,vyp-ha-switch,vyp-ha-icon-button,vyp-ha-radio,vyp-ha-radio-group,vyp-ha-interactive-row,vyp-ha-list,vyp-ha-tooltip,vyp-ha-menu,vyp-ha-expansion,vyp-ha-chip,vyp-ha-badge,vyp-ha-settings-section,vyp-ha-form-row,vyp-ha-page-actions,vyp-ha-progress,vyp-ha-sections,vyp-ha-sections-view,vyp-ha-section-size-picker,vyp-ha-section-card-editor,vyp-ha-visibility-editor,vyp-ha-app-shell,vyp-ha-card,vyp-ha-row,vyp-ha-grid,vyp-ha-feedback,vyp-ha-button-toggle-group')];return controls.length>0&&controls.every(control=>Boolean(control.shadowRoot?.childElementCount));});
      const motion=await page.locator('vyp-ha-tabs,vyp-ha-field,vyp-ha-date-field,vyp-ha-date-range-field,vyp-ha-tile,vyp-ha-heading,vyp-ha-state-display,vyp-ha-picker,vyp-ha-search-filters,vyp-ha-data-table,vyp-ha-time-field,vyp-ha-number-field,vyp-ha-slider,vyp-ha-toast,vyp-ha-button,vyp-ha-select,vyp-ha-checkbox,vyp-ha-switch,vyp-ha-icon-button,vyp-ha-radio,vyp-ha-radio-group,vyp-ha-interactive-row,vyp-ha-list,vyp-ha-tooltip,vyp-ha-menu,vyp-ha-expansion,vyp-ha-chip,vyp-ha-badge,vyp-ha-settings-section,vyp-ha-form-row,vyp-ha-page-actions,vyp-ha-progress,vyp-ha-sections,vyp-ha-sections-view,vyp-ha-section-size-picker,vyp-ha-section-card-editor,vyp-ha-visibility-editor,vyp-ha-app-shell,vyp-ha-card,vyp-ha-row,vyp-ha-grid,vyp-ha-feedback,vyp-ha-button-toggle-group').evaluateAll(elements=>elements.map(element=>({tag:element.localName,value:getComputedStyle(element).getPropertyValue('--vyp-ha-motion-duration').trim(),switchDuration:element.localName==='vyp-ha-switch'?getComputedStyle(element.shadowRoot!.querySelector('.switch')!).transitionDuration:element.localName==='vyp-ha-icon-button'?getComputedStyle(element.shadowRoot!.querySelector('.surface')!).transitionDuration:null})));
      // The compiled CSS can serialize a zero duration in either unit.
      assert.ok(motion.every(row=>row.value==='0ms'||row.value==='0s'),JSON.stringify({story,motion}));
      for(const row of motion)if(['vyp-ha-switch','vyp-ha-icon-button'].includes(row.tag))assert.ok(row.switchDuration==='0s'||row.switchDuration==='0ms');
      for(const duration of await page.locator('vyp-ha-chip,vyp-ha-badge').evaluateAll(elements=>elements.map(host=>getComputedStyle(host.shadowRoot!.querySelector('.primary,.remove,.badge,.content')!).transitionDuration)))assert.ok(duration.split(',').every(value=>value.trim()==='0s'||value.trim()==='0ms'),'The actual shipped compact controls retain stronger zero motion in the reduced catalog profile');
      if(story.startsWith('forms-radio--')||story==='composition-sections--card-editor-layout')for(const duration of await page.locator('vyp-ha-button').evaluateAll(elements=>elements.map(host=>getComputedStyle(host.shadowRoot!.querySelector('.surface')!).transitionDuration)))assert.ok(duration==='0s'||duration==='0ms');
      if(story.startsWith('overlays-tooltip--')){
       const durations=await page.locator('vyp-ha-tooltip').evaluateAll(elements=>elements.flatMap(host=>{const surface=(host as HTMLElement&{descriptionElement:HTMLElement}).descriptionElement,style=getComputedStyle(surface),button=host.querySelector('vyp-ha-button')!.shadowRoot!.querySelector('.surface')!;return[style.transitionDuration,style.animationDuration,getComputedStyle(button).transitionDuration];}));assert.ok(durations.every(value=>value.split(',').every(time=>Number.parseFloat(time)===0)),JSON.stringify({story,durations}));
      }
      if(story.startsWith('overlays-menu--')){
       const durations=await page.locator('vyp-ha-menu').evaluateAll(elements=>elements.flatMap(host=>{const trigger=host.shadowRoot!.querySelector('[data-trigger]')!,nodes=[trigger.shadowRoot!.querySelector('.surface')!,...host.shadowRoot!.querySelectorAll('[data-item]')];return nodes.map(element=>getComputedStyle(element).transitionDuration);}));assert.ok(durations.every(value=>value.split(',').every(time=>Number.parseFloat(time)===0)),JSON.stringify({story,durations}));
      }
      if(story.startsWith('surfaces-expansion--')){
       const durations=await page.locator('vyp-ha-expansion').evaluateAll(elements=>elements.flatMap(host=>['.content','.chevron'].map(selector=>getComputedStyle(host.shadowRoot!.querySelector(selector)!).transitionDuration)));assert.ok(durations.every(value=>value.split(',').every(time=>Number.parseFloat(time)===0)),JSON.stringify({story,durations}));
      }
      if(story.startsWith('feedback-progress--')){
       const durations=await page.locator('vyp-ha-progress').evaluateAll(elements=>elements.flatMap(host=>{const bar=host.shadowRoot!.querySelector('.progress-bar')!,indicator=bar.querySelector('.indicator')!;return[getComputedStyle(indicator).transitionDuration,getComputedStyle(indicator).animationDuration,getComputedStyle(bar,'::after').animationDuration];}));
       assert.ok(durations.every(value=>value.split(',').every(time=>Number.parseFloat(time)===0)),JSON.stringify({story,durations}));
      }
      if(story.startsWith('lists-')){
       const rowMotion=await page.locator('vyp-ha-interactive-row').evaluateAll(elements=>elements.map(host=>['.surface','.hover','.press'].map(selector=>{const [element,pseudo]=selector.split('::');const target=host.shadowRoot!.querySelector(element)!;return getComputedStyle(target,pseudo?'::'+pseudo:null).transitionDuration;})));
       for(const values of rowMotion)for(const duration of values)assert.ok(duration.split(',').every(value=>value.trim()==='0s'||value.trim()==='0ms'));
      }
      const radioMotion=await page.locator('vyp-ha-radio').evaluateAll(elements=>elements.map(host=>getComputedStyle(host.shadowRoot!.querySelector('.control')!).transitionDuration));for(const duration of radioMotion)assert.ok(duration.split(',').every(value=>value.trim()==='0s'||value.trim()==='0ms'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No document-level horizontal clipping');
      await page.evaluate(()=>Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]));assert.equal(await page.evaluate(()=>document.fonts.check('14px Roboto')),true);
      const accessibility=await auditCatalog(auditScope);const violations=accessibility.violations;
      assert.deepEqual(violations,[],story+' '+locale+' '+theme+' '+width);
      if(story==='navigation-household-sections--long-labels') {
        const last=page.getByRole('link').last();await last.focus();const box=await last.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=width+1,'Overflow destination scrolls into view: '+JSON.stringify({box,width,locale,theme}));
      }
      if(story.startsWith('forms-text-field'))await page.screenshot({path:resolve(output,(story.endsWith('--error')?'error-':'field-')+locale+'-'+theme+'-'+width+'.png')});
      if(story==='buttons-actions--loading')assert.equal(await page.locator('vyp-ha-button .spinner svg').evaluate(element=>getComputedStyle(element).animationName),'none');
      if(story.startsWith('forms-checkbox'))await page.screenshot({path:resolve(output,story+'-'+locale+'-'+theme+'-'+width+'.png')});
      if(story.startsWith('forms-select'))await page.screenshot({path:resolve(output,story+'-'+locale+'-'+theme+'-'+width+'.png')});
      if(story.startsWith('buttons-'))await page.screenshot({path:resolve(output,story+'-'+locale+'-'+theme+'-'+width+'.png')});
      if(story.startsWith('overlays-dialog')){assert.equal(await page.locator('vyp-ha-dialog dialog').evaluate(element=>element.matches(':modal')),true);await page.screenshot({path:resolve(output,story+'-'+locale+'-'+theme+'-'+width+'.png')});}
      if(story.startsWith('surfaces-card')){assert.equal(await page.getByRole('article').count(),1);await page.screenshot({path:resolve(output,story+'-'+locale+'-'+theme+'-'+width+'.png')});}
      if(story==='layout-row--with-action')assert.equal(await page.getByRole('listitem').count(),1);
      if(story==='layout-grid--default'){
       const columns=await page.locator('vyp-ha-grid [part=grid]').evaluate(element=>getComputedStyle(element).gridTemplateColumns.split(' ').length);
       assert.equal(columns,width===360?1:3);
      }
      if(story==='feedback-status--error-notice')assert.equal(await page.locator('vyp-ha-feedback').getByRole('alert').count(),1);
      if(story==='feedback-status--empty')assert.equal(await page.locator('vyp-ha-feedback').getByRole('heading',{level:2}).count(),1);
      if(story==='feedback-status--loading')assert.equal(await page.locator('vyp-ha-feedback .spinner svg').evaluate(element=>getComputedStyle(element).animationName),'none');
      results.push({story,locale,theme,width,a11yViolations:violations.length,...(story.startsWith('lists-')||story.startsWith('overlays-tooltip--')||story.startsWith('overlays-menu--')||story.startsWith('surfaces-expansion--')?{a11yIncomplete:accessibility.incomplete}:{}),automatic});
    }
    }}finally{await matrixContext.close();}};
    await Promise.all([worker(),worker()]);
    results.sort((a,b)=>a.locale.localeCompare(b.locale)||a.theme.localeCompare(b.theme)||a.width-b.width||a.story.localeCompare(b.story));
    const uniqueCases=new Set(results.map(({story,locale,theme,width})=>JSON.stringify([story,locale,theme,width])));
    assert.equal(uniqueCases.size,dimensions.length*matrixStories.length,'Every selected story must run for each locale, theme and width');
    });
    await t.test('catalog controls, native forms and projected interactions',{timeout:120_000},async()=>{
    await page.goto(origin+'/ha-ui/iframe.html?id=forms-text-field--default&viewMode=story');
    await page.waitForFunction(()=>document.querySelector('[role=status]')?.textContent?.includes('Example submitted: Kitchen'));
    const input=page.getByRole('textbox',{name:'Task name',exact:true});await input.fill('Laundry');await page.waitForFunction(()=>(document.querySelector('vyp-ha-field') as HaTextField).value==='Laundry');
    await page.getByRole('button',{name:'Submit example'}).click();await page.getByText('Example submitted: Laundry',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Reset draft'}).click();await page.waitForFunction(()=>(document.querySelector('vyp-ha-field') as HaTextField).value==='Kitchen');
    await input.fill('');await page.getByRole('button',{name:'Submit example'}).click();await page.getByText('Enter a task name.',{exact:true}).waitFor();
    await page.screenshot({path:resolve(output,'field-native-invalid.png')});
    await page.goto(origin+'/ha-ui/iframe.html?id=forms-select--default&viewMode=story');
    await page.waitForFunction(()=>(document.querySelector('vyp-ha-select') as HaSelect)?.value===false);
    const selection=page.getByRole('combobox',{name:'Category',exact:true});await selection.click();await page.getByRole('option',{name:'Maintenance',exact:true}).click();await page.waitForFunction(()=>(document.querySelector('vyp-ha-select') as HaSelect).value===1);
    await selection.focus();await page.keyboard.press('o');await page.keyboard.press('Tab');await page.waitForFunction(()=>(document.querySelector('vyp-ha-select') as HaSelect).value===false);
    await page.getByRole('button',{name:'Save category',exact:true}).click();await page.getByText('Saved: [["category","false"]]',{exact:true}).waitFor();
    await page.goto(origin+'/ha-ui/iframe.html?id=forms-select--multiple&viewMode=story');
    await waitForCatalogStory(page,'forms-select--multiple');await page.getByRole('button',{name:'Remove Shopping',exact:true}).click();await page.getByRole('button',{name:'Category',exact:true}).click();await page.getByRole('option',{name:'Other',exact:true}).click();await page.waitForFunction(()=>JSON.stringify((document.querySelector('vyp-ha-select') as HaSelect).value)==='[1,false]');
    await page.getByRole('button',{name:'Save category',exact:true}).click();await page.getByText('Saved: [["category","1"],["category","false"]]',{exact:true}).waitFor();
    await page.goto(origin+'/ha-ui/iframe.html?id=forms-checkbox--default&viewMode=story');
    await page.waitForFunction(()=>(document.querySelector('vyp-ha-checkbox') as HaCheckbox)?.checked===false);
    const checkbox=page.getByRole('checkbox',{name:'Notify household',exact:true});await checkbox.focus();await page.keyboard.press('Space');await page.waitForFunction(()=>(document.querySelector('vyp-ha-checkbox') as HaCheckbox).checked);
    await page.getByRole('button',{name:'Save notification',exact:true}).click();await page.getByText('Saved: [["notify","on"]]',{exact:true}).waitFor();await page.getByRole('button',{name:'Reset notification',exact:true}).click();await page.waitForFunction(()=>(document.querySelector('vyp-ha-checkbox') as HaCheckbox).checked===false);
    await page.goto(origin+'/ha-ui/iframe.html?id=forms-checkbox--required&viewMode=story');
    await page.getByText('Select this option.',{exact:true}).waitFor();await page.getByRole('checkbox',{name:'Notify household',exact:true}).click();await page.getByRole('button',{name:'Save notification',exact:true}).click();await page.getByText('Saved: [["notify","on"]]',{exact:true}).waitFor();
    await page.goto(origin+'/ha-ui/iframe.html?id=tabs-local-panels--default&viewMode=story');
    await page.waitForFunction(()=>(document.querySelector('vyp-ha-tabs') as HaTabs)?.state?.selected==='tasks');
    await page.getByRole('tab',{name:'Tasks',exact:true}).focus();await page.keyboard.press('Home');await page.keyboard.press('Enter');
    await page.getByRole('tabpanel',{name:'Overview'}).waitFor({state:'visible'});
    await page.keyboard.press('ArrowRight');assert.equal(await page.getByRole('tab',{name:'Tasks',exact:true}).evaluate(element=>element===(element.getRootNode() as ShadowRoot).activeElement),true);
    assert.equal(await page.getByRole('tab',{name:'Overview',exact:true}).getAttribute('aria-selected'),'true');await page.keyboard.press('Enter');
    await page.getByRole('tabpanel',{name:'Tasks'}).waitFor({state:'visible'});
    await page.goto(origin+'/ha-ui/?path=/story/forms-text-field--default');
    const iframe=await page.locator('#storybook-preview-iframe').elementHandle();assert.ok(iframe);const liveFrame=await iframe.contentFrame();assert.ok(liveFrame);
    const firstRun=await waitForCatalogStory(liveFrame,'forms-text-field--default');
    await page.getByRole('button',{name:'Reload story',exact:true}).click();const secondRun=await waitForCatalogStory(liveFrame,'forms-text-field--default',firstRun.revision);
    await page.getByRole('button',{name:'Reload story',exact:true}).click();const thirdRun=await waitForCatalogStory(liveFrame,'forms-text-field--default',secondRun.revision);
    const sameStoryRerender={firstRun,secondRun,thirdRun};
    await page.goto(origin+'/ha-ui/?path=/docs/forms-text-field--docs');
    const docs=page.frameLocator('#storybook-preview-iframe');await docs.getByRole('heading',{name:'Text field',exact:true}).waitFor();
    await page.screenshot({path:resolve(output,'manager-autodocs.png')});
    await docs.locator('textarea[id$="-forms-text-field--default-value"]').fill('Catalog control update');
    await page.waitForFunction(()=>{const frame=document.querySelector<HTMLIFrameElement>('#storybook-preview-iframe')!;return (frame.contentDocument!.querySelector('vyp-ha-field') as HaTextField).value==='Catalog control update';});
    await page.getByText('Light',{exact:true}).click();await page.getByText('Dark',{exact:true}).click();
    await page.getByText('English',{exact:true}).click();await page.getByText('Español',{exact:true}).click();
    await page.getByText('Wide',{exact:true}).click();await page.getByText('Narrow',{exact:true}).click();
    await page.getByText('System',{exact:true}).click();await page.getByText('Reduced',{exact:true}).click();
    await page.waitForFunction(()=>{const frame=document.querySelector<HTMLIFrameElement>('#storybook-preview-iframe')!,main=frame.contentDocument!.querySelector<HTMLElement>('main.catalog-frame')!;return main?.lang==='es'&&main.dataset.theme==='dark'&&main.dataset.motion==='reduced'&&main.style.maxWidth==='360px';});
    await page.screenshot({path:resolve(output,'manager-controls-dark-es.png')});
    const catalogForms=await exerciseCatalogForms(page,origin);
    await page.goto(origin+'/ha-ui/iframe.html?id=overlays-dialog--default&viewMode=story');await waitForCatalogStory(page,'overlays-dialog--default');
    const dialog=await exerciseInstalledDialog(page);
    await page.goto(origin+'/ha-ui/iframe.html?id=surfaces-card--default&viewMode=story');await waitForCatalogStory(page,'surfaces-card--default');
    const card=await exerciseInstalledCard(page);
    await page.goto(origin+'/ha-ui/iframe.html?id=layout-grid--default&viewMode=story');await waitForCatalogStory(page,'layout-grid--default');
    const layout=await exerciseInstalledLayout(page);
    await page.goto(origin+'/ha-ui/iframe.html?id=feedback-status--default&viewMode=story');await waitForCatalogStory(page,'feedback-status--default');
    const feedback=await exerciseInstalledFeedback(page);
    interactionEvidence={sameStoryRerender,catalogForms,dialog,card,layout,feedback};
    });
    assert.ok(interactionEvidence,'Complete catalog interactions are required');
    // Independent pages prevent a timed-out family from navigating the next family's page.
    // The top-level 750s budget, original inventories and all raster/style assertions are retained.
    async function originalFamily<T>(name:string,run:(page:Page)=>Promise<T>):Promise<T>{
      let result:T|undefined;
      await t.test(name,{timeout:120_000},async phase=>{
        const familyPage=await context.newPage();phase.after(()=>familyPage.close());
        result=await run(familyPage);
      });
      assert.ok(result!==undefined,name+' must produce its complete original evidence');return result;
    }
    visualEvidence={
      checkboxVisual:await originalFamily('original HA checkbox states',page=>exerciseCheckboxVisual(page,origin,output)),
      navigationVisual:await originalFamily('original HA text navigation',page=>exerciseNavigationVisual(page,origin,output)),
      navigationIconsVisual:await originalFamily('original HA navigation icons',page=>exerciseNavigationIconsVisual(page,origin,output)),
      navigationOverflowVisual:await originalFamily('original HA navigation overflow',page=>exerciseNavigationOverflowVisual(page,origin,output)),
      buttonVisual:await originalFamily('original HA button states',page=>exerciseButtonVisual(page,origin,output)),
      fieldVisual:await originalFamily('original HA text-field states',page=>exerciseFieldVisual(page,origin,output)),
      selectVisual:await originalFamily('original HA single picker and open-menu accessibility',page=>exerciseSelectVisual(page,origin,output)),
    };
    const selectMultipleAccessibility=await originalFamily('open multiple-search dialog accessibility',page=>exerciseSelectMultipleAccessibility(page,origin,output));
    selectMultipleVisual=await originalFamily('original HA multiple chips and search paint',page=>exerciseSelectMultipleVisual(page,origin,output,selectMultipleAccessibility));
    selectListVisual=await originalFamily('original HA visible radio and checkbox lists',page=>exerciseSelectListVisual(page,origin,output));
    dialogVisual=await originalFamily('original HA modal surfaces, footer commands and scroll states',page=>exerciseDialogVisual(page,origin,output));
    cardVisual=await originalFamily('original HA card surfaces, heading geometry and projected action paint',page=>exerciseCardVisual(page,origin,output));
    layoutVisual=await originalFamily('original HA list rows and Lovelace layout',page=>exerciseLayoutVisual(page,origin,output));
    feedbackVisual=await originalFamily('original HA notices, empty surfaces and loading indicators',page=>exerciseFeedbackVisual(page,origin,output));
    assert.ok(feedbackVisual,'Original feedback visuals are required');
    assert.ok(layoutVisual,'Original layout visuals are required');
    assert.ok(cardVisual,'Original card visuals are required');
    assert.ok(visualEvidence,'Every established original HA visual family is required');assert.ok(selectMultipleVisual,'Original multiple chip/search visuals are required');assert.ok(selectListVisual,'Original visible-list visuals are required');assert.ok(dialogVisual,'Original dialog visuals are required');
    assert.deepEqual(external,[],'The static catalog must not load external assets or telemetry');assert.deepEqual(badAssets,[]);assert.deepEqual(errors,[]);
    await writeFile(resolve(output,'evidence.json'),JSON.stringify({subpath:'/ha-ui/',storyCount:entries.filter(entry=>entry.type==='story').length,docsCount:entries.filter(entry=>entry.type==='docs').length,matrix:results,keyboard:true,nativeForm:true,selectForms:{typedDropdownTypeahead:true,multipleRepeatedEntries:true},checkboxForms:{nativeSpace:true,labelClick:true,requiredValidation:true,controlledReset:true},localRoboto:true,...interactionEvidence,...visualEvidence,selectMultipleVisual,selectListVisual,dialogVisual,cardVisual,layoutVisual,feedbackVisual,managerDocs:true,managerControls:true,buttonReducedMotionVerified:true,external,badAssets,errors},null,2)+'\n');
  }finally {
    try{await browser?.close();}
    finally{
      await Promise.all([server.httpServer,denyExternal].filter(listener=>listener.listening).map(listener=>
        new Promise<void>((done,reject)=>listener.close(error=>error?reject(error):done()))));
    }
  }
});
