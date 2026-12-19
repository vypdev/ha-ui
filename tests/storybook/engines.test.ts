import {parse as parseYaml,stringify as writeYaml} from 'yaml';
import type {HaDataTable} from '@vypdev/ha-ui/data-table';
import type {HaSelect} from '@vypdev/ha-ui/select';
import type {HaVisibilityEditor} from '@vypdev/ha-ui/visibility';
import type {HaSections, HaSectionsView, HaSectionSizePicker} from '@vypdev/ha-ui/sections';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import test from 'node:test';
import {chromium,devices,firefox,webkit,type Locator,type Page} from 'playwright';
import {exerciseInstalledCard} from '../consumers/cards.ts';
import {exerciseInstalledCheckbox} from '../consumers/checkboxes.ts';
import {exerciseInstalledDialog} from '../consumers/dialogs.ts';
import {exerciseInstalledFeedback} from '../consumers/feedback.ts';
import {exerciseInstalledDecimalField} from '../consumers/fields.ts';
import {exerciseInstalledImplicitSubmit} from '../consumers/implicit-submit.ts';
import {exerciseInstalledLayout} from '../consumers/layouts.ts';
import {exerciseInstalledNavigationOverflow} from '../consumers/navigation-overflow.ts';
import {exerciseInstalledSelect} from '../consumers/selects.ts';
import {exerciseCatalogForms} from './form-lifecycle.ts';
import {waitForCatalogStory} from './lifecycle.ts';
import {exerciseCatalogTextAreas} from './textareas.ts';
import {isolatedMacFirefoxHome} from '../consumers/browser-environment.ts';

async function visit(page:Page,origin:string,story:string,globals=''){
 await page.goto(origin+'/ha-ui/iframe.html?id='+story+'&viewMode=story'+globals);
 await waitForCatalogStory(page,story);
}

async function localizedPanels(page:Page,origin:string){
 const story='tabs-local-panels--default';
 await visit(page,origin,story,'&globals=locale:es;theme:dark;width:narrow;motion:reduced');
 const frame=page.locator('main.catalog-frame');
 assert.equal(await frame.getAttribute('lang'),'es');
 assert.equal(await frame.getAttribute('data-theme'),'dark');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 const overview=page.getByRole('tab',{name:'Resumen',exact:true});
 await page.getByRole('tab',{name:'Tareas',exact:true}).focus();await page.keyboard.press('Home');
 assert.equal(await overview.getAttribute('aria-selected'),'false');
 await page.keyboard.press('Enter');await page.getByRole('tabpanel',{name:'Resumen',exact:true}).waitFor();
 return{spanish:true,dark:true,narrow:true,reducedMotion:true,keyboardAndPanel:true};
}

