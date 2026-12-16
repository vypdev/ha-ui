import assert from 'node:assert/strict';
import {exerciseMobileReferenceContexts} from './mobile-contexts.ts';
import {cp, mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Browser, FrameLocator, Locator, Page} from 'playwright';
import {build, preview} from 'vite';

const device = 'Hall temperature sensor';
const renamed = 'Entrance temperature sensor';
const hallRoute = /#\/devices\/hall-sensor$/u;
const editRoute = /#\/devices\/hall-sensor\/edit$/u;

function nativeTabKey(page: Page) {
  return process.platform === 'darwin' && page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
}

async function assertSectionBar(scope: Page | FrameLocator | Locator, compact: boolean, viewportBottom = false) {
  const shell = scope.locator('vyp-ha-app-shell');
  const bar = shell.locator(compact ? '.bottom-navigation' : 'header .wide-navigation');
  await bar.waitFor();
  const tabs = shell.locator('vyp-ha-tabs[slot=section-navigation]');
  assert.equal(await tabs.getByRole('link').count(), 4);
  assert.equal(await tabs.locator('a[aria-current=page]').count(), 1);
  const dimensions = await bar.evaluate(element => {
    const box = element.getBoundingClientRect();
    return [getComputedStyle(element).position, box.height, box.bottom, window.innerHeight];
  });
  if (compact) {
    assert.equal(dimensions[0], 'sticky');
    assert.equal(dimensions[1], 57);
    if (viewportBottom) assert.equal(dimensions[2], dimensions[3]);
    assert.deepEqual(await tabs.locator('[part=label]').evaluateAll(labels => labels.map(label => getComputedStyle(label).textAlign)),
      ['center', 'center', 'center', 'center']);
  } else {
    assert.equal(dimensions[1], 56);
  }
}

async function assertCompactList(scope: Page | FrameLocator | Locator, leadingSpace: number) {
  const shell = scope.locator('vyp-ha-app-shell');
  await shell.locator('[data-compact-toolbar]').waitFor();
  const header = (await shell.locator('.main > header[part=header]').boundingBox())!;
  const search = (await scope.locator('vyp-ha-search-filters .search').boundingBox())!;
  const action = (await scope.locator('vyp-ha-menu[slot=search-action]').getByRole('button').boundingBox())!;
  const firstRow = (await scope.locator('vyp-ha-data-table .data-row').first().boundingBox())!;
  const rtl = await shell.evaluate(element => getComputedStyle(element).direction === 'rtl');
  assert.equal(header.height, 56);
  assert.equal(search.y - header.y, 7.5);
  assert.equal(rtl ? header.x + header.width - search.x - search.width : search.x - header.x, leadingSpace);
  assert.equal(search.height, 40);
  assert.equal(search.width, header.width - leadingSpace - 52);
  assert.equal(action.width, 48);
  assert.equal(action.height, 48);
  assert.equal(action.y - header.y, 3.5);
  assert.equal(rtl ? action.x - header.x : header.x + header.width - action.x - action.width, 4);
  assert.equal(firstRow.y - header.y, 113);
  await assertSectionBar(scope, true);
}

async function assertWideList(scope: Page | FrameLocator | Locator) {
  const shell = scope.locator('vyp-ha-app-shell');
  await shell.locator('[data-wide-toolbar]').waitFor();
  const header = (await shell.locator('.main > header[part=header]').boundingBox())!;
  const title = shell.locator('h1[part=title]');
  const action = shell.locator('div[slot=actions] > vyp-ha-menu').getByRole('button');
  const trigger = (await action.boundingBox())!;
  const rtl = await shell.evaluate(element => getComputedStyle(element).direction === 'rtl');
  assert.equal(header.height, 56);
  assert.deepEqual([trigger.width, trigger.height], [48, 48]);
  assert.equal(rtl ? trigger.x - header.x : header.x + header.width - trigger.x - trigger.width, 12);
  assert.equal(trigger.y - header.y, 3.5);
  assert.equal(await title.evaluate(element => getComputedStyle(element).fontWeight), '400');
  assert.equal(await scope.locator('vyp-ha-menu[slot=search-action]').getByRole('button').count(), 0);
  const search = (await scope.locator('vyp-ha-search-filters .search').boundingBox())!;
  assert.equal(search.height, 32);
  assert.equal(search.y - header.y, 67.5);
  assert.equal((await scope.locator('vyp-ha-data-table .data-row').first().boundingBox())?.height, 60);
  await assertSectionBar(scope, false);
  return action;
}

