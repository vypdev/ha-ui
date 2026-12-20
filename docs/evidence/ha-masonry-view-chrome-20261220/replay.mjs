import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const directory = fileURLToPath(new URL('.', import.meta.url));
const nativePath = fileURLToPath(new URL('../ha-tile-masonry-native-20261220/native-geometry.ndjson', import.meta.url));
const native = (await readFile(nativePath, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
const base = process.env.HA_UI_STORYBOOK_URL ?? 'http://localhost:6006/ha-ui/';
const url = new URL('iframe.html', base);
url.searchParams.set('id', 'composition-masonry-view--native-five-tiles');
url.searchParams.set('viewMode', 'story');
url.searchParams.set('globals', 'theme:light;locale:es');

const browser = await chromium.launch({channel: 'chrome'});
const result = [];
try {
  for (const {size, tiles: expected} of native) {
    const [width, height] = size.split('x').map(Number);
    const page = await browser.newPage({viewport: {width, height}, locale: 'es', colorScheme: 'light', reducedMotion: 'reduce', deviceScaleFactor: 1});
    try {
      await page.goto(url.href, {waitUntil: 'domcontentloaded'});
      await page.locator('vyp-ha-tile').first().waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        const frame = document.querySelector('.catalog-frame');
        const host = document.querySelector('vyp-ha-masonry-view');
        if (!(frame instanceof HTMLElement) || !(host instanceof HTMLElement)) throw Error('Masonry story unavailable');
        frame.style.maxWidth = 'none';
        frame.style.margin = '0';
        host.style.width = (innerWidth === 1280 ? 1024 : innerWidth) + 'px';
        host.style.marginInlineStart = innerWidth === 1280 ? '256px' : '0';
      });
      await page.waitForFunction(() => {
        const host = document.querySelector('vyp-ha-masonry-view');
        return host?.shadowRoot?.querySelectorAll('.card').length === 5
          && host.querySelectorAll('vyp-ha-tile').length === 5;
      });
      const tiles = await page.locator('vyp-ha-tile').evaluateAll(elements => elements.map(element => {
        const rect = element.getBoundingClientRect();
        return [rect.x, rect.y, rect.width, rect.height];
      }));
      assert.deepEqual(tiles, expected, `Native geometry differs at ${size}`);
      result.push({size, tiles});
    } finally {await page.close();}
  }
  await writeFile(new URL('kit-geometry.ndjson', import.meta.url), result.map(row => JSON.stringify(row)).join('\n') + '\n');
  console.log(JSON.stringify({browser: browser.version(), viewports: result.length, matchedTileRectangles: result.length * 5}));
} finally {await browser.close();}