async function sectionSizePicker(page: Page, origin: string) {
 const viewports = [[1728, 996, 490], [390, 840, 362], [320, 840, 292]];
 const measurements = [];
 for (const [width, height, pickerWidth] of viewports) {
  await page.setViewportSize({width, height});
  await visit(page, origin, 'composition-sections--card-size', '&globals=locale:en;theme:light;motion:reduced');
  const picker = page.locator('vyp-ha-section-size-picker');
  await picker.locator('[part=preview]').waitFor();
  // Match the native editor panel's 14px compact insets instead of the catalog frame's 16px.
  await picker.evaluate(host => {host.closest('main')!.style.paddingInline = '14px';});
  const preview = (await picker.locator('[part=preview]').boundingBox())!;
  const horizontal = (await picker.locator('[part=columns]').boundingBox())!;
  const vertical = (await picker.locator('[part=rows]').boundingBox())!;
  const precision = (await picker.locator('[part=precision]').boundingBox())!;
  assert.deepEqual([preview.width, preview.height, horizontal.width, horizontal.height,
   vertical.width, vertical.height, precision.width, precision.height],
  [pickerWidth - 60, 242, pickerWidth - 60, 36, 36, 242, 36, 36]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  measurements.push({viewport: [width, height], picker: [pickerWidth, 286], preview: [preview.width, preview.height]});
 }

 const picker = page.locator('vyp-ha-section-size-picker');
 const columns = picker.getByRole('slider', {name: 'Columns'});
 const rows = picker.getByRole('slider', {name: 'Rows'});
 await picker.evaluate(host => {
  host.dataset.requests = '0';
  host.addEventListener('ha-section-size-request', () => {host.dataset.requests = String(Number(host.dataset.requests) + 1);});
 });
 const width = (await columns.boundingBox())!;
 await page.mouse.move(width.x + width.width / 2, width.y + width.height / 2);
 await page.mouse.down();
 await page.mouse.move(width.x + width.width * .75, width.y + width.height / 2, {steps: 3});
 await page.waitForFunction(() => document.querySelector('vyp-ha-section-size-picker')!.shadowRoot!
  .querySelector('[part=columns]')!.getAttribute('aria-valuenow') === '9');
 assert.equal(await picker.getAttribute('data-requests'), '0');
 assert.equal(await page.evaluate(() => document.querySelector<HaSectionSizePicker>('vyp-ha-section-size-picker')!.state.size.columns), 6);
 await page.mouse.up();
 assert.equal(await picker.getAttribute('data-requests'), '1');
 assert.equal(await page.evaluate(() => document.querySelector<HaSectionSizePicker>('vyp-ha-section-size-picker')!.state.size.columns), 9);
 await picker.getByRole('button', {name: 'Precise sizing'}).click();
 await columns.press('ArrowLeft');
 assert.equal(await columns.getAttribute('aria-valuenow'), '8');
 await rows.press('End');
 assert.equal(await rows.getAttribute('aria-valuenow'), '8');
 await page.getByRole('switch', {name: 'Full width'}).click();
 assert.equal(await columns.getAttribute('aria-valuetext'), 'Full width');
 await page.getByRole('switch', {name: 'Fit to content'}).click();
 assert.equal(await rows.getAttribute('aria-valuetext'), 'Fit to content');
 await page.getByRole('switch', {name: 'Recommended size'}).click();
 assert.deepEqual(await page.evaluate(() => document.querySelector<HaSectionSizePicker>('vyp-ha-section-size-picker')!.state.size), {columns: 6, rows: 2});
 await page.setViewportSize({width: 360, height: 760});
 return {measurements, pointerPreviewAndCommit: true, keyboardPrecision: true, recommendedAndAutomaticSizes: true};
}

async function sectionCardEditor(page: Page, origin: string) {
 const viewports = [[1728, 996, 1024, 502], [390, 840, 390, 362], [320, 840, 320, 292]];
 await page.setViewportSize({width: 1728, height: 996});
 await visit(page, origin, 'composition-sections--card-editor-layout', '&globals=locale:es;theme:dark;motion:reduced');
 const trigger = page.getByRole('button', {name: 'Editar mosaico'});
 await trigger.press('Enter');
 const dialog = page.getByRole('dialog', {name: 'Configuración de tarjeta Mosaico'});
 const host = page.locator('vyp-ha-section-card-editor');
 const picker = host.locator('vyp-ha-section-size-picker');
 const save = page.getByRole('button', {name: 'Guardar'});
 const width = picker.getByRole('slider', {name: 'Ancho'});
 await width.waitFor();
 const measured = [];
 for (const [viewportWidth, viewportHeight, dialogWidth, pickerWidth] of viewports) {
  await page.setViewportSize({width: viewportWidth, height: viewportHeight});
  const surface = (await dialog.boundingBox())!;
  const size = (await picker.boundingBox())!;
  const preview = (await host.locator('[slot=preview]').boundingBox())!;
  const footer = (await dialog.locator('[part=footer]').boundingBox())!;
  assert.equal(surface.width, dialogWidth);
  assert.equal(surface.y, viewportWidth === 1728 ? 40 : 0);
  assert.equal(await dialog.evaluate(node => getComputedStyle(node).borderRadius), viewportWidth === 1728 ? '24px' : '0px');
  if (viewportWidth !== 1728) assert.equal(surface.height, viewportHeight);
  // Gecko reports tiny float differences for descendants of fractional grid tracks.
  assert.ok(Math.abs(size.width - pickerWidth) < .125 && Math.abs(size.height - 286) < .125);
  assert.equal(preview.x > size.x, true);
  assert.equal(viewportWidth === 1728 ? preview.y < size.y : preview.y > size.y + size.height, true);
  assert.ok(Math.abs(footer.height - 68) < .125, JSON.stringify({viewportWidth, footer}));
  if (viewportWidth === 320) {
   const codeLabelFits = await host.locator('.code-toggle').locator('.label').evaluate(label =>
    label.scrollWidth <= label.clientWidth && label.scrollHeight <= label.clientHeight);
   assert.equal(codeLabelFits, true, 'The code action remains readable at 320 px');
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  measured.push({viewport: [viewportWidth, viewportHeight], dialog: [surface.width, surface.height],
   picker: [size.width, size.height], previewPosition: viewportWidth === 1728 ? 'beside editor' : 'after editor',
   footerHeight: footer.height});
 }
 assert.equal(await save.getAttribute('aria-disabled'), 'true');
 await width.press('ArrowRight');
 assert.equal(await width.getAttribute('aria-valuenow'), '9');
 assert.equal(await save.getAttribute('aria-disabled'), 'false');
 await page.getByRole('tab', {name: 'Visibilidad'}).click();
 await page.getByRole('button', {name: 'Añadir condición'}).click();
 await page.getByRole('menuitem', {name: 'Estado de la entidad', exact:true}).click();
 await page.getByText('Configuración no válida', {exact:true}).waitFor();
 await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
 await dialog.waitFor({state: 'hidden'});
 assert.equal(await trigger.evaluate(button => button.matches(':focus')), true);
 await trigger.press('Enter');
 assert.equal(await width.getAttribute('aria-valuenow'), '6');
 await width.press('ArrowRight');
 await save.click();
 await dialog.waitFor({state: 'hidden'});
 await trigger.press('Enter');
 assert.equal(await width.getAttribute('aria-valuenow'), '9');
 await page.keyboard.press('Escape');
 await dialog.waitFor({state: 'hidden'});
 await page.setViewportSize({width: 360, height: 760});
 return {measured, keyboard: true, canceledDraft: true, savedDraft: true, focusRestored: true};
}

async function tileConfiguration(page: Page, origin: string) {
 await page.setViewportSize({width: 1728, height: 996});
 await visit(page, origin, 'composition-sections--card-editor', '&globals=locale:es;theme:light;motion:reduced');
 const trigger = page.getByRole('button', {name: 'Editar mosaico', exact: true});
 const dialog = page.getByRole('dialog', {name: 'Configuración de tarjeta Mosaico', exact: true});
 const save = page.getByRole('button', {name: 'Guardar', exact: true});
 const editor = page.locator('vyp-ha-section-card-editor');
 const configuration = editor.locator('[slot=configuration]');
 const tile = editor.locator('[slot=preview] vyp-ha-tile');
 const entity = configuration.locator('vyp-ha-picker').first();
 const group = (name: string) => configuration.locator('vyp-ha-expansion').filter({has: page.getByRole('button', {name, exact: true})});
 const disclosure = (name: string) => configuration.getByRole('button', {name, exact: true});
 const chooseEntity = async (label: RegExp) => {
  await entity.locator('[part=trigger]').click();
  await entity.getByRole('option', {name: label}).click();
 };
 await trigger.click();
 await entity.locator('[part=trigger]').waitFor();
 const initial = (await dialog.boundingBox())!;
 assert.equal(initial.width, 1024);
 const collapsed: {height: number; width: number; y: number}[] = [];
 for (const name of ['Contenido', 'Interacciones', 'Funcionalidades']) {
  const control = disclosure(name);
  assert.equal(await control.getAttribute('aria-expanded'), 'false');
  const {height, width, y} = (await group(name).boundingBox())!;
  assert.equal(height, 50);
  assert.equal(width, 502);
  collapsed.push({height, width, y});
 }
 assert.deepEqual(collapsed.slice(1).map(({y}, index) => y - collapsed[index].y), [74, 74]);
 await chooseEntity(/Medidor de potencia/u);
 assert.equal(await tile.locator('[part=state]').textContent(), '21,5\u00a0W');
 await disclosure('Funcionalidades').click();
 await group('Funcionalidades').getByText('No hay funcionalidades disponibles para esta entidad.').waitFor();
 await chooseEntity(/Luz de lectura/u);
 const features = group('Funcionalidades');
 await features.getByRole('switch', {name: 'Brillo de la luz'}).click();
 assert.equal(await tile.getByRole('slider', {name: 'Brillo de la luz'}).inputValue(), '55');
 await features.getByRole('combobox', {name: 'Posición de funcionalidades'}).click();
 await features.getByRole('option', {name: 'En línea'}).click();
 assert.equal(await tile.locator('vyp-ha-slider').getAttribute('slot'), 'inline-features');
 await disclosure('Contenido').click();
 const content = group('Contenido');
 await content.getByRole('button', {name: 'Personalizado', exact: true}).click();
 await content.getByRole('textbox', {name: 'Nombre'}).fill('Mosaico de prueba');
 await content.getByRole('switch', {name: 'Mostrar imagen de entidad'}).click();
 await tile.locator('img[slot=icon]').evaluate(image => (image as HTMLImageElement).decode());
 assert.equal((await tile.locator('img[slot=icon]').boundingBox())!.width, 36);
 await content.getByRole('switch', {name: 'Ocultar estado'}).click();
 assert.equal(await tile.locator('[part=state]').count(), 0);
 await content.getByRole('switch', {name: 'Mostrar verticalmente'}).click();
 assert.equal(await tile.locator('vyp-ha-slider').getAttribute('slot'), null);
 await content.getByRole('switch', {name: 'Ocultar estado'}).click();
 await disclosure('Interacciones').click();
 const interactions = group('Interacciones');
 await interactions.getByRole('combobox', {name: 'Comportamiento del toque del icono'}).click();
 await interactions.getByRole('option', {name: 'Alternar', exact: true}).click();
 await tile.getByRole('button', {name: 'Alternar', exact: true}).click();
 assert.equal(await tile.locator('[part=state]').textContent(), 'Apagado');
 await page.getByRole('tab', {name: 'Diseño', exact: true}).click();
 await page.getByRole('tab', {name: 'Configuración', exact: true}).click();
 assert.equal(await content.getByRole('textbox', {name: 'Nombre'}).inputValue(), 'Mosaico de prueba');
 const showCode = page.getByRole('button', {name: 'Mostrar editor de código'});
 await showCode.click();
 const code = page.getByRole('textbox', {name: 'Código de configuración de la tarjeta'});
 const config = parseYaml(await code.inputValue());
 assert.equal(config.showEntityPicture, true);
 assert.equal(config.featurePosition, 'bottom');
 await code.fill('{');
 assert.equal(await save.getAttribute('aria-disabled'), 'true');
 await code.fill(JSON.stringify({...config, name: 'Cambios guardados'}));
 await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
 await dialog.waitFor({state: 'hidden'});
 const dashboard = page.locator('vyp-ha-tile').first();
 assert.equal(await dashboard.locator('[part=label]').textContent(), 'Luz de lectura');
 assert.equal(await trigger.evaluate(button => button.matches(':focus')), true);
 await page.setViewportSize({width: 390, height: 844});
 await trigger.press('Enter');
 const compact = (await dialog.boundingBox())!;
 assert.equal(compact.width, 390);
 await chooseEntity(/Medidor de potencia/u);
 await save.click();
 await dialog.waitFor({state: 'hidden'});
 assert.equal(await dashboard.locator('[part=state]').textContent(), '21,5\u00a0W');
 assert.equal(await trigger.evaluate(button => button.matches(':focus')), true);
 assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
 await page.setViewportSize({width: 360, height: 760});
 return {desktop: [initial.width, initial.height], compact: [compact.width, compact.height], collapsed, entityPicker: true,
  picture: true, tapAction: true, featureReflow: true, codeValidation: true, canceled: true, saved: true, focusRestored: true};
}

async function tileVisibility(page:Page, origin:string) {
 await page.setViewportSize({width:1728,height:996});
 await visit(page,origin,'composition-sections--card-editor-visibility','&globals=locale:es;theme:dark;motion:reduced');
 const trigger=page.getByRole('button',{name:'Editar mosaico',exact:true});
 const modal=page.getByRole('dialog',{name:'Configuración de tarjeta Mosaico',exact:true});
 const add=page.getByRole('button',{name:'Añadir condición',exact:true});
 const save=page.getByRole('button',{name:'Guardar',exact:true});
 const editor=page.locator('vyp-ha-visibility-editor');
 const summary=editor.locator('vyp-ha-feedback[part=summary]');
 const rect=async(locator:Locator)=>{const box=await locator.boundingBox(); assert.ok(box); return box;};
 await trigger.click();
 await page.getByText('Visibilidad actual: Visible',{exact:true}).waitFor();
 const empty={dialog:await rect(modal),summary:await rect(summary),add:await rect(add)};
 assert.equal(empty.dialog.width,1024);
 assert.equal(empty.summary.width,502);
 await add.press('ArrowDown');
 await page.getByRole('menuitem',{name:'Entidad de estado numérico',exact:true}).click();
 const heading=page.getByRole('button',{name:'Estado numérico',exact:true});
 assert.equal(await heading.getAttribute('aria-expanded'),'true');
 const attr=page.getByRole('combobox',{name:'Atributo',exact:true});
 assert.equal(await attr.isDisabled(),true);
 assert.equal(await save.getAttribute('aria-disabled'),'true');
 const above=page.getByRole('spinbutton',{name:'Por encima de',exact:true});
 const below=page.getByRole('spinbutton',{name:'Por debajo de',exact:true});
 const numeric={dialog:await rect(modal),summary:await rect(summary),row:await rect(editor.locator('[part=condition]')),
  fields:{above:await rect(above),below:await rect(below)}};
 await page.getByRole('button',{name:'Entidad Selecciona una entidad',exact:true}).click();
 await page.getByRole('option',{name:/Medidor de potencia/u}).click();
 await above.fill('20');
 await below.fill('22');
 await page.getByText('Visibilidad actual: Visible',{exact:true}).waitFor();
 await above.fill('21.5');
 await page.getByText('Visibilidad actual: Oculta',{exact:true}).waitFor();
 assert.equal(await page.locator('vyp-ha-tile').count(),2);
 await editor.evaluate(host=>{host.closest('section')!.dir='rtl';});
 assert.equal(await editor.evaluate(host=>getComputedStyle(host).direction),'rtl');
 assert.equal(await below.inputValue(),'22');
 await page.setViewportSize({width:390,height:844});
 assert.equal((await rect(modal)).width,390);
 await save.click();
 await modal.waitFor({state:'hidden'});
 assert.equal(await page.locator('vyp-ha-tile').count(),1);
 await trigger.press('Enter');
 await page.getByText('Visibilidad actual: Oculta',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Menú de la condición · Estado numérico',exact:true}).click();
 await page.getByRole('menuitem',{name:'Eliminar',exact:true}).click();
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 await modal.waitFor({state:'hidden'});
 assert.equal(await page.locator('vyp-ha-tile').count(),1);
 await page.setViewportSize({width:360,height:760});
 return {empty,numeric,attributeDisabledWithoutEntity:true,strictThreshold:true,retainedInRtl:true,hiddenAfterSave:true,cancelRetainedHidden:true};
}

async function tileViewerVisibility(page:Page, origin:string) {
 await page.setViewportSize({width:1728,height:996});
 await visit(page,origin,'composition-sections--card-editor-visibility','&globals=locale:es;theme:dark;motion:reduced');
 const launch=page.getByRole('button',{name:'Editar mosaico',exact:true});
 const save=page.getByRole('button',{name:'Guardar',exact:true});
 const modal=page.getByRole('dialog',{name:'Configuración de tarjeta Mosaico',exact:true});
 const visibility=(visible:boolean)=>page.getByText('Visibilidad actual: '+(visible?'Visible':'Oculta'),{exact:true});
 const add=async(label:string)=>{
  await page.getByRole('button',{name:'Añadir condición',exact:true}).press('Enter');
  await page.getByRole('menuitem',{name:label,exact:true}).click();
 };
 const panel=async(label:string)=>{
  const row=page.locator('vyp-ha-visibility-editor [part=condition]').filter({has:page.getByRole('button',{name:label,exact:true})});
  const box=await row.boundingBox(); assert.ok(box);
  return {width:box.width,height:box.height};
 };
 await launch.click();
 await add('Pantalla');
 await page.getByRole('checkbox',{name:'Escritorio (mín.: 1024px)',exact:true}).press('Space');
 await visibility(false).waitFor();
 const geometry={screen:await panel('Pantalla'),user:{width:0,height:0},location:{width:0,height:0},time:{width:0,height:0}};
 const widths=[[1023,false],[1024,true],[1279,true],[1280,false],[1160,true]] as const;
 for(const [width,visible] of widths) {
  await page.setViewportSize({width,height:996});
  await visibility(visible).waitFor();
 }
 await save.click();
 await modal.waitFor({state:'hidden'});
 const dashboardTile=page.locator('vyp-catalog-visibility-environment > section > vyp-ha-sections vyp-ha-tile');
 await dashboardTile.waitFor();
 await page.setViewportSize({width:390,height:844});
 await dashboardTile.waitFor({state:'hidden'});
 await page.setViewportSize({width:1160,height:996});
 await dashboardTile.waitFor();
 await launch.press('Enter');
 await add('Usuario');
 await page.getByRole('checkbox',{name:'Residente de casa',exact:true}).press('Space');
 await visibility(true).waitFor();
 geometry.user=await panel('Usuario');
 await add('Ubicación');
 const locationFields=await page.locator('.visibility-location').evaluate(form=>Array.from(form.children,field=>{
  const {width,height,y}=field.getBoundingClientRect();
  return {width,height,y};
 }));
 assert.deepEqual(locationFields.map(field=>field.width),[476,476,476]);
 const nativeLocationHeights=[130.3984375,193.5859375,104.7734375];
 for (const [index,field] of locationFields.entries()) {
  assert.ok(Math.abs(field.height-nativeLocationHeights[index])<.125);
  if(index) assert.ok(Math.abs(field.y-locationFields[index-1].y-locationFields[index-1].height-24)<.125);
 }
 await page.getByRole('button',{name:'Añadir objetivo',exact:true}).click();
 const categories=page.getByRole('group',{name:'Filtrar objetivos por categoría'});
 assert.deepEqual(await categories.getByRole('button').allTextContents().then(labels=>labels.map(label=>label.trim())),
  ['Entidades','Dispositivos','Áreas','Etiquetas']);
 await categories.getByRole('button',{name:'Áreas',exact:true}).click();
 await page.getByRole('option',{name:'Planta baja · Planta',exact:true}).waitFor();
 await page.getByRole('option',{name:'Barrio (pasiva)',exact:true}).waitFor({state:'hidden'});
 await categories.getByRole('button',{name:'Entidades',exact:true}).click();
 await page.getByRole('option',{name:'Planta baja · Planta',exact:true}).waitFor({state:'hidden'});
 await page.getByRole('option',{name:'Barrio (pasiva)',exact:true}).click();
 await visibility(true).waitFor();
 await page.getByRole('radio',{name:'Zona que aparece como su estado',exact:true}).press('Space');
 await visibility(false).waitFor();
 await page.getByText('Las zonas pasivas solo coinciden',{exact:false}).waitFor();
 geometry.location=await panel('Ubicación');
 const matchOptions=await page.locator('.visibility-location vyp-ha-radio-group').locator('[part=option]').evaluateAll(options=>
  options.map(option=>{const box=option.getBoundingClientRect();return {x:box.x,y:box.y,width:box.width,height:box.height};}));
 assert.equal(matchOptions.length,2);
 assert.equal(matchOptions[0].x,matchOptions[1].x);
 assert.equal(matchOptions[0].width,476);
 assert.equal(matchOptions[1].width,476);
 assert.ok(matchOptions[1].y-matchOptions[0].y>=matchOptions[0].height+11.5);
 await add('Hora');
 const after=page.getByRole('group',{name:'Después de',exact:true});
 await after.getByRole('spinbutton',{name:'Minutos',exact:true}).fill('30');
 await page.keyboard.press('Tab');
 geometry.time=await panel('Hora');
 const timeFields=await page.locator('.visibility-time').evaluate(form=>Array.from(form.children,field=>{
  const {width,height,y}=field.getBoundingClientRect();return {width,height,y};
 }));
 assert.deepEqual(timeFields.map(field=>field.width),[476,476,476]);
 assert.ok(Math.abs(timeFields[0].height-78.4)<.125&&Math.abs(timeFields[1].height-78.4)<.125);
 assert.ok(Math.abs(timeFields[2].height-302.4)<.125);
 assert.ok(Math.abs(timeFields[1].y-timeFields[0].y-timeFields[0].height-24)<.125);
 assert.ok(Math.abs(timeFields[2].y-timeFields[1].y-timeFields[1].height-24)<.125);
 await page.getByRole('button',{name:'Mostrar editor de código',exact:true}).click();
 const code=parseYaml(await page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true}).inputValue());
 assert.deepEqual(code.visibility,[
  {condition:'screen',media_query:'(min-width: 1024px) and (max-width: 1279px)'},
  {condition:'user',users:['resident']},
  {condition:'location',target:{entity_id:['zone.neighborhood']},match_mode:'active_zone'},
  {condition:'time',after:'08:30',before:'17:00'},
 ]);
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 await modal.waitFor({state:'hidden'});
 await dashboardTile.waitFor();
 return {geometry,screenResults:widths,savedResized:true,viewer:true,passiveMode:true,time:true,cancel:true};
}

async function tileServerVisibility(page:Page, origin:string) {
 await page.setViewportSize({width:1728,height:996});
 await visit(page,origin,'composition-sections--card-editor-visibility','&globals=locale:es;theme:dark;motion:reduced');
 const modal=page.getByRole('dialog',{name:'Configuración de tarjeta Mosaico',exact:true});
 const add=async(label:string)=>{
  await page.getByRole('button',{name:'Añadir condición',exact:true}).press('Enter');
  const option=page.getByRole('menuitem',{name:label,exact:true});
  await option.waitFor();
  assert.equal(await page.getByRole('menuitem').count(),13);
  await option.click();
  const row=page.locator('vyp-ha-visibility-editor [part=condition]').filter({has:page.getByRole('button',{name:label,exact:true})});
  const box=await row.boundingBox(); assert.ok(box);
  return {width:box.width,height:box.height};
 };
 const choose=async(label:string,value:string)=>{
  await page.getByRole('combobox',{name:label,exact:true}).click();
  await page.getByRole('option',{name:value,exact:true}).click();
 };
 const pick=async (label:RegExp,option:string)=>{
  await page.getByRole('button',{name:label}).click();
  await page.getByRole('option',{name:option,exact:true}).click();
 };
 await page.getByRole('button',{name:'Editar mosaico',exact:true}).click();
 const template=await add('Plantilla');
 const source=page.getByRole('textbox',{name:'Valor de la plantilla',exact:true});
 const typeTemplate=async (value:string)=>{
  await source.press('ControlOrMeta+a');
  await source.pressSequentially(value);
 };
 await typeTemplate('{{ false or false }}');
 await page.getByRole('button',{name:'Buscar y reemplazar',exact:true}).click();
 await page.getByRole('textbox',{name:'Buscar',exact:true}).fill('false');
 await page.getByRole('textbox',{name:'Reemplazar',exact:true}).fill('true');
 await page.getByRole('button',{name:/^reemplazar todo$/iu}).click();
 assert.equal(await source.innerText(),'{{ true or true }}');
 const expand=page.getByRole('button',{name:'Entrar en pantalla completa',exact:true});
 await expand.click();
 const expanded=page.getByRole('dialog',{name:'Valor de la plantilla',exact:true});
 await expanded.getByRole('textbox',{name:'Valor de la plantilla',exact:true}).waitFor();
 const fullscreen=await expanded.boundingBox(); assert.ok(fullscreen);
 await expanded.getByRole('button',{name:'Salir de pantalla completa',exact:true}).click();
 await expanded.waitFor({state:'hidden'});
 assert.equal(await expand.evaluate(button=>button.matches(':focus')),true);
 await typeTemplate('{{ true }}');
 await page.getByRole('button',{name:'Activar las pruebas',exact:true}).press('Enter');
 const status=page.getByRole('status',{name:'Resultado de la plantilla',exact:true});
 assert.equal(await status.innerText(),'true');
 await typeTemplate('{{ user }}');
 assert.equal(await status.innerText(),'Esta expresión se evalúa en Home Assistant.');
 await typeTemplate('{{ false }}');
 assert.equal(await status.innerText(),'false');
 await typeTemplate('{{ true }}');
 const sun=await add('Sol');
 await choose('Tiempo antes (opcional)','Más tarde');
 const hours=page.getByRole('group',{name:'Tiempo antes (opcional)',exact:true}).getByRole('spinbutton',{name:'Horas',exact:true});
 await hours.fill('24');
 await page.keyboard.press('Tab');
 const zone=await add('Zona');
 await pick(/^Entidad con la ubicación /u,'Residente de casa');
 await pick(/^Zona Selecciona una entidad$/u,'Casa');
 const device=await add('Dispositivo');
 assert.equal(await page.getByRole('combobox',{name:'Condición',exact:true}).isDisabled(),true);
 await pick(/^Dispositivo Selecciona un dispositivo$/u,'Luz de lectura');
 await choose('Condición','Está encendida');
 await page.getByText('Visibilidad actual: Visible',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Mostrar editor de código',exact:true}).click();
 const code=page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true});
 const yaml=await code.inputValue();
 assert.ok(yaml.startsWith('entity:'));
 assert.deepEqual(parseYaml(yaml).visibility,[
  {condition:'template',value_template:'{{ true }}'},
  {condition:'sun',before:'sunrise',before_offset:86400},
  {condition:'zone',entity_id:'person.resident',zone:'zone.home'},
  {condition:'device',device_id:'reading-light',domain:'light',type:'is_on',entity_id:'light.reading'},
 ]);
 await code.fill(yaml.replace('before_offset: 86400','before_offset: 82800'));
 assert.equal(await code.getAttribute('aria-invalid'),'false');
 await page.getByRole('button',{name:'Guardar',exact:true}).click();
 await modal.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Editar mosaico',exact:true}).press('Enter');
 await page.getByRole('button',{name:'Mostrar editor de código',exact:true}).click();
 assert.equal(parseYaml(await code.inputValue()).visibility[1].before_offset,82800);
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 await modal.waitFor({state:'hidden'});
 return {geometry:{template,sun,zone,device},templateConsole:true,templateSearch:true,fullscreen,deviceDependent:true,yamlSaved:true};
}