async function exerciseSectionRoutes(page: Page) {
  const nav = page.getByRole('navigation', {name: 'Devices and services'});
  const devices = nav.getByRole('link', {name: 'Devices', exact: true});
  const integrations = nav.getByRole('link', {name: 'Integrations', exact: true});
  const entities = nav.getByRole('link', {name: 'Entities', exact: true});
  const helpers = nav.getByRole('link', {name: 'Helpers', exact: true});
  assert.equal(await devices.getAttribute('aria-current'), 'page');
  assert.deepEqual(await nav.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href'))),
    ['#/integrations', '#/devices', '#/entities', '#/helpers']);
  await integrations.press('Enter');
  await page.waitForURL(/#\/integrations$/u);
  await page.getByRole('table', {name: 'Integrations'}).getByRole('rowheader', {name: 'Example integration', exact: true}).waitFor();
  assert.equal(await integrations.evaluate(element => element.matches(':focus')), true);
  assert.equal(await integrations.getAttribute('aria-current'), 'page');
  await helpers.click();
  await page.waitForURL(/#\/helpers$/u);
  await page.getByText('No helpers configured', {exact: true}).waitFor();
  await page.reload();
  await page.getByText('No helpers configured', {exact: true}).waitFor();
  assert.equal(await helpers.getAttribute('aria-current'), 'page');
  await page.goBack();
  await page.getByRole('table', {name: 'Integrations'}).waitFor();
  await page.setViewportSize({width: 320, height: 760});
  await assertSectionBar(page, true, true);
  await entities.click();
  await page.waitForURL(/#\/entities$/u);
  assert.equal(await entities.getAttribute('aria-current'), 'page');
  const hall = page.getByRole('table', {name: 'Entities'}).getByRole('button', {name: 'sensor.hall_temperature', exact: true});
  await hall.click();
  await page.waitForURL(hallRoute);
  await page.getByRole('heading', {name: 'Identification'}).waitFor();
  assert.equal(await nav.count(), 0);
  await page.goBack();
  await hall.waitFor();
  await devices.click();
  await page.waitForURL(/#\/devices$/u);
  await assertCompactList(page, 52);
  await page.setViewportSize({width: 1280, height: 900});
}

async function exerciseStandalone(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto(url + '?simulate=retry');
  await page.getByRole('navigation', {name: 'Integration settings'}).waitFor();
  assert.equal(await page.evaluate(async () => {
    const [regular] = await document.fonts.load('400 14px Roboto', 'Integration devices');
    return regular?.status;
  }), 'loaded');
  const search = page.getByRole('searchbox', {name: 'Search devices'});
  const table = page.getByRole('table');
  const hall = table.getByRole('button', {name: device, exact: true});
  await exerciseSectionRoutes(page);
  const wideOverflow = await assertWideList(page);
  await search.fill('Hall');
  await wideOverflow.press('Enter');
  const reset = page.getByRole('menuitem', {name: 'Reset view', exact: true});
  await reset.waitFor();
  await page.keyboard.press('Escape');
  await reset.waitFor({state: 'hidden'});
  assert.equal(await wideOverflow.evaluate(element => element.matches(':focus')), true);
  assert.equal(await search.inputValue(), 'Hall');
  await wideOverflow.press('Enter');
  await reset.press('Enter');
  await reset.waitFor({state: 'hidden'});
  assert.equal(await search.inputValue(), '');

  await page.setViewportSize({width: 871, height: 900});
  await assertWideList(page);
  const scrollToolbar = page.locator('vyp-ha-search-filters .toolbar');
  assert.equal(await scrollToolbar.evaluate(element => element.scrollWidth > element.clientWidth), true);
  await wideOverflow.press('Enter');
  await reset.waitFor();
  await page.setViewportSize({width: 870, height: 900});
  await assertCompactList(page, 52);
  await reset.waitFor({state: 'hidden'});
  await page.setViewportSize({width: 1280, height: 900});
  await assertWideList(page);
  assert.equal(await wideOverflow.getAttribute('aria-expanded'), 'false');

  await search.fill('Hall');
  const sameInput = (await search.elementHandle())!;
  await search.evaluate(element => (element as HTMLInputElement).setSelectionRange(1, 3));
  await page.setViewportSize({width: 320, height: 760});
  await assertCompactList(page, 52);
  assert.equal(await search.evaluate((element, input) => element === input && element.matches(':focus'), sameInput), true);
  assert.deepEqual(await search.evaluate(element => {
    const input = element as HTMLInputElement;
    return [input.value, input.selectionStart, input.selectionEnd];
  }), ['Hall', 1, 3]);
  const drawer = page.getByRole('button', {name: 'Open navigation'});
  await drawer.click();
  await page.getByRole('dialog', {name: 'Integration settings'}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await drawer.evaluate(element => element.matches(':focus')), true);
  const overflow = page.getByRole('button', {name: 'Menu', exact: true});
  await search.press(nativeTabKey(page));
  assert.equal(await page.getByRole('button', {name: 'Clear search'}).evaluate(element => element.matches(':focus')), true);
  await page.keyboard.press(nativeTabKey(page));
  assert.equal(await overflow.evaluate(element => element.matches(':focus')), true);
  await page.keyboard.press('Enter');
  await reset.waitFor();
  await page.keyboard.press('Escape');
  await reset.waitFor({state: 'hidden'});
  assert.equal(await overflow.evaluate(element => element.matches(':focus')), true);
  assert.equal(await search.inputValue(), 'Hall');
  await page.keyboard.press(nativeTabKey(page));
  assert.equal(await page.getByRole('button', {name: 'Filters', exact: true}).evaluate(element => element.matches(':focus')), true);
  await overflow.press('Enter');
  await reset.press('Enter');
  await reset.waitFor({state: 'hidden'});
  assert.equal(await search.inputValue(), '');
  await search.fill('Hall');
  await page.getByRole('button', {name: 'Clear search'}).click();
  assert.equal(await search.inputValue(), '');
  await assertCompactList(page, 52);
  await page.setViewportSize({width: 1280, height: 900});
  await page.locator('vyp-ha-app-shell [data-compact-toolbar]').waitFor({state: 'detached'});
  assert.equal(await search.evaluate((element, input) => element === input && element.matches(':focus'), sameInput), true);
  await sameInput.dispose();

  const temperature = table.getByRole('columnheader', {name: 'Temperature', exact: true});
  await temperature.waitFor();
  assert.equal((await temperature.boundingBox())?.width, 112);
  assert.equal((await table.getByRole('row').first().boundingBox())?.height, 57);
  const customize = page.getByRole('button', {name: 'Customize table', exact: true});
  await customize.click();
  const columnSettings = page.locator('vyp-ha-dialog.column-settings');
  const columnsDialog = columnSettings.getByRole('dialog', {name: 'Customize', exact: true});
  await columnsDialog.waitFor();
  await columnSettings.getByRole('button', {name: 'Hide column Temperature'}).click();
  await columnSettings.getByRole('button', {name: 'Show column Temperature'}).waitFor();
  await columnSettings.getByRole('button', {name: 'Done', exact: true}).click();
  await columnsDialog.waitFor({state: 'hidden'});
  assert.equal(await temperature.count(), 0);
  assert.equal(await customize.evaluate(button => button.matches(':focus')), true);
  await customize.press('Enter');
  await columnSettings.getByRole('button', {name: 'Restore defaults', exact: true}).click();
  await temperature.waitFor();
  const filters = page.getByRole('button', {name: 'Filters', exact: true});
  const select = page.getByRole('button', {name: 'Enter selection mode', exact: true});
  const group = page.getByRole('button', {name: 'Group by', exact: true});
  const sort = page.getByRole('button', {name: 'Sort by', exact: true});
  const controls = [];
  for (const control of [filters, select, search, group, sort]) {
    await control.waitFor();
    controls.push((await control.boundingBox())!);
  }
  for (const [index, control] of controls.entries()) {
    assert.ok(Math.abs(control.y + control.height / 2 - (controls[0].y + controls[0].height / 2)) <= 1);
    if (index > 0) assert.ok(control.x >= controls[index - 1].x + controls[index - 1].width);
  }
  const groupMenuItem = (name: string) => page.getByRole('menuitem', {name, exact: true});
  await group.press('Enter');
  assert.equal(await groupMenuItem('Collapse all groups').isDisabled(), true);
  await page.getByRole('menuitemradio', {name: 'Area', exact: true}).click();
  const grouped = page.getByRole('button', {name: 'Group by Area', exact: true});
  await grouped.press('Enter');
  await groupMenuItem('Collapse all groups').click();
  await table.getByRole('button', {name: /^Expand group Hall /}).waitFor();
  assert.equal(await table.getByRole('button', {name: device, exact: true}).count(), 0);
  assert.equal(await grouped.evaluate(element => element.matches(':focus')), true);
  await grouped.press('Enter');
  await groupMenuItem('Expand all groups').click();
  await hall.waitFor();
  await grouped.press('Enter');
  await page.getByRole('menuitemradio', {name: 'No grouping', exact: true}).click();
  await group.waitFor();
  await select.click();
  const selected = table.getByRole('checkbox', {name: `Select ${device}`, exact: true});
  await selected.check();
  assert.equal(await selected.isChecked(), true);
  await page.getByRole('button', {name: 'Exit selection mode', exact: true}).click();
  await search.fill('sensor.hall_temperature');
  await hall.waitFor();
  assert.equal(await table.getByRole('row').count(), 2);
  await page.getByRole('button', {name: 'Reset view'}).click();
  await table.getByRole('button', {name: 'Patio temperature sensor', exact: true}).waitFor();
  await filters.click();
  await page.getByRole('complementary', {name: 'Filters', exact: true}).getByRole('button', {name: 'Area', exact: true}).click();
  await page.getByRole('checkbox', {name: 'Hall', exact: true}).check();
  assert.equal(await table.getByRole('row').count(), 2);
  await hall.click();
  await page.waitForURL(hallRoute);
  await page.getByRole('heading', {name: 'Identification'}).waitFor();
  const cards = page.locator('.vyp-ha-registry-device-cards > vyp-ha-card');
  assert.equal(await cards.count(), 3);
  const desktopCards = await cards.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
  assert.deepEqual(desktopCards, [desktopCards[0], desktopCards[0], desktopCards[0]]);
  await page.locator('vyp-ha-tile').getByText('21.5\u00a0°C').waitFor();
  await page.getByRole('button', {name: 'Back to devices'}).click();
  await hall.waitFor();
  assert.equal(await table.getByRole('row').count(), 2, 'The return route retains the accepted filter');

  await hall.click();
  const opener = page.getByRole('button', {name: 'Edit device', exact: true});
  await opener.click();
  await page.waitForURL(editRoute);
  const dialog = page.locator('vyp-ha-dialog');
  const surface = dialog.getByRole('dialog', {name: device, exact: true});
  await surface.waitFor();
  assert.equal((await surface.boundingBox())?.width, 580);
  assert.equal(await dialog.getByRole('button', {name: 'Save changes'}).isDisabled(), true);
  const name = dialog.getByRole('textbox', {name: 'Display name'});
  await name.waitFor();
  assert.equal(await name.evaluate(element => element.matches(':focus')), true);
  await name.fill('');
  await dialog.getByRole('button', {name: 'Save changes'}).click();
  await dialog.getByText('Enter a display name.').waitFor();
  assert.equal(await name.evaluate(element => element.matches(':focus')), true);
  await name.fill(renamed);
  await dialog.getByRole('textbox', {name: 'Maintenance notes'}).fill('Replace battery next spring.\nCheck the calibration afterwards.');
  await dialog.getByRole('button', {name: 'Save changes'}).click();
  await dialog.getByText('Saving changes…').waitFor({state: 'attached'});
  await page.keyboard.press('Escape');
  await dialog.getByText('The changes could not be saved.', {exact: false}).waitFor();
  assert.equal(await name.inputValue(), renamed);
  const pendingBack = await page.evaluateHandle(() => {
    const nativeBack = history.back;
    let requested = false;
    history.back = () => { requested = true; };
    return {
      get requested() { return requested; },
      resume() { history.back = nativeBack; history.back(); },
    };
  });
  await dialog.getByRole('button', {name: 'Retry save'}).click();
  await page.waitForFunction(back => back.requested, pendingBack);
  assert.equal(await surface.isVisible(), true, 'Keep the editor mounted while history returns to its opener');
  await pendingBack.evaluate(back => back.resume());
  await pendingBack.dispose();
  await dialog.waitFor({state: 'hidden'});
  await page.waitForURL(hallRoute);
  await page.getByRole('heading', {name: renamed, level: 1}).waitFor();
  assert.equal(await opener.evaluate(element => element.matches(':focus')), true);
  assert.match(await page.getByRole('textbox', {name: 'Maintenance notes'}).inputValue(), /calibration/u);
  await page.goBack();
  await page.waitForURL(/#\/devices$/u);
  await table.getByRole('button', {name: renamed, exact: true}).waitFor();
  await table.getByRole('button', {name: `Actions · ${renamed}`}).click();
  await page.getByRole('menuitem', {name: 'Edit device'}).click();
  await page.waitForURL(editRoute);
  await dialog.getByRole('button', {name: 'Area Hall Ground floor', exact: true}).click();
  const areaSearch = dialog.getByRole('combobox', {name: 'Search', exact: true});
  await areaSearch.fill('Ground floor');
  await dialog.getByRole('option', {name: 'Hall Ground floor', exact: true}).waitFor();
  assert.equal(await dialog.getByRole('option', {name: 'Workshop', exact: true}).count(), 0);
  await areaSearch.fill('Workshop');
  await dialog.getByRole('option', {name: 'Workshop'}).click();
  await dialog.getByRole('button', {name: 'Area Workshop'}).waitFor();
  await dialog.getByRole('button', {name: 'Cancel'}).click();
  await dialog.waitFor({state: 'hidden'});
  await page.waitForURL(hallRoute);
  assert.equal(await page.getByRole('textbox', {name: 'Area'}).inputValue(), 'Hall');
  await page.setViewportSize({width: 360, height: 540});
  await page.locator('vyp-ha-app-shell [part=drawer-trigger]').waitFor({state: 'hidden'});
  assert.equal(await page.getByRole('button', {name: 'Back to devices'}).isVisible(), true);
  await page.getByRole('heading', {name: renamed, level: 1}).waitFor();
  const narrowCards = await cards.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
  assert.ok(narrowCards[0] < narrowCards[1] && narrowCards[1] < narrowCards[2]);
}

async function exerciseCompactReadings(page: Page, url: string) {
  for (const [locale, direction, unavailable] of [['en', 'ltr', 'Unavailable'], ['es', 'rtl', 'No disponible']]) {
    await page.goto(`${url}?locale=${locale}&dir=${direction}`);
    const table = page.locator('.vyp-ha-registry-device-list');
    const reading = table.getByRole('cell', {name: unavailable, exact: true});
    await reading.waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const scroller = table.locator('[part=scroll]');
    for (const width of [320, 360, 411, 768]) {
      await page.setViewportSize({width, height: 760});
      const bounds = await reading.evaluate(cell => {
        const style = getComputedStyle(cell);
        const range = cell.ownerDocument.createRange();
        range.selectNodeContents(cell);
        return {text: range.getBoundingClientRect().width, lines: range.getClientRects().length,
          available: cell.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)};
      });
      assert.equal(bounds.lines, 1, `${unavailable} occupies one line at ${width}px`);
      assert.ok(bounds.text <= bounds.available, `${unavailable} fits at ${width}px`);
      assert.equal(await scroller.evaluate(element => element.scrollWidth - element.clientWidth), 0);
      const longName = table.getByRole('button', {name: 'Workshop temperature sensor', exact: true});
      assert.equal(await longName.count(), 1);
      if (width >= 411) assert.ok(await longName.evaluate(button => button.scrollWidth <= button.clientWidth));
    }
    if (locale === 'en') {
      await page.setViewportSize({width: 320, height: 760});
      await table.getByRole('button', {name: 'Enter selection mode', exact: true}).click();
      await table.getByRole('checkbox', {name: 'Select Patio temperature sensor', exact: true}).waitFor();
      assert.deepEqual(await reading.evaluate(cell => {
        const {whiteSpace, textOverflow} = getComputedStyle(cell);
        return [whiteSpace, textOverflow];
      }), ['nowrap', 'ellipsis']);
      assert.equal(await scroller.evaluate(element => element.scrollWidth - element.clientWidth), 0);
    }
  }
}

async function exerciseFrame(page: Page, parent: string, url: string) {
  await page.setViewportSize({width: 360, height: 440});
  await page.goto(parent + '/reference-pages-host.html');
  const address = new URL(url);
  const origin = address.origin;
  address.searchParams.set('parentOrigin', parent);
  address.searchParams.set('theme', 'light');
  await page.evaluate(source => {
    const frame = document.createElement('iframe');
    frame.id = 'example';
    frame.title = 'Integration example';
    frame.src = source;
    frame.style.cssText = 'display:block;width:100%;height:100dvh;border:0';
    document.body.append(frame);
  }, address.href);
  const frame = page.frameLocator('#example');
  await frame.getByRole('table').waitFor();
  assert.equal(await frame.getByRole('main').count(), 1);
  assert.equal(await frame.getByRole('navigation', {name: 'Integration settings'}).count(), 0);
  await frame.getByRole('navigation', {name: 'Devices and services'}).waitFor();
  await assertSectionBar(frame, true, true);
  await assertCompactList(frame, 16);
  const send = (snapshot: unknown) => page.locator('#example').evaluate((element, payload) => {
    (element as HTMLIFrameElement).contentWindow!.postMessage({type: 'ha-ui:appearance', snapshot: payload.snapshot}, payload.origin);
  }, {origin, snapshot});

  const hall = frame.getByRole('button', {name: device, exact: true});
  await hall.click();
  const opener = frame.getByRole('button', {name: 'Edit device', exact: true});
  await opener.waitFor();
  const main = frame.getByRole('main');
  assert.equal(await main.evaluate(element => getComputedStyle(element).overflowY), 'visible');
  const frameHistory = () => main.evaluate(element => {
    const view = element.ownerDocument.defaultView!;
    return {length: view.history.length, hash: view.location.hash};
  });
  const detailEntry = await frameHistory();
  const hostUrl = page.url();
  await opener.click();
  const dialog = frame.locator('vyp-ha-dialog');
  const surface = dialog.getByRole('dialog', {name: device, exact: true});
  await surface.waitFor();
  assert.deepEqual(await frameHistory(), {...detailEntry, hash: `${detailEntry.hash}/edit`},
    'The framed editor shares the detail history entry');
  const shadow = () => surface.evaluate(element => getComputedStyle(element).boxShadow);
  const fill = () => surface.evaluate(element => getComputedStyle(element.querySelector(':scope > .surface')!).backgroundColor);
  const lightShadow = await shadow();
  const lightFill = await fill();
  assert.equal(lightShadow, 'rgba(0, 0, 0, 0.12) 0px 6px 12px -3px, rgba(0, 0, 0, 0.2) 0px 16px 32px -6px');
  assert.notEqual(lightFill, 'rgba(0, 0, 0, 0)');
  assert.equal(await surface.evaluate(element => {
    const box = element.getBoundingClientRect();
    const face = element.querySelector<HTMLElement>(':scope > .surface')!;
    const paint = face.getBoundingClientRect();
    return box.bottom === element.ownerDocument.defaultView!.innerHeight && paint.top === box.top && paint.bottom === box.bottom
      && getComputedStyle(element).borderTopLeftRadius === '0px' && getComputedStyle(face).borderTopLeftRadius === '20px';
  }), true);
  const input = dialog.getByRole('textbox', {name: 'Display name'});
  await input.fill('Draft in iframe');
  const snapshot = {version: 1, revision: 1, theme: 'dark', locale: 'es', direction: 'rtl'};
  await send(snapshot);
  const configuration = frame.locator('#configuration[data-appearance-revision="1"]');
  await configuration.waitFor();
  assert.equal(await configuration.getAttribute('lang'), 'es');
  assert.equal(await configuration.getAttribute('dir'), 'rtl');
  assert.equal(await configuration.getAttribute('data-vyp-ha-theme'), 'dark');
  assert.equal(await shadow(), 'rgba(0, 0, 0, 0.4) 0px 6px 12px -3px, rgba(0, 0, 0, 0.55) 0px 16px 32px -6px');
  const darkFill = await fill();
  assert.notEqual(darkFill, 'rgba(0, 0, 0, 0)');
  assert.notEqual(darkFill, lightFill);
  await send({...snapshot, revision: 0});
  await frame.locator('[data-appearance-error="stale_appearance"]').waitFor();
  await send({...snapshot, revision: 2, palette: {text: 'invalid'}});
  await frame.locator('[data-appearance-error="invalid_appearance"]').waitFor();
  assert.equal(await configuration.getAttribute('dir'), 'rtl');
  const translatedInput = dialog.getByRole('textbox', {name: 'Nombre visible'});
  assert.equal(await translatedInput.inputValue(), 'Draft in iframe');
  assert.equal(await translatedInput.evaluate(element => element.matches(':focus')), true);
  assert.equal(await dialog.getByRole('dialog').evaluate(element => {
    const scrollBody = element.querySelector<HTMLElement>('[part="body"]')!;
    return scrollBody.scrollHeight > scrollBody.clientHeight && element.scrollWidth === element.clientWidth;
  }), true);
  await translatedInput.press(nativeTabKey(page));
  assert.equal(await dialog.evaluate(host => host.contains(host.ownerDocument.activeElement)), true,
    'Tab cannot move focus from the top-layer editor to the background');
  await dialog.getByRole('button', {name: 'Cancelar'}).click();
  await dialog.waitFor({state: 'hidden'});
  await frame.getByRole('heading', {name: device, level: 1}).waitFor();
  assert.deepEqual(await frameHistory(), detailEntry);
  assert.equal(page.url(), hostUrl);
  assert.equal(await frame.getByRole('button', {name: 'Editar dispositivo'}).evaluate(element => element.matches(':focus')), true);
  await frame.getByRole('button', {name: 'Volver a los dispositivos', exact: true}).click();
  await assertCompactList(frame, 16);
  await frame.getByRole('navigation', {name: 'Dispositivos y servicios'}).getByRole('link', {name: 'Ayudantes'}).click();
  await frame.getByText('No hay ayudantes configurados', {exact: true}).waitFor();
  await frame.getByRole('link', {name: 'Dispositivos', exact: true}).click();
  await frame.getByRole('button', {name: 'Workshop temperature sensor', exact: true}).click();
  const registry = frame.locator('.vyp-ha-registry-columns');
  await registry.getByRole('heading', {name: 'Información del dispositivo', exact: true}).waitFor();
  const activity = registry.locator('.vyp-ha-registry-activity');
  await activity.getByRole('heading', {name: 'Actividad', exact: true}).waitFor();
  const activityRow = activity.locator('.vyp-ha-registry-activity-row').first();
  await activityRow.press('Enter');
  const activityDialog = registry.locator('.reference-registry-activity-dialog');
  const activityDetails = activityDialog.getByRole('dialog', {name: 'Detalles de la actividad', exact: true});
  await activityDetails.waitFor();
  assert.equal(await activityDetails.getAttribute('data-sheet'), '');
  await activityDialog.getByText('Qué ocurrió', {exact: true}).waitFor();
  await activityDialog.getByText('19.2 °C', {exact: true}).waitFor();
  await page.keyboard.press('Escape');
  await activityDetails.waitFor({state: 'hidden'});
  assert.equal(await activityRow.evaluate(row => row.matches(':focus') && getComputedStyle(row).direction === 'rtl'), true);
  const causeRow = activity.locator('.vyp-ha-registry-activity-row').nth(1);
  await causeRow.press('Enter');
  await activityDetails.waitFor();
  const translatedTrace = activityDialog.getByRole('link', {name: 'Ver traza', exact: true});
  await translatedTrace.focus();
  await send({...snapshot, revision: 2, theme: 'light', locale: 'en', direction: 'ltr'});
  const englishTrace = activityDialog.getByRole('link', {name: 'View trace', exact: true});
  assert.equal(await englishTrace.evaluate(link => link.matches(':focus') && getComputedStyle(link).direction === 'ltr'), true);
  await send({...snapshot, revision: 3});
  assert.equal(await translatedTrace.evaluate(link => link.matches(':focus') && getComputedStyle(link).direction === 'rtl'), true);
  await page.keyboard.press('Escape');
  await activityDetails.waitFor({state: 'hidden'});
  assert.equal(await causeRow.evaluate(row => row.matches(':focus')), true);
  assert.equal(await registry.locator(':scope > div:visible').count(), 1);
  await frame.getByRole('button', {name: 'Editar dispositivo', exact: true}).click();
  const editorSheet = frame.getByRole('dialog', {name: 'Workshop temperature sensor', exact: true});
  await editorSheet.waitFor();
  assert.equal(await editorSheet.evaluate(surface => surface.hasAttribute('data-sheet') && surface.matches(':focus')), true);
  const enabledSwitch = frame.getByRole('switch', {name: 'Habilitar dispositivo', exact: true});
  await enabledSwitch.waitFor();
  assert.equal(await enabledSwitch.getAttribute('aria-describedby'), 'help');
  const enabledDescription = frame.locator('.vyp-ha-registry-editor-fields .vyp-ha-registry-switch .vyp-ha-registry-device-secondary');
  assert.equal(await enabledDescription.textContent(),
    'Los dispositivos y servicios deshabilitados no se mostrarán y las entidades que pertenecen a ellos también se deshabilitarán.');
  assert.equal(await enabledDescription.evaluate(node => node.scrollWidth === node.clientWidth), true);
  const addLabel = frame.getByRole('button', {name: 'Añadir etiqueta', exact: true});
  await addLabel.click();
  const labelPicker = frame.getByRole('dialog', {name: 'Añadir etiqueta', exact: true});
  const labelPopup = labelPicker.locator('[part=popup]');
  assert.equal(await labelPopup.evaluate(element => {
    const box = element.getBoundingClientRect();
    const view = element.ownerDocument.defaultView!;
    return box.x === 0 && box.y === 48 && box.width === view.innerWidth &&
      box.bottom === view.innerHeight && getComputedStyle(element).direction === 'rtl';
  }), true);
  await labelPicker.getByRole('combobox', {name: 'Buscar etiquetas'}).fill('prio');
  await labelPicker.getByRole('option', {name: 'Prioridad'}).waitFor();
  await labelPicker.getByRole('button', {name: 'Cerrar', exact: true}).click();
  await labelPicker.waitFor({state: 'hidden'});
  assert.equal(await addLabel.evaluate(button => button.matches(':focus')), true);
  await addLabel.click();
  await labelPicker.getByRole('combobox', {name: 'Buscar etiquetas'}).fill('Noche');
  await labelPicker.getByRole('option', {name: 'Añadir etiqueta «Noche»', exact: true}).click();
  const labelEditor = frame.locator('.reference-label-editor');
  const labelName = labelEditor.getByRole('textbox', {name: 'Nombre', exact: true});
  await labelName.waitFor();
  assert.equal(await labelName.inputValue(), 'Noche');
  assert.equal(await labelName.evaluate(input => input.matches(':focus') && getComputedStyle(input).direction === 'rtl'), true);
  await labelEditor.getByRole('button', {name: 'Icono', exact: true}).click();
  const localizedIcons = labelEditor.getByRole('dialog', {name: 'Icono', exact: true});
  const iconSearch = localizedIcons.getByRole('combobox', {name: 'Buscar | Añadir elemento personalizado', exact: true});
  await iconSearch.fill('local:night-lamp');
  await iconSearch.press('Enter');
  await labelEditor.getByRole('button', {name: 'Icono local:night-lamp', exact: true}).waitFor();
  await labelEditor.getByRole('button', {name: 'Color', exact: true}).click();
  const localizedColors = labelEditor.getByRole('dialog', {name: 'Color', exact: true});
  await localizedColors.getByRole('combobox', {name: 'Buscar', exact: true}).fill('primario');
  await localizedColors.getByRole('option', {name: 'Primario', exact: true}).click();
  await labelEditor.getByRole('button', {name: 'Color Primario', exact: true}).waitFor();
  await labelEditor.getByRole('button', {name: 'Crear', exact: true}).click();
  await labelEditor.waitFor({state: 'detached'});
  assert.equal(await addLabel.evaluate(button => button.matches(':focus')), true);
  const nightLabel = frame.getByRole('button', {name: 'Editar etiqueta Noche', exact: true});
  await nightLabel.click();
  await labelEditor.getByRole('button', {name: 'Icono local:night-lamp', exact: true}).waitFor();
  await labelEditor.getByRole('button', {name: 'Cancelar', exact: true}).click();
  await labelEditor.waitFor({state: 'detached'});
  await nightLabel.focus();
  await send({...snapshot, revision: 4, palette: {primary: '#112233'}});
  await frame.locator('#configuration[data-appearance-revision="4"]').waitFor();
  const nightChip = frame.locator('.vyp-ha-registry-labels [part=chip]').filter({hasText: 'Noche'});
  assert.equal(await nightChip.evaluate(chip => getComputedStyle(chip, '::before').backgroundColor), 'rgb(17, 34, 51)');
  assert.equal(await nightLabel.evaluate(button => button.matches(':focus')), true);
  await frame.getByRole('button', {name: 'Cancelar', exact: true}).click();

  await frame.getByRole('button', {name: 'Volver a los dispositivos', exact: true}).click();
  await send({...snapshot, revision: 5, theme: 'light', locale: 'en', direction: 'ltr'});
  await frame.getByRole('button', {name: 'Group by', exact: true}).click();
  await frame.getByRole('menuitemradio', {name: 'Area', exact: true}).click();
  await frame.getByRole('button', {name: 'Collapse group Workshop 1', exact: true}).press('Enter');
  const workshop = frame.getByRole('button', {name: 'Workshop temperature sensor', exact: true});
  await workshop.waitFor({state: 'hidden'});
  await hall.click();
  await opener.click();
  await input.fill('Draft in grouped iframe');
  await send({...snapshot, revision: 6});
  assert.equal(await translatedInput.inputValue(), 'Draft in grouped iframe');
  await send({...snapshot, revision: 7, locale: 'ar-EG'});
  const arabicInput = dialog.getByRole('textbox', {name: 'اسم العرض', exact: true});
  await arabicInput.waitFor();
  assert.equal(await frame.locator('#configuration').getAttribute('lang'), 'ar-EG');
  assert.equal(await arabicInput.inputValue(), 'Draft in grouped iframe');
  assert.equal(await arabicInput.evaluate(element => element.matches(':focus')), true);
  await dialog.getByRole('button', {name: 'إلغاء', exact: true}).waitFor();
  await send({...snapshot, revision: 8});
  await dialog.getByRole('button', {name: 'Cancelar'}).click();
  await frame.getByRole('button', {name: 'Volver a los dispositivos', exact: true}).click();
  const collapsedWorkshop = frame.getByRole('button', {name: 'Expandir grupo Taller 1', exact: true});
  assert.equal(await collapsedWorkshop.getAttribute('aria-expanded'), 'false');
  await workshop.waitFor({state: 'hidden'});
  await collapsedWorkshop.press('Enter');
  await workshop.waitFor();
  assert.notEqual(new URL(page.url()).origin, origin);
}

async function exerciseStockIngressAppearance(page: Page, parent: string, url: string) {
  await page.setViewportSize({width: 360, height: 760});
  await page.goto(url + 'ingress-host.html');
  const iframe = page.locator('#stock-ingress');
  const frame = iframe.contentFrame();
  const config = frame.locator('#configuration');
  await frame.locator('#configuration[data-appearance-revision="1"][lang="en"][data-vyp-ha-theme="light"]').waitFor();
  await frame.getByRole('button', {name: device, exact: true}).click();
  await frame.getByRole('button', {name: 'Edit device', exact: true}).click();
  const dialog = frame.locator('vyp-ha-dialog').filter({has: frame.locator('form.vyp-ha-registry-editor-fields')});
  const surface = dialog.getByRole('dialog', {name: device, exact: true});
  await surface.waitFor();
  await dialog.getByRole('textbox', {name: 'Display name'}).fill('Draft in stock Ingress');
  const hostUrl = page.url();
  await page.evaluate(() => {
    document.documentElement.lang = 'es';
    document.documentElement.dir = 'rtl';
    document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!.content = 'dark';
    document.documentElement.style.setProperty('--primary-text-color', '#708090');
  });
  await frame.locator('#configuration[lang="es"][dir="rtl"][data-vyp-ha-theme="dark"]').waitFor();
  assert.equal(await config.evaluate(root => root.style.getPropertyValue('--vyp-ha-text')), '#708090');
  const translated = dialog.getByRole('textbox', {name: 'Nombre visible'});
  assert.equal(await translated.inputValue(), 'Draft in stock Ingress');
  assert.equal(await translated.evaluate(element => element.matches(':focus')), true);
  await dialog.getByRole('button', {name: 'Cancelar', exact: true}).click();
  await surface.waitFor({state: 'hidden'});
  assert.equal(await frame.getByRole('button', {name: 'Editar dispositivo', exact: true}).evaluate(element => element.matches(':focus')), true);
  assert.equal(page.url(), hostUrl);

  await iframe.evaluate(element => {element.setAttribute('src', './?theme=light');});
  await frame.locator('#configuration[lang="en-US"][dir="ltr"][data-vyp-ha-theme="light"]').waitFor();
  assert.equal(await config.getAttribute('data-appearance-revision'), null);

  await page.goto(parent + '/reference-pages-host.html');
  await page.evaluate(source => {
    const frame = document.createElement('iframe');
    frame.id = 'stock-ingress';
    frame.title = 'Separate origin without a publisher';
    frame.src = source;
    document.body.append(frame);
  }, url);
  await frame.getByRole('button', {name: device, exact: true}).waitFor();
  assert.equal(await config.getAttribute('data-vyp-ha-theme'), 'system');
  assert.equal(await config.getAttribute('data-appearance-revision'), null);
}

async function assertDeviceControlLayout(scope: Locator) {
  const controls = scope.locator('.vyp-ha-registry-active-entities').first();
  await controls.locator('vyp-ha-interactive-row [part=surface]').first().waitFor();
  assert.deepEqual(await controls.evaluate(element => {
    const list = getComputedStyle(element);
    const row = element.querySelector('vyp-ha-interactive-row')!.shadowRoot!;
    const surface = getComputedStyle(row.querySelector('[part=surface]')!);
    const leading = getComputedStyle(row.querySelector('[part=leading]')!);
    const headline = getComputedStyle(row.querySelector('[part=headline]')!);
    const icon = row.querySelector('[part=leading] svg')!;
    const iconLayout = getComputedStyle(icon.parentElement!);
    const {width: iconWidth, height: iconHeight} = icon.getBoundingClientRect();
    const {width: targetWidth, height: targetHeight} = row.querySelector('[part=primary]')!.getBoundingClientRect();
    return [list.marginLeft, list.marginRight, surface.columnGap, leading.paddingInlineStart, leading.paddingInlineEnd,
      headline.lineHeight, headline.letterSpacing, leading.display, iconLayout.display, iconLayout.verticalAlign,
      iconWidth, iconHeight, targetWidth >= 44 && targetHeight >= 44];
  }), ['8px', '16px', '16px', '8px', '8px', '22.4px', 'normal', 'block', 'inline-flex', 'middle', 24, 24, true]);
}

async function exerciseRegistryEditor(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto(url + '#/devices/workshop-sensor');
  await page.getByRole('heading', {name: 'Device info', exact: true}).waitFor();
  await page.getByText('by Example integration', {exact: true}).waitFor();
  await page.getByText('Version 1.0.0', {exact: true}).waitFor();
  const registry = page.locator('.vyp-ha-registry-columns');
  const columns = registry.locator(':scope > div');
  const titles = () => registry.locator('vyp-ha-card:visible').evaluateAll(cards => cards.map(card =>
    card.shadowRoot!.querySelector('[part=heading]')!.textContent));
  await columns.nth(2).waitFor();
  assert.deepEqual(await titles(), ['Device info', 'Related', 'Controls', 'Sensors', 'Configuration', 'Activity']);
  const relatedHeading = registry.getByRole('heading', {name: 'Related', exact: true});
  assert.deepEqual(await relatedHeading.evaluate(heading => {
    const label = getComputedStyle(heading.querySelector('[part=heading-label]')!);
    return [getComputedStyle(heading).opacity, label.display, label.opacity];
  }), ['1', 'block', '0.87']);
  const integration = registry.getByRole('link', {name: 'Example integration', exact: true});
  assert.equal(await integration.getAttribute('href'), 'https://www.home-assistant.io/integrations/sensor/');
  const visit = registry.getByRole('link', {name: 'Visit', exact: true});
  assert.equal(await visit.getAttribute('target'), '_blank');
  assert.equal(await visit.getAttribute('rel'), 'noreferrer');
  await registry.locator('span[slot=trailing]').filter({hasText: /^Up-to-date$/u}).waitFor();
  const activity = registry.locator('.vyp-ha-registry-activity');
  assert.equal(await activity.getByRole('list').count(), 2);
  assert.deepEqual(await activity.locator('.vyp-ha-registry-activity-row time').evaluateAll(times => times.map(time => time.getAttribute('datetime'))),
    ['2026-10-28T12:00:00.000Z', '2026-10-28T11:50:00.000Z', '2026-10-27T16:00:00.000Z']);
  const secondActivityRow = activity.locator('.vyp-ha-registry-activity-row').nth(1);
  const previousFraction = await secondActivityRow.evaluate(row => {
    const feed = row.closest('.vyp-ha-registry-activity-feed')!;
    const offset = row.parentElement!.getBoundingClientRect().top - feed.getBoundingClientRect().top - feed.clientTop + feed.scrollTop;
    return offset - Math.round(offset);
  });
  const dateHeading = activity.getByRole('heading', {level: 3}).first();
  await dateHeading.evaluate(heading => heading.style.lineHeight = '24.25px');
  await page.waitForFunction(previousFraction => {
    const row = document.querySelectorAll<HTMLButtonElement>('.vyp-ha-registry-activity-row')[1];
    if (!row) return false;
    const feed = row.closest('.vyp-ha-registry-activity-feed')!;
    const shift = row.style.transform ? new DOMMatrixReadOnly(getComputedStyle(row).transform).m42 : 0;
    const anchor = row.parentElement!.getBoundingClientRect();
    const control = row.getBoundingClientRect();
    const offset = anchor.top - feed.getBoundingClientRect().top - feed.clientTop + feed.scrollTop;
    const fraction = offset - Math.round(offset);
    return Math.abs(fraction - previousFraction) > .02 && Math.abs(shift - fraction) < .02
      && Math.abs(control.top - anchor.top) < .02 && control.height === anchor.height;
  }, previousFraction);
  await dateHeading.evaluate(heading => heading.style.removeProperty('line-height'));
  const activityRow = activity.locator('.vyp-ha-registry-activity-row').first();
  await activityRow.press('Enter');
  const activityDialog = registry.locator('.reference-registry-activity-dialog');
  const activityDetails = activityDialog.getByRole('dialog', {name: 'Activity details', exact: true});
  await activityDetails.waitFor();
  assert.equal(await activityDetails.getAttribute('data-sheet'), null);
  await activityDialog.getByText('19.2 °C', {exact: true}).waitFor();
  await activityDialog.getByText('18.4 °C', {exact: true}).waitFor();
  await activityDialog.getByText('No cause was recorded for this activity.', {exact: true}).waitFor();
  const temperature = activityDialog.getByRole('button', {name: 'Temperature', exact: true});
  await temperature.press('Enter');
  const temperatureDetails = registry.getByRole('dialog', {name: 'Temperature', exact: true});
  await temperatureDetails.waitFor();
  await page.keyboard.press('Escape');
  await temperatureDetails.waitFor({state: 'hidden'});
  await activityDetails.waitFor();
  assert.equal(await temperature.evaluate(button => button.matches(':focus')), true);
  await page.setViewportSize({width: 768, height: 900});
  await columns.nth(2).waitFor({state: 'hidden'});
  await activityDetails.waitFor();
  assert.equal(await activityDetails.getAttribute('data-sheet'), '');
  await page.keyboard.press('Escape');
  await activityDetails.waitFor({state: 'hidden'});
  assert.equal(await activityRow.evaluate(row => row.matches(':focus')), true);
  await page.setViewportSize({width: 1280, height: 900});
  await columns.nth(2).waitFor();
  await secondActivityRow.press('Enter');
  assert.equal(await activityDetails.evaluate(surface => surface.matches(':focus')), true);
  const causeSteps = activityDialog.getByRole('listitem');
  assert.deepEqual(await causeSteps.locator('.vyp-ha-registry-activity-step-name').allTextContents(),
    ['Workshop operator', 'Workshop temperature alert', 'Temperature reporting']);
  const trace = activityDialog.getByRole('link', {name: 'View trace', exact: true});
  assert.equal(await trace.getAttribute('href'), 'https://www.home-assistant.io/docs/automation/troubleshooting/#traces');
  await trace.evaluate(link => link.addEventListener('click', event => {
    event.preventDefault();
    link.dataset.activated = String(event.isTrusted);
  }, {once: true}));
  await trace.press('Enter');
  assert.equal(await trace.getAttribute('data-activated'), 'true');
  assert.equal(await registry.getByRole('dialog', {name: 'Temperature reporting', exact: true}).count(), 0);
  const effect = causeSteps.getByRole('button', {name: 'Temperature reporting', exact: true});
  await effect.press('Enter');
  const effectDialog = registry.getByRole('dialog', {name: 'Temperature reporting', exact: true});
  await effectDialog.waitFor();
  await page.keyboard.press('Escape');
  await effectDialog.waitFor({state: 'hidden'});
  assert.equal(await effect.evaluate(button => button.matches(':focus')), true);
  await page.keyboard.press('Escape');
  await activityDetails.waitFor({state: 'hidden'});
  assert.equal(await secondActivityRow.evaluate(row => row.matches(':focus')), true);
  const automationEvent = activity.locator('.vyp-ha-registry-activity-row').last();
  await automationEvent.press('Enter');
  await activityDialog.getByText('Event', {exact: true}).waitFor();
  await page.keyboard.press('Escape');
  await activityDetails.waitFor({state: 'hidden'});
  assert.equal(await activity.getByRole('link', {name: 'Show more activity', exact: true}).getAttribute('href'),
    'https://www.home-assistant.io/integrations/logbook/');
  const menu = registry.getByRole('button', {name: 'Menu', exact: true});
  await menu.press('Enter');
  await registry.getByRole('menuitem', {name: 'Integration documentation', exact: true}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await menu.evaluate(button => button.matches(':focus')), true);
  const addTo = registry.getByRole('button', {name: 'Add to…', exact: true});
  await addTo.press('Enter');
  const addDialog = registry.locator('.reference-registry-add-dialog');
  const addSurface = addDialog.getByRole('dialog', {name: 'Add to…', exact: true});
  await addSurface.waitFor();
  await addDialog.getByRole('link', {name: 'Automation', exact: true}).waitFor();
  await page.keyboard.press('Escape');
  await addSurface.waitFor({state: 'hidden'});
  assert.equal(await addTo.evaluate(button => button.matches(':focus')), true);
  const controls = registry.locator('vyp-ha-card').filter({has: page.getByRole('heading', {name: 'Controls', exact: true})});
  await assertDeviceControlLayout(controls);
  const reporting = controls.getByRole('switch', {name: 'Temperature reporting', exact: true});
  await reporting.waitFor();
  assert.equal(await reporting.isChecked(), true);
  const switchNode = (await reporting.elementHandle())!;
  await reporting.press('Space');
  assert.equal(await reporting.isChecked(), false);
  assert.equal(await reporting.evaluate((element, previous) => element === previous && element.matches(':focus'), switchNode), true);
  await switchNode.dispose();
  const interval = controls.getByRole('button', {name: 'Reporting interval', exact: true});
  await interval.press('Enter');
  const entityDetails = registry.getByRole('dialog', {name: 'Reporting interval', exact: true});
  await entityDetails.waitFor();
  await registry.locator('.reference-registry-entity-dialog').getByText(/^5\s+min$/u).waitFor();
  await page.keyboard.press('Escape');
  await entityDetails.waitFor({state: 'hidden'});
  assert.equal(await interval.evaluate(element => element.matches(':focus')), true);
  assert.equal(await registry.getByRole('link', {name: 'Workshop temperature alert'}).getAttribute('href'),
    'https://www.home-assistant.io/docs/automation/');
  await registry.getByRole('heading', {name: 'Automations', exact: true}).waitFor();
  assert.equal(await controls.locator('hr').count(), 1);
  await controls.getByRole('button', {name: '+1 disabled entity', exact: true}).press('Enter');
  await controls.getByRole('link', {name: 'Reporting controls', exact: true}).waitFor();
  const collapse = controls.getByRole('button', {name: 'Show less', exact: true});
  await page.setViewportSize({width: 768, height: 900});
  await columns.nth(2).waitFor({state: 'hidden'});
  await columns.nth(1).waitFor();
  assert.deepEqual(await titles(), ['Device info', 'Related', 'Activity', 'Controls', 'Sensors', 'Configuration']);
  await page.setViewportSize({width: 320, height: 760});
  await columns.nth(1).waitFor({state: 'hidden'});
  assert.deepEqual(await titles(), ['Device info', 'Controls', 'Sensors', 'Configuration', 'Related', 'Activity']);
  assert.equal(await collapse.evaluate(button => button.matches(':focus') && button.getAttribute('aria-expanded') === 'true'), true);
  await collapse.press('Enter');
  await controls.getByRole('link', {name: 'Reporting controls', exact: true}).waitFor({state: 'hidden'});
  await reporting.focus();
  await page.setViewportSize({width: 1280, height: 900});
  await columns.nth(2).waitFor();
  assert.equal(await reporting.evaluate(element => element.matches(':focus')), true);
  assert.equal(await reporting.isChecked(), false);
  const opener = page.getByRole('button', {name: 'Edit device', exact: true});
  await opener.click();
  const dialog = page.locator('vyp-ha-dialog').filter({has: page.locator('form.vyp-ha-registry-editor-fields')});
  const name = dialog.getByRole('textbox', {name: 'Name', exact: true});
  const update = dialog.getByRole('button', {name: 'Update', exact: true});
  const enabled = dialog.getByRole('switch', {name: 'Enable device', exact: true});
  await name.waitFor();
  assert.equal(await name.inputValue(), '');
  assert.equal(await name.evaluate(input => input.matches(':focus')), true);
  assert.equal(await name.getAttribute('placeholder'), 'Workshop temperature sensor');
  assert.equal(await enabled.isChecked(), true);
  assert.equal(await update.isDisabled(), true);
  const switchLabelGap = () => dialog.locator('.vyp-ha-registry-switch').evaluate(row => {
    const [control, text] = row.children;
    const track = control.getBoundingClientRect();
    const label = text.getBoundingClientRect();
    return getComputedStyle(row).direction === 'rtl' ? track.left - label.right : label.left - track.right;
  });
  assert.equal(await switchLabelGap(), 16);
  const addLabel = dialog.getByRole('button', {name: 'Add label', exact: true});
  await addLabel.click();
  const priorityOption = dialog.getByRole('option', {name: 'Priority', exact: true});
  await priorityOption.locator('[part=option-icon]').waitFor();
  assert.equal(await priorityOption.locator('[part=option-color]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 90, 100)');
  await priorityOption.click();
  const priority = dialog.getByRole('button', {name: 'Remove Priority', exact: true});
  await priority.waitFor();
  const priorityChip = priority.locator('..');
  await priorityChip.locator('[part=chip-icon]').waitFor();
  assert.equal(await priorityChip.evaluate(el => getComputedStyle(el, '::before').backgroundColor), 'rgb(0, 90, 100)');
  await addLabel.click();
  await dialog.getByRole('option', {name: 'Guest', exact: true}).click();
  const guest = dialog.getByRole('button', {name: 'Remove Guest', exact: true});
  await guest.waitFor();
  const labelField = dialog.locator('.vyp-ha-registry-labels');
  const chips = labelField.locator('[part=chip]');
  assert.deepEqual(await chips.allTextContents().then(labels => labels.map(label => label.trim())), ['Guest', 'Priority']);
  const actionRowOffset = () => labelField.evaluate(element => {
    const chip = element.shadowRoot!.querySelector('[part=chip]')!;
    const action = element.shadowRoot!.querySelector('[part=action]')!;
    return action.getBoundingClientRect().top - chip.getBoundingClientRect().top;
  });
  assert.equal(await actionRowOffset(), 0);
  await page.setViewportSize({width: 320, height: 760});
  const retainedDeviceEditor = dialog.locator('dialog[open]:not([data-sheet])');
  await retainedDeviceEditor.waitFor();
  assert.equal((await retainedDeviceEditor.boundingBox())!.height, 760);
  assert.equal(await actionRowOffset(), 40);
  assert.equal(await switchLabelGap(), 16);
  await guest.press('Enter');
  await guest.waitFor({state: 'detached'});
  assert.equal(await addLabel.evaluate(button => button.matches(':focus')), true);
  await addLabel.click();
  const compactPicker = dialog.getByRole('dialog', {name: 'Add label', exact: true});
  const compactPopup = compactPicker.locator('[part=popup]');
  assert.deepEqual(await compactPopup.evaluate(popup => {
    const box = popup.getBoundingClientRect();
    return [box.x, box.y, box.width, box.bottom];
  }), [0, 48, 320, 760]);
  await compactPicker.getByRole('combobox', {name: 'Search labels'}).fill('Guest');
  await compactPicker.getByRole('option', {name: 'Guest'}).waitFor();
  await compactPicker.getByRole('button', {name: 'Close', exact: true}).click();
  await compactPicker.waitFor({state: 'hidden'});
  assert.equal(await addLabel.evaluate(button => button.matches(':focus')), true);
  const switchTrack = dialog.locator('vyp-ha-switch [part=control]');
  assert.deepEqual(await switchTrack.evaluate(track => {
    const {width, height} = track.getBoundingClientRect();
    return [width, height, getComputedStyle(track).translate];
  }), [48, 24, '0px']);
  const switchTarget = (await enabled.boundingBox())!;
  assert.ok(switchTarget.width >= 44 && switchTarget.height >= 44);
  await enabled.press('Space');
  assert.equal(await enabled.isChecked(), false);
  assert.equal(await enabled.evaluate(input => input.matches(':focus')), true);
  await enabled.press('Space');
  assert.equal(await enabled.isChecked(), true);
  await page.setViewportSize({width: 1280, height: 900});
  await dialog.locator('dialog[part=dialog]:not([data-sheet])').waitFor();
  const paintedTrack = (await switchTrack.elementHandle())!;
  try {
    await page.waitForFunction(track => getComputedStyle(track).translate === 'none', paintedTrack);
  } finally {
    await paintedTrack.dispose();
  }
  await enabled.press('Space');
  assert.equal(await enabled.isChecked(), false);
  await update.click();
  await page.getByText('Disabled device', {exact: true}).waitFor();
  assert.equal(await page.getByRole('heading', {name: 'Current reading', exact: true}).count(), 0);
  assert.equal(await reporting.isDisabled(), true);
  assert.equal(await reporting.isChecked(), false);
  await opener.click();
  await dialog.getByRole('button', {name: 'Remove Priority'}).waitFor();
  assert.equal(await enabled.isChecked(), false);
  assert.equal(await name.inputValue(), '');
  await dialog.getByRole('button', {name: 'Remove Priority'}).click();
  await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
  await dialog.waitFor({state: 'hidden'});
  await opener.click();
  await dialog.getByRole('button', {name: 'Remove Priority'}).waitFor();
  await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
  await dialog.waitFor({state: 'hidden'});

  await page.setViewportSize({width: 320, height: 760});
  await opener.click();
  await addLabel.click();
  const searchLabels = compactPicker.getByRole('combobox', {name: 'Search labels'});
  await searchLabels.fill('Evening');
  await searchLabels.press('ArrowDown');
  await searchLabels.press('Enter');
  const nested = page.locator('vyp-ha-dialog.reference-label-editor');
  const labelName = nested.getByRole('textbox', {name: 'Name', exact: true});
  await labelName.waitFor();
  assert.equal(await labelName.inputValue(), 'Evening');
  assert.equal(await labelName.evaluate(input => input.matches(':focus')), true);
  await nested.getByRole('button', {name: 'Icon', exact: true}).click();
  await nested.getByRole('option', {name: 'mdi:star', exact: true}).click();
  await nested.getByRole('button', {name: 'Icon mdi:star', exact: true}).waitFor();
  await nested.getByRole('button', {name: 'Color', exact: true}).click();
  const colors = nested.getByRole('dialog', {name: 'Color', exact: true});
  const colorSearch = colors.getByRole('combobox', {name: 'Search', exact: true});
  await colorSearch.fill('rgb(34 51 68)');
  const customColor = colors.getByRole('option', {name: /^Custom color/u});
  assert.equal(await customColor.locator('[part=color-swatch]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(34, 51, 68)');
  await colorSearch.press('Enter');
  await nested.getByRole('button', {name: 'Color #223344', exact: true}).waitFor();
  await nested.getByRole('textbox', {name: 'Description', exact: true}).fill('Evening fixtures');
  await nested.getByRole('button', {name: 'Create', exact: true}).click();
  await nested.waitFor({state: 'detached'});
  assert.equal(await addLabel.evaluate(button => button.matches(':focus')), true);
  await dialog.getByRole('button', {name: 'Remove Evening', exact: true}).waitFor();
  await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
  await dialog.waitFor({state: 'hidden'});

  await page.setViewportSize({width: 1280, height: 900});
  await opener.click();
  assert.equal(await dialog.getByRole('button', {name: 'Remove Evening', exact: true}).count(), 0);
  await addLabel.click();
  const evening = dialog.getByRole('option', {name: 'Evening', exact: true});
  assert.equal(await evening.locator('[part=option-color]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(34, 51, 68)');
  await evening.locator('[part=option-icon]').waitFor();
  await evening.click();
  await update.click();
  await dialog.waitFor({state: 'hidden'});
  await opener.click();
  const editLabel = dialog.getByRole('button', {name: 'Edit label Evening', exact: true});
  await editLabel.press('Enter');
  await nested.getByRole('dialog', {name: 'Evening', exact: true}).waitFor();
  assert.equal(await nested.getByRole('textbox', {name: 'Description', exact: true}).inputValue(), 'Evening fixtures');
  await labelName.fill('Evening lights');
  await nested.getByRole('button', {name: 'Update', exact: true}).click();
  await nested.waitFor({state: 'detached'});
  const editedLabel = dialog.getByRole('button', {name: 'Edit label Evening lights', exact: true});
  assert.equal(await editedLabel.evaluate(button => button.matches(':focus')), true);
  assert.equal(await update.isDisabled(), true);
  await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
  await dialog.waitFor({state: 'hidden'});

  await page.setViewportSize({width: 320, height: 760});
  await columns.nth(1).waitFor({state: 'hidden'});
  await page.locator('vyp-ha-app-shell [data-docked]').waitFor({state: 'detached'});
  const viewport = page.locator('.vyp-ha-registry-content');
  const header = page.getByRole('banner');
  assert.deepEqual(await viewport.evaluate(element => {
    const box = element.getBoundingClientRect();
    return [box.top, box.bottom, box.width, element.clientWidth === element.scrollWidth];
  }), [56, 759, 320, true]);
  const headerBounds = await header.boundingBox();
  await viewport.evaluate(element => {
    const observed = new AbortController();
    let idle = 0;
    element.addEventListener('scroll', () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        element.setAttribute('data-test-scroll-settled', '');
        observed.abort();
      }, 150);
    }, {signal: observed.signal});
  });
  await page.mouse.move(160, 360);
  await page.mouse.wheel(0, 360);
  await viewport.and(page.locator('[data-test-scroll-settled]')).waitFor();
  const detailScroll = () => viewport.evaluate(element => element.scrollTop);
  const scrolled = await detailScroll();
  assert.ok(scrolled > 0);
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  assert.deepEqual(await header.boundingBox(), headerBounds);
  await opener.press('Enter');
  await dialog.getByRole('dialog', {name: 'Workshop temperature sensor', exact: true}).waitFor();
  assert.equal(await detailScroll(), scrolled);
  await dialog.getByRole('button', {name: 'Cancel', exact: true}).press('Enter');
  await dialog.waitFor({state: 'hidden'});
  assert.equal(await detailScroll(), scrolled);
  assert.equal(await opener.evaluate(button => button.matches(':focus')), true);
  await page.getByRole('button', {name: 'Back to devices', exact: true}).press('Enter');
  await page.getByRole('button', {name: 'Workshop temperature sensor', exact: true}).press('Enter');
  await registry.waitFor();
  assert.equal(await detailScroll(), 0);
}

async function exerciseSameDocument(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto(url + 'same-document.html');
  const first = page.locator('#first');
  const second = page.locator('#second');
  await first.getByRole('table').waitFor();
  await second.getByRole('table').waitFor();
  assert.equal(await page.getByRole('main').count(), 1);
  assert.equal(await page.getByRole('navigation', {name: 'Integration settings'}).count(), 0);
  assert.equal(await page.getByRole('navigation', {name: 'Devices and services'}).count(), 2);
  assert.equal(await first.evaluate(element => getComputedStyle(element).getPropertyValue('--primary-text-color').trim()), '#435566');
  await first.evaluate(element => {element.style.width = '320px';});
  await assertCompactList(first, 16);
  assert.equal(await second.locator('[data-compact-toolbar]').count(), 0);
  await assertWideList(second);
  await first.getByRole('link', {name: 'Helpers', exact: true}).click();
  await first.getByText('No helpers configured', {exact: true}).waitFor();
  assert.equal(await second.getByRole('link', {name: 'Devices', exact: true}).getAttribute('aria-current'), 'page');
  await first.getByRole('link', {name: 'Devices', exact: true}).click();
  for (const scope of [first, second]) {
    await scope.getByRole('button', {name: 'Group by', exact: true}).click();
    await scope.getByRole('menuitemradio', {name: 'Area', exact: true}).click();
  }
  await first.getByRole('button', {name: 'Collapse group Workshop 1', exact: true}).press('Enter');
  await page.locator('#update').evaluate(button => (button as HTMLButtonElement).click());
  const foldedGroup = first.getByRole('button', {name: 'Expandir grupo Taller 1', exact: true});
  assert.equal(await foldedGroup.evaluate(button => button.matches(':focus') && button.getAttribute('aria-expanded') === 'false'), true);
  await second.getByRole('button', {name: 'Collapse group Workshop 1', exact: true}).waitFor();
  assert.equal(await second.getByRole('button', {name: 'Workshop temperature sensor', exact: true}).isVisible(), true);
  await foldedGroup.press('Enter');
  await first.getByRole('button', {name: device, exact: true}).click();
  await first.getByRole('heading', {name: 'Identificación'}).waitFor();
  assert.equal(await first.getAttribute('dir'), 'rtl');
  assert.equal(await second.getAttribute('dir'), 'ltr');
  await first.getByRole('button', {name: 'Volver a los dispositivos', exact: true}).click();
  await first.getByRole('button', {name: 'Workshop temperature sensor', exact: true}).click();
  const registry = first.locator('.vyp-ha-registry-columns');
  await registry.getByRole('heading', {name: 'Actividad', exact: true}).waitFor();
  await registry.getByRole('heading', {name: 'Automatizaciones', exact: true}).waitFor();
  await assertDeviceControlLayout(registry);
  const reporting = registry.getByRole('switch', {name: 'Temperature reporting', exact: true});
  await reporting.press('Space');
  assert.equal(await reporting.isChecked(), true);
  assert.equal(await registry.locator(':scope > div:visible').count(), 1);
  assert.deepEqual(await registry.locator('.vyp-ha-registry-activity-feed').evaluate(element =>
    [element.getBoundingClientRect().height, element.scrollHeight > element.clientHeight, element.scrollWidth === element.clientWidth]),
    [235, true, true]);
  await second.getByRole('table').waitFor();
  await page.getByRole('button', {name: 'Switch first to Arabic', exact: true}).click();
  await first.getByRole('button', {name: 'تعديل الإعدادات', exact: true}).waitFor();
  await registry.getByRole('heading', {name: 'Device info', exact: true}).waitFor();
  assert.equal(await first.getAttribute('lang'), 'ar');
  assert.equal(await first.getAttribute('dir'), 'rtl');
  assert.equal(await second.getAttribute('lang'), 'en');
  assert.equal(await second.getAttribute('dir'), 'ltr');
  await page.getByRole('button', {name: 'Unmount first'}).click();
  assert.equal(await first.locator('vyp-ha-app-shell').count(), 0);
  assert.equal(await first.getAttribute('lang'), null);
  assert.equal(await first.getAttribute('data-vyp-ha-context'), null);
  assert.equal(await first.getAttribute('data-vyp-ha-registry'), null);
  assert.equal(await second.getAttribute('data-vyp-ha-registry'), '');
  await second.getByRole('table').waitFor();
  await second.getByRole('button', {name: 'Workshop temperature sensor', exact: true}).click();
  await second.getByText('No activity found.', {exact: true}).waitFor();
}

async function exerciseArabicStandalone(page: Page, url: string) {
  for (const width of [360, 1280]) {
    await page.setViewportSize({width, height: 840});
    await page.goto(url + '?list=registry&locale=ar');
    const root = page.locator('#configuration');
    const list = root.getByRole('table', {name: 'أجهزة التكامل', exact: true});
    const row = list.getByRole('button', {name: 'Workshop temperature sensor', exact: true});
    await row.waitFor();
    assert.equal(await root.getAttribute('lang'), 'ar');
    assert.equal(await root.getAttribute('dir'), 'rtl');
    await root.getByRole('searchbox', {name: 'البحث في الأجهزة', exact: true}).waitFor();
    const navigation = root.getByRole('navigation', {name: 'الأجهزة والخدمات', exact: true});
    await navigation.getByRole('link', {name: 'تكاملات', exact: true}).waitFor();
    await navigation.getByRole('link', {name: 'المساعدين', exact: true}).waitFor();
    await row.click();
    await root.getByRole('heading', {name: 'Device info', exact: true}).waitFor();
    const edit = root.getByRole('button', {name: 'تعديل الإعدادات', exact: true});
    await edit.press('Enter');
    const dialog = root.locator('vyp-ha-dialog').filter({has: page.locator('form.vyp-ha-registry-editor-fields')});
    const surface = dialog.getByRole('dialog', {name: 'Workshop temperature sensor', exact: true});
    await surface.waitFor();
    await dialog.getByRole('textbox', {name: 'الإسم', exact: true}).waitFor();
    await dialog.getByRole('switch', {name: 'تمكين جهاز', exact: true}).waitFor();
    assert.equal(await dialog.locator('.vyp-ha-registry-switch .vyp-ha-registry-device-secondary').textContent(),
      'لن يتم عرض الأجهزة والخدمات المعطلة، وسيتم تعطيل الكيانات التابعة لها أيضًا.');
    await dialog.getByRole('button', {name: 'مسح التحديد', exact: true}).waitFor();
    await dialog.getByRole('button', {name: 'إلغاء', exact: true}).click();
    await surface.waitFor({state: 'hidden'});
    assert.equal(await edit.evaluate(element => element.matches(':focus')), true);
    await root.getByRole('button', {name: 'عودة إلى الأجهزة', exact: true}).press('Enter');
    await row.waitFor();
  }
  await page.goto(url + '?locale=ar&dir=ltr');
  await page.getByRole('searchbox', {name: 'البحث في الأجهزة', exact: true}).waitFor();
  assert.equal(await page.locator('#configuration').getAttribute('dir'), 'ltr');
}

async function exerciseDeviceContext(page: Page, url: string) {
  await page.setViewportSize({width: 360, height: 760});
  await page.goto(url + 'registry-device-context.html');
  const firstArea = page.getByRole('link', {name: 'In Machine room', exact: true});
  await firstArea.waitFor();
  assert.equal(await firstArea.getAttribute('href'), '#machine-room');
  const areaLabel = firstArea.locator('span');
  assert.equal((await firstArea.boundingBox())?.height, 32);
  assert.equal((await areaLabel.boundingBox())?.height, 22);
  const logo = page.getByRole('img', {name: 'Example integration', exact: true});
  await logo.evaluate(image => (image as HTMLImageElement).decode());
  assert.equal((await logo.boundingBox())?.height, 30);
  const integrationIcon = page.locator('.vyp-ha-registry-links img[slot=leading]');
  await integrationIcon.evaluate(image => (image as HTMLImageElement).decode());
  assert.equal((await integrationIcon.boundingBox())?.width, 24);

  const linkedCard = page.locator('.vyp-ha-registry-linked-devices');
  const linked = linkedCard.getByRole('navigation', {name: 'Linked devices', exact: true});
  const meter = linked.getByRole('link', {name: 'Energy meter', exact: true});
  const relay = linked.getByRole('link', {name: 'Relay', exact: true});
  await meter.waitFor();
  assert.deepEqual(await linked.getByRole('link').evaluateAll(items => items.map(item => item.getAttribute('href'))),
    ['#/devices/energy-meter', '#/devices/relay']);
  await linked.getByText('Meter integration', {exact: true}).waitFor();
  const linkedArtwork = linkedCard.locator('img');
  await linkedArtwork.evaluate((image: HTMLImageElement) => image.decode());
  assert.match((await linkedArtwork.getAttribute('src'))!, /context-light\.svg$/u);
  assert.deepEqual(await linkedArtwork.evaluate(element => {
    const box = element.getBoundingClientRect();
    return [box.width, box.height];
  }), [24, 24]);
  assert.equal(await meter.evaluate(element => Math.abs(element.getBoundingClientRect().height - 65.6) < 0.1), true);
  await meter.press('ArrowDown');
  assert.equal(await relay.evaluate(element => element.matches(':focus')), true);
  await relay.press('ArrowUp');
  assert.equal(await meter.evaluate(element => element.matches(':focus')), true);
  await meter.press('Enter');
  await page.getByRole('heading', {name: 'Energy meter', level: 1, exact: true}).waitFor();
  assert.equal(await linkedCard.isVisible(), false);
  assert.equal(await linkedCard.getByRole('link', {includeHidden: true}).count(), 0);
  await page.getByRole('link', {name: 'In Machine room', exact: true}).waitFor();
  await page.goBack();
  await meter.waitFor();

  const heading = page.getByRole('heading', {name: 'HA UI Registry Filters Lab', exact: true});
  const titleLayout = () => heading.evaluate(title => {
    const range = document.createRange();
    range.selectNodeContents(title);
    const header = title.closest('header')!;
    const style = getComputedStyle(title);
    return [header.getBoundingClientRect().height, title.getBoundingClientRect().height,
      new Set([...range.getClientRects()].map(rect => rect.top)).size, style.getPropertyValue('-webkit-line-clamp')];
  });
  assert.deepEqual(await titleLayout(), [56, 64, 2, '2']);
  await page.setViewportSize({width: 768, height: 760});
  assert.deepEqual(await titleLayout(), [56, 32, 1, '2']);
  await page.setViewportSize({width: 360, height: 760});

  const toolbar = page.locator('.vyp-ha-registry-device-actions');
  const overflow = toolbar.getByRole('button', {name: 'Menu', exact: true});
  const edit = toolbar.getByRole('button', {name: 'Edit device', exact: true});
  const [editBox, menuBox] = await Promise.all([edit.boundingBox(), overflow.boundingBox()]);
  assert.ok(editBox && menuBox);
  assert.deepEqual([editBox.width, menuBox.width, editBox.height, menuBox.height], [48, 48, 48, 48]);
  assert.equal(editBox.x + editBox.width, menuBox.x);
  assert.equal(await overflow.getAttribute('aria-haspopup'), 'menu');
  await overflow.press('ArrowDown');
  const destination = toolbar.getByRole('menuitem', {name: 'Registry documentation'});
  await destination.waitFor();
  assert.equal(await destination.getAttribute('href'), '#registry-documentation');
  assert.equal(await destination.evaluate(element => element.matches(':focus')), true);
  assert.equal(await toolbar.getByRole('separator').count(), 1);
  assert.equal(await destination.locator('[part=navigation-chevron]').getAttribute('aria-hidden'), 'true');
  const command = toolbar.getByRole('menuitem', {name: 'Refresh entity metadata'});
  await destination.press('ArrowDown');
  assert.equal(await command.evaluate(element => element.matches(':focus')), true);
  await command.press('Enter');
  await page.getByText('workshop-sensor:refresh:1', {exact: true}).waitFor();
  assert.equal(await command.isVisible(), true);
  await command.press('Escape');
  await command.waitFor({state: 'hidden'});
  assert.equal(await overflow.evaluate(element => element.matches(':focus')), true);

  const deviceActions = page.locator('.vyp-ha-registry-commands');
  await deviceActions.getByRole('button', {name: 'Test connection', exact: true}).press('Enter');
  const actionResult = page.locator('#device-action-result');
  assert.equal(await actionResult.textContent(), 'workshop-sensor:test:1');
  const actionMenu = deviceActions.getByRole('button', {name: 'Menu', exact: true});
  await actionMenu.press('ArrowDown');
  const checkService = deviceActions.getByRole('menuitem', {name: 'Check service status', exact: true});
  assert.deepEqual(await deviceActions.getByRole('menuitem').allTextContents(),
    ['Check service status', 'Integration documentation', 'Remove fixture']);
  await checkService.press('Enter');
  assert.equal(await actionResult.textContent(), 'workshop-sensor:check:2');
  assert.equal(await checkService.evaluate(element => element.matches(':focus')), true);
  assert.equal(await deviceActions.getByRole('menuitem', {name: 'Integration documentation', exact: true})
    .getAttribute('href'), 'https://www.home-assistant.io/docs/');
  await checkService.press('Enter');
  assert.equal(await actionResult.textContent(), 'workshop-sensor:check:3');
  await checkService.waitFor({state: 'hidden'});
  assert.equal(await actionMenu.evaluate(element => element.matches(':focus')), true);

  const cards = page.locator('.vyp-ha-registry-entity-group:visible');
  const categoryTitles = () => cards.evaluateAll(items => items.map(card => card.shadowRoot!.querySelector('[part=heading]')!.textContent));
  assert.deepEqual(await categoryTitles(), ['Notifiers', 'Events', 'Assist', 'Configuration', 'Diagnostic']);
  const configuration = cards.filter({has: page.getByRole('heading', {name: 'Configuration', exact: true})});
  const update = configuration.getByRole('link', {name: 'Update', exact: true});
  assert.equal(await update.getAttribute('href'), '#app-update');
  assert.equal(await update.getAttribute('aria-describedby'), 'description');
  assert.equal(await configuration.locator('.vyp-ha-registry-update [slot=trailing]').textContent(), 'Update available');
  const preference = configuration.getByRole('switch', {name: 'Use local discovery', exact: true});
  await preference.waitFor();
  assert.equal(await preference.isChecked(), true);
  await preference.press('Space');
  assert.equal(await preference.isChecked(), false);
  await page.getByText('workshop-sensor:switch.local_discovery:false', {exact: true}).waitFor();
  assert.equal(await preference.evaluate(control => control.matches(':focus')), true);
  const setting = configuration.getByRole('button', {name: 'Use local discovery', exact: true});
  await setting.press('Enter');
  const settingDialog = page.getByRole('dialog', {name: 'Use local discovery', exact: true});
  await settingDialog.waitFor();
  await page.locator('.reference-registry-entity-dialog').getByText('Off', {exact: true}).waitFor();
  await page.keyboard.press('Escape');
  await settingDialog.waitFor({state: 'hidden'});
  assert.equal(await setting.evaluate(control => control.matches(':focus')), true);
  await configuration.getByRole('button', {name: '+1 disabled entity', exact: true}).press('Enter');
  assert.equal(await configuration.getByRole('link', {name: 'Fallback discovery', exact: true}).getAttribute('href'), '#fallback-discovery');

  await page.getByRole('button', {name: 'Change appearance', exact: true}).click();
  await page.getByRole('link', {name: 'En Machine room', exact: true}).waitFor();
  const localizedLinked = linkedCard.getByRole('navigation', {name: 'Dispositivos vinculados', exact: true});
  await localizedLinked.getByRole('link', {name: 'Energy meter', exact: true}).waitFor();
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>('.vyp-ha-registry-linked-devices img');
    return image?.src.endsWith('context-dark.svg') && image.naturalWidth > 0;
  });
  assert.equal(await localizedLinked.evaluate(element => getComputedStyle(element).direction), 'rtl');
  assert.deepEqual(await titleLayout(), [56, 64, 2, '2']);
  assert.deepEqual(await categoryTitles(), ['Notificadores', 'Eventos', 'Assist', 'Configuración', 'Diagnóstico']);
  const localizedConfiguration = cards.filter({has: page.getByRole('heading', {name: 'Configuración', exact: true})});
  await localizedConfiguration.getByRole('button', {name: 'Mostrar menos', exact: true}).press('Enter');
  assert.equal(await localizedConfiguration.getByRole('switch', {name: 'Use local discovery', exact: true}).isChecked(), false);
  await page.waitForFunction(() => {
    const logo = document.querySelector<HTMLImageElement>('.vyp-ha-registry-device-brand img');
    const icon = document.querySelector<HTMLImageElement>('.vyp-ha-registry-links img[slot=leading]');
    return logo?.src.endsWith('context-light.svg') && logo.naturalWidth > 0 &&
      icon?.src.endsWith('context-dark.svg') && icon.naturalWidth > 0;
  });
  const localizedOverflow = toolbar.getByRole('button', {name: 'Menú', exact: true});
  const localizedEdit = toolbar.getByRole('button', {name: 'Editar dispositivo', exact: true});
  const [rtlMenuBox, rtlEditBox] = await Promise.all([localizedOverflow.boundingBox(), localizedEdit.boundingBox()]);
  assert.ok(rtlMenuBox && rtlEditBox);
  assert.equal(rtlMenuBox.x + rtlMenuBox.width, rtlEditBox.x);
  await localizedOverflow.press('ArrowUp');
  await command.waitFor();
  assert.equal(await command.evaluate(element => element.matches(':focus')), true);
  await command.press('Enter');
  await page.getByText('workshop-sensor:refresh:2', {exact: true}).waitFor();
  await command.waitFor({state: 'hidden'});
  assert.equal(await localizedOverflow.evaluate(element => element.matches(':focus')), true);
  await localizedEdit.press('Enter');
  const editor = page.locator('vyp-ha-dialog').filter({has: page.locator('form.vyp-ha-registry-editor-fields')});
  await editor.getByRole('button', {name: 'Área Machine room', exact: true}).press('Enter');
  await page.getByRole('option', {name: 'Service bay', exact: true}).click();
  const updatedArea = editor.getByRole('button', {name: 'Área Service bay', exact: true});
  await updatedArea.waitFor();
  await page.setViewportSize({width: 768, height: 900});
  await editor.locator('dialog[data-sheet][data-guard-dismiss]').waitFor();
  assert.equal(await editor.locator('.sheet-handle').isVisible(), false);
  await updatedArea.press('Escape');
  await updatedArea.waitFor();
  await editor.getByRole('switch', {name: 'Habilitar dispositivo', exact: true}).press('Space');
  await editor.getByRole('button', {name: 'Actualizar', exact: true}).click();
  await editor.waitFor({state: 'hidden'});
  await page.getByRole('link', {name: 'En Service bay', exact: true}).waitFor();
  assert.equal(await page.getByRole('link', {name: 'En Service bay', exact: true}).getAttribute('href'), '#service-bay');
  assert.equal(await localizedConfiguration.getByRole('switch', {name: 'Use local discovery', exact: true}).isDisabled(), true);
  await localizedConfiguration.getByRole('link', {name: 'Fallback discovery', exact: true}).waitFor();
  const relatedPrompt = page.locator('.vyp-ha-registry-related > div:visible');
  // Keep the translations in separate text runs so Chromium rounds their advances as Home Assistant does.
  assert.deepEqual(await relatedPrompt.evaluate(element => Array.from(element.childNodes, node => node.nodeValue)), [
    'Aún no se han añadido automatizaciones, scripts o escenas utilizando este dispositivo.',
    ' ',
    'Puedes volver a habilitar el dispositivo y luego añadir uno presionando el botón + de arriba.',
  ]);
}

async function exerciseDeviceRelationships(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto(url + 'registry-device-relationships.html');
  const table = page.locator('.vyp-ha-registry-device-list');
  const child = table.getByRole('button', {name: 'Child sensor', exact: true});
  await child.waitFor();
  const childRow = table.getByRole('row').filter({has: page.getByRole('button', {name: 'Child sensor', exact: true})});
  await childRow.getByRole('cell', {name: 'Machine room', exact: true}).waitFor();
  await childRow.getByRole('cell', {name: 'Main integration, Diagnostics', exact: true}).waitFor();
  const parentNote = table.getByText('Part of Main hub', {exact: true});
  await parentNote.waitFor();
  assert.equal(await parentNote.evaluate(element => element.assignedSlot?.name), 'row-extra-child');
  const bridgeRow = table.getByRole('row').filter({has: page.getByRole('button', {name: 'Via bridge', exact: true})});
  await bridgeRow.getByRole('cell', {name: 'Machine room ▸ Main hub', exact: true}).waitFor();
  await bridgeRow.getByRole('cell', {name: 'No integration', exact: true}).waitFor();
  const thumbnail = table.locator('img[slot=icon-child]');
  await thumbnail.evaluate(image => (image as HTMLImageElement).decode());
  assert.match((await thumbnail.getAttribute('src'))!, /context-light\.svg$/u);
  const query = table.getByRole('searchbox', {name: 'Search devices'});
  const orderedDevices = () => table.locator('.row-command').evaluateAll(rows => rows.map(row => row.textContent?.trim()));
  await query.fill('chíld   Diagnostics');
  await child.waitFor();
  assert.deepEqual(await orderedDevices(), ['Child sensor']);
  await query.fill('sensorx Diagnotics');
  await child.waitFor();
  assert.deepEqual(await orderedDevices(), ['Child sensor']);
  await query.fill('Via bridge');
  await bridgeRow.waitFor();
  await child.waitFor({state: 'hidden'});
  await table.getByRole('columnheader', {name: 'Icon', exact: true}).waitFor({state: 'attached'});
  const emptyIcon = bridgeRow.locator('.icon-cell');
  assert.equal((await emptyIcon.boundingBox())?.width, 64);
  assert.equal(await emptyIcon.locator('svg').count(), 0);
  assert.equal(await emptyIcon.locator('slot').evaluate((slot: HTMLSlotElement) => slot.assignedElements().length), 0);
  await query.fill('Diagnostics');
  await child.waitFor();
  assert.equal(await table.getByRole('row').count(), 2);
  await query.fill('zzzzzzzz-no-registry-matches');
  await table.getByRole('cell', {name: 'No rows matching current filters', exact: true}).waitFor();
  await table.getByRole('columnheader', {name: 'Device', exact: true}).waitFor();
  assert.deepEqual(await orderedDevices(), []);
  assert.equal(await query.evaluate(input => input.matches(':focus')), true);
  await query.fill('Diagnostics');
  await child.waitFor();
  await query.fill('');

  const sortBy = (column: string) => table.getByRole('button', {name: `Sort by ${column}`, exact: true});
  const sortOption = (column: string) => table.getByRole('menuitemradio', {name: column, exact: true});
  await sortBy('Device').press('Enter');
  for (const column of ['Firmware', 'Created', 'Modified', 'Status']) await sortOption(column).waitFor();
  await sortOption('Created').click();
  assert.equal(await sortOption('Created').getAttribute('aria-description'), 'Ascending');
  assert.deepEqual(await orderedDevices(), ['Main hub', 'Child sensor', 'Via bridge']);
  await sortOption('Created').press('Enter');
  assert.equal(await sortOption('Created').getAttribute('aria-description'), 'Descending');
  assert.deepEqual(await orderedDevices(), ['Child sensor', 'Main hub', 'Via bridge']);
  await sortOption('Created').press('Escape');
  assert.equal(await sortBy('Created').evaluate(button => button.matches(':focus')), true);
  await query.fill('2.3.4');
  await child.waitFor();
  assert.deepEqual(await orderedDevices(), ['Child sensor']);
  await query.fill('');

  const group = table.getByRole('button', {name: 'Group by', exact: true});
  const choice = (name: string) => page.getByRole('menuitemradio', {name, exact: true});
  const action = (name: string) => page.getByRole('menuitem', {name, exact: true});
  await group.press('Enter');
  assert.equal(await action('Collapse all').isDisabled(), true);
  await choice('Floor').click();
  const byFloor = table.getByRole('button', {name: 'Group by Floor', exact: true});
  await table.getByRole('button', {name: /^Collapse group Basement .*3/u}).waitFor();
  await byFloor.press('Enter');
  await choice('Parent device').click();
  const byParent = table.getByRole('button', {name: 'Group by Parent device', exact: true});
  await table.getByRole('button', {name: /^Collapse group Main hub .*2/u}).waitFor();
  await table.getByRole('button', {name: /^Collapse group Ungrouped .*1/u}).waitFor();
  await query.fill('Child sensor');
  await byParent.press('Enter');
  await action('Collapse all').click();
  await child.waitFor({state: 'hidden'});
  await query.fill('');
  await table.getByRole('button', {name: /^Expand group Ungrouped .*1/u}).waitFor();
  await byParent.press('Enter');
  await action('Expand all').click();
  await child.waitFor();
  await bridgeRow.waitFor();
  await byParent.press('Enter');
  await choice("Don't group").click();
  await group.waitFor();

  await table.getByRole('button', {name: 'Customize table', exact: true}).click();
  const columns = table.locator('vyp-ha-dialog.column-settings');
  await columns.getByRole('dialog', {name: 'Customize', exact: true}).waitFor();
  for (const column of ['Floor', 'Parent device', 'Firmware', 'Created', 'Modified', 'Status']) {
    await columns.getByRole('button', {name: `Show column ${column}`, exact: true}).click();
  }
  await columns.getByRole('button', {name: 'Done', exact: true}).click();
  await childRow.getByRole('cell', {name: 'Main hub', exact: true}).waitFor();
  await childRow.getByRole('cell', {name: '2.3.4', exact: true}).waitFor();
  await table.locator('time[slot="cell-created:child"][datetime="2025-02-02T12:00:00.000Z"]').waitFor();
  await table.locator('time[slot="cell-modified:child"][datetime="2025-03-02T12:00:00.000Z"]').waitFor();
  await bridgeRow.getByRole('cell', {name: 'Basement', exact: true}).waitFor();
  assert.equal(await table.locator('span[slot="cell-parent:hub"]').textContent(), '');

  await table.getByRole('button', {name: 'Filters', exact: true}).click();
  const filters = page.getByRole('complementary', {name: 'Filters', exact: true});
  await filters.getByRole('button', {name: 'Status', exact: true}).click();
  const disabled = filters.getByRole('checkbox', {name: 'Disabled', exact: true});
  const missingArtwork = page.waitForRequest(request => new URL(request.url()).pathname.endsWith('/catalog-missing.svg'));
  await disabled.check();
  await missingArtwork;
  const disabledRow = table.getByRole('row').filter({has: page.getByRole('button', {name: 'Disabled relay', exact: true})});
  await disabledRow.getByRole('cell', {name: 'Disabled', exact: true}).waitFor();
  await disabledRow.getByRole('cell', {name: 'Catalog integration', exact: true}).waitFor();
  await table.locator('img[slot=icon-disabled]').waitFor({state: 'detached'});
  await disabledRow.locator('.icon-cell svg').waitFor();
  await disabled.uncheck();
  await disabledRow.waitFor({state: 'hidden'});
  await filters.getByRole('button', {name: 'Areas', exact: true}).click();
  await filters.getByRole('checkbox', {name: 'Machine room', exact: true}).check();
  await filters.getByRole('button', {name: 'Integrations', exact: true}).click();
  await filters.getByRole('checkbox', {name: 'Diagnostics', exact: true}).check();
  assert.equal(await table.locator('.data-row').count(), 1);
  await child.press('Enter');

  const area = page.getByRole('link', {name: 'In Machine room', exact: true});
  await area.waitFor();
  await page.getByText('This device has no entities', {exact: true}).waitFor();
  assert.equal(await area.getAttribute('href'), '#machine-room');
  const links = page.locator('.vyp-ha-registry-links > vyp-ha-interactive-row');
  const destinations = () => links.evaluateAll(rows => rows.map(row => {
    const item = (row as HTMLElementTagNameMap['vyp-ha-interactive-row']).state;
    return [item?.label, item?.href];
  }));
  await links.last().waitFor();
  assert.deepEqual(await destinations(), [['Main integration', '#main-entry'], ['Diagnostics', '#diagnostics-entry']]);
  const logo = page.getByRole('img', {name: 'Main integration', exact: true});
  await logo.evaluate(image => (image as HTMLImageElement).decode());
  assert.match((await logo.getAttribute('src'))!, /context-light\.svg$/u);
  const edit = page.getByRole('button', {name: 'Edit device', exact: true});
  const editor = page.locator('vyp-ha-dialog').filter({has: page.locator('form.vyp-ha-registry-editor-fields')});
  const picker = editor.locator('form.vyp-ha-registry-editor-fields > vyp-ha-picker');
  const assignedArea = () => picker.evaluate(el => (el as HTMLElementTagNameMap['vyp-ha-picker']).state?.value);
  await edit.press('Enter');
  const target = editor.getByRole('button', {name: 'Area', exact: true});
  await target.waitFor();
  assert.equal(await assignedArea(), null);
  await target.press('Enter');
  await page.getByRole('option', {name: 'Service bay', exact: true}).click();
  await editor.getByRole('button', {name: 'Area Service bay', exact: true}).waitFor();
  await editor.getByRole('button', {name: 'Update', exact: true}).click();
  await page.getByRole('link', {name: 'In Service bay', exact: true}).waitFor();
  await edit.press('Enter');
  await editor.getByRole('button', {name: 'Area Service bay', exact: true}).waitFor();
  assert.equal(await assignedArea(), 'bay');
  await editor.getByRole('button', {name: 'Clear selection', exact: true}).click();
  await editor.getByRole('button', {name: 'Update', exact: true}).click();
  await area.waitFor();

  await page.getByRole('button', {name: 'Change appearance', exact: true}).click();
  await page.getByRole('link', {name: 'En Machine room', exact: true}).waitFor();
  await page.getByText('Este dispositivo no tiene entidades', {exact: true}).waitFor();
  await page.waitForFunction(() => {
    const logo = document.querySelector<HTMLImageElement>('.vyp-ha-registry-device-brand img');
    const icons = Array.from(document.querySelectorAll<HTMLImageElement>('.vyp-ha-registry-links img[slot=leading]'));
    return logo?.src.endsWith('context-dark.svg') && logo.naturalWidth > 0 && icons.length === 2 &&
      icons.every(img => img.naturalWidth > 0) && icons[0].src.endsWith('context-dark.svg') && icons[1].src.endsWith('context-light.svg');
  });
  assert.deepEqual(await destinations(), [['Main integration', '#main-entry'], ['Diagnostics', '#diagnostics-entry']]);
  await page.getByRole('link', {name: 'Main hub', exact: true}).click();
  await page.getByRole('heading', {name: 'Main hub', level: 1, exact: true}).waitFor();
  assert.equal(await links.count(), 0);
  await page.getByRole('button', {name: 'Volver a los dispositivos', exact: true}).click();
  await thumbnail.evaluate(image => (image as HTMLImageElement).decode());
  assert.match((await thumbnail.getAttribute('src'))!, /context-dark\.svg$/u);
}

async function exerciseDeviceRelationCards(page: Page, url: string) {
  const fixture = url + 'registry-device-relationships.html';
  await page.setViewportSize({width: 1728, height: 996});
  await page.goto(fixture + '?relations=expanded');
  const childCard = page.locator('.vyp-ha-registry-child-devices');
  const linkedCard = page.locator('.vyp-ha-registry-linked-devices');
  const connectedCard = page.locator('.vyp-ha-registry-connected-devices');
  const childRows = childCard.getByRole('link');
  const connectedRows = connectedCard.getByRole('link');
  const childMore = childCard.getByRole('button', {name: '+2 devices not shown', exact: true});
  const connectedMore = connectedCard.getByRole('button', {name: '+60 devices not shown', exact: true});
  await childMore.waitFor();
  await connectedMore.waitFor();
  assert.deepEqual([await childRows.count(), await connectedRows.count()], [10, 10]);
  const column = (card: Locator) => card.evaluate(element =>
    [...element.parentElement!.parentElement!.children].indexOf(element.parentElement!));
  assert.deepEqual(await Promise.all([column(childCard), column(linkedCard), column(connectedCard)]), [0, 0, 1]);
  assert.deepEqual(await Promise.all([childCard, linkedCard, connectedCard].map(async card => (await card.boundingBox())?.width)), [416, 416, 416]);
  assert.equal(await childCard.evaluate(element => element.nextElementSibling?.classList.contains('vyp-ha-registry-linked-devices')), true);
  assert.deepEqual(await childRows.evaluateAll(rows => rows.map(row => row.getAttribute('href'))),
    ['#/devices/child', ...Array.from({length: 9}, (_, index) => '#/devices/secondary-' + String(index + 1).padStart(2, '0'))]);
  await childCard.getByText('Machine room • 1 entity', {exact: true}).waitFor();
  await childCard.getByText('Service bay • 2 entities', {exact: true}).first().waitFor();
  await connectedCard.getByText('Service bay • 3 entities', {exact: true}).first().waitFor();
  const boxes = (card: Locator) => card.evaluate(element => {
    const heading = element.shadowRoot!.querySelector('[part=heading]')!.getBoundingClientRect();
    const list = element.querySelector('vyp-ha-list')!;
    const host = list.shadowRoot!.querySelector('vyp-ha-interactive-row')!;
    const row = host.getBoundingClientRect();
    const button = element.querySelector('button')!.getBoundingClientRect();
    const rounded = (value: number) => Math.round(value * 10) / 10;
    return [rounded(heading.height), rounded(Math.abs(row.top - heading.bottom)), rounded(row.height), rounded(button.height)];
  });
  assert.deepEqual(await boxes(childCard), [48.8, 0, 65.6, 54.4]);
  assert.deepEqual(await boxes(connectedCard), [48.8, 0, 65.6, 54.4]);
  await childMore.press('Enter');
  await childMore.waitFor({state: 'hidden'});
  await childRows.nth(11).waitFor();
  await page.waitForFunction(() => !!document.querySelector('.vyp-ha-registry-child-devices')?.matches(':focus-within'));
  assert.equal(await childRows.nth(10).evaluate(element => element.matches(':focus')), true);
  await connectedMore.press('Enter');
  await connectedRows.nth(69).waitFor();
  assert.equal(await connectedMore.isVisible(), false);
  await page.waitForFunction(() => !!document.querySelector('.vyp-ha-registry-connected-devices')?.matches(':focus-within'));
  assert.equal(await connectedRows.nth(10).evaluate(element => element.matches(':focus')), true);
  await connectedCard.getByText('2 entities', {exact: true}).waitFor();
  await page.setViewportSize({width: 768, height: 850});
  await page.waitForFunction(() => document.querySelectorAll('.vyp-ha-registry-columns > div:not([hidden])').length === 2);
  assert.deepEqual(await Promise.all([column(childCard), column(connectedCard)]), [0, 1]);
  await page.setViewportSize({width: 390, height: 840});
  await page.waitForFunction(() => document.querySelectorAll('.vyp-ha-registry-columns > div:not([hidden])').length === 1);
  assert.deepEqual(await Promise.all([column(childCard), column(connectedCard)]), [0, 0]);
  assert.deepEqual(await Promise.all([childCard, connectedCard].map(async card => (await card.boundingBox())?.width)), [358, 358]);
  assert.deepEqual([await childRows.count(), await connectedRows.count()], [12, 70]);
  await page.getByRole('button', {name: 'Change appearance', exact: true}).click();
  await childCard.getByRole('navigation', {name: 'Dispositivos secundarios', exact: true}).waitFor();
  await connectedCard.getByRole('navigation', {name: 'Dispositivos conectados', exact: true}).waitFor();
  await childCard.getByText('Machine room • 1 entidad', {exact: true}).waitFor();
  assert.equal(await connectedCard.evaluate(element => getComputedStyle(element).direction), 'rtl');
  await connectedCard.getByRole('link', {name: 'Connected 69', exact: true}).press('Enter');
  await page.waitForURL(/#\/devices\/connected-69$/u);
  await connectedCard.waitFor({state: 'hidden'});
  await page.goBack();
  await connectedCard.getByRole('button', {name: '+60 dispositivos no mostrados', exact: true}).waitFor();
  assert.deepEqual([await childRows.count(), await connectedRows.count()], [10, 10]);

  await page.goto(fixture + '?relations=large');
  await connectedCard.getByRole('button', {name: '+248 devices not shown', exact: true}).press('Enter');
  const lastConnection = connectedCard.getByRole('link', {name: 'Connected 257', exact: true});
  await lastConnection.waitFor();
  assert.equal(await connectedRows.count(), 258);
  await lastConnection.press('Enter');
  await page.waitForURL(/#\/devices\/connected-257$/u);
}

async function exerciseStandaloneSidebar(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 840});
  await page.goto(`${url}?list=registry`);
  const shell = page.locator('vyp-ha-app-shell');
  const sidebar = shell.locator('aside[part=sidebar]');
  const collapse = shell.getByRole('button', {name: 'Collapse sidebar', exact: true});
  await collapse.waitFor();
  assert.equal((await sidebar.boundingBox())?.width, 256);
  await collapse.press('Enter');
  const expand = shell.getByRole('button', {name: 'Expand sidebar', exact: true});
  await expand.waitFor();
  assert.equal((await sidebar.boundingBox())?.width, 56);
  assert.equal(await expand.evaluate(element => element.matches(':focus')), true);
  assert.equal(await shell.getByRole('link', {name: 'Integration devices', exact: true}).getAttribute('aria-current'), 'page');
  assert.equal(await shell.getByRole('link', {name: 'Documentation', exact: true}).getAttribute('href'), 'https://developers.home-assistant.io/');
  await expand.press('Enter');
  await collapse.waitFor();
  assert.equal((await sidebar.boundingBox())?.width, 256);

  await page.setViewportSize({width: 320, height: 680});
  await page.goto(`${url}?locale=es&dir=rtl`);
  const open = shell.getByRole('button', {name: 'Abrir navegación', exact: true});
  await open.click();
  const drawer = shell.getByRole('dialog', {name: 'Ajustes de la integración', exact: true});
  await drawer.waitFor();
  const rect = await drawer.boundingBox();
  assert.ok(rect);
  assert.equal(rect.width, 256);
  assert.equal(rect.x + rect.width, 320);
  await shell.getByRole('link', {name: 'Documentación', exact: true}).waitFor();
  assert.equal(await shell.locator('vyp-ha-list[slot=sidebar-footer]').evaluate(element => element.assignedSlot?.closest('dialog')?.open), true);
  const title = drawer.locator('[part=sidebar-title]');
  const close = drawer.getByRole('button', {name: 'Cerrar navegación', exact: true});
  assert.equal(await title.evaluate(element => element.matches(':focus')), true);
  assert.equal(await close.evaluate(element => getComputedStyle(element).opacity), '0');
  await page.keyboard.press('Tab');
  assert.equal(await close.evaluate(element => element.matches(':focus-visible') && getComputedStyle(element).opacity === '1'), true);
  await page.keyboard.press('Escape');
  await drawer.waitFor({state: 'hidden'});
  assert.equal(await open.evaluate(element => element.matches(':focus')), true);

  await open.press('Enter');
  await drawer.waitFor();
  const documentation = shell.getByRole('link', {name: 'Documentación', exact: true});
  await documentation.focus();
  await page.setViewportSize({width: 871, height: 680});
  await sidebar.waitFor();
  assert.equal(await documentation.evaluate(element => element.matches(':focus')), true);

  await page.setViewportSize({width: 320, height: 680});
  await page.goto(`${url}?list=registry#/integrations`);
  const openRegistry = shell.getByRole('button', {name: 'Open navigation', exact: true});
  await openRegistry.press('Enter');
  const registryDrawer = shell.getByRole('dialog', {name: 'Integration settings', exact: true});
  await registryDrawer.waitFor();
  await shell.locator('vyp-ha-list[slot=sidebar]').getByRole('link', {name: 'Integration devices', exact: true}).press('Enter');
  await registryDrawer.waitFor({state: 'detached'});
  await page.getByRole('searchbox', {name: 'Search devices', exact: true}).waitFor();
  assert.equal(new URL(page.url()).hash, '#/devices');
  assert.equal(await shell.locator('.vyp-ha-registry-content').evaluate(element => element.matches(':focus')), true);
}

async function exerciseQueryTouch(browser: Browser, url: string, width: 320 | 871 | 1280) {
  const page = await browser.newPage({viewport: {width, height: 760}, hasTouch: true});
  page.setDefaultTimeout(5000);
  const compact = width === 320;
  try {
    for (const direction of ['ltr', 'rtl']) {
      await page.goto(`${url}?list=registry&dir=${direction}`);
      const input = page.getByRole('searchbox', {name: 'Search devices', exact: true});
      const clear = page.getByRole('button', {name: 'Clear search', exact: true});
      const search = page.locator('vyp-ha-search-filters .search');
      const toolbar = page.locator('vyp-ha-search-filters .toolbar');
      const firstRow = page.locator('vyp-ha-data-table .data-row').first();
      await firstRow.waitFor();
      const rowTop = (await firstRow.boundingBox())!.y;
      const toolbarHeight = (await toolbar.boundingBox())!.height;
      assert.equal(await input.evaluate(node => {
        const outer = node.closest('.search')!.getBoundingClientRect();
        const inner = node.getBoundingClientRect();
        const inset = node.matches(':dir(rtl)') ? inner.left - outer.left : outer.right - inner.right;
        return Number(inset.toFixed(3));
      }), 9);
      await input.fill('Hall');
      await clear.waitFor();
      await input.blur();
      const inputBox = (await input.boundingBox())!;
      const clearBox = (await clear.boundingBox())!;
      assert.deepEqual(await search.evaluate(node => {
        const style = getComputedStyle(node);
        return [node.getBoundingClientRect().height, style.borderRadius];
      }), compact ? [40, '8px'] : [32, '10px']);
      assert.equal(inputBox.height, compact ? 38 : 30);
      assert.equal(clearBox.height, compact ? 44 : 30);
      assert.equal(clearBox.width, compact ? 32 : 26);
      const gap = direction === 'ltr' ? clearBox.x - inputBox.x - inputBox.width : inputBox.x - clearBox.x - clearBox.width;
      assert.equal(gap, compact ? 0 : 6);
      assert.equal((await toolbar.boundingBox())?.height, toolbarHeight);
      assert.equal((await firstRow.boundingBox())?.y, rowTop);
      const nearEnd = (box: typeof inputBox) => direction === 'ltr' ? box.x + box.width - 2 : box.x + 2;
      await page.touchscreen.tap(nearEnd(inputBox), inputBox.y + inputBox.height / 2);
      assert.equal(await input.inputValue(), 'Hall');
      assert.equal(await input.evaluate(node => node.matches(':focus')), true);
      const focusedBox = (await input.boundingBox())!;
      for (const edge of ['x', 'y', 'width', 'height'] as const) {
        assert.ok(Math.abs(focusedBox[edge] - inputBox[edge]) < 0.05, `Search focus shifts the ${edge} of the input`);
      }
      const clearTapY = compact ? clearBox.y + clearBox.height / 2 : clearBox.y - 5;
      await page.touchscreen.tap(nearEnd(clearBox), clearTapY);
      await clear.waitFor({state: 'hidden'});
      assert.equal(await input.inputValue(), '');
      assert.equal(await input.evaluate(node => node.matches(':focus')), true);
      assert.equal((await toolbar.boundingBox())?.height, toolbarHeight);
      assert.equal((await firstRow.boundingBox())?.y, rowTop);
    }
  } finally {
    await page.close();
  }
}

async function exerciseRegistryColumnTouch(browser: Browser, url: string) {
  const page = await browser.newPage({viewport: {width: 360, height: 760}, hasTouch: true, isMobile: true});
  page.setDefaultTimeout(5000);
  const session = await page.context().newCDPSession(page);
  const point = async (control: Locator) => {
    const box = await control.boundingBox();
    assert.ok(box);
    return {x: box.x + box.width / 2, y: box.y + box.height / 2};
  };
  try {
    for (const {locale, dir, theme, customize, dialogName, area, integration, done} of [
      {locale: 'en', dir: 'ltr', theme: 'light', customize: 'Customize table', dialogName: 'Customize',
        area: 'Move column Area', integration: 'Move column Integration', done: 'Done'},
      {locale: 'es', dir: 'rtl', theme: 'dark', customize: 'Personalizar tabla', dialogName: 'Personalizar',
        area: 'Mover columna Área', integration: 'Mover columna Integración', done: 'Hecho'},
    ]) {
      await page.goto(`${url}?list=registry&locale=${locale}&dir=${dir}&theme=${theme}`);
      const table = page.locator('vyp-ha-data-table');
      const opener = table.getByRole('button', {name: customize, exact: true});
      await opener.waitFor();
      await page.evaluate(async () => {await document.fonts.ready;});
      await opener.scrollIntoViewIfNeeded();
      await opener.tap();
      const settings = table.locator('vyp-ha-dialog.column-settings');
      const dialog = settings.getByRole('dialog', {name: dialogName, exact: true});
      await dialog.waitFor();
      const source = settings.getByRole('button', {name: area, exact: true});
      const target = settings.getByRole('button', {name: integration, exact: true});
      const order = () => table.evaluate(element =>
        (element as import('@vypdev/ha-ui/data-table').HaDataTable).state!.columnLayout!.order);
      const initialOrder = await order();
      await source.evaluate(node => node.addEventListener('pointerdown', event => {
        node.setAttribute('data-test-input', `${event.isTrusted}:${(event as PointerEvent).pointerType}`);
      }, {once: true}));
      await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [await point(source)]});
      await session.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [await point(target)]});
      await settings.locator('[data-touch-destination]').filter({has: page.getByRole('button', {name: integration, exact: true})}).waitFor();
      assert.equal(await source.getAttribute('data-test-input'), 'true:touch');
      assert.deepEqual(await order(), initialOrder);
      await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
      const reordered = await order();
      assert.equal(reordered[0], initialOrder[0]);
      assert.ok(reordered.indexOf('area') > reordered.indexOf('integration'));
      await settings.getByRole('button', {name: done, exact: true}).tap();
      await dialog.waitFor({state: 'hidden'});
      assert.deepEqual(await order(), reordered);
    }
  } finally {
    await page.close();
  }
}

