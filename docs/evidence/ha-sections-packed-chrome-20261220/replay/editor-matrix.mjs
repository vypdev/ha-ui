import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium, firefox, webkit} from 'playwright';
import {createServer} from 'vite';
import {PNG} from 'pngjs';
import {call, closeLab, initPage, origin} from './lab.mjs';
import {dashboard, initializeNative, nativeLocale, resetBoard} from './native-fixture.mjs';
import {isolatedMacFirefoxHome} from './browser-environment.ts';

const out = new URL('./reports/', import.meta.url);
await mkdir(out, {recursive: true});
const server = await createServer({root: join(import.meta.dirname, 'app'), configFile: false, logLevel: 'error',
  server: {host: '127.0.0.1', port: 0}});
await server.listen();
const app = server.resolvedUrls.local[0];

const languages = (process.env.EDITOR_LANGUAGES ?? 'en,es').split(',');
const engines = (process.env.EDITOR_ENGINES ?? 'chromium,firefox,webkit').split(',');
const sizes = (process.env.EDITOR_SIZES ?? '390x723,412x828,412x514,1280x840').split(',').map(value => value.split('x').map(Number));
const colourSchemes = (process.env.EDITOR_THEMES ?? 'light,dark').split(',');
const inspect = process.env.EDITOR_INSPECT === '1';
const journeys = process.env.EDITOR_JOURNEYS;
const series = process.env.EDITOR_SERIES ?? 'editor';
const previewCss = process.env.EDITOR_PREVIEW_ALIGNMENT === '1' ?
  await readFile(new URL('./editor-preview-alignment.css', import.meta.url), 'utf8') : '';
const editorCopy = {
  en: {edit: 'Edit tile', editCard: 'Edit card', config: 'Configuration', nativeConfig: 'Config', visibility: 'Visibility', layout: 'Layout',
    content: 'Content', interactions: 'Interactions', features: 'Features', cancel: 'Cancel', save: 'Save',
    recommended: /recommended size/i, add: 'Add condition', numeric: /numeric(?: entity)? state/i, vertical: /vertical/i,
    name: 'Name', custom: 'Custom', power: 'Power meter', above: 'Above', width: 'Width', height: 'Height'},
  es: {edit: 'Editar mosaico', editCard: 'Editar tarjeta', config: 'Configuración', visibility: 'Visibilidad', layout: 'Diseño',
    content: 'Contenido', interactions: 'Interacciones', features: 'Funcionalidades', cancel: 'Cancelar', save: 'Guardar',
    recommended: /tamaño recomendado/i, add: 'Añadir condición', numeric: /estado numérico/i, vertical: /vertical/i,
    name: 'Nombre', custom: 'Personalizado', power: 'Medidor de potencia', above: 'Por encima de', width: 'Ancho', height: 'Altura'},
};

async function openNative(page, copy) {
  await page.goto(`${origin}/${dashboard}/board?edit=1`, {waitUntil: 'domcontentloaded'});
  const tile = page.locator('hui-card-edit-mode').first();
  await tile.waitFor();
  if (inspect) console.log('native tile\n' + (await tile.ariaSnapshot()).slice(0, 2300));
  await tile.getByRole('button', {name: copy.editCard, exact: true}).press('Enter');
  const host = page.locator('hui-dialog-edit-card');
  await host.waitFor({state: 'attached'});
  const surface = host.getByRole('dialog');
  if (inspect) console.log('native opened\n' + (await host.ariaSnapshot()).slice(0, 3600));
  await host.getByRole('tab', {name: copy.visibility, exact: true}).waitFor().catch(async error => {
    console.log('native failure\n' + (await host.ariaSnapshot()).slice(0, 4200));
    throw error;
  });
  return {host, surface};
}

async function openPackage(page, {locale, theme, copy}) {
  await page.goto(`${app}?locale=${locale}&theme=${theme}`, {waitUntil: 'domcontentloaded'});
  if (previewCss) await page.addStyleTag({content: previewCss});
  await page.getByRole('button', {name: copy.edit, exact: true}).click();
  const host = page.locator('vyp-ha-section-card-editor');
  const surface = host.getByRole('dialog');
  await host.getByRole('tab', {name: copy.visibility, exact: true}).waitFor();
  return {host, surface};
}

