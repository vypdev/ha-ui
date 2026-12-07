import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import {rasterAgreement} from '../../tooling/raster.mjs';

const html = await readFile(new URL('./fixtures/chip/chromium-focus-repro.html', import.meta.url), 'utf8');
const viewport = {width: 960, height: 400};
const {values: {windowed = false, executable, 'device-scale-factor': scale = '1', 'ozone-platform': ozonePlatform,
  'compare-document-extent': compareDocumentExtent = false, 'compare-keyboard-reentry': compareKeyboardReentry = false}} = parseArgs({options: {
  windowed: {type: 'boolean'}, executable: {type: 'string'}, 'device-scale-factor': {type: 'string'},
  'ozone-platform': {type:'string'}, 'compare-document-extent': {type: 'boolean'},
  'compare-keyboard-reentry': {type:'boolean'},
}});
const deviceScaleFactor = Number(scale);
assert.ok([1, 1.25, 1.5, 2].includes(deviceScaleFactor), 'Use a device scale factor of 1, 1.25, 1.5 or 2');
assert.ok(!(compareDocumentExtent && compareKeyboardReentry), 'Choose one comparison per run');
const windowArgs = ['--window-position=0,0', '--window-size=980,600'];
if (ozonePlatform !== undefined) {
  assert.ok(windowed && process.platform === 'linux' && ['x11','wayland'].includes(ozonePlatform),
    'Use --ozone-platform x11 or wayland with --windowed on Linux');
  windowArgs.push('--ozone-platform=' + ozonePlatform);
}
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

async function observe(browser, theme, documentHeight) {
  const page = await browser.newPage({viewport, deviceScaleFactor, reducedMotion: 'reduce', colorScheme: theme});
  const requests = [], errors = [];
  page.on('request', request => requests.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.bringToFront();
    await page.setContent(html);
    await page.evaluate(({theme, documentHeight, compareKeyboardReentry}) => {
      const root = document.documentElement;
      root.dataset.simple = '';
      if (theme === 'dark') root.dataset.dark = '';
      if (documentHeight !== undefined) {
        root.style.height = documentHeight + 'px';
        root.style.scrollbarWidth = 'none';
      } else if (!compareKeyboardReentry) {
        const neighbor = document.createElement('span');
        neighbor.id = 'repaint-neighbor';
        neighbor.setAttribute('aria-hidden', 'true');
        neighbor.style.cssText = 'pointer-events:none;position:absolute;left:0;top:50px;width:13px;height:7px';
        document.body.append(neighbor);
      }
      const input = [];
      document.addEventListener('keydown', event => {if (event.isTrusted) input.push(event.key);});
      window.readRepaintInput = () => input;
    }, {theme, documentHeight, compareKeyboardReentry});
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
    if (documentHeight !== undefined) {
      assert.deepEqual(await page.evaluate(() => [document.hasFocus(), scrollY, document.documentElement.scrollHeight]),
        [true, 0, documentHeight]);
    }
    const images = [await capture()];
    if (compareKeyboardReentry) {
      await page.keyboard.press('Shift+Tab');
      await settle(page);
      assert.equal(await page.locator('#previous').evaluate(button => document.activeElement === button), true);
      await page.keyboard.press('Tab');
      await settle(page);
      assert.deepEqual(await focusedAppearance(target), appearance);
      images.push(await capture());
    } else if (documentHeight === undefined) {
      await page.locator('#repaint-neighbor').evaluate(element => {element.style.backgroundColor = 'rgb(65, 67, 69)';});
      await settle(page);
      assert.deepEqual(await focusedAppearance(target), appearance);
      images.push(await capture());
    }
    const pointer = await page.evaluate(() => ({
      hover:matchMedia('(hover: hover)').matches, anyHover:matchMedia('(any-hover: hover)').matches,
      fine:matchMedia('(pointer: fine)').matches,
    }));
    assert.deepEqual(await page.evaluate(() => window.readRepaintInput()),
      compareKeyboardReentry ? ['Tab','Shift','Tab','Tab'] : ['Tab']);
    assert.deepEqual({requests, errors}, {requests: [], errors: []});

    const frames = await page.evaluate(async ({images, scale}) => Promise.all(images.map(async source => {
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
    })), {images, scale: deviceScaleFactor});
    return {appearance, frames, pointer};
  } finally {
    await page.close();
  }
}

function compareFrames(theme, appearance, frames) {
  const compare = key => rasterAgreement(...frames.map(frame => ({width: frame[key].width, height: frame[key].height,
    pixels: Buffer.from(frame[key].rgba, 'base64')})));
  return {theme, appearance, viewport: compare('viewport'), outline: compare('outline'), pixel: frames.map(frame => frame.pixel)};
}

async function compareExtent(browser, theme, repetition) {
  const documentHeights = [viewport.height, viewport.height + 80];
  const orderedHeights = repetition % 2 === 0 ? documentHeights : documentHeights.toReversed();
  const observations = new Map();
  for (const height of orderedHeights) observations.set(height, await observe(browser, theme, height));
  const [short, tall] = documentHeights.map(height => observations.get(height));
  assert.deepEqual(short.appearance, tall.appearance);
  assert.deepEqual(short.pointer, tall.pointer);
  return {...compareFrames(theme, short.appearance, [...short.frames, ...tall.frames]), documentHeights, pointer:short.pointer};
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
      for (const theme of ['light', 'dark']) {
        if (compareDocumentExtent) {
          cases.push(await compareExtent(browser, theme, repetition));
        } else {
          const {appearance, frames, pointer} = await observe(browser, theme);
          cases.push({...compareFrames(theme, appearance, frames), pointer});
        }
      }
    }
    profiles.push({version: browser.version(), revision, partialRaster, args, renderer: gpu.auxAttributes?.glRenderer,
      rasterization: gpu.featureStatus?.rasterization, compositing: gpu.featureStatus?.gpu_compositing, cases});
  } finally {
    await browser.close();
  }
}
const comparison = compareDocumentExtent ? 'document-extent' : compareKeyboardReentry ? 'keyboard-reentry' : 'adjacent-repaint';
process.stdout.write(JSON.stringify({platform: process.platform, arch: process.arch, windowed, deviceScaleFactor,
  ozonePlatform, comparison, profiles}, null, 2) + '\n');
