import assert from 'node:assert/strict';
import {cp, mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Browser} from 'playwright';
import {build, preview, type PreviewServer} from 'vite';

export async function exerciseInstalledAppearance(root: string, consumer: string, browser: Browser, origin: string) {
  const example = join(consumer, 'appearance');
  await mkdir(example);
  for (const name of ['client.ts', 'index.html']) await cp(join(root, 'tests/consumers/fixtures/appearance', name), join(example, name));
  const dist = join(example, 'dist');
  await build({root: example, configFile: false, base: './', logLevel: 'error', build: {outDir: dist}});
  let frameServer: PreviewServer | undefined;
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    frameServer = await preview({
      configFile: false, base: './', logLevel: 'error', build: {outDir: dist},
      preview: {host: '127.0.0.1', port: 0},
    });
    const address = frameServer.httpServer.address();
    assert.ok(address && typeof address === 'object');
    const frameOrigin = 'http://127.0.0.1:' + address.port;
    assert.notEqual(origin, frameOrigin);
    await page.goto(origin + '/appearance/dist/index.html');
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
      document.body.append(frame);
    }, {origin, frameOrigin});
    const frame = page.frameLocator('#integration');
    await frame.getByRole('progressbar', {name: 'Import progress'}).waitFor();
    assert.equal(await frame.locator('main').evaluate(node => getComputedStyle(node).getPropertyValue('--primary-text-color').trim() !== '#435566'), true);
    assert.equal(await page.locator('iframe').evaluate(element => (element as HTMLIFrameElement).contentDocument), null);
    const send = (payload: unknown) => page.locator('#integration').evaluate((element, {payload, frameOrigin}) => {
      (element as HTMLIFrameElement).contentWindow!.postMessage(payload, frameOrigin);
    }, {payload, frameOrigin});
    const next = {version: 1, revision: 3, theme: 'dark', locale: 'es', direction: 'rtl', palette: {text: '#abcdef'}};
    await page.evaluate(({next, frameOrigin}) => {
      const sibling = document.createElement('iframe');
      sibling.hidden = true;
      document.body.append(sibling);
      // A same-origin sibling has the right origin but the wrong source Window.
      const sender = sibling.contentDocument!.createElement('script');
      sender.textContent = 'parent.document.querySelector("#integration").contentWindow.postMessage('
        + JSON.stringify({...next, revision: 9}) + ',' + JSON.stringify(frameOrigin) + ')';
      sibling.contentDocument!.body.append(sender);
    }, {next, frameOrigin});
    await send(next);
    await frame.locator('main[data-revision="3"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').getAttribute('lang'), 'es');
    assert.equal(await frame.locator('main').getAttribute('dir'), 'rtl');
    assert.equal(await frame.getByRole('progressbar', {name: 'Progreso de importación'}).getAttribute('aria-valuenow'), '3');
    await send({...next, revision: 2});
    await frame.locator('main[data-error="stale_appearance"]').waitFor({state: 'attached'});
    await send({...next, revision: 4, palette: {text: 'url(example)'}});
    await frame.locator('main[data-error="invalid_appearance"]').waitFor({state: 'attached'});
    assert.equal(await frame.locator('main').getAttribute('data-revision'), '3');
    await send('dispose-example');
    await frame.locator('main[data-disposed="true"]').waitFor({state: 'attached'});
    await send({...next, revision: 4});
    await frame.locator('body').evaluate(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    assert.equal(await frame.locator('main').getAttribute('data-vyp-ha-theme'), null);
    assert.equal(await frame.getByRole('progressbar').count(), 0);
    assert.deepEqual(errors, []);
    const receipt = {sameDocument: true, separateFrameOrigin: true, wrongSourceIgnored: true, scopedUpdates: true, staleAndInvalidRejected: true, disposal: true};
    await writeFile(join(root, 'test-results/packed-appearance.json'), JSON.stringify(receipt, null, 2) + '\n');
    return receipt;
  } finally {
    await page.close();
    if (frameServer) await new Promise<void>((done, reject) => frameServer!.httpServer.close(error => error ? reject(error) : done()));
  }
}