async function changeTab(dialog, name) {
  const tab = dialog.getByRole('tab', {name, exact: true});
  await tab.click();
  await tab.evaluate(element => {
    if (element.getAttribute('aria-selected') === 'false') throw new Error('The active tab did not change.');
  });
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  });
}

function descriptor(element, {side}) {
  function direct(scope, selector) {
    if (!scope) return null;
    const node = scope.querySelector(selector);
    if (node) return node;
    for (const child of scope.querySelectorAll('*')) {
      const item = direct(child.shadowRoot, selector);
      if (item) return item;
    }
    return null;
  }
  const bounds = element.getBoundingClientRect();
  const local = node => {
    if (!node) return null;
    const box = node.getBoundingClientRect();
    return [box.x - bounds.x, box.y - bounds.y, box.width, box.height];
  };
  const native = side === 'native';
  const hostSelector = native ? 'hui-dialog-edit-card' : 'vyp-ha-section-card-editor';
  let node = element;
  while (node && !node.matches(hostSelector)) node = node.parentElement ?? node.getRootNode().host;
  const surface = node?.shadowRoot;
  const preview = direct(surface, native ? '.element-preview' : '[part=preview]');
  const editor = direct(surface, native ? '.element-editor' : '.editor');
  const style = getComputedStyle(element);
  return {bounds: [bounds.x, bounds.y, bounds.width, bounds.height], preview: local(preview), editor: local(editor),
    scroll: {client: element.clientHeight, height: element.scrollHeight}, direction: style.direction,
    background: style.backgroundColor, font: style.fontFamily, overflow: document.documentElement.scrollWidth - innerWidth};
}

async function inspectPanel(dialog, name) {
  await changeTab(dialog, name);
  console.log(name + '\n' + (await dialog.ariaSnapshot()).slice(0, 3400));
}

async function measurements(page, {host, surface}, side, copy, screenshotPrefix) {
  const result = {};
  const record = async name => {
    await settle(page);
    result[name] = await surface.evaluate(descriptor, {side});
    result[name].aria = (await host.ariaSnapshot()).slice(0, 4000);
    if (screenshotPrefix) await surface.screenshot({path: new URL(`${screenshotPrefix}-${name}.png`, out).pathname, animations: 'disabled'});
  };
  await record('configuration');
  await changeTab(host, copy.visibility);
  await host.getByRole('button', {name: copy.add, exact: true}).waitFor();
  await record('visibility');
  await changeTab(host, copy.layout);
  await host.getByText(copy.recommended).first().waitFor();
  await record('layout');
  return result;
}

async function comparePaint(nativePage, packagedPage, nativeDialog, packagedDialog, copy, samplePrefix) {
  const result = {};
  for (const [name, nativeName, packagedName] of [
    ['configuration', copy.nativeConfig ?? copy.config, copy.config],
    ['visibility', copy.visibility, copy.visibility],
    ['layout', copy.layout, copy.layout],
  ]) {
    await Promise.all([changeTab(nativeDialog.host, nativeName), changeTab(packagedDialog.host, packagedName)]);
    await Promise.all([settle(nativePage), settle(packagedPage)]);
    const [nativeBytes, packagedBytes] = await Promise.all([
      nativeDialog.surface.screenshot({animations: 'disabled'}),
      packagedDialog.surface.screenshot({animations: 'disabled'}),
    ]);
    const native = PNG.sync.read(nativeBytes);
    const packaged = PNG.sync.read(packagedBytes);
    const sameSize = native.width === packaged.width && native.height === packaged.height;
    let changed = 0;
    let aboveSix = 0;
    let maximum = 0;
    let total = 0;
    if (sameSize) for (let index = 0; index < native.data.length; index += 4) {
      const delta = Math.max(...[0, 1, 2, 3].map(channel => Math.abs(native.data[index + channel] - packaged.data[index + channel])));
      changed += Number(delta > 0);
      aboveSix += Number(delta > 6);
      maximum = Math.max(maximum, delta);
      total += delta;
    }
    result[name] = {native: [native.width, native.height], packaged: [packaged.width, packaged.height],
      changedPixels: sameSize ? changed : null, aboveSix: sameSize ? aboveSix : null,
      maximumChannelDelta: sameSize ? maximum : null, meanMaximumDelta: sameSize ? total / (native.width * native.height) : null};
    if (samplePrefix) {
      await Promise.all([
        writeFile(new URL(`${samplePrefix}-${name}-native.png`, out), nativeBytes),
        writeFile(new URL(`${samplePrefix}-${name}-packaged.png`, out), packagedBytes),
      ]);
    }
  }
  return result;
}

