import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {call, closeLab, initPage, origin} from './lab.mjs';
import {dashboard, initializeNative, nativeLocale, resetBoard} from './native-fixture.mjs';

const config = {views: [{type: 'masonry', max_columns: 3, title: 'Board', path: 'board', cards: [
  {type: 'tile', entity: 'light.reading', name: 'First light'},
  {type: 'tile', entity: 'sensor.power', name: 'First power'},
  {type: 'tile', entity: 'light.reading', name: 'Brightness', features: [{type: 'light-brightness'}]},
  {type: 'tile', entity: 'sensor.power', name: 'Second power'},
  {type: 'tile', entity: 'light.reading', name: 'Second light'},
]}]};
const output = join(import.meta.dirname, '..', 'paint');
await mkdir(output, {recursive: true});
let browser;
try {
  await initializeNative();
  await nativeLocale('es');
  await call('lovelace/config/save', {url_path: dashboard, config});
  browser = await chromium.launch({channel: 'chrome'});
  for (const theme of ['light', 'dark']) for (const size of ['390x723', '412x828', '412x514', '1280x840']) {
    const [width, height] = size.split('x').map(Number);
    const page = await browser.newPage({viewport: {width, height}, locale: 'es', colorScheme: theme, reducedMotion: 'reduce', deviceScaleFactor: 1});
    try {
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await initPage(page, theme);
      await page.goto(`${origin}/${dashboard}/board`, {waitUntil: 'domcontentloaded'});
      const tiles = page.locator('hui-tile-card');
      await tiles.nth(4).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const cards = [];
      for (let index = 0; index < 5; index++) {
        const tile = tiles.nth(index);
        const image = await tile.screenshot({animations: 'disabled'});
        await writeFile(join(output, `native-${theme}-${size}-${index}.png`), image);
        cards.push(await tile.evaluate(node => {
          const rect = node.getBoundingClientRect();
          const root = node.shadowRoot;
          const card = root?.querySelector('ha-card');
          const surface = card && getComputedStyle(card);
          return {rect: [rect.x, rect.y, rect.width, rect.height], text: root?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 160),
            surface: surface && {background: surface.backgroundColor, border: surface.borderColor, borderRadius: surface.borderRadius, boxShadow: surface.boxShadow},
            elements: root && [...root.children].map(element => element.localName)};
        }));
      }
      console.log(JSON.stringify({theme, size, cards}));
    } finally {await page.close();}
  }
} finally {await browser?.close(); await resetBoard(); closeLab();}