async function tileVisibilityTouch(page:Page,origin:string){
 await visit(page,origin,'composition-sections--card-editor-visibility','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
 const launcher=page.getByRole('button',{name:'Editar mosaico',exact:true});
 const modal=page.getByRole('dialog',{name:'Configuración de tarjeta Mosaico',exact:true});
 await launcher.tap();
 await page.getByRole('button',{name:'Añadir condición',exact:true}).tap();
 await page.getByRole('menuitem',{name:'Dispositivo',exact:true}).tap();
 const condition=page.getByRole('combobox',{name:'Condición',exact:true});
 assert.equal(await condition.isDisabled(),true);
 await page.getByRole('button',{name:'Dispositivo Selecciona un dispositivo',exact:true}).tap();
 await page.getByRole('option',{name:'Luz de lectura',exact:true}).tap();
 await condition.tap();
 await page.getByRole('option',{name:'Está encendida',exact:true}).tap();
 await page.getByRole('button',{name:'Mostrar editor de código',exact:true}).tap();
 const code=page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true});
 const yaml=await code.inputValue();
 assert.deepEqual(parseYaml(yaml).visibility,[{condition:'device',device_id:'reading-light',domain:'light',type:'is_on',entity_id:'light.reading'}]);
 await code.fill(yaml.replace('type: is_on','type: is_off'));
 const frame=await page.evaluate(()=>({width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth}));
 assert.equal((await modal.boundingBox())?.width,frame.width);
 assert.ok(frame.documentWidth<=frame.width);
 await page.getByRole('button',{name:'Guardar',exact:true}).tap();
 await modal.waitFor({state:'hidden'});
 await launcher.tap();
 await page.getByRole('button',{name:'Mostrar editor de código',exact:true}).tap();
 assert.equal(parseYaml(await code.inputValue()).visibility[0].type,'is_off');
 await visit(page,origin,'forms-select--multiple','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
 const field=page.locator('vyp-ha-select');
 assert.deepEqual(await field.evaluate(select=>(select as HaSelect).value),[1,'1']);
 await field.getByRole('button',{name:'Categoría',exact:true}).tap();
 await field.getByRole('option',{name:'Otra',exact:true}).tap();
 assert.deepEqual(await field.evaluate(select=>(select as HaSelect).value),[1,'1',false]);
 return {deviceProfile:'iPhone 13',physical:false,frame,touchActions:true,yamlSaved:true,multipleSelection:true};
}