async function recommendation(host) {
  const tree = await host.ariaSnapshot();
  const match = tree.match(/(\d+) (?:columns?|columnas?)\s*×\s*(\d+) (?:rows?|filas?)/iu);
  assert.ok(match, 'Recommended size is exposed while the Layout panel is active');
  return match.slice(1).map(Number);
}

async function editVertical(page, {host, surface}, side, copy) {
  const name = side === 'native' ? copy.nativeConfig ?? copy.config : copy.config;
  const initial = await recommendation(host);
  const orient = async vertical => {
    await changeTab(host, name);
    const option = vertical ? /^vertical\b/iu : /^horizontal\b/iu;
    const selector = side === 'native'
      ? host.getByRole('radio', {name: option}).or(host.getByRole('button', {name: option}))
      : host.getByRole('radio', {name: vertical ? /^Vertical$/iu : /^Horizontal$/iu});
    const disclosure = host.getByRole('button', {name: copy.content, exact: true});
    if (await disclosure.getAttribute('aria-expanded') !== 'true') await disclosure.press('Enter');
    await settle(page);
    assert.equal(await disclosure.getAttribute('aria-expanded'), 'true');
    if (inspect) console.log(`${side} content open\n` + (await host.ariaSnapshot()).slice(0, 5100));
    if (inspect && side === 'package') console.log('package layout probe', await host.locator('.tile-content-layout').evaluateAll(nodes => nodes.map(node => ({tag: node.tagName, defined: Boolean(customElements.get(node.localName)), html: node.outerHTML.slice(0, 250)}))));
    if (side === 'native') {
      await selector.click();
      for (let attempt = 0; attempt < 12; attempt++) {
        const selected = await host.locator('hui-card-element-editor').evaluate(element => Boolean(element.value.vertical));
        if (selected === vertical) return;
        await settle(page);
      }
      throw new Error('Home Assistant did not apply the requested orientation before changing tabs.');
    } else {
      await selector.click();
      assert.equal(await selector.getAttribute('aria-checked'), 'true');
    }
  };
  await orient(true);
  await changeTab(host, copy.layout);
  const turnedVertical = await recommendation(host);
  await settle(page);
  const geometry = await surface.evaluate(descriptor, {side});

  await orient(false);
  await changeTab(host, copy.layout);
  const returnedHorizontal = await recommendation(host);
  assert.deepEqual(returnedHorizontal, initial);
  const save = host.getByRole('button', {name: copy.save, exact: true});
  return {initial, turnedVertical, returnedHorizontal, geometry, saveEnabledAfterReversion: await save.isEnabled()};
}

async function numericDraft(page, {host, surface}, side, copy) {
  await changeTab(host, copy.visibility);
  await host.getByRole('button', {name: copy.add, exact: true}).click();
  if (inspect) console.log(`${side} add menu\n` + (await host.ariaSnapshot()).slice(0, 4900));
  const choices = page.getByRole('menuitem', {name: copy.numeric}).or(page.getByRole('option', {name: copy.numeric}));
  await choices.click();
  if (inspect) console.log(`${side} numeric draft\n` + (await host.ariaSnapshot()).slice(0, 5600));
  const above = host.getByRole('spinbutton', {name: copy.above, exact: true}).or(host.getByRole('textbox', {name: copy.above, exact: true}));
  await above.waitFor();
  await settle(page);
  const empty = await surface.evaluate(descriptor, {side});
  const selectEntity = host.getByRole('button', {name: /^(Entity|Entidad) (Select|Selecciona)/iu});
  await selectEntity.click();
  await page.getByRole('option', {name: new RegExp(copy.power, 'iu')}).click();
  await settle(page);
  if (inspect) console.log(`${side} selected entity\n` + (await host.ariaSnapshot()).slice(0, 4800));
  await host.getByRole('button', {name: new RegExp(`^(Entity|Entidad) ${copy.power}`, 'iu')}).waitFor();
  await above.pressSequentially('20');
  if (inspect) console.log(`${side} before blur`, await above.inputValue());
  await above.press('Tab');
  await settle(page);
  const complete = await surface.evaluate(descriptor, {side});
  if (inspect) console.log(`${side} numeric completed\n` + (await host.ariaSnapshot()).slice(0, 5500));
  assert.equal(await above.inputValue(), '20');
  const save = host.getByRole('button', {name: copy.save, exact: true});
  assert.equal(await save.isEnabled(), true);
  const nativeConfig = side === 'native' ? await host.locator('hui-card-element-editor').evaluate(element => element.value.visibility) : undefined;
  const tree = (await host.ariaSnapshot()).slice(0, 5300);
  await host.getByRole('button', {name: copy.cancel, exact: true}).click();
  await surface.waitFor({state: 'hidden'});
  return {empty, complete, tree, nativeConfig, cancelled: true};
}