async function assertRegistrySurface(scope: Page | FrameLocator) {
  const surface = scope.locator('vyp-ha-app-shell').locator('[part=main]');
  const frame = scope.locator('vyp-ha-data-table').locator('[part=frame]');
  await frame.waitFor();
  const color = await frame.evaluate(element => getComputedStyle(element).backgroundColor);
  assert.notEqual(color, 'rgba(0, 0, 0, 0)');
  assert.equal(await surface.evaluate(element => getComputedStyle(element).backgroundColor), color);
  return surface;
}

async function exerciseClippedFrameSortMenu(page: Page, parent: string, url: string) {
  await page.setViewportSize({width: 195, height: 350});
  for (const dir of ['ltr', 'rtl']) {
    await page.goto(parent + '/reference-pages-host.html');
    await page.evaluate(address => {
      const frame = document.createElement('iframe');
      frame.id = 'registry-frame';
      frame.title = 'Device registry';
      frame.src = address;
      frame.style.cssText = 'display:block;width:400px;height:330px;border:0';
      document.body.append(frame);
    }, `${url}?list=registry&dir=${dir}`);
    const registry = page.frameLocator('#registry-frame');
    const trigger = registry.getByRole('button', {name: /^Sort by/u});
    const menu = registry.getByRole('menu');
    const hostScroll = () => page.evaluate(() => [scrollX, scrollY]);
    const start = await hostScroll();
    assert.deepEqual(start, [0, 0]);
    assert.equal(await trigger.evaluate(button => button.ownerDocument.defaultView!.innerWidth), 400);
    await trigger.evaluate(button => {
      (button as HTMLElement).focus({preventScroll:true});
      (button as HTMLElement).click();
    });
    await menu.waitFor();
    assert.ok(await menu.evaluate(element => element.contains((element.getRootNode() as ShadowRoot).activeElement)));
    assert.deepEqual(await hostScroll(), start);
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
    assert.ok(await trigger.evaluate(button => (button.getRootNode() as ShadowRoot).activeElement === button));
    assert.deepEqual(await hostScroll(), start);
  }
}