async function tileVisibilityOrder(page:Page,origin:string){
 await page.setViewportSize({width:1728,height:996});
 await visit(page,origin,'composition-sections--card-editor-visibility','&globals=locale:es;theme:dark;motion:reduced');
 const launcher=page.getByRole('button',{name:'Editar mosaico',exact:true});
 const modal=page.getByRole('dialog',{name:'Configuración de tarjeta Mosaico',exact:true});
 const showCode=page.getByRole('button',{name:'Mostrar editor de código',exact:true});
 const code=page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true});
 const row=(name:string)=>page.getByRole('button',{name,exact:true});
 const handle=(name:string)=>row('Mover · '+name);
 const box=async(locator:Locator)=>{const rect=await locator.boundingBox();assert.ok(rect);return rect;};
 const drag=async(name:string,target:string,cancel=false)=>{
  const source=handle(name),destination=row(target);
  await source.scrollIntoViewIfNeeded();
  await destination.scrollIntoViewIfNeeded();
  const from=await box(source),to=await box(destination);
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
  await page.mouse.down();
  await page.mouse.move(to.x+to.width/2,to.y+to.height/4,{steps:10});
  await page.locator('[part=drag-preview]:popover-open').waitFor();
  await page.locator('[data-visibility-drop]').waitFor();
  if(cancel)await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.locator('[part=drag-preview]:popover-open').waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-visibility-drop]').count(),0);
 };
 const screen={condition:'screen',media_query:'(min-width: 1px)'};
 const template={condition:'template',value_template:'{{ true }}'};
 const sun={condition:'sun',before:'sunrise'};
 const zone={condition:'zone',entity_id:'person.resident',zone:'zone.home'};
 await launcher.click();await showCode.click();
 await code.fill(writeYaml({...parseYaml(await code.inputValue()),visibility:[screen,template,{condition:'and',conditions:[sun,zone]}]}));
 assert.equal(await code.getAttribute('aria-invalid'),'false');
 await row('Mostrar editor visual').click();
 await row('Y').click();
 const dimension=await box(handle('Plantilla'));
 assert.deepEqual([dimension.width,dimension.height],[32,32]);
 await drag('Zona','Sol');
 await drag('Plantilla','Pantalla');
 await drag('Zona','Plantilla');
 await drag('Pantalla','Sol');
 await handle('Pantalla').press('Alt+ArrowDown');
 await drag('Plantilla','Zona',true);
 await showCode.click();
 assert.deepEqual(parseYaml(await code.inputValue()).visibility,[zone,template,{condition:'and',conditions:[sun,screen]}]);
 await row('Guardar').click();
 await modal.waitFor({state:'hidden'});
 await launcher.click();await showCode.click();
 assert.deepEqual(parseYaml(await code.inputValue()).visibility,[zone,template,{condition:'and',conditions:[sun,screen]}]);
 await row('Cancelar').click();
 await modal.waitFor({state:'hidden'});
 return {handle:[dimension.width,dimension.height],nested:true,root:true,inAndOut:true,keyboard:true,cancel:true,saved:true};
}