const matrix = [];
try {
  await initializeNative();
  for (const locale of languages) {
    const copy = editorCopy[locale];
    await nativeLocale(locale);
    for (const engine of engines) {
      const profile = engine === 'firefox' && process.platform === 'darwin' ? await isolatedMacFirefoxHome() : undefined;
      let browser;
      try {
        browser = await {chromium, chrome: chromium, firefox, webkit}[engine].launch(engine === 'chrome' ? {channel: 'chrome'} : profile?.options);
        for (const theme of colourSchemes) for (const [width, height] of sizes) {
          const viewport = {width, height};
          const options = {viewport, locale, colorScheme: theme, reducedMotion: 'reduce'};
          const [native, packaged] = await Promise.all([browser.newPage(options), browser.newPage(options)]);
          native.setDefaultTimeout(7500);
          packaged.setDefaultTimeout(7500);
          await native.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
          await initPage(native, theme);
          const row = {engine, browser: browser.version(), locale, theme, viewport};
          matrix.push(row);
          try {
            const nativeDialog = await openNative(native, copy);
            const packageDialog = await openPackage(packaged, {locale, theme, copy});
            const config = await call('lovelace/config', {url_path: dashboard});
            assert.equal(config.views[0].sections[0].cards[0].entity, 'light.reading');
            if (inspect) {
              for (const [label, dialog] of [['NATIVE', nativeDialog], ['PACKAGE', packageDialog]]) {
                console.log(label);
                for (const name of [label === 'NATIVE' ? copy.nativeConfig ?? copy.config : copy.config, copy.visibility, copy.layout]) await inspectPanel(dialog.host, name);
              }
            }
            const screenshot = engine === 'chromium' && locale === 'es' && (width === 1728 && theme === 'light' || width === 390 && theme === 'dark');
            const portrait = screenshot ? `${series}-${locale}-${width}-${theme}-` : null;
            await Promise.all([changeTab(nativeDialog.host, copy.nativeConfig ?? copy.config), changeTab(packageDialog.host, copy.config)]);
            [row.native, row.packaged] = await Promise.all([
              measurements(native, nativeDialog, 'native', copy, portrait && portrait + 'native'),
              measurements(packaged, packageDialog, 'package', copy, portrait && portrait + 'published'),
            ]);
            row.fadeProbe = await packageDialog.surface.evaluate(node => {
              const dialog = node;
              const fade = dialog.parentElement?.querySelector('.fade-bottom') ?? dialog.querySelector('.fade-bottom');
              const host = dialog.getRootNode().host;
              return {dialogVar: getComputedStyle(dialog).getPropertyValue('--ha-color-shadow-scrollable-fade'),
                hostVar: getComputedStyle(host).getPropertyValue('--ha-color-shadow-scrollable-fade'),
                footerVar: getComputedStyle(host).getPropertyValue('--dialog-footer-padding'),
                hostStyle: host.getAttribute('style'), hostTag: host.tagName,
                fade: fade && {background: getComputedStyle(fade).backgroundImage, opacity: getComputedStyle(fade).opacity}};
            });
            if (locale === 'es') {
              const style = node => { const css = getComputedStyle(node); const box = node.getBoundingClientRect();
                return {weight: css.fontWeight, size: css.fontSize, lineHeight: css.lineHeight,
                  color: css.color, bounds: [box.x, box.y, box.width, box.height]}; };
              row.optionTextStyles = {
                native: await nativeDialog.host.getByText('Utilizar el tamaño recomendado', {exact: true}).evaluateAll(nodes => nodes.map(node => {
                  const css = getComputedStyle(node); const box = node.getBoundingClientRect();
                  return {weight: css.fontWeight, size: css.fontSize, lineHeight: css.lineHeight,
                    color: css.color, bounds: [box.x, box.y, box.width, box.height]}; })),
                packaged: await packageDialog.host.getByText('Utilizar el tamaño recomendado', {exact: true}).evaluateAll(nodes => nodes.map(node => {
                  const css = getComputedStyle(node); const box = node.getBoundingClientRect();
                  return {weight: css.fontWeight, size: css.fontSize, lineHeight: css.lineHeight,
                    color: css.color, bounds: [box.x, box.y, box.width, box.height]}; })),
                packagedVisible: await packageDialog.host.locator('.option > div').first().evaluate(node => {
                  const css = getComputedStyle(node); const box = node.getBoundingClientRect();
                  const parent = getComputedStyle(node.parentElement);
                  return {weight: css.fontWeight, parentWeight: parent.fontWeight,
                    weightVar: css.getPropertyValue('--ha-font-weight-normal'),
                    size: css.fontSize, lineHeight: css.lineHeight, color: css.color,
                    bounds: [box.x, box.y, box.width, box.height]};
                }),
              };
              row.recommendationSwitch = {
                native: await nativeDialog.host.getByRole('switch', {name: copy.recommended}).first().boundingBox(),
                packaged: await packageDialog.host.getByRole('switch', {name: copy.recommended}).first().boundingBox(),
                nativeHost: await nativeDialog.host.locator('ha-switch').first().boundingBox(),
                packagedHost: await packageDialog.host.locator('.option vyp-ha-switch').first().boundingBox(),
              };
              row.recommendationHelp = {
                native: await nativeDialog.host.getByText('6 columnas × 1 fila', {exact: true}).evaluateAll(nodes => nodes.map(node => {
                  const css=getComputedStyle(node), box=node.getBoundingClientRect(), range=document.createRange();range.selectNodeContents(node);const text=range.getBoundingClientRect();return {weight:css.fontWeight,
                    lineHeight:css.lineHeight,color:css.color,bounds:[box.x,box.y,box.width,box.height],text:[text.x,text.y,text.width,text.height]};})),
                packaged: await packageDialog.host.getByText('6 columnas × 1 fila', {exact: true}).evaluateAll(nodes => nodes.map(node => {
                  const css=getComputedStyle(node), box=node.getBoundingClientRect(), range=document.createRange();range.selectNodeContents(node);const text=range.getBoundingClientRect();return {weight:css.fontWeight,
                    lineHeight:css.lineHeight,color:css.color,bounds:[box.x,box.y,box.width,box.height],text:[text.x,text.y,text.width,text.height]};})),
              };
            }
            const sample = engine === 'chrome' && locale === 'es' && (
              width === 390 && height === 723 && theme === 'dark' ||
              width === 412 && height === 514 && theme === 'light' ||
              width === 1280 && height === 840 && theme === 'light');
            row.paint = await comparePaint(native, packaged, nativeDialog, packageDialog, copy,
              sample ? `${series}-${locale}-${width}x${height}-${theme}` : null);
            if (journeys === 'sizing' || journeys === 'all') {
              row.sizing = {
                native: await editVertical(native, nativeDialog, 'native', copy),
                packaged: await editVertical(packaged, packageDialog, 'package', copy),
              };
            }
            if (journeys === 'numeric' || journeys === 'all') {
              row.condition = {
                native: await numericDraft(native, nativeDialog, 'native', copy),
                packaged: await numericDraft(packaged, packageDialog, 'package', copy),
              };
            }
            console.log(JSON.stringify({engine, locale, theme, width,
              native: Object.fromEntries(Object.entries(row.native).map(([name, value]) => [name, value.bounds.slice(2)])),
              packaged: Object.fromEntries(Object.entries(row.packaged).map(([name, value]) => [name, value.bounds.slice(2)])),
            }));
          } finally {
            await Promise.all([native.close(), packaged.close()]);
            await resetBoard();
          }
        }
      } finally {
        await browser?.close();
        await profile?.dispose();
      }
    }
  }
} finally {
  await writeFile(new URL(`${series}-matrix.json`, out), JSON.stringify(matrix) + '\n');
  await server.close();
  closeLab();
}
