import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import {rasterAgreement} from '../../tooling/raster.mjs';

const html = await readFile(new URL('./fixtures/chip/chromium-focus-repro.html', import.meta.url), 'utf8');
const viewport = {width: 960, height: 400};
const {values: {windowed = false, executable, 'device-scale-factor': scale = '1'}} = parseArgs({options: {
  windowed: {type: 'boolean'}, executable: {type: 'string'}, 'device-scale-factor': {type: 'string'},
}});
const deviceScaleFactor = Number(scale);
assert.ok([1, 1.25, 1.5, 2].includes(deviceScaleFactor), 'Use a device scale factor of 1, 1.25, 1.5 or 2');
const windowArgs = ['--window-position=0,0', '--window-size=980,600'];
// Surface screenshots use the browser's raster scale, which can differ from the
// device pixel ratio reported by viewport emulation.
if (deviceScaleFactor !== 1 || (windowed && process.platform === 'darwin')) {
  windowArgs.push('--force-device-scale-factor=' + deviceScaleFactor);
}
const settle = page => page.evaluate(() => new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}));

const focusedAppearance = button => button.evaluate(element => {
  const {x, y, width, height} = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return {bounds: [x, y, width, height], outline: [style.outlineColor, style.outlineStyle, style.outlineWidth, style.outlineOffset],
    focusVisible: element.matches(':focus-visible'), hovered: element.matches(':hover'), active: document.activeElement === element};
});

async function observe(browser, theme) {
  const page = await browser.newPage({viewport, deviceScaleFactor, reducedMotion: 'reduce', colorScheme: theme});
  const requests = [], errors = [];
  page.on('request', request => requests.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.bringToFront();
    await page.setContent(html);
    await page.evaluate(theme => {
      document.documentElement.dataset.simple = '';
      if (theme === 'dark') document.documentElement.dataset.dark = '';
      const neighbor = document.createElement('span');
      neighbor.id = 'repaint-neighbor';
      neighbor.setAttribute('aria-hidden', 'true');
      neighbor.style.cssText = 'pointer-events:none;position:absolute;left:0;top:50px;width:13px;height:7px';
      document.body.append(neighbor);
      const input = [];
      document.addEventListener('keydown', event => {if (event.isTrusted) input.push(event.key);});
      window.readRepaintInput = () => input;
    }, theme);
    const session = await page.context().newCDPSession(page);
    const capture = async () => {
      const {data} = await session.send('Page.captureScreenshot', {
        format: 'png', fromSurface: true, captureBeyondViewport: false,
      });
      const png = Buffer.from(data, 'base64');
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)],
        [viewport.width * deviceScaleFactor, viewport.height * deviceScaleFactor],
        'Expected the captured dimensions to match the browser raster scale');
      return data;
    };
    await page.mouse.move(0, 0);
    await page.locator('#previous').focus();
    await settle(page);
    await page.keyboard.press('Tab');
    await settle(page);
    const target = page.locator('#target');
    const appearance = await focusedAppearance(target);
    assert.deepEqual([appearance.focusVisible, appearance.hovered, appearance.active], [true, false, true]);
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]),
      [viewport.width, viewport.height, deviceScaleFactor]);
    const first = await capture();
    await page.locator('#repaint-neighbor').evaluate(element => {element.style.backgroundColor = 'rgb(65, 67, 69)';});
    await settle(page);
    assert.deepEqual(await focusedAppearance(target), appearance);
    const after = await capture();
    assert.deepEqual(await page.evaluate(() => window.readRepaintInput()), ['Tab']);
    assert.deepEqual({requests, errors}, {requests: [], errors: []});

    const data = await page.evaluate(async ({images, scale}) => Promise.all(images.map(async source => {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', {willReadFrequently: true});
      context.drawImage(image, 0, 0);
      const encode = (x, y, width, height) => ({width, height,
        rgba: new Uint8Array(context.getImageData(x, y, width, height).data.buffer).toBase64()});
      return {
        viewport: encode(0, 0, canvas.width, canvas.height),
        outline: encode(24 * scale, 32 * scale, 120 * scale, Math.ceil(50 * scale)),
        pixel: [...context.getImageData(Math.floor(28 * scale), Math.floor(53 * scale), 1, 1).data],
      };
    })), {images: [first, after], scale: deviceScaleFactor});
    const compare = key => rasterAgreement(...data.map(frame => ({width: frame[key].width, height: frame[key].height,
      pixels: Buffer.from(frame[key].rgba, 'base64')})));
    return {theme, appearance, viewport: compare('viewport'), outline: compare('outline'), pixel: data.map(frame => frame.pixel)};
  } finally {
    await page.close();
  }
}

const profiles = [];
for (const partialRaster of [true, false]) {
  const args = [...windowArgs];
  if (!partialRaster) args.push('--disable-partial-raster');
  const browser = await chromium.launch({executablePath: executable, headless: !windowed, args});
  try {
    const session = await browser.newBrowserCDPSession();
    const {gpu} = await session.send('SystemInfo.getInfo');
    const {revision} = await session.send('Browser.getVersion');
    const cases = [];
    for (let repetition = 0; repetition < 4; repetition++) {
      for (const theme of ['light', 'dark']) cases.push(await observe(browser, theme));
    }
    profiles.push({version: browser.version(), revision, partialRaster, args, renderer: gpu.auxAttributes?.glRenderer,
      rasterization: gpu.featureStatus?.rasterization, compositing: gpu.featureStatus?.gpu_compositing, cases});
  } finally {
    await browser.close();
  }
}
process.stdout.write(JSON.stringify({platform: process.platform, arch: process.arch, windowed, deviceScaleFactor, profiles}, null, 2) + '\n');