async function tileVisibilityOrderTouch(page:Page,origin:string){
 await visit(page,origin,'composition-sections--card-editor-visibility','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 const code=page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true});
 const rule={condition:'template',value_template:'{{ true }}'};
 await button('Editar mosaico').tap();await button('Mostrar editor de código').tap();
 await code.fill(writeYaml({...parseYaml(await code.inputValue()),visibility:[rule,{condition:'and',conditions:[]}]}));
 await button('Mostrar editor visual').tap();await button('Y').tap();
 const group=page.locator('vyp-ha-visibility-editor vyp-ha-visibility-editor');
 const target=group.getByRole('button',{name:'Añadir condición',exact:true});
 await target.scrollIntoViewIfNeeded();
 const start=await button('Mover · Plantilla').boundingBox();
 const end=await target.boundingBox();
 assert.ok(start&&end);
 const from={x:start.x+start.width/2,y:start.y+start.height/2};
 const to={x:end.x+end.width/2,y:end.y+end.height/2};
 const touch=await page.context().newCDPSession(page);
 try{
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
  await group.locator('[data-visibility-drop]').waitFor();
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }finally{await touch.detach();}
 await page.waitForFunction(()=>{
  const root=document.querySelector<HaVisibilityEditor>('.tile-visibility > vyp-ha-visibility-editor');
  const nested=root?.querySelector<HaVisibilityEditor>('vyp-ha-visibility-editor');
  return root?.state?.rows.length===1 && nested?.state?.rows[0]?.label==='Plantilla';
 });
 await group.locator('[data-visibility-drop]').waitFor({state:'hidden'});
 await button('Mostrar editor de código').press('Enter');
 assert.deepEqual(parseYaml(await code.inputValue()).visibility,[{condition:'and',conditions:[rule]}]);
 return {engine:'chromium',viewport:page.viewportSize(),physical:false,emptyGroup:true,touch:true};
}

async function sectionReordering(page: Page, origin: string) {
 await page.setViewportSize({width:360,height:760});
 await visit(page,origin,'composition-sections--dashboard','&globals=locale:en;theme:light;motion:reduced');
 const view=page.locator('vyp-ha-sections-view');
 const group=view.locator('vyp-ha-sections[slot=climate]');
 const other=view.locator('vyp-ha-sections[slot=lighting]');
 await view.locator('vyp-ha-sections:is([slot=climate],[slot=lighting])').evaluateAll(elements=>elements.forEach(element=>{
  const section=element as HaSections;
  const tileId=section.slot+'-tile';
  section.querySelector('[slot=tile]')?.setAttribute('slot',tileId);
  section.state={...section.state,items:section.state.items.map(item=>{
   const id=item.id==='tile'?tileId:item.id;
   return {...item,id,reorderLabel:'Move '+id};
  })};
 }));
 await view.evaluate(element=>{
  const dashboard=element as HaSectionsView;
  dashboard.state={...dashboard.state,items:dashboard.state.items.map(item=>({...item,reorderLabel:'Move '+item.id,
   transferLabel:'Move to '+item.id}))};
 });
 const positions=(scope:Locator)=>scope.evaluate(element=>Array.from(element.shadowRoot!.querySelectorAll('[data-order-id]'),node=>{
  const {left,top}=node.getBoundingClientRect();
  return {id:node.getAttribute('data-order-id'),left,top};
 }));
 async function preview(scope:Locator,from:string,to:string,destinationScope=scope) {
  const handle=scope.getByRole('button',{name:'Move '+from,exact:true});
  const target=destinationScope.locator('[data-order-id="'+to+'"]');
  await target.scrollIntoViewIfNeeded();
  const before=await positions(destinationScope);
  const source=(await handle.boundingBox())!,destination=(await target.boundingBox())!;
  const originCell=scope.locator('[data-order-id="'+from+'"]');
  const holder=(await originCell.boundingBox())!;
  await page.mouse.move(source.x+source.width/2,source.y+source.height/2);
  await page.mouse.down();
  await page.mouse.move(destination.x+destination.width/2,destination.y+destination.height/2,{steps:6});
  const indicator=scope===destinationScope ? target.and(scope.locator('[data-order-target]'))
   : destinationScope.locator('.transfer-placeholder[aria-hidden=true]');
  await indicator.waitFor();
  if(scope!==destinationScope) assert.equal(await originCell.evaluate(element=>element.getBoundingClientRect().height),0);
  const floating=scope.locator('[data-order-id="'+from+'"] > .order-content:popover-open');
  const dragged=(await floating.boundingBox())!;
  assert.ok(Math.abs(dragged.x-holder.x-(destination.x+destination.width/2-source.x-source.width/2))<1);
  assert.ok(Math.abs(dragged.y-holder.y-(destination.y+destination.height/2-source.y-source.height/2))<1);
  assert.equal(await floating.evaluate(element=>getComputedStyle(element).pointerEvents),'none');
  const after=await positions(destinationScope);
  assert.notDeepEqual(after,before);
  assert.deepEqual(after.map(item=>item.id),before.map(item=>item.id));
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await indicator.waitFor({state:'detached'});
  assert.equal(await floating.count(),0);
  assert.deepEqual(await positions(destinationScope),before);
 }
 await preview(group,'heading','climate-tile');
 await preview(view,'climate','lighting');
 await preview(group,'climate-tile','heading',other);
 await view.evaluate(element=>{
  const pane=document.createElement('div');
  pane.id='section-scroll-pane';
  pane.style.cssText='block-size:240px;overflow:auto;scrollbar-width:none;overscroll-behavior:contain';
  element.before(pane);
  pane.append(element);
 });
 const pane=page.locator('#section-scroll-pane');
 const source=await view.getByRole('button',{name:'Move climate',exact:true}).boundingBox();
 const destination=await view.locator('[data-order-id="entry"]').boundingBox();
 const viewport=await pane.boundingBox();
 assert.ok(source&&destination&&viewport&&destination.y>viewport.y+viewport.height);
 await page.mouse.move(source.x+source.width/2,source.y+source.height/2);
 await page.mouse.down();
 await page.mouse.move(viewport.x+viewport.width/2,viewport.y+viewport.height-26,{steps:6});
 await view.locator('[data-order-id="entry"][data-order-target]').waitFor();
 assert.ok(await pane.evaluate(element=>element.scrollTop)>0);
 await page.keyboard.press('Escape');
 await page.mouse.up();
 assert.equal(await view.locator('[data-order-target]').count(),0);
 return {cardsReflowBeforeDrop:true,sectionsReflowBeforeDrop:true,receivingSectionReflowsBeforeDrop:true,
  readingOrderPreserved:true,escapeRestoresPositions:true,sectionsAutoScrollUnderHeldPointer:true,
  dragOverlayTracksMouse:true};
}

const subpath='/ha-ui/';
const mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
 '.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png'};
async function serveStatic(build:string){
 const server=createServer(async(request,response)=>{
  const path=new URL(request.url??'/','http://127.0.0.1').pathname;
  if(!path.startsWith(subpath)){response.writeHead(404).end();return;}
  const file=resolve(build,path.slice(subpath.length));
  if(!file.startsWith(build+sep)){response.writeHead(404).end();return;}
  try{
   const bytes=await readFile(file);
   response.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'}).end(bytes);
  }catch{response.writeHead(404).end();}
 });
 await new Promise<void>((done,reject)=>server.once('error',reject).listen(0,'127.0.0.1',done));
 return server;
}

const engines={chromium,firefox,webkit};
// Run 47720107837 reached the 120 second limit in Firefox on the shared Linux worker.
const engineTimeouts={chromium:120_000,firefox:240_000,webkit:120_000};
const catalogTimeout=Object.values(engineTimeouts).reduce((total,limit)=>total+limit,15_000);