async function exerciseRegistryScroll(page: Page, parent: string, url: string) {
  for (const {width, height, framed, filtersAsDialog} of [
    {width: 320, height: 440, framed: false, filtersAsDialog: true},
    {width: 871, height: 900, framed: false, filtersAsDialog: true},
    {width: 1280, height: 900, framed: false, filtersAsDialog: false},
    {width: 320, height: 440, framed: true, filtersAsDialog: true},
    {width: 871, height: 680, framed: true, filtersAsDialog: false},
  ]) {
    const wideFrame = framed && width > 870;
    await page.setViewportSize(wideFrame ? {width: width + 140, height: height + 60} : {width, height});
    const source = url + 'registry-scroll.html';
    const scope = framed ? page.frameLocator('#registry-frame') : page;
    if (framed) {
      await page.goto(parent + '/reference-pages-host.html');
      await page.evaluate(({address, wideFrame, width, height}) => {
        const frame = document.createElement('iframe');
        frame.id = 'registry-frame';
        frame.title = 'Registry';
        frame.src = address;
        frame.style.cssText = wideFrame
          ? `display:block;width:${width}px;height:${height}px;border:0;margin:24px 0 0 16px`
          : 'display:block;width:100%;height:100dvh;border:0';
        document.body.append(frame);
      }, {address: source, wideFrame, width, height});
    } else {
      await page.goto(source);
    }
    const table = scope.locator('vyp-ha-data-table');
    const body = table.locator('.scroller');
    const last = table.getByRole('button', {name: 'Fixture device 62', exact: true});
    const query = scope.getByRole('searchbox', {name: 'Search devices'});
    await body.waitFor();
    const surface = await assertRegistrySurface(scope);
    const clip = await table.locator('[part=frame]').evaluate(element => getComputedStyle(element).clipPath);
    const toolbarRadius = await table.locator('vyp-ha-search-filters [part=toolbar]').evaluate(element =>
      getComputedStyle(element, '::after').borderStartStartRadius);
    assert.equal(toolbarRadius, !framed && width <= 870 ? '4px' : '0px');
    if (framed) {
      assert.equal(clip, 'none');
      const actions = scope.locator('vyp-ha-app-shell').locator('[part=floating-actions]');
      assert.equal(await actions.evaluate(element => getComputedStyle(element).position), 'absolute');
    } else {
      assert.match(clip, /^inset\(.* round 0px 0px 4px 4px\)$/u);
      assert.equal(clip.includes('-1px'), width <= 870);
    }
    assert.equal(await table.getByRole('button', {name: 'Next page'}).count(), 0);
    assert.equal(await scope.locator('.data-row').count(), 62);
    await query.fill('Fixture');
    await table.getByRole('button', {name: 'Filters', exact: true}).click();
    const filters = filtersAsDialog ? scope.getByRole('dialog', {name: 'Filters', exact: true}) : table.locator('aside');
    await filters.getByRole('button', {name: 'Areas', exact: true}).click();
    await filters.getByRole('checkbox', {name: 'Hall', exact: true}).check();
    if (filtersAsDialog) await filters.getByRole('button', {name: 'Show 60 results', exact: true}).click();
    else await table.getByRole('button', {name: 'Filters (1)', exact: true}).click();
    await filters.waitFor({state: 'hidden'});
    assert.equal(await scope.locator('.data-row').count(), 60);
    if (width === 871) {
      if (wideFrame) {
        await scope.getByRole('button', {name: 'Customize table', exact: true}).click();
        const columns = table.locator('.column-settings');
        for (const name of ['Floor', 'Firmware', 'Created']) {
          await columns.getByRole('button', {name: `Show column ${name}`, exact: true}).click();
          await columns.getByRole('button', {name: `Hide column ${name}`, exact: true}).waitFor();
        }
        await columns.getByRole('button', {name: 'Done', exact: true}).click();
      }
      const addDevice = scope.getByRole('button', {name: 'Add device', exact: true});
      await addDevice.waitFor();
      const actionBox = await addDevice.boundingBox();
      const queryBox = await query.boundingBox();
      await query.fill('Fixture device 62');
      await table.locator('.data-row').nth(1).waitFor({state: 'detached'});
      const bodyBox = (await body.boundingBox())!;
      const rowBox = (await last.boundingBox())!;
      const wheelY = Math.round((bodyBox.y + bodyBox.height + rowBox.y + rowBox.height) / 2);
      const frameTop = wideFrame ? (await page.locator('#registry-frame').boundingBox())!.y : 0;
      assert.equal(bodyBox.y + bodyBox.height, frameTop + height - 1);
      assert.ok(wheelY > rowBox.y + rowBox.height);
      await page.mouse.move(Math.round(bodyBox.x + bodyBox.width / 2), wheelY);
      await page.mouse.wheel(350, 0);
      const horizontal = await body.evaluate(async scroller => {
        for (let frame = 0; frame < 60 && scroller.scrollLeft === 0; frame++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
        }
        return scroller.scrollLeft;
      });
      assert.ok(horizontal > 0);
      assert.deepEqual(await addDevice.boundingBox(), actionBox);
      assert.deepEqual(await query.boundingBox(), queryBox);
      await body.evaluate(element => element.scrollTo({left: 0, behavior: 'instant'}));
      await query.fill('Fixture');
      await table.locator('.data-row').nth(59).waitFor();
    }
    const before = (await query.boundingBox())!.y;
    await last.scrollIntoViewIfNeeded();
    assert.equal((await query.boundingBox())!.y, before);
    const geometry = await body.evaluate(element => ({
      bottom: element.getBoundingClientRect().bottom, scrollTop: element.scrollTop, requiresScroll: element.scrollHeight > element.clientHeight,
      viewportScroll: window.scrollY, viewportHeight: document.documentElement.scrollHeight,
    }));
    assert.equal(geometry.requiresScroll, true);
    assert.ok(geometry.scrollTop > 0);
    assert.equal(geometry.viewportScroll, 0);
    assert.equal(geometry.viewportHeight, height);
    if (width <= 870) {
      await assertSectionBar(scope, true, true);
      assert.ok(geometry.bottom <= (await scope.locator('.bottom-navigation').boundingBox())!.y);
    } else {
      await assertSectionBar(scope, false);
      assert.ok(height - geometry.bottom <= 1);
    }
    await last.focus();
    const position = await body.evaluate(element => element.scrollTop);
    assert.ok(position > 0);
    await last.press('Enter');
    const detail = scope.getByRole('heading', {name: 'Fixture device 62', level: 1});
    await detail.waitFor();
    assert.equal(await surface.evaluate(element => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)');
    const edit = scope.getByRole('button', {name: 'Edit device', exact: true});
    await edit.press('Enter');
    const cancel = scope.getByRole('dialog').getByRole('button', {name: 'Cancel', exact: true});
    await cancel.click();
    await cancel.waitFor({state: 'hidden'});
    await detail.waitFor();
    assert.equal(await edit.evaluate(element => element.matches(':focus')), true);
    await scope.getByRole('button', {name: 'Back to devices', exact: true}).press('Enter');
    await body.waitFor();
    await assertRegistrySurface(scope);
    assert.equal(await query.inputValue(), 'Fixture');
    await table.getByRole('button', {name: 'Filters (1)', exact: true}).waitFor();
    assert.equal(await scope.locator('.data-row').count(), 60);
    if (width === 871) assert.equal((await table.locator('.header-group').boundingBox())?.height, 57);
    assert.equal(await body.evaluate(element => element.scrollTop), position);
    assert.equal(await body.evaluate(element => element.matches(':focus')), true);
    assert.equal(await body.evaluate(() => window.scrollY), 0);

    if (framed) {
      await query.fill('Fixture device 62');
      await last.press('Enter');
      await edit.press('Enter');
      const dialog = scope.locator('vyp-ha-dialog');
      await dialog.getByRole('textbox', {name: 'Display name', exact: true}).fill('Renamed device');
      await dialog.getByRole('button', {name: 'Save changes', exact: true}).click();
      await scope.getByRole('heading', {name: 'Renamed device', level: 1}).waitFor();
      await scope.getByRole('button', {name: 'Back to devices', exact: true}).press('Enter');
      await query.waitFor();
      assert.equal(await query.inputValue(), 'Fixture device 62');
      await body.getByRole('cell', {name: 'No rows matching current filters', exact: true}).waitFor();
      assert.equal(await body.isVisible(), true);
      assert.equal(await body.locator('.data-row').count(), 0);
      assert.equal(await scope.getByRole('main').evaluate(element => element.matches(':focus')), true);
    }
  }
}

async function exerciseRegistryFacetFilters(page: Page, url: string) {
  await page.setViewportSize({width: 360, height: 760});
  await page.goto(url + 'registry-scroll.html');
  const table = page.locator('vyp-ha-data-table');
  const query = table.getByRole('searchbox', {name: 'Search devices'});
  const dialog = page.getByRole('dialog', {name: 'Filters', exact: true});
  const command = (name: string) => dialog.getByRole('button', {name, exact: true});
  const option = (name: string) => dialog.getByRole('checkbox', {name, exact: true});
  const filterToggle = table.getByRole('button', {name: 'Filters', exact: true});
  await filterToggle.click();
  const closeFilters = command('Close filters');
  assert.deepEqual(await closeFilters.evaluate(button => {
    const {width, height} = button.getBoundingClientRect();
    return [width, height, getComputedStyle(button).borderRadius];
  }), [48, 48, '50%']);
  await closeFilters.press('Enter');
  await dialog.waitFor({state: 'hidden'});
  assert.equal(await filterToggle.evaluate(button => button.matches(':focus')), true);
  await filterToggle.click();
  for (const name of ['Areas', 'Integrations', 'Status', 'Labels']) await command(name).waitFor();
  await command('Areas').click();
  await option('Workshop').waitFor();
  assert.equal(await option('Unassigned').count(), 0);
  await option('Ground floor').check();
  assert.equal(await option('Hall').isChecked(), false);
  assert.equal(await option('Hall').getAttribute('aria-describedby'),
    await option('Ground floor').locator('xpath=..').locator('.option-label').getAttribute('id'));
  await command('Integrations').click();
  await option('MQTT').check();
  await command('Labels').click();
  await option('Priority').check();
  await command('Show 1 result').waitFor();
  await command('Status').click();
  await option('Disabled').check();
  await command('Show 2 results').waitFor();
  await command('Areas').click();
  await option('Workshop').check();
  await command('Show 3 results').click();
  const activeFilters = table.getByRole('button', {name: 'Filters (4)', exact: true});
  await activeFilters.waitFor();
  assert.equal(await activeFilters.evaluate(button => button.matches(':focus')), true);
  const row = table.getByRole('button', {name: /^Fixture device (1|3|63)$/u});
  assert.deepEqual(await row.evaluateAll(nodes => nodes.map(node => node.textContent?.trim())),
    ['Fixture device 1', 'Fixture device 3', 'Fixture device 63']);
  const badge = table.locator('[slot="row-extra-device-3"] > vyp-ha-chip:not([hidden])');
  await badge.waitFor();
  assert.equal((await badge.boundingBox())?.height, 20);
  const crowded = table.locator('[slot="row-extra-device-1"]');
  const moreLabels = crowded.getByRole('button', {name: /^Labels \(\d+\)$/u});
  await moreLabels.press('Enter');
  const hiddenLabels = crowded.getByRole('list', {name: 'Labels', exact: true});
  await hiddenLabels.getByText('Priority', {exact: true}).waitFor();
  await page.keyboard.press('Escape');
  await hiddenLabels.waitFor({state: 'hidden'});
  assert.equal(await moreLabels.evaluate(button => button.matches(':focus')), true);
  await query.fill('Fixture device 3');
  await table.getByRole('button', {name: 'Fixture device 3', exact: true}).waitFor();
  assert.equal(await query.getAttribute('placeholder'), 'Search 3 devices');
  assert.deepEqual(await table.locator('.row-command').allTextContents(), ['Fixture device 3', 'Fixture device 63']);
  await activeFilters.click();
  await command('Show 3 results').waitFor();
  await command('Clear filters: Status').click();
  await command('Show 2 results').waitFor();
  assert.equal(await command('Status').evaluate(button => button.matches(':focus')), true);
  await command('Clear filters').click();
  await command('Show 62 results').click();
  assert.equal(await query.inputValue(), 'Fixture device 3');
  assert.equal(await query.getAttribute('placeholder'), 'Search 62 devices');
}

async function exerciseRegistryColumns(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto(url + '?list=registry');
  const table = page.locator('vyp-ha-data-table');
  const header = table.getByRole('columnheader');
  const row = table.getByRole('row').filter({has: page.getByRole('button', {name: 'Workshop temperature sensor', exact: true})});
  const names = () => header.evaluateAll(cells => cells.map(cell => cell.getAttribute('aria-label') ?? cell.textContent!.trim()));
  await table.getByRole('columnheader', {name: 'Battery', exact: true}).waitFor();
  const surface = await assertRegistrySurface(page);
  assert.equal(await surface.evaluate(element => element.getBoundingClientRect().bottom), 900);
  assert.deepEqual(await names(), ['Icon', 'Device', 'Area', 'Integration', 'Manufacturer', 'Model', 'Battery']);
  await row.getByRole('cell', {name: '92%', exact: true}).waitFor();
  const battery = table.locator('[slot="cell-battery:workshop-sensor"] svg');
  assert.deepEqual(await battery.evaluate(icon => {
    const box = icon.getBoundingClientRect();
    return [box.width, box.height, icon.getAttribute('aria-hidden')];
  }), [24, 24, 'true']);
  assert.equal((await table.getByRole('columnheader', {name: 'Battery', exact: true}).boundingBox())?.width, 101);
  const deviceColumn = (await table.getByRole('columnheader', {name: 'Device', exact: true}).boundingBox())!;
  const areaColumn = (await table.getByRole('columnheader', {name: 'Area', exact: true}).boundingBox())!;
  assert.ok(deviceColumn.width > areaColumn.width && areaColumn.width >= 120);
  assert.equal(await table.getByRole('columnheader', {name: 'Device', exact: true}).getAttribute('aria-sort'), 'ascending');
  await page.getByRole('button', {name: 'Customize table', exact: true}).click();
  const settings = table.locator('.column-settings');
  await settings.getByRole('button', {name: 'Hide column Model', exact: true}).click();
  await settings.getByRole('button', {name: 'Show column Model', exact: true}).waitFor();
  await settings.getByRole('button', {name: 'Done', exact: true}).click();
  assert.deepEqual(await names(), ['Icon', 'Device', 'Area', 'Integration', 'Manufacturer', 'Battery']);
  await page.setViewportSize({width: 320, height: 760});
  await assertCompactList(page, 52);
  await assertRegistrySurface(page);
  assert.equal(await surface.evaluate(element => element.getBoundingClientRect().bottom), 760);
  const visible = await row.locator('.cell').evaluateAll(cells => cells.map(cell => cell.getBoundingClientRect().width).filter(width => width > 0));
  assert.deepEqual(visible, [64, 155, 101]);
  assert.equal(await table.getByRole('columnheader', {name: 'Model', exact: true}).count(), 0);
  const search = table.getByRole('searchbox', {name: 'Search devices', exact: true});
  assert.equal(await search.getAttribute('placeholder'), 'Search 3 devices');
  await search.fill('Example integration');
  await row.waitFor();
  assert.equal(await table.locator('.data-row').count(), 3);
  await row.getByRole('cell', {name: '92%', exact: true}).click();
  await page.locator('.vyp-ha-registry-device-detail').waitFor();
  await page.getByRole('button', {name: 'Back to devices', exact: true}).click();
  await row.waitFor();
  assert.equal(await search.inputValue(), 'Example integration');
  await search.fill('Hall');
  await row.waitFor({state: 'hidden'});
  assert.equal(await search.getAttribute('placeholder'), 'Search 3 devices');
  await search.fill('');
  await table.getByRole('button', {name: 'Filters', exact: true}).click();
  const filters = page.getByRole('dialog', {name: 'Filters', exact: true});
  await filters.getByRole('button', {name: 'Areas', exact: true}).click();
  const hall = filters.getByRole('checkbox', {name: 'Hall', exact: true});
  await hall.check();
  await hall.focus();
  await page.setViewportSize({width: 751, height: 760});
  const docked = table.locator('aside');
  const dockedHall = docked.getByRole('checkbox', {name: 'Hall', exact: true});
  await dockedHall.waitFor();
  assert.equal((await docked.boundingBox())?.width, 250);
  assert.equal(await dockedHall.isChecked(), true);
  assert.equal(await dockedHall.evaluate(element => element.matches(':focus')), true);
  await page.setViewportSize({width: 750, height: 760});
  await hall.waitFor();
  assert.equal(await hall.isChecked(), true);
  assert.equal(await hall.evaluate(element => element.matches(':focus')), true);
  await hall.press('Escape');
  await filters.waitFor({state: 'hidden'});
  const activeFilters = table.getByRole('button', {name: 'Filters (1)', exact: true});
  await activeFilters.waitFor();
  assert.equal(await activeFilters.evaluate(element => element.matches(':focus')), true);
  await activeFilters.press('Enter');
  await filters.getByRole('button', {name: 'Show 1 result', exact: true}).click();
  assert.equal(await search.getAttribute('placeholder'), 'Search 1 device');

  await page.setViewportSize({width: 320, height: 760});
  await page.goto(url + '?list=registry&locale=es&theme=dark&dir=rtl');
  const translatedSearch = table.getByRole('searchbox', {name: 'Buscar dispositivos', exact: true});
  assert.equal(await translatedSearch.getAttribute('placeholder'), 'Buscar 3 dispositivos');
  await assertRegistrySurface(page);
  assert.equal(await surface.evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(28, 28, 28)');
}

async function exerciseRegistryHeader(page: Page, url: string) {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto(url + '?list=registry');
  const shell = page.locator('vyp-ha-app-shell');
  const search = page.getByRole('searchbox', {name: 'Search devices', exact: true});
  const back = page.getByRole('link', {name: 'Back to integrations', exact: true});
  const overflow = await assertWideList(page);
  const searchToolbar = page.locator('vyp-ha-data-table[data-vyp-ha-registry-list] vyp-ha-search-filters [part=toolbar]');
  const toolbarCorners = () => searchToolbar.evaluate(element => {
    const style = getComputedStyle(element);
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius];
  });
  assert.deepEqual(await toolbarCorners(), ['4px', '4px', '0px', '0px']);
  assert.equal(await back.getAttribute('href'), '#/integrations');
  assert.equal(await page.getByRole('button', {name: 'Reset view', exact: true}).count(), 0);
  assert.equal(await search.evaluate(input => getComputedStyle(input, '::placeholder').color), 'rgb(152, 152, 152)');
  const leadOffset = (link: Locator) => link.evaluate(node => {
    const header = node.assignedSlot!.parentElement!.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    const start = node.matches(':dir(rtl)') ? header.right - box.right : box.x - header.x;
    return [start, box.y - header.y, box.width, box.height];
  });
  assert.deepEqual(await leadOffset(back), [12, 3.5, 48, 48]);
  await search.fill('Hall');
  await overflow.press('Enter');
  await page.getByRole('menuitem', {name: 'Reset view', exact: true}).press('Enter');
  assert.equal(await search.inputValue(), '');
  await back.focus();
  await page.setViewportSize({width: 871, height: 760});
  const searchFrame = page.locator('vyp-ha-search-filters .search');
  const emptyFrameWidth = (await searchFrame.boundingBox())!.width;
  assert.ok(emptyFrameWidth > 160);
  assert.equal((await page.getByRole('button', {name: 'Enter selection mode', exact: true}).boundingBox())?.width, 34);
  assert.equal(await back.evaluate(link => link.matches(':focus')), true);
  const emptyInputWidth = (await search.boundingBox())!.width;
  await search.fill('Hall');
  const populatedFrameWidth = (await searchFrame.boundingBox())!.width;
  const populatedInputWidth = (await search.boundingBox())!.width;
  assert.equal(Number((populatedFrameWidth - emptyFrameWidth).toFixed(3)), 24);
  assert.equal(Number((populatedInputWidth - emptyInputWidth).toFixed(3)), 0);
  await search.fill('');
  await back.focus();
  await page.setViewportSize({width: 360, height: 760});
  await assertCompactList(page, 52);
  assert.deepEqual(await toolbarCorners(), ['0px', '0px', '0px', '0px']);
  assert.deepEqual(await leadOffset(back), [4, 3.5, 48, 48]);
  const filters = page.getByRole('button', {name: 'Filters', exact: true});
  assert.equal((await filters.boundingBox())?.y, 68);
  assert.equal(await shell.getByRole('button', {name: 'Open navigation'}).count(), 0);
  assert.equal(await back.evaluate(link => link.matches(':focus')), true);
  await back.press('Enter');
  await page.waitForURL(/#\/integrations$/u);
  await page.getByRole('table', {name: 'Integrations', exact: true}).waitFor();
  await page.goBack();
  await back.waitFor();
  await page.goto(url + '?list=registry&locale=es&dir=rtl');
  const translated = page.getByRole('link', {name: 'Volver a integraciones', exact: true});
  await translated.waitFor();
  assert.deepEqual(await leadOffset(translated), [4, 3.5, 48, 48]);
  await assertCompactList(page, 52);

  await page.goto(url + '?list=registry');
  await page.getByRole('button', {name: 'Group by', exact: true}).press('Enter');
  await page.getByRole('menuitemradio', {name: 'Integration', exact: true}).click();
  const exampleIntegration = page.getByRole('button', {name: 'Collapse group Example integration 3', exact: true});
  await exampleIntegration.press('Enter');
  await page.getByRole('button', {name: 'Expand group Example integration 3', exact: true}).waitFor();
  assert.equal(await page.locator('.data-row').count(), 0);
}

async function exerciseRegistryAdd(page: Page, url: string) {
  await page.setViewportSize({width: 320, height: 760});
  await page.goto(url + '?list=registry&simulate=retry');
  const trigger = page.locator('.reference-add-device').getByRole('button', {name: 'Add device', exact: true});
  await trigger.waitFor();
  const icon = page.locator('.reference-add-device svg[slot=leading]');
  const iconSize = () => icon.evaluate(node => {
    const {width, height} = node.getBoundingClientRect();
    return [width, height];
  });
  assert.deepEqual(await iconSize(), [24, 24]);
  const offset = () => trigger.evaluate(button => {
    const box = button.getBoundingClientRect();
    return [innerWidth - box.right, innerHeight - box.bottom, box.height].map(value => Number(value.toFixed(3)));
  });
  assert.deepEqual(await offset(), [16, 84, 48]);
  const chooserSurface = page.getByRole('dialog', {name: 'Select brand', exact: true});
  const chooser = page.locator('.vyp-ha-registry-brand-dialog');
  const brandSearch = chooser.getByRole('searchbox', {name: 'Search for a brand name', exact: true});
  for (const [width, height, bottomInset] of [[870, 200, 84], [871, 100, 16]]) {
    await page.setViewportSize({width, height});
    await page.waitForFunction(inset => {
      const bounds = document.querySelector('.reference-add-device')?.getBoundingClientRect();
      return bounds && bounds.height === 48 && innerHeight - bounds.bottom === inset;
    }, bottomInset);
    assert.deepEqual(await offset(), [16, bottomInset, 48]);
    await trigger.click({position: {x: 36, y: 8}});
    await chooserSurface.waitFor();
    await page.keyboard.press('Escape');
    await chooserSurface.waitFor({state: 'hidden'});
  }
  await page.setViewportSize({width: 320, height: 760});
  await trigger.press('Enter');
  await chooserSurface.waitFor();
  assert.equal(await brandSearch.evaluate(el => el.matches(':focus')), false);
  const chooserBounds = await chooserSurface.boundingBox();
  await brandSearch.fill('zzqzzqzzqzzz');
  await chooser.getByText('0 results', {exact: true}).waitFor({state: 'attached'});
  assert.deepEqual(await chooserSurface.boundingBox(), chooserBounds);
  await brandSearch.press('Escape');
  await chooserSurface.waitFor({state: 'hidden'});
  assert.equal(await trigger.evaluate(button => button.matches(':focus')), true);
  await trigger.press('Enter');
  await chooser.getByRole('button', {name: 'Demo', exact: true}).click();
  const surface = page.getByRole('dialog', {name: 'Add device', exact: true});
  const dialog = page.locator('vyp-ha-dialog').filter({has: surface});
  const name = dialog.getByRole('textbox', {name: 'Display name', exact: true});
  await name.fill('Discarded device');
  await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
  await surface.waitFor({state: 'hidden'});
  assert.equal(await trigger.evaluate(button => button.matches(':focus')), true);
  await page.setViewportSize({width: 1280, height: 760});
  await page.waitForFunction(() => {
    const bounds = document.querySelector('.reference-add-device')?.getBoundingClientRect();
    return bounds && innerHeight - bounds.bottom === 16;
  });
  assert.deepEqual(await offset(), [16, 16, 48]);
  await trigger.click();
  await page.waitForFunction(() => document.querySelector('.vyp-ha-registry-brand-dialog vyp-ha-search-filters')?.matches(':focus-within'));
  await brandSearch.fill('ZÍGBËË');
  await brandSearch.press('ArrowDown');
  const zigbee = chooser.getByRole('button', {name: 'Zigbee Home Automation', exact: true});
  assert.equal(await zigbee.evaluate(el => el.matches(':focus')), true);
  await zigbee.press('Enter');
  assert.equal(await name.inputValue(), '');
  await name.fill('Added demo device');
  await dialog.getByRole('button', {name: 'Add device', exact: true}).click();
  await dialog.getByRole('button', {name: 'Retry save', exact: true}).click();
  await page.getByRole('heading', {name: 'Added demo device', level: 1, exact: true}).waitFor();
  await trigger.waitFor({state: 'hidden'});
  await page.getByRole('button', {name: 'Back to devices', exact: true}).click();
  const created = page.getByRole('row').filter({has: page.getByRole('button', {name: 'Added demo device', exact: true})});
  await created.getByRole('cell', {name: 'Zigbee Home Automation', exact: true}).waitFor();
  assert.equal(await page.getByRole('button', {name: 'Discarded device', exact: true}).count(), 0);

  for (const [width, bottomInset] of [[768, 84], [871, 16]]) {
    await page.setViewportSize({width, height: 760});
    await page.waitForFunction(inset => {
      const bounds = document.querySelector('.reference-add-device')?.getBoundingClientRect();
      return bounds && bounds.height === 48 && innerHeight - bounds.bottom === inset;
    }, bottomInset);
    assert.deepEqual(await iconSize(), [24, 24]);
  }
  await page.setViewportSize({width: 1280, height: 200});
  await page.goto(url + '?list=registry&locale=es&dir=rtl');
  const translated = page.getByRole('button', {name: 'Añadir dispositivo', exact: true});
  await translated.waitFor();
  await page.waitForFunction(() => {
    const bounds = document.querySelector('.reference-add-device')?.getBoundingClientRect();
    return bounds && bounds.left === 16 && innerHeight - bounds.bottom === 16;
  });
  await translated.click();
  await page.getByRole('dialog', {name: 'Seleccionar marca', exact: true}).waitFor();
  await chooser.getByRole('searchbox', {name: 'Buscar un nombre de marca', exact: true}).fill('zigbee');
  await chooser.getByRole('button', {name: 'Limpiar', exact: true}).waitFor();
}

async function exercisePackedRegistryStyles(page: Page, url: string) {
  const shell = page.locator('#consumer > vyp-ha-app-shell');
  for (const context of ['standalone', 'embedded']) {
    await page.setViewportSize({width: 390, height: 260});
    await page.goto(url + 'registry-styles.html?context=' + context);
    const floating = shell.locator('[part=floating-actions]');
    await shell.getByRole('button', {name: 'Add meter', exact: true}).waitFor();
    assert.equal(await floating.evaluate(element => getComputedStyle(element).position), context === 'standalone' ? 'fixed' : 'absolute');
    const scroll = shell.locator('vyp-ha-data-table [part=scroll]');
    assert.equal(await scroll.evaluate(element => getComputedStyle(element).scrollPaddingBlockEnd), context === 'standalone' ? '104px' : '80px');
    const reading = shell.getByRole('cell', {name: 'North wing · غرفة المعيشة', exact: true});
    const control = shell.getByRole('button', {name: 'Copy meter reading', exact: true});
    const projected = shell.locator('[role="cell"]:has(slot[name="cell-reading:garage"])');
    const blockPadding = (locator: Locator) => locator.evaluate(element => {
      const style = getComputedStyle(element);
      return [style.paddingBlockStart, style.paddingBlockEnd];
    });
    for (const [width, height, padding] of [[1280, 60, '8px'], [390, 72, '4px']] as const) {
      await page.setViewportSize({width, height: 560});
      assert.deepEqual(await blockPadding(reading), ['0px', '0px']);
      assert.deepEqual(await blockPadding(projected), [padding, padding]);
      assert.equal(await reading.evaluate(element => element.closest('[role=row]')?.getBoundingClientRect().height), height);
    }
    await control.click();
    assert.equal(await control.textContent(), 'Copied');
    await shell.getByRole('button', {name: 'Garage meter', exact: true}).press('Enter');
    const detail = shell.locator('.vyp-ha-registry-columns');
    await detail.getByRole('heading', {name: 'Electricity', exact: true}).waitFor();
    assert.deepEqual(await detail.evaluate(element => {
      const style = getComputedStyle(element);
      return [style.display, style.gap];
    }), ['flex', '16px']);
    assert.equal(await page.locator('#outside').evaluate(element => getComputedStyle(element).display), 'block');
    const edit = shell.getByRole('button', {name: 'Edit meter', exact: true});
    await edit.press('Enter');
    const dialog = page.getByRole('dialog', {name: 'Edit meter', exact: true});
    await dialog.waitFor();
    const fields = shell.locator('vyp-ha-dialog form');
    await fields.getByRole('textbox', {name: 'Meter name', exact: true}).waitFor();
    assert.deepEqual(await fields.evaluate(element => {
      const style = getComputedStyle(element);
      return [style.display, style.gap, getComputedStyle(element.firstElementChild!).getPropertyValue('--ha-input-padding-bottom').trim()];
    }), ['grid', '16px', '0px']);
    await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
    await dialog.waitFor({state: 'hidden'});
    assert.equal(await edit.evaluate(element => element.matches(':focus')), true);
  }
}

export async function exerciseReferencePages(root: string, consumer: string, browser: Browser, parent: string, candidate: {sourceRevision: string | null; coreArchiveSha256: string}) {
  const source = join(consumer, 'reference-pages');
  await mkdir(source);
  for (const name of ['index.html', 'main.ts', 'configuration.ts', 'model.ts', 'arabic.ts', 'device-list.ts', 'device-view.ts', 'label-view.ts', 'registry-view.ts', 'registry-filters.ts', 'registry-label-rows.ts']) {
    await cp(join(root, 'examples/consumers/native-ui-kit', name), join(source, name));
  }
  const registryStylesHtml = join(source, 'registry-styles.html');
  await writeFile(registryStylesHtml, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Meter registry</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style>
    <div id="consumer" data-vyp-ha-registry>
      <vyp-ha-app-shell>
        <div class="vyp-ha-registry-content">
          <vyp-ha-data-table class="vyp-ha-registry-device-list" data-vyp-ha-registry-list>
            <button type="button" slot="cell-reading:garage" aria-label="Copy meter reading">Copy</button>
          </vyp-ha-data-table>
          <section class="vyp-ha-registry-device-detail" hidden>
            <div class="vyp-ha-registry-columns"><div><vyp-ha-card>Garage meter</vyp-ha-card></div></div>
          </section>
          <vyp-ha-dialog>
            <form class="vyp-ha-registry-device-fields vyp-ha-registry-editor-fields"><vyp-ha-field></vyp-ha-field></form>
          </vyp-ha-dialog>
        </div>
        <vyp-ha-button slot="actions" id="edit" hidden></vyp-ha-button>
        <vyp-ha-button slot="floating-actions" id="add"></vyp-ha-button>
      </vyp-ha-app-shell>
    </div>
    <div id="outside" class="vyp-ha-registry-columns"><div></div></div>
    <script type="module">
      import '@vypdev/ha-ui/theme.css';
      import '@vypdev/ha-ui/registry.css';
      import {mountAppearance} from '@vypdev/ha-ui/appearance';
      import {registerAppShell} from '@vypdev/ha-ui/shell';
      import {shellState} from '@vypdev/ha-ui/shell-contracts';
      import {registerDataTable} from '@vypdev/ha-ui/data-table';
      import {dataTableState} from '@vypdev/ha-ui/data-table-contracts';
      import {registerCard} from '@vypdev/ha-ui/card';
      import {cardState} from '@vypdev/ha-ui/card-contracts';
      import {registerButton} from '@vypdev/ha-ui/button';
      import {buttonState} from '@vypdev/ha-ui/button-contracts';
      import {registerDialog} from '@vypdev/ha-ui/dialog';
      import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
      import {registerField} from '@vypdev/ha-ui/field';
      import {textFieldState} from '@vypdev/ha-ui/field-contracts';
      registerAppShell(); registerDataTable(); registerCard(); registerButton(); registerDialog(); registerField();
      const app = document.querySelector('#consumer');
      const context = new URLSearchParams(location.search).get('context');
      mountAppearance(app, context, {version: 1, revision: 0, locale: 'en', theme: 'light',
        direction: context === 'embedded' ? 'rtl' : 'ltr'});
      const shell = app.querySelector('vyp-ha-app-shell');
      const viewport = app.querySelector('.vyp-ha-registry-content');
      viewport.toggleAttribute('data-vyp-ha-registry-standalone', context === 'standalone');
      shell.state = shellState({title: 'Meters', context});
      const table = app.querySelector('vyp-ha-data-table');
      table.state = dataTableState({label: 'Meters', columns: [
        {id: 'name', label: 'Name', minWidth: 140},
        {id: 'zone', label: 'Zone', minWidth: 140, showNarrow: true},
        {id: 'reading', label: 'Reading', width: 100, narrowWidth: 100, showNarrow: true, projected: true},
      ], primary: 'name',
        rows: [{id: 'garage', openable: true, cells: {name: 'Garage meter', zone: 'North wing · غرفة المعيشة'}}],
        search: {label: 'Meter list', searchLabel: 'Search meters'}});
      const copyReading = table.querySelector('button');
      copyReading.addEventListener('click', () => {copyReading.textContent = 'Copied';});
      const add = app.querySelector('#add');
      add.state = buttonState({label: 'Add meter', size: 'large'});
      const edit = app.querySelector('#edit');
      edit.state = buttonState({label: 'Edit meter'});
      app.querySelector('vyp-ha-card').state = cardState({title: 'Electricity'});
      const name = app.querySelector('vyp-ha-field');
      name.state = textFieldState({label: 'Meter name'});
      name.value = 'Garage meter';
      const detail = app.querySelector('section');
      const dialog = app.querySelector('vyp-ha-dialog');
      dialog.state = dialogState({title: 'Edit meter', presentation: 'adaptive'});
      table.addEventListener('ha-data-table-request', event => {
        if (event.detail.kind !== 'open-row') return;
        table.remove();
        detail.hidden = false;
        add.hidden = true;
        edit.hidden = false;
        shell.toggleAttribute('data-vyp-ha-registry-device-detail', true);
        shell.state = shellState({title: 'Garage meter', context, headerLayout: 'detail'});
      });
      edit.addEventListener('ha-press-request', () => {dialog.open = true;});
      dialog.addEventListener('ha-dialog-request', () => {dialog.open = false;});
    </script></html>`);
  await writeFile(join(consumer, 'reference-pages-host.html'), '<!doctype html><meta charset="utf-8"><title>Host</title><style>body{margin:0}</style>');
  const sameDocumentHtml = join(source, 'same-document.html');
  await writeFile(sameDocumentHtml, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Same-document host</title>
    <button id="update">Change appearance</button><button id="update-arabic">Switch first to Arabic</button><button id="unmount">Unmount first</button>
    <main style="--primary-text-color:#435566"><div id="first"></div><div id="second"></div></main>
    <script type="module">
      import {mountConfiguration} from './configuration.ts';
      import {initialDevices} from './model.ts';
      const options = {context: 'embedded', appearance: {version: 1, revision: 0, locale: 'en'}, save: async () => {}};
      const first = mountConfiguration(document.querySelector('#first'), {...options, onEntityToggle: () => false});
      const devices = initialDevices.map(device => {
        const detail = device.registration?.detail;
        return detail ? {...device, registration: {...device.registration, detail: {...detail, activity: undefined}}} : device;
      });
      mountConfiguration(document.querySelector('#second'), {...options, devices});
      document.querySelector('#update').addEventListener('click', () => first.updateAppearance({version: 1, revision: 1, locale: 'es', direction: 'rtl', theme: 'dark'}));
      document.querySelector('#update-arabic').addEventListener('click', () => first.updateAppearance({version: 1, revision: 2, locale: 'ar', direction: 'rtl', theme: 'dark'}));
      document.querySelector('#unmount').addEventListener('click', () => first.dispose());
    </script></html>`);
  const mobileContextHtml = join(source, 'mobile-context.html');
  await writeFile(mobileContextHtml, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Mobile reference context</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style>
    <button id="appearance" type="button">Change host appearance</button><button id="appearance-reset" type="button" hidden>Reset host appearance</button><div id="ha-host"><div id="configuration"></div><div id="neighbor"></div></div>
    <script type="module">
      import '@vypdev/ha-ui/fonts-roboto.css';
      import {receiveFrameAppearance} from '@vypdev/ha-ui/appearance';
      import {dateRangeFieldState, dateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
      import {registerDateRangeField} from '@vypdev/ha-ui/date-range-field';
      import {mountConfiguration} from './configuration.ts';
      import {parseRoute, routeHref} from './model.ts';
      const query = new URLSearchParams(location.search);
      const context = query.get('context');
      const host = document.querySelector('#ha-host');
      const root = document.querySelector('#configuration');
      if (context === 'embedded') {
        host.setAttribute('data-vyp-ha-context', 'standalone');
        host.setAttribute('data-vyp-ha-theme', 'light');
      }
      const initial = {version: 1, revision: 0, theme: 'light', locale: 'en', direction: 'ltr'};
      const app = mountConfiguration(root, {
        context, appearance: initial, deviceList: 'registry', route: parseRoute(location.hash), save: async () => {},
        onNavigate(next, replace) {
          const route = routeHref(next);
          if (replace) history.replaceState(null, '', route);
          else history.pushState(null, '', route);
        },
      });
      registerDateRangeField();
      const historyForm = document.createElement('form');
      historyForm.id = 'history-form';
      historyForm.hidden = true;
      historyForm.style.cssText = 'position:fixed;top:8px;inset-inline-start:8px;z-index:1000';
      const historyField = document.createElement('vyp-ha-date-range-field');
      historyField.id = 'history-probe';
      historyField.name = 'history';
      historyField.state = dateRangeFieldState({label: 'History range', locale: 'en', today: '2024-02-28', appearance: 'toolbar', timePicker: true});
      historyField.defaultValue = dateRangeValue({start: {date: '2024-02-28', time: '08:05'}, end: {date: '2024-03-01', time: '10:00'}});
      historyField.addEventListener('ha-date-range-request', event => {historyField.value = event.detail.value;});
      historyForm.append(historyField);
      root.append(historyForm);
      const neighbor = document.querySelector('#neighbor');
      if (context === 'embedded') mountConfiguration(neighbor, {context: 'embedded', appearance: initial, deviceList: 'registry', save: async () => {}});
      else neighbor.remove();
      window.addEventListener('popstate', () => app.show(parseRoute(location.hash), true));
      window.addEventListener('hashchange', () => app.show(parseRoute(location.hash), true));
      const update = snapshot => {
        app.updateAppearance(snapshot);
        historyField.state = dateRangeFieldState({label: snapshot.locale === 'es' ? 'Intervalo de historial' : 'History range',
          locale: snapshot.locale, today: '2024-02-28', appearance: 'toolbar', timePicker: true});
        root.dataset.appearanceRevision = String(snapshot.revision);
        if (context === 'embedded') host.setAttribute('data-vyp-ha-theme', snapshot.theme);
      };
      root.dataset.appearanceRevision = '0';
      document.querySelector('#appearance').addEventListener('click', () =>
        update({version: 1, revision: 1, theme: 'dark', locale: 'es', direction: 'rtl'}));
      document.querySelector('#appearance-reset').addEventListener('click', () =>
        update({version: 1, revision: 2, theme: 'light', locale: 'en', direction: 'ltr'}));
      const parentOrigin = query.get('parentOrigin');
      if (parentOrigin) receiveFrameAppearance(window, parentOrigin, update, code => {root.dataset.appearanceError = code;});
    </script></html>`);
  const registryScrollHtml = join(source, 'registry-scroll.html');
  await writeFile(registryScrollHtml, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Registry scroll</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style><div id="registry"></div>
    <script type="module">
      import '@vypdev/ha-ui/fonts.css';
      import {mountConfiguration} from './configuration.ts';
      const devices = Array.from({length: 63}, (_, index) => {
        const n = index + 1;
        const name = 'Fixture device ' + n;
        return {id: 'device-' + n, entityId: 'sensor.fixture_' + n, name,
          area: n <= 2 ? 'workshop' : n === 63 ? null : 'hall', temperature: null,
          ...(n === 63 ? {relatedAreas: ['hall']} : {}),
          integrationIds: n === 3 ? ['mqtt', 'zigbee'] : n === 2 || n === 4 ? ['zigbee'] : ['mqtt'],
          ...([1, 3, 4, 63].includes(n) ? {registration: {kind: 'device', originalName: name, model: '',
            manufacturer: '', version: '', enabled: n !== 63,
            labels: n === 1 ? ['priority', 'assembly', 'calibration'] : [n === 4 ? 'guest' : 'priority']}} : {})};
      });
      mountConfiguration(document.querySelector('#registry'), {
        context: window.parent === window ? 'standalone' : 'ingress',
        appearance: {version: 1, revision: 0, locale: 'en'}, deviceList: 'registry', devices, save: async () => {},
        registryLabels: [{id: 'priority', name: 'Priority', color: '#005a64', icon: 'mdi:star', description: ''},
          {id: 'guest', name: 'Guest', color: '#ffc107', icon: null, description: ''},
          {id: 'assembly', name: 'Assembly jobs', color: null, icon: null, description: ''},
          {id: 'calibration', name: 'Calibration logs', color: null, icon: null, description: ''}],
        registryCatalog: {floors: [{id: 'ground', label: 'Ground floor'}],
          areas: [{id: 'hall', label: 'Hall', floorId: 'ground'}, {id: 'workshop', label: 'Workshop'}],
          integrations: [{id: 'mqtt', label: 'MQTT'}, {id: 'zigbee', label: 'Zigbee Home Automation'}]},
      });
    </script></html>`);
  const registryDeviceContextHtml = join(source, 'registry-device-context.html');
  const publicDir = join(source, 'public');
  await mkdir(publicDir);
  await writeFile(join(publicDir, 'ingress-host.html'), `<!doctype html><html lang="en" dir="ltr">
    <meta charset="utf-8"><meta name="color-scheme" content="light"><title>Stock Ingress host</title>
    <style>body{margin:0}iframe{display:block;width:100%;height:100dvh;border:0}</style>
    <iframe id="stock-ingress" title="Integration example" src="./"></iframe></html>`);
  for (const [variant, fill] of [['light', '#009ac7'], ['dark', '#7ecff1']]) {
    await writeFile(join(publicDir, `context-${variant}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="24" viewBox="0 0 48 24"><rect width="48" height="24" rx="4" fill="${fill}"/></svg>`);
  }
  await writeFile(registryDeviceContextHtml, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Device context</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style>
    <button id="appearance">Change appearance</button><output id="result"></output><output id="entity-result"></output><output id="device-action-result"></output><div id="device-context"></div><script type="module">
      import '@vypdev/ha-ui/fonts.css';
      import {mountConfiguration} from './configuration.ts';
      import {initialDevices, parseRoute, registryAreaPath, routeHref} from './model.ts';
      const sample = initialDevices.find(item => item.id === 'workshop-sensor');
      const {brand, integration, menu, related} = sample.registration.detail;
      const device = {...sample, name: 'HA UI Registry Filters Lab', area: 'room', integrationIcon: {light: './context-light.svg', dark: './context-dark.svg'},
        integrationLogo: {light: './context-light.svg', dark: './context-missing.svg'}, toolbarActions: [
          {id:'docs', label:'Registry documentation', href:'#registry-documentation', navigationChevron:true},
          {id:'refresh', label:'Refresh entity metadata', separatorBefore:true},
        ], registration: {...sample.registration, detail: {brand, integration, menu, related, disabledControls: [], disabledSensors: [],
          linkedDeviceIds: ['relay', 'absent', 'energy-meter', sample.id, 'relay'],
          actions: [{id:'remove', label:'Remove fixture', danger:true}, {id:'test', label:'Test connection'},
            {id:'check', label:'Check service status'}],
          update: {href:'#app-update', available:true},
          entityGroups: {
            notify: {entities: [{id:'notify', label:'Send notice', href:'#notify'}]},
            event: {entities: [{id:'event', label:'Discovery event', href:'#event'}]},
            assist: {entities: [{id:'assist', label:'Voice satellite', href:'#assist'}]},
            config: {entities: [{id:'switch.local_discovery', label:'Use local discovery', checked:true}],
              disabledEntities: [{label:'Fallback discovery', href:'#fallback-discovery'}]},
            diagnostic: {entities: [{id:'diagnostic', label:'Response time', state:{kind:'number', value:35, unit:'ms', precision:null}}]},
          }}}};
      const meter = {...initialDevices[0], id:'energy-meter', name:'Energy meter', area:'room',
        integrations:[{id:'energy', domain:'energy', label:'Meter integration', href:'#energy',
          icon:{light:'./context-light.svg', dark:'./context-dark.svg'}}],
        registration:{...sample.registration, originalName:'Energy meter',
          detail:{menu:[], related:[], disabledControls:[], disabledSensors:[]}}};
      const relay = {...initialDevices[1], id:'relay', name:'Relay'};
      let attempts = 0;
      let actionAttempts = 0;
      const app = mountConfiguration(document.querySelector('#device-context'), {context:'embedded', deviceList:'registry',
        appearance:{version:1, revision:0, locale:'en', theme:'light'}, route:location.hash ? parseRoute(location.hash) : {kind:'detail', id:device.id},
        devices:[device, meter, relay], save:async()=>{},
        onNavigate:(route, replace)=>{
          const hash = routeHref(route);
          if (replace) history.replaceState(null, '', hash);
          else history.pushState(null, '', hash);
        },
        onEntityToggle:(deviceId, entityId, checked)=>{
          document.querySelector('#entity-result').textContent = [deviceId, entityId, checked].join(':');
          return true;
        },
        onDeviceToolbarAction:(deviceId, actionId)=>{
          document.querySelector('#result').textContent = [deviceId, actionId, ++attempts].join(':');
          return attempts > 1;
        },
        onDeviceAction:(deviceId, actionId)=>{
          document.querySelector('#device-action-result').textContent = [deviceId, actionId, ++actionAttempts].join(':');
          return actionId !== 'check' || actionAttempts > 2;
        },
        registryCatalog:{floors:[], integrations:[], areas:[{id:'room', label:'Machine room', href:'#machine-room', iconPath:registryAreaPath},
          {id:'bay', label:'Service bay', href:'#service-bay'}]}});
      window.addEventListener('popstate',()=>app.show(location.hash ? parseRoute(location.hash) : {kind:'detail', id:device.id}));
      document.querySelector('#appearance').addEventListener('click',()=>app.updateAppearance({version:1, revision:1, locale:'es', direction:'rtl', theme:'dark'}));
    </script></html>`);
  const registryDeviceRelationshipsHtml = join(source, 'registry-device-relationships.html');
  await writeFile(registryDeviceRelationshipsHtml, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Device relationships</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style>
    <button id="appearance">Change appearance</button><div id="device-context"></div><script type="module">
      import '@vypdev/ha-ui/fonts.css';
      import {mountConfiguration} from './configuration.ts';
      import {parseRoute, routeHref} from './model.ts';
      const primary = {id:'main-entry', domain:'main', label:'Main integration', href:'#main-entry',
        icon:{light:'./context-light.svg', dark:'./context-dark.svg'}, logo:{light:'./context-light.svg', dark:'./context-dark.svg'}};
      const secondary = {id:'diagnostics-entry', domain:'diagnostics', label:'Diagnostics', href:'#diagnostics-entry',
        icon:{light:'./context-dark.svg', dark:'./context-light.svg'}};
      const devices = [
        {id:'hub', name:'Main hub', entityId:'sensor.hub', area:'room', temperature:null, integrations:[],
          registration:{kind:'device', originalName:'Main hub', model:'', manufacturer:'', version:'1.0', enabled:true, labels:[],
            createdAt:Date.UTC(2025,0,1,12), detail:{menu:[], related:[], linkedDeviceIds:['disabled'], disabledControls:[], disabledSensors:[]}}},
        {id:'bridge', name:'Via bridge', entityId:'sensor.bridge', area:null, viaDeviceId:'hub', temperature:null, integrations:[], entityCount:2},
        {id:'child', name:'Child sensor', entityId:'sensor.child', area:null, parentDeviceId:'hub', temperature:null, entityCount:1,
          integrations:[secondary, primary], primaryIntegrationId:primary.id,
          registration:{kind:'device', originalName:'Child sensor', model:'', manufacturer:'', version:'2.3.4', enabled:true, labels:[],
            createdAt:Date.UTC(2025,1,2,12), modifiedAt:Date.UTC(2025,2,2,12),
            detail:{menu:[], related:[], disabledControls:[], disabledSensors:[], entityGroups:{config:undefined}}}},
        {id:'disabled', name:'Disabled relay', entityId:'switch.disabled', area:null, temperature:null, integrationIds:['legacy'],
          integrationIcon:{light:'./catalog-missing.svg'},
          registration:{kind:'device', originalName:'Disabled relay', model:'', manufacturer:'', version:'', enabled:false, labels:[]}},
      ];
      const sample = new URLSearchParams(location.search).get('relations');
      if (sample) {
        for (let n = 11; n >= 1; n--) {
          const suffix = String(n).padStart(2, '0');
          devices.push({id:'secondary-'+suffix, name:'Secondary '+suffix, entityId:'sensor.secondary_'+n,
            parentDeviceId:'hub', area:'bay', entityCount:2, temperature:null});
        }
        const count = sample === 'large' ? 257 : 69;
        const digits = sample === 'large' ? 3 : 2;
        for (let n = count; n >= 1; n--) {
          const suffix = String(n).padStart(digits, '0');
          devices.push({id:'connected-'+suffix, name:'Connected '+suffix, entityId:'sensor.connected_'+n,
            viaDeviceId:'hub', area:'bay', entityCount:3, temperature:null});
        }
      }
      const initialRoute = sample ? {kind:'detail', id:'hub'} : {kind:'list'};
      const app = mountConfiguration(document.querySelector('#device-context'), {context:'embedded', deviceList:'registry',
        appearance:{version:1, revision:0, locale:'en', theme:'light'}, devices, route:location.hash ? parseRoute(location.hash) : initialRoute,
        onNavigate:(route, replace)=>{
          const href = routeHref(route);
          if (replace) history.replaceState(null, '', href);
          else history.pushState(null, '', href);
        },
        save:async()=>{},
        registryCatalog:{floors:[{id:'basement', label:'Basement'}],
          integrations:[{id:'legacy', label:'Catalog integration', iconPath:'M3 3H21V21H3Z'}], areas:[
          {id:'room', label:'Machine room', floorId:'basement', href:'#machine-room'},
          {id:'bay', label:'Service bay', href:'#service-bay'}]}});
      window.addEventListener('popstate',()=>app.show(location.hash ? parseRoute(location.hash) : initialRoute));
      document.querySelector('#appearance').addEventListener('click',()=>app.updateAppearance({version:1, revision:1, locale:'es', direction:'rtl', theme:'dark'}));
    </script></html>`);
  const outDir = join(source, 'dist');
  const base = '/api/hassio_ingress/reference-pages/';
  await build({root: source, configFile: false, base: './', logLevel: 'error',
    resolve: {alias: {'fuse.js': fileURLToPath(import.meta.resolve('fuse.js'))}}, build: {
    outDir, rolldownOptions: {input: [join(source, 'index.html'), registryStylesHtml, sameDocumentHtml, registryScrollHtml, registryDeviceContextHtml, registryDeviceRelationshipsHtml, mobileContextHtml]},
  }});
  const server = await preview({root: source, configFile: false, base, build: {outDir}, logLevel: 'error', preview: {host: '127.0.0.1', port: 0}});
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}${base}`;
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  const requestOrigins = new Set<string>();
  const dataRequests: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    requestOrigins.add(new URL(request.url()).origin);
    if (['xhr', 'fetch'].includes(request.resourceType())) dataRequests.push(request.resourceType());
  });
  try {
    await exercisePackedRegistryStyles(page, url);
    await exerciseStandalone(page, url);
    await exerciseArabicStandalone(page, url);
    const queryTouch = ['chromium', 'webkit'].includes(browser.browserType().name());
    if (queryTouch) {
      await exerciseQueryTouch(browser, url, 320);
      await exerciseQueryTouch(browser, url, 871);
      await exerciseQueryTouch(browser, url, 1280);
    }
    await exerciseStandaloneSidebar(page, url);
    await exerciseCompactReadings(page, url);
    await exerciseRegistryEditor(page, url);
    await exerciseFrame(page, parent, url);
    await exerciseStockIngressAppearance(page, parent, url);
    await exerciseSameDocument(page, url);
    const mobileContextMatrix = await exerciseMobileReferenceContexts(page, url, parent);
    await exerciseDeviceContext(page, url);
    await exerciseDeviceRelationships(page, url);
    await exerciseDeviceRelationCards(page, url);
    await exerciseClippedFrameSortMenu(page, parent, url);
    await exerciseRegistryScroll(page, parent, url);
    await exerciseRegistryFacetFilters(page, url);
    await exerciseRegistryColumns(page, url);
    const columnTouch = browser.browserType().name() === 'chromium';
    if (columnTouch) await exerciseRegistryColumnTouch(browser, url);
    await exerciseRegistryHeader(page, url);
    await exerciseRegistryAdd(page, url);
    assert.deepEqual(errors, []);
    assert.deepEqual(dataRequests, []);
    assert.deepEqual([...requestOrigins].sort(), [parent, new URL(url).origin].sort());
    const receipt = {production: true, candidate, mobileContextMatrix, engine: browser.browserType().name(), pages: ['list', 'detail', 'edit'], standalone: true, separatelyServedFrame: true, sameDocument: true,
      packagedRegistryStyles: {independentConsumer: true, standalone: true, embedded: true, scopedToOptInRoot: true, editorReturnsFocus: true,
        proportionalCells: {widths: [390, 1280], directions: ['ltr', 'rtl'], localizedPlainText: true, projectedControl: true}},
      arabicAppearance: {standaloneWidths: [360, 1280], defaultRtl: true, explicitLtr: true,
        localizedEditorAndPicker: true, framedDraftAndFocusPreserved: true, sameDocumentNeighborIsolated: true},
      standaloneSidebar: {desktopWidths: [256, 56], keyboardCollapseAndExpand: true, stableFocus: true, accessibleLinkNames: true,
        fixedFooter: true, compactRtlDrawer: true, initiallyUnpaintedCloseButton: true, keyboardRevealsCloseButton: true,
        preservesFooterFocusWhenDocked: true, keyboardNavigationFocusesDestination: true},
      ingressStyleSubpath: base, stockIngressAppearance: {theme: true, localeAndDirection: true, palette: true,
        focusedDraftRetained: true, fixedAppearanceQueryPreserved: true, separateOriginDefaultsPreserved: true},
      clippedFrameSortMenu: {viewportWidth: 195, frameWidth: 400, directions: ['ltr', 'rtl'], hostScrollPreserved: true, escapeRestoresFocus: true},
      integratedTableToolbar: true, compactHeaderSearch: true,
      compactQueryTouch: queryTouch, wideQueryTouch: queryTouch, wideBreakpointQueryTouch: queryTouch, searchFocusAndSelectionOnResize: true,
      compactHeaderOverflow: {trailingSpace: 52, nativeTarget: 48, ltrAndRtl: true, tabOrder: true, keyboardClosureAndFocusReturn: true, appCommand: true},
      wideHeaderOverflow: {nativeTarget: 48, inlineEndInset: 12, breakpoint: [870, 871], singleVisibleCommand: true, closedOnBreakpointChange: true, wideSearchHeight: 32, wideRowHeight: 60, scrollableToolbar: true, populatedSearchExpansionCssPixels: 24, appCommand: true},
      registrySectionNavigation: {routes: ['integrations', 'devices', 'entities', 'helpers'], breakpoint: [870, 871],
        reloadAndHistory: true, keyboardActivationPreservedFocus: true, stickyBottomBar: true,
        localizedIframe: true, isolatedSameDocumentRoutes: true},
      localizedTableGrouping: {iframeCollapseAfterEditorUpdate: true, sameDocumentCollapseAndFocus: true, otherInstanceUnaffected: true,
        standaloneKeepsOneGroupForSameIntegration: true},
      registryScroll: {rows: 62, widths: [320, 871, 1280], separateOriginIframe: true,
        onePageWithoutPager: true, fixedSearchAndNavigation: true, lastRowOpens: true,
        horizontalScrollBelowOneResult: true, framedViewportHeight: 680, framedHorizontalScrollBelowOneResult: true,
        wideBreakpointHorizontalScrollKeepsSearchAndAddDeviceFixed: true,
        wideBreakpointRestoresHeaderAndScroll: true,
        returnsFromEditorWithAcceptedSearchFiltersScrollAndFocus: true, emptyAfterSaveFocusesMain: true},
      registryColumns: {wideProportionalSizing: true, compactFixedBatteryWidth: 101, retainedHiddenColumn: true,
        metadataSearch: true, secondaryCellOpensDetailWithSearchRetained: true,
        searchPlaceholderUsesFilterCount: true, localizedSearchPlaceholder: true,
        trustedColumnReorderOnTouch: columnTouch ? ['en-ltr-light', 'es-rtl-dark'] : []},
      registrySearch: {crossColumnTerms: true, accentInsensitive: true, fuzzyFallback: true, emptyTableAndRecovery: true},
      registrySurface: {matchesTable: true, listFillsWideAndCompactViewport: true, darkRtl: true, scopedAcrossNavigation: true,
        standaloneAndSeparateOriginFrame: true},
      registryHeader: {leadingLink: true, compactRtl: true, focusOnResize: true, resetInOverflow: true},
      registryAdd: {compactAndWideOffsets: true, projectedIconBoundsCssPixels: [24, 24], brandSearchAndKeyboard: true, localizedBrandChooser: true, cancelRestoresFocus: true,
        saveRetry: true, selectedBrandOnNewDevice: true, itemAddedToList: true},
      compactReadings: {widths: [320, 360, 411, 768], localizedSingleLineStatus: true, longRowName: true, containedSelection: true},
      registryEditor: {optionalAlias: true, labels: true, wrappedLabelsAt320: true, keyboardLabelRemoval: true,
        openingModeRetainedOnResize: true,
        initialFocus: 'name in desktop dialog, surface in sheet', switchLabelGapCssPixels: 16, decoratedLabelChipsAndOptions: true, compactLabelSheet: true,
        compactSwitch: {paintedTrackCssPixels: [48, 24], minimumTargetCssPixels: 44, keyboardToggleKeepsFocus: true},
        localizedRtlSheetInIframe: true, localizedSwitchCopy: true, enabled: true, discardDraft: true,
        createAndEditLabel: true, labelRegistryIndependentOfDeviceDraft: true, labelDialogFocusRestored: true, localizedLabelEditorInIframe: true,
        localizedCustomLabelIcon: true, searchableLabelColor: true, localizedLabelColor: true, updatedLabelPaletteInIframe: true},
      registryDetail: {columnCounts: [3, 2, 1], sourceOrder: true, focusOnResize: true, links: true, menu: true,
        detailToolbarTitle: {widths: [360, 768], headerHeight: 56, lines: [2, 1], rtl: true},
        nativeEntityIds: {controlledToggle: true, activityToEntityDetails: true},
        additionalEntityCategories: {localized: true, nativeOrder: true, controlledSwitch: true, detailAndFocusReturn: true,
          disabledDisclosure: true, statePreservedOnAppearanceChange: true, disabledDeviceExpandsDisabledEntities: true},
        standaloneDetailScroll: {fixedHeader: true, retainedAfterCancel: true, resetOnReentry: true},
        customAreaCatalogInDetailAndEditor: true, sameOriginArtworkAndDarkFallback: true,
        deviceRelationships: {inheritedArea: true, directAssignmentAndRestore: true, parentLink: true, primaryIntegrationOrderAndLogo: true,
          secondaryIntegrationSearchAndFilter: true, liveArtworkAndDirection: true},
        linkedDevices: {appSuppliedIds: true, sortedUniqueLinks: true, arrowNavigation: true, browserBack: true,
          hiddenWithNoLinks: true, localizedRtlAndTheme: true, twoLineRowAndArtwork: true},
        deviceRelationCards: {childAndConnected: true, nativeOrderAndGeometry: true, viewportWidths: [390, 768, 1728],
          areaAndEntityCount: true, collapsedCount: 10, expandedCounts: [12, 70, 258], focusOnReveal: true,
          localizedRtl: true, navigationAndBrowserBack: true},
        toolbar: {adjacentIconTargets: 48, localizedRtl: true, groups: true, navigationChevron: true, commandVeto: true, restoresTriggerFocus: true},
        relatedDialog: true, disabledEntities: true, activeToggle: true, vetoedToggle: true,
        entityDialogAndFocusReturn: true, groupedRelatedLinks: true,
        activity: {datedGroups: true, narrowScroll: true, detailsAndFocusReturn: true, openOnResize: true, localizedRtl: true, empty: true,
          causeChain: true, independentTraceAndEntityActions: true, localizedTraceKeepsFocus: true}},
      selection: true, filterRetention: true, validation: true, pendingAndRetry: true, deferredHistoryTraversal: true, restoredFocus: true,
      narrowScrollingDialog: true, dynamicAppearance: true, adaptiveDialogShadowFollowsIframeTheme: true, isolatedDocument: true, externalRequests: 0};
    await writeFile(join(root, 'test-results/packed-reference-pages.json'), JSON.stringify(receipt, null, 2) + '\n');
  } finally {
    await page.close();
    await new Promise<void>((done, reject) => server.httpServer.close(error => error ? reject(error) : done()));
  }
}
