import assert from 'node:assert/strict';
import {cp, mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Browser, Route} from 'playwright';
import {build, preview, type PreviewServer} from 'vite';

interface FixtureWindow extends Window {
  startFixtureAppearance?: (frame: HTMLIFrameElement, origin: string) => () => void;
  stopFixtureAppearance?: () => void;
}

export async function exerciseInstalledAppearance(root: string, consumer: string, browser: Browser) {
  const example = join(consumer, 'appearance');
  await mkdir(example);
  for (const name of ['client.ts', 'index.html']) await cp(join(root, 'tests/consumers/fixtures/appearance', name), join(example, name));
  const dist = join(example, 'dist');
  await build({root: example, configFile: false, base: './', logLevel: 'error', build: {outDir: dist}});
  const servers: PreviewServer[] = [];
  const page = await browser.newPage({colorScheme: 'light'});
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const serveExample = async () => {
    const server = await preview({
      root: example, configFile: false, base: './', logLevel: 'error', build: {outDir: dist},
      preview: {host: '127.0.0.1', port: 0},
    });
    servers.push(server);
    const address = server.httpServer.address();
    assert.ok(address && typeof address === 'object');
    return 'http://127.0.0.1:' + address.port;
  };
  try {
    // Both origins serve the compiled fixture without development reloads during postMessage.
    const origin = await serveExample();
    const frameOrigin = await serveExample();
    assert.notEqual(origin, frameOrigin);
    await page.goto(origin + '/');
    await page.waitForFunction(() => document.body.dataset.ready === 'true');
    const embedded = page.locator('#embedded');
    assert.equal(await embedded.evaluate(node => getComputedStyle(node).getPropertyValue('--primary-text-color').trim()), '#435566');
    await page.getByRole('button', {name: 'Local appearance'}).click();
    assert.equal(await embedded.getAttribute('lang'), 'es');
    assert.equal(await embedded.getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('#standalone').getAttribute('lang'), 'en');

    await page.evaluate(({origin, frameOrigin}) => {
      const frame = document.createElement('iframe');
      frame.id = 'integration';
      frame.title = 'Embedded integration';
      frame.src = frameOrigin + '/?parentOrigin=' + encodeURIComponent(origin);
      const fixture = window as FixtureWindow;
      fixture.stopFixtureAppearance = fixture.startFixtureAppearance!(frame, frameOrigin);
      document.body.append(frame);
    }, {origin, frameOrigin});
    const frame = page.frameLocator('#integration');
    await frame.getByRole('progressbar', {name: 'Import progress'}).waitFor();
    await frame.locator('main[data-revision="1"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').evaluate(node => getComputedStyle(node).getPropertyValue('--primary-text-color').trim() !== '#435566'), true);
    assert.equal(await frame.locator('body').evaluate(() => location.origin), frameOrigin);

    // Let the insertion observer run while the new stylesheet is still in flight.
    const stylesheet = origin + '/host-theme.css';
    const response = Promise.withResolvers<Route>();
    await page.route(stylesheet, route => response.resolve(route));
    const request = page.waitForRequest(stylesheet);
    await page.evaluate(async url => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      document.head.append(link);
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, stylesheet);
    await request;
    assert.equal(await frame.locator('main').getAttribute('data-revision'), '1');
    assert.equal(await frame.locator('main').getAttribute('data-vyp-ha-theme'), 'light');
    await (await response.promise).fulfill({contentType: 'text/css',
      body: ':root { color-scheme: only dark; --primary-text-color: rgb(112, 128, 144); }'});
    await frame.locator('main[data-revision="2"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').getAttribute('data-vyp-ha-theme'), 'dark');
    assert.equal(await frame.locator('main').evaluate(el => el.style.getPropertyValue('--vyp-ha-text')), '#708090');
    await page.evaluate(() => {
      const root = document.documentElement;
      root.lang = 'es';
      root.dir = 'rtl';
    });
    await frame.locator('main[data-revision="3"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').getAttribute('lang'), 'es');
    assert.equal(await frame.locator('main').getAttribute('dir'), 'rtl');
    const navigation = page.waitForEvent('framenavigated', {predicate: child => child.parentFrame() === page.mainFrame()});
    await page.locator('#integration').evaluate((element: HTMLIFrameElement) => {element.src = element.src;});
    await navigation;
    await frame.locator('main[data-revision="3"]').waitFor({state: 'attached'});
    await page.evaluate(() => {(window as FixtureWindow).stopFixtureAppearance?.(); document.documentElement.lang = 'fr';});
    const send = (payload: unknown) => page.locator('#integration').evaluate((element, {payload, frameOrigin}) => {
      const message = payload === 'dispose-example' ? payload : {type: 'ha-ui:appearance', snapshot: payload};
      (element as HTMLIFrameElement).contentWindow!.postMessage(message, frameOrigin);
    }, {payload, frameOrigin});
    const next = {version: 1, revision: 4, theme: 'dark', locale: 'es', direction: 'rtl', palette: {text: '#abcdef'}};
    await page.evaluate(({next, frameOrigin}) => {
      const sibling = document.createElement('iframe');
      sibling.hidden = true;
      document.body.append(sibling);
      // A same-origin sibling has the right origin but the wrong source Window.
      const sender = sibling.contentDocument!.createElement('script');
      sender.textContent = 'parent.document.querySelector("#integration").contentWindow.postMessage('
        + JSON.stringify({type: 'ha-ui:appearance', snapshot: {...next, revision: 9}}) + ',' + JSON.stringify(frameOrigin) + ')';
      sibling.contentDocument!.body.append(sender);
    }, {next, frameOrigin});
    await send(next);
    await frame.locator('main[data-revision="4"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').getAttribute('lang'), 'es');
    assert.equal(await frame.locator('main').getAttribute('dir'), 'rtl');
    assert.equal(await frame.getByRole('progressbar', {name: 'Progreso de importación'}).getAttribute('aria-valuenow'), '4');
    await send({...next, revision: 3});
    await frame.locator('main[data-error="stale_appearance"]').waitFor({state: 'attached'});
    await send({...next, revision: 5, palette: {text: 'url(example)'}});
    await frame.locator('main[data-error="invalid_appearance"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').getAttribute('data-revision'), '4');
    await send('dispose-example');
    await frame.locator('main[data-disposed="true"]').waitFor({state: 'attached'});
    await send({...next, revision: 5});
    await frame.locator('body').evaluate(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    assert.equal(await frame.locator('main').getAttribute('data-vyp-ha-theme'), null);
    assert.equal(await frame.getByRole('progressbar').count(), 0);
    assert.deepEqual(errors, []);
    const receipt = {sameDocument: true, separateFrameOrigin: true, wrongSourceIgnored: true, scopedUpdates: true,
      liveHostDocumentAppearance: true, lateHostStylesheet: true, latestSnapshotOnReload: true, staleAndInvalidRejected: true, disposal: true};
    await writeFile(join(root, 'test-results/packed-appearance.json'), JSON.stringify(receipt, null, 2) + '\n');
    return receipt;
  } finally {
    await page.close();
    await Promise.all(servers.map(server =>
      new Promise<void>((done, reject) => server.httpServer.close(error => error ? reject(error) : done()))));
  }
}