test('the compiled component families retain behavior in Chromium, Firefox and WebKit',{timeout:catalogTimeout},async t=>{
 const build=resolve(process.env.STORYBOOK_OUTPUT_DIR??'build/storybook');
 const server=await serveStatic(build);
 try{
  const address=server.address();assert.ok(address&&typeof address==='object');
  const origin='http://127.0.0.1:'+address.port;
  const evidence:({engine:string;version:string}&Record<string,unknown>)[]=[];
  for(const engine of Object.keys(engines) as (keyof typeof engines)[])await t.test(engine,{timeout:engineTimeouts[engine]},async()=>{
   const launcher=engines[engine];
   // Firefox 157 on macOS otherwise resolves the personal app-data directory (Playwright #42768).
   const isolated=engine==='firefox'&&process.platform==='darwin'?await isolatedMacFirefoxHome():null;
   let browser:Awaited<ReturnType<typeof launcher.launch>>|undefined;
   try{
    browser=await launcher.launch(isolated===null?{}:isolated.options);
    const page=await browser.newPage({viewport:{width:360,height:760},reducedMotion:'reduce'});
    const errors:string[]=[],external:string[]=[],badAssets:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{if(response.status()>=400)badAssets.push(new URL(response.url()).pathname);});
    await page.route('**/*',async route=>{
     const url=new URL(route.request().url());
     if(url.origin===origin)await route.continue();
     else{external.push(url.origin);await route.abort();}
    });
    const panels=await localizedPanels(page,origin);
    const overflow=await exerciseInstalledNavigationOverflow(page);
    const forms=await exerciseCatalogForms(page,origin);
    const implicitSubmit=await exerciseInstalledImplicitSubmit(page);
    const decimalField=await exerciseInstalledDecimalField(page);
    const checkbox=await exerciseInstalledCheckbox(page);
    const select=await exerciseInstalledSelect(page);
    await visit(page,origin,'overlays-dialog--default');
    const dialog=await exerciseInstalledDialog(page);
    await visit(page,origin,'surfaces-card--default');
    const card=await exerciseInstalledCard(page);
    await visit(page,origin,'layout-grid--default');
    const layout=await exerciseInstalledLayout(page);
    await visit(page,origin,'feedback-status--default');
    const feedback=await exerciseInstalledFeedback(page);
    const textArea=await exerciseCatalogTextAreas(page,origin,resolve('test-results'),engine);
    console.log(`Catalog ${engine}: navigation, forms and projected controls passed`);
    await visit(page,origin,'primitives-chip--default');await page.locator('vyp-ha-chip .primary').press('Space');await page.waitForFunction(()=>document.querySelector('vyp-ha-chip')!.state!.selected===false);
    await visit(page,origin,'primitives-chip--input');await page.getByRole('button',{name:'Remove Living room',exact:true}).press('Enter');await page.waitForFunction(()=>document.querySelector('vyp-ha-chip')===null);await page.getByRole('button',{name:'Restore chip',exact:true}).click();await page.locator('vyp-ha-chip .remove').waitFor();
    await visit(page,origin,'primitives-chip--toolbar','&globals=locale:en;theme:light;motion:reduced');
    const toolbar=page.getByRole('toolbar',{name:'Area filters'}), livingRoom=toolbar.getByRole('button',{name:'Living room',exact:true});
    await livingRoom.press('End');const removal=toolbar.getByRole('button',{name:'Remove kitchen',exact:true});
    assert.equal(await removal.evaluate(button=>button.matches(':focus')),true);
    await page.keyboard.press('Enter');await removal.waitFor({state:'detached'});
    assert.equal(await toolbar.locator(':scope > vyp-ha-chip[tabindex="0"]').count(),1);
    await visit(page,origin,'primitives-badge--default');assert.equal(await page.locator('vyp-ha-badge button,[role=button]').count(),0);
    await visit(page,origin,'primitives-badge--icon-only','&globals=locale:es;theme:dark;width:narrow;motion:reduced');await page.evaluate(()=>{const host=document.querySelector('vyp-ha-badge')!;host.setAttribute('data-native-requests','0');host.addEventListener('ha-badge-request',()=>host.setAttribute('data-native-requests',String(Number(host.getAttribute('data-native-requests'))+1)));});await page.getByRole('button',{name:'Detalles de la aplicación',exact:true}).press('Space');assert.equal(await page.locator('vyp-ha-badge').getAttribute('data-native-requests'),'1');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const compact={nativeFilterKeyboard:true,applicationRemovalAndRestore:true,chipSetToolbar:true,inertBadgeStatus:true,namedSpanishDarkBadgeKeyboard:true,noDocumentOverflow:true};
    await visit(page,origin,'composition-settings--default','&globals=locale:en;theme:light;motion:reduced');
    const settingsField=page.getByRole('textbox',{name:'Application name',exact:true});await settingsField.fill('Studio');await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('status').filter({hasText:'Preferences saved in this example.'}).waitFor();
    assert.deepEqual(await page.locator('form').evaluate(form=>[...new FormData(form as HTMLFormElement)]),[['application-name','Studio'],['notifications','on']]);
    await visit(page,origin,'composition-settings--narrow','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    await page.getByRole('textbox',{name:'Nombre de la aplicación',exact:true}).waitFor();
    assert.equal(await page.locator('vyp-ha-form-row').first().evaluate(host=>getComputedStyle(host.shadowRoot!.querySelector('.row')!).flexDirection),'column');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.setViewportSize({width:1280,height:844});
    await visit(page,origin,'composition-general-settings--default','&globals=locale:es;theme:dark;width:wide;motion:reduced');
    const settingsCards=page.locator('vyp-ha-card[data-settings-card]');
    await settingsCards.last().getByRole('heading',{name:'Región',exact:true}).waitFor();
    const cardWidths=()=>settingsCards.evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().width));
    assert.deepEqual(await cardWidths(),[720,720,720]);
    await page.setViewportSize({width:360,height:844});
    assert.deepEqual(await cardWidths(),[328,328,328]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const region=page.locator('vyp-ha-card[data-settings-card="region"]');
    await region.getByRole('radio',{name:'Fahrenheit, libras',exact:true}).click();
    await region.getByRole('button',{name:'Guardar',exact:true}).click();
    const conversion=page.getByRole('alertdialog',{name:'¿Actualizar las unidades existentes?',exact:true});
    await conversion.getByRole('button',{name:'Actualizar',exact:true}).click();
    await page.locator('vyp-ha-toast').getByRole('status').filter({hasText:'Ajustes de región guardados.'}).waitFor();

    const preview=page.getByRole('region',{name:'Vista previa de la ubicación',exact:true});
    assert.ok(Math.abs((await preview.boundingBox())!.height-200)<.125);
    await page.getByRole('button',{name:'Editar',exact:true}).click();
    const homeZone=page.getByRole('dialog',{name:'Editar Hogar de ejemplo',exact:true});
    await homeZone.waitFor();
    const zoneMap=page.locator('.ha-settings-zone-map');
    assert.ok(Math.abs((await zoneMap.boundingBox())!.height-400)<.125);
    const coordinateColumns=()=>page.locator('.ha-settings-zone-coordinates').evaluate(group=>getComputedStyle(group).gridTemplateColumns.split(' ').length);
    assert.equal(await coordinateColumns(),1);
    await page.setViewportSize({width:1280,height:844});
    assert.equal(await coordinateColumns(),2);
    const coordinates=page.getByRole('spinbutton',{name:'Longitud',exact:true});
    await coordinates.fill('-3.71');
    await homeZone.getByRole('button',{name:'Guardar',exact:true}).click();
    await page.locator('vyp-ha-toast').getByRole('status').filter({hasText:'Ubicación del hogar guardada.'}).waitFor();
    await page.getByRole('button',{name:'Volver a Ajustes generales',exact:true}).click();
    await preview.waitFor();
    await page.setViewportSize({width:360,height:844});
    const settings={nativeControlledField:true,nativeFormSubmission:true,narrow320:true,localizedSpanishDark:true,
      generalCards:[720,328],regionalConfirmation:true,locationPreviewHeight:200,zoneEditorMapHeight:400,zoneCoordinateSave:true};

    await visit(page,origin,'feedback-progress--indeterminate','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const bar=page.getByRole('progressbar',{name:'Progreso de importación',exact:true});
    assert.equal(await bar.getAttribute('aria-valuenow'),null);
    assert.deepEqual(await bar.evaluate(track=>{
      const fill=track.querySelector<HTMLElement>('.indicator')!;
      return [getComputedStyle(fill).animationName,fill.offsetWidth===(track as HTMLElement).offsetWidth];
    }),['none',true]);
    await visit(page,origin,'composition-sections--narrow','&globals=locale:es;theme:dark;width:narrow');
    const dashboard=page.getByRole('region',{name:'Resumen del hogar',exact:true});
    await dashboard.waitFor();
    await page.locator('vyp-ha-sections').getByRole('heading',{name:'Iluminación',exact:true}).waitFor();
    assert.equal(await dashboard.locator('.cell[part=card]').count(),4);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await dashboard.locator('.cell[part=card]').first().evaluate(cell=>cell.getBoundingClientRect().width),await dashboard.evaluate(region=>region.getBoundingClientRect().width));
    await visit(page,origin,'composition-sections--double-width','&globals=locale:es;theme:dark');
    const double = page.locator('vyp-ha-sections');
    const wideCard = double.locator('[part=card]').first();
    await double.evaluate(host => {host.style.inlineSize = '600px';});
    assert.equal((await wideCard.boundingBox())?.width, 448);
    await double.evaluate(host => {host.style.inlineSize = '320px'; host.setAttribute('dir', 'rtl');});
    assert.equal((await wideCard.boundingBox())?.width, 320);
    assert.deepEqual(await double.getByRole('heading', {level: 3}).allTextContents(), ['Clima', 'Iluminación', 'Energía', 'Entrada']);
    await visit(page,origin,'composition-sections--dashboard','&globals=locale:es;theme:dark;width:narrow');
    const sectionsView=page.locator('vyp-ha-sections-view');
    const sectionsRegion=sectionsView.getByRole('region',{name:'Resumen del hogar',exact:true});
    await sectionsView.getByText('3 luces encendidas',{exact:true}).waitFor();
    assert.equal(await sectionsRegion.locator('[part=section]').count(),4);
    assert.equal(await sectionsRegion.evaluate(region=>getComputedStyle(region).getPropertyValue('--columns').trim()),'1');
    const wideGrid = sectionsView.locator('vyp-ha-sections[slot=lighting] [part=sections]');
    const wideViewTracks = [[1672, 48], [1224, 36], [968, 24], [768, 24], [600, 12], [390, 12], [360, 12], [320, 12]];
    const observedTracks: number[] = [];
    for (const [width, count] of wideViewTracks) {
      await sectionsView.evaluate((host, width) => {host.style.inlineSize = `${width}px`;}, width);
      await page.waitForFunction(count => {
        const view = document.querySelector('vyp-ha-sections-view');
        const section = view?.querySelector('vyp-ha-sections[slot=lighting]');
        const grid = section?.shadowRoot?.querySelector('[part=sections]');
        return grid && getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/u).length === count;
      }, count);
      observedTracks.push(await wideGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/u).length));
    }
    assert.deepEqual(observedTracks, wideViewTracks.map(([, count]) => count));
    const cardSize = await sectionSizePicker(page, origin);
    const cardEditor = await sectionCardEditor(page, origin);
    const tileEditor = await tileConfiguration(page, origin);
    const visibilityEditor = await tileVisibility(page, origin);
    const viewerVisibility = await tileViewerVisibility(page, origin);
    const serverVisibility = await tileServerVisibility(page, origin);
    const visibilityOrder = await tileVisibilityOrder(page, origin);
    const reorderPreview = await sectionReordering(page, origin);
    await visit(page,origin,'composition-application-shell--narrow','&globals=locale:es;theme:light;width:narrow');
    const drawerButton=page.getByRole('button',{name:'Abrir menú',exact:true});
    await drawerButton.click();
    const modal=page.getByRole('dialog',{name:'Navegación',exact:true});
    await modal.waitFor();
    assert.equal(await modal.evaluate(dialog=>dialog.matches(':modal')),true);
    await page.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.equal(await drawerButton.getAttribute('aria-expanded'),'false');
    await visit(page,origin,'composition-application-shell--embedded');
    assert.equal(await page.locator('vyp-ha-app-shell').getByRole('navigation').count(),0);
    const nativeDashboard={staticUnknownProgress:true,spanReflow:true,doubleWidthDesktopAndCompactRtl:true,
      wideViewTracks,cardSize,cardEditor,tileEditor,visibilityEditor,viewerVisibility,serverVisibility,visibilityOrder,reorderPreview,localizedSpanishDark:true,modalAndEmbeddedShell:true};
    console.log(`Catalog ${engine}: Settings, Sections and Shell passed`);

    await visit(page,origin,'forms-number-field--default','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const spinbutton=page.getByRole('spinbutton',{name:'Temperatura objetivo',exact:true});
    assert.equal(await spinbutton.inputValue(),'21.5');
    await spinbutton.press('ArrowUp');
    await spinbutton.press('ArrowUp');
    assert.equal(await spinbutton.inputValue(),'22.5');
    await page.getByRole('button',{name:'Guardar temperatura',exact:true}).click();
    await page.getByText('22,5 °C',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Restablecer temperatura',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('vyp-ha-number-field')?.shadowRoot?.querySelector('input')?.valueAsNumber===21.5);
    assert.equal(await spinbutton.inputValue(),'21.5');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const numberField={nativeStep:true,nativeFormSubmission:true,nativeReset:true,localizedSpanishDark:true};

    await visit(page,origin,'forms-date-field--right-to-left','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const date=page.getByRole('combobox',{name:'Fecha de inicio',exact:true});
    assert.equal(await date.inputValue(),'29/2/2024');
    await date.press('Enter');
    const calendar=page.getByRole('dialog');
    await calendar.waitFor();
    assert.equal(await calendar.getAttribute('data-mode'),'sheet');
    await calendar.locator('[data-date="2024-02-29"]').focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    assert.equal(await calendar.locator('[data-date="2024-03-01"]').getAttribute('aria-pressed'),'true');
    await calendar.getByRole('button',{name:'OK',exact:true}).click();
    await calendar.waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Guardar fecha',exact:true}).click();
    await page.getByText('2024-03-01',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Restablecer fecha',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('vyp-ha-date-field')?.shadowRoot?.querySelector('input')?.value==='28/2/2024');
    await page.setViewportSize({width:960,height:900});
    await date.press('Space');
    await calendar.waitFor();
    assert.equal(await calendar.getAttribute('data-mode'),'anchored');
    await page.keyboard.press('Escape');
    await calendar.waitFor({state:'hidden'});
    assert.equal(await date.evaluate(input=>input.getRootNode() instanceof ShadowRoot&&(input.getRootNode() as ShadowRoot).activeElement===input),true);
    await page.setViewportSize({width:360,height:760});
    const dateField={localizedSpanishDark:true,leapBoundary:true,rtlKeys:true,nativeFormAndReset:true,modes:['sheet','anchored'],focusRestored:true};

    await visit(page,origin,'forms-time-field--milliseconds','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const time=page.getByRole('group',{name:'Hora de inicio',exact:true});
    const minutes=time.getByRole('spinbutton',{name:'Minutos',exact:true});
    const milliseconds=time.getByRole('spinbutton',{name:'Milisegundos',exact:true});
    assert.equal(await milliseconds.inputValue(),'070');
    await minutes.fill('61');
    await minutes.press('Enter');
    assert.equal(await minutes.getAttribute('aria-invalid'),'true');
    await minutes.fill('15');
    await minutes.press('Enter');
    await page.waitForFunction(()=>new FormData(document.querySelector('form')!).get('time')==='17:15:59.07');
    await page.getByRole('button',{name:'Guardar hora',exact:true}).click();
    await page.getByText('17:15:59.07',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Restablecer hora',exact:true}).click();
    await page.waitForFunction(()=>new FormData(document.querySelector('form')!).get('time')==='08:05');
    const timeField={nativeSpinbuttons:true,localizedSpanishDark:true,invalidCorrection:true,literalPrecision:true,nativeFormAndReset:true};

    await visit(page,origin,'forms-date-range--timed-range','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const range=page.locator('vyp-ha-date-range-field');
    const rangeTrigger=range.locator('#trigger');
    const rangeDialog=range.getByRole('dialog',{name:'Seleccionar intervalo de fechas'});
    assert.equal(await rangeDialog.getAttribute('data-mode'),'sheet');
    assert.ok(await rangeDialog.locator('.preset-chips').isVisible());
    const startMinutes=rangeDialog.getByRole('group',{name:'Tiempo desde',exact:true}).getByRole('spinbutton',{name:'Minutos',exact:true});
    await startMinutes.fill('61');
    await startMinutes.press('Enter');
    assert.equal(await startMinutes.getAttribute('aria-invalid'),'true');
    await startMinutes.fill('20');
    await startMinutes.press('Enter');
    await rangeDialog.getByRole('button',{name:'Seleccionar',exact:true}).click();
    await rangeDialog.waitFor({state:'hidden'});
    await page.waitForFunction(()=>JSON.parse(String(new FormData(document.querySelector('form')!).get('window'))).start.time==='08:20');
    assert.ok(await rangeTrigger.evaluate(control=>(control.getRootNode() as ShadowRoot).activeElement===control));
    await page.setViewportSize({width:960,height:900});
    await rangeTrigger.press('Enter');
    assert.equal(await rangeDialog.getAttribute('data-mode'),'anchored');
    assert.ok(await rangeDialog.locator('.preset-list').isVisible());
    await rangeDialog.getByRole('button',{name:'Solo hoy',exact:true}).click();
    await rangeDialog.waitFor({state:'hidden'});
    await page.waitForFunction(()=>JSON.parse(String(new FormData(document.querySelector('form')!).get('window'))).start.date==='2024-02-29');
    await page.getByRole('button',{name:'Restablecer intervalo',exact:true}).click();
    await page.waitForFunction(()=>JSON.parse(String(new FormData(document.querySelector('form')!).get('window'))).start.time==='08:05');
    await page.setViewportSize({width:360,height:760});
    const dateRangeField={modes:['sheet','anchored'],localizedSpanishDark:true,presetListAndChips:true,timeCorrection:true,nativeFormAndReset:true,focusRestored:true};

    await page.setViewportSize({width:390,height:723});
    await visit(page,origin,'forms-date-range--history-toolbar','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const history=page.locator('vyp-ha-date-range-field');
    const historyTrigger=history.locator('#trigger');
    await historyTrigger.click();
    const historyDialog=history.getByRole('dialog',{name:'Seleccionar intervalo de fechas'});
    assert.equal(await historyDialog.getAttribute('data-mode'),'sheet');
    assert.equal(await historyDialog.locator('.surface').evaluate(surface=>surface.getBoundingClientRect().left),0);
    await page.setViewportSize({width:412,height:514});
    assert.equal(await historyDialog.locator('.surface').evaluate(surface=>surface.scrollHeight>surface.clientHeight),true);
    await historyDialog.locator('.surface').evaluate(surface=>{surface.scrollTop=surface.scrollHeight;});
    await page.waitForFunction(()=>(document.querySelector('vyp-ha-date-range-field')?.shadowRoot?.querySelector('footer')?.getBoundingClientRect().bottom??Infinity)<=innerHeight+1);
    await historyDialog.getByRole('button',{name:'Cancelar',exact:true}).click();
    await historyDialog.waitFor({state:'hidden'});
    assert.equal(await historyTrigger.evaluate(trigger=>(trigger.getRootNode() as ShadowRoot).activeElement===trigger),true);
    const historyRangeMobile={sheetAt390:true,scrollableAt412x514:true,cancelRestoresFocus:true};
    await page.setViewportSize({width:360,height:760});

    await visit(page,origin,'tables-data-table--compact','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const table=page.getByRole('table',{name:'Dispositivos de la integración',exact:true});
    assert.equal(await table.getByRole('columnheader',{name:'Área',exact:true}).count(),0);
    assert.equal(await table.locator('.row.header').evaluate(row=>row.getBoundingClientRect().height),57);
    assert.equal(await table.locator('.data-row').first().evaluate(row=>row.getBoundingClientRect().height),72);
    await page.getByRole('button',{name:'Ordenar por',exact:true}).press('Enter');
    await page.getByRole('menuitem',{name:'Entidad',exact:true}).click();
    await table.locator('[aria-sort=ascending]').waitFor();
    await page.getByRole('button',{name:'Acceder al modo de selección',exact:true}).click();
    const plug=table.getByRole('checkbox',{name:'Seleccionar Smart plug',exact:true});
    await plug.press('Space');
    await page.waitForFunction(()=>document.querySelector<HaDataTable>('vyp-ha-data-table')?.state?.selected.includes('plug'));
    await page.getByRole('button',{name:'Página siguiente',exact:true}).click();
    await page.getByText('Página 2 de 2',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Página anterior',exact:true}).click();
    await plug.waitFor();
    assert.equal(await plug.isChecked(),true);
    const rowActions=table.getByRole('button',{name:'Acciones · Smart plug',exact:true});
    await rowActions.click();
    await page.getByRole('menuitem',{name:'Detalles',exact:true}).click();
    await page.getByText('plug · details',{exact:true}).waitFor();
    const dataTable={compactGeometry:true,localizedSpanishDark:true,sortMenu:true,groupedPages:true,keyboardSelection:true,rowAction:true};

    await visit(page,origin,'tables-search-and-filters--open','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const filterDialog=page.getByRole('dialog',{name:'Filtros',exact:true});
    await filterDialog.waitFor();
    assert.equal(await filterDialog.evaluate(dialog=>dialog.matches(':modal')&&getComputedStyle(dialog).direction==='rtl'),true);
    await filterDialog.getByRole('button',{name:'Quitar filtros',exact:true}).click();
    await filterDialog.getByRole('button',{name:'Cerrar',exact:true}).press('Escape');
    await filterDialog.waitFor({state:'hidden'});
    const filters=page.getByRole('button',{name:'Filtros',exact:true});
    assert.equal(await filters.evaluate(button=>button.matches(':focus')),true);
    const search=page.getByRole('searchbox',{name:'Buscar dispositivos',exact:true});
    await search.fill('Lámpara');
    await page.getByText('1 resultado',{exact:true}).waitFor();
    const results=page.getByRole('table',{name:'Dispositivos de la integración',exact:true});
    await results.getByRole('button',{name:'Lámpara',exact:true}).click();
    const lastAction=page.locator('output[aria-label="Última acción"]');
    await lastAction.filter({hasText:'Lámpara'}).waitFor();
    await search.press('Escape');
    assert.equal(await search.inputValue(),'');
    await filters.click();
    await filterDialog.getByRole('checkbox',{name:'Despacho',exact:true}).press('Space');
    await filterDialog.getByRole('button',{name:'Mostrar resultados (1)',exact:true}).click();
    await results.getByRole('button',{name:'Ventilador',exact:true}).waitFor();
    await page.getByRole('button',{name:'Añadir dispositivo',exact:true}).click();
    await lastAction.filter({hasText:'Añadir dispositivo'}).waitFor();
    await page.setViewportSize({width:960,height:900});
    await visit(page,origin,'tables-search-and-filters--open','&globals=locale:es;theme:dark;width:wide;motion:reduced');
    await page.getByRole('complementary',{name:'Filtros',exact:true}).waitFor();
    assert.equal(await filterDialog.count(),0);
    const searchFilters={spanishDarkAndRtl:true,narrowModalAndFocusReturn:true,dockedPanel:true,searchAndClear:true,filterAndResult:true,actions:true};

    await visit(page,origin,'home-assistant-pickers--entity','&globals=locale:es;theme:dark;width:wide;motion:reduced');
    const entityTrigger=page.getByRole('button',{name:/^Entidad /});
    await entityTrigger.click();
    const entityPanel=page.getByRole('dialog',{name:'Entidad',exact:true});
    assert.equal(await entityPanel.evaluate(panel=>panel.matches(':popover-open')),true);
    const entitySearch=entityPanel.getByRole('combobox',{name:'Buscar',exact:true});
    await entitySearch.fill('persiana');
    await entityPanel.getByRole('option',{name:/Persiana.*No disponible/}).waitFor();
    await entitySearch.press('Tab');
    const entityClear=entityPanel.getByRole('button',{name:'Borrar búsqueda',exact:true});
    assert.equal(await entityClear.evaluate(button=>button.matches(':focus')),true);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await entitySearch.evaluate(input=>input.matches(':focus')),true);
    await entitySearch.press('Enter');
    await entityPanel.waitFor({state:'hidden'});
    await page.getByRole('button',{name:/^Entidad Persiana/}).waitFor();
    assert.equal(await entityTrigger.evaluate(button=>button.matches(':focus')),true);
    await page.setViewportSize({width:360,height:760});
    await visit(page,origin,'home-assistant-pickers--area','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    await page.getByRole('button',{name:/^Área Cocina/}).click();
    const areaPanel=page.getByRole('dialog',{name:'Área',exact:true});
    assert.equal(await areaPanel.evaluate(panel=>panel.matches(':modal')&&getComputedStyle(panel).direction==='rtl'),true);
    assert.equal(await areaPanel.getByRole('option',{name:/^Despacho.*Primera planta$/}).getAttribute('aria-disabled'),'true');
    await areaPanel.getByRole('combobox',{name:'Buscar',exact:true}).press('Escape');
    await areaPanel.waitFor({state:'hidden'});
    await visit(page,origin,'home-assistant-pickers--icon','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const iconTrigger=page.getByRole('button',{name:/^Icono Bombilla/});
    await iconTrigger.click();
    const iconPanel=page.getByRole('dialog',{name:'Icono',exact:true});
    const iconSearch=iconPanel.getByRole('combobox',{name:'Buscar | Añadir elemento personalizado',exact:true});
    await iconSearch.fill('weather');
    const iconClear=iconPanel.getByRole('button',{name:'Borrar búsqueda',exact:true});
    await iconClear.waitFor();
    await iconSearch.press('Tab');
    assert.equal(await iconClear.evaluate(button=>button.matches(':focus')),true);
    await page.keyboard.press('Enter');
    await iconPanel.waitFor({state:'hidden'});
    assert.equal(await iconTrigger.evaluate(button=>button.matches(':focus')),true);
    await iconTrigger.click();
    await iconPanel.waitFor({state:'visible'});
    assert.equal(await iconSearch.inputValue(),'');
    assert.equal(await iconSearch.evaluate(input=>input.matches(':focus')),true);
    await iconSearch.fill('weather');
    assert.match(await iconPanel.getByRole('option',{name:'Sol',exact:true}).locator('path').getAttribute('d')??'',/^M/u);
    await iconSearch.press('Enter');
    await page.getByRole('button',{name:/^Icono Sol/}).waitFor();
    const pickers={localizedEntity:true,unavailableStatus:true,rtlAreaSheet:true,disabledArea:true,iconAliasAndSafePath:true,keyboardSearchClear:true};

    const dashboardGlobals='&globals=locale:es;theme:dark;width:narrow;motion:reduced';
    await visit(page,origin,'home-assistant-dashboard-presentation--horizontal',dashboardGlobals);
    const climate=page.getByRole('heading',{name:'Climatización',level:2});
    assert.equal(await climate.evaluate(element=>getComputedStyle(element).fontSize),'16px');
    const temperature=page.getByRole('article',{name:'Temperatura interior'});
    assert.equal(await temperature.evaluate(element=>element.getBoundingClientRect().height),56);
    assert.equal(await temperature.locator('.icon-shape').evaluate(element=>element.getBoundingClientRect().width),36);
    assert.equal(await temperature.locator('bdi').textContent(),'21,5 °C');
    await visit(page,origin,'home-assistant-dashboard-presentation--unavailable',dashboardGlobals);
    assert.equal(await temperature.getAttribute('data-unavailable'),'');
    assert.equal(await temperature.locator('bdi').textContent(),'No disponible');
    await visit(page,origin,'home-assistant-dashboard-presentation--right-to-left',dashboardGlobals);
    assert.equal(await temperature.evaluate(element=>getComputedStyle(element).direction),'rtl');
    assert.equal(await temperature.getAttribute('data-vertical'),'');
    await visit(page,origin,'home-assistant-dashboard-presentation--interactive',dashboardGlobals);
    const result=page.locator('output[aria-label="Última acción"]');
    const toggleTile=page.getByRole('button',{name:/^Temperatura interior /});
    assert.equal(await toggleTile.getAttribute('aria-pressed'),'true');
    await toggleTile.press('Enter');
    await result.filter({hasText:'Detalles'}).waitFor();
    assert.equal(await toggleTile.getAttribute('aria-pressed'),'false');
    await page.getByRole('button',{name:'Ajustar temperatura',exact:true}).click();
    await result.filter({hasText:'Ajustar temperatura'}).waitFor();
    assert.equal(await temperature.getAttribute('data-active'),'');
    await page.getByRole('button',{name:'Opciones',exact:true}).press('Space');
    await result.filter({hasText:'Opciones'}).waitFor();
    assert.equal(await toggleTile.getAttribute('aria-pressed'),'false');
    const dashboardPresentation={tileGeometry:true,localizedUnits:true,unavailable:true,rtlVertical:true,nativeIndependentActions:true};

    await visit(page,origin,'forms-slider--right-to-left','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const slider=page.getByRole('slider',{name:'Brillo',exact:true});
    assert.equal(await slider.inputValue(),'65');
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(),'60');
    await slider.press('Home');
    assert.equal(await slider.inputValue(),'0');
    await slider.press('End');
    assert.equal(await slider.inputValue(),'100');
    await page.getByRole('button',{name:'Restablecer brillo',exact:true}).click();
    await page.waitForFunction(()=>new FormData(document.querySelector('form')!).get('brightness')==='50');
    const sliderField={nativeRtlKeys:true,homeEnd:true,nativeReset:true};

    await visit(page,origin,'feedback-toast--viewport','&globals=locale:es;theme:dark;width:narrow;motion:reduced');
    const notice=page.locator('vyp-ha-toast');
    await notice.getByRole('status').getByText('Ajustes guardados.',{exact:true}).waitFor();
    assert.equal(await notice.locator('[part=toast]').evaluate(panel=>panel.matches(':popover-open')),true);
    await notice.getByRole('button',{name:'Cerrar aviso',exact:true}).press('Space');
    await notice.locator('[part=toast]').waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Mostrar aviso',exact:true}).press('Enter');
    await notice.getByRole('status').getByText('Ajustes guardados.',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const toastNotice={nativeTopLayer:true,spanish:true,keyboardCloseAndReopen:true};

    let mobileVisibility;
    let mobileVisibilityOrder;
    if(engine==='chromium'){
     const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
     mobile.on('pageerror',error=>errors.push(error.message));
     try{mobileVisibilityOrder=await tileVisibilityOrderTouch(mobile,origin);}finally{await mobile.close();}
    }
    if(engine==='webkit'){
     const mobile=await browser.newPage({...devices['iPhone 13'],reducedMotion:'reduce'});
     mobile.on('pageerror',error=>errors.push(error.message));
     try{mobileVisibility=await tileVisibilityTouch(mobile,origin);}finally{await mobile.close();}
    }
    assert.deepEqual({errors,external,badAssets},{errors:[],external:[],badAssets:[]});
    evidence.push({engine,version:browser.version(),panels,overflow,forms,implicitSubmit,decimalField,textArea,checkbox,select,dialog,card,layout,feedback,compact,settings,nativeDashboard,numberField,dateField,dateRangeField,historyRangeMobile,dataTable,searchFilters,pickers,dashboardPresentation,timeField,sliderField,toastNotice,mobileVisibility,mobileVisibilityOrder,errors,external,badAssets});
   }finally{await browser?.close();await isolated?.dispose();}
  });
  assert.equal(evidence.length,3,'Every supported browser family must pass');
  const output=resolve(process.env.STORYBOOK_ENGINE_OUTPUT??'test-results');
  await mkdir(output,{recursive:true});
  await writeFile(resolve(output,'browser-matrix.json'),JSON.stringify({platform:process.platform,architecture:process.arch,evidence},null,2)+'\n');
 }finally{await new Promise<void>((done,reject)=>server.close(error=>error?reject(error):done()));}
});
