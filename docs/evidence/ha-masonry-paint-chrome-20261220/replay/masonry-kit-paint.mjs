import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const output = join(import.meta.dirname, '..', 'paint');
const base = 'http://127.0.0.1:6006/ha-ui/';
const browser = await chromium.launch({channel: 'chrome'});
try {
  for (const theme of ['light', 'dark']) for (const size of ['390x723', '412x828', '412x514', '1280x840']) {
    const [width, height] = size.split('x').map(Number);
    const url = new URL('iframe.html', base);
    url.searchParams.set('id', 'composition-masonry-view--native-five-tiles');
    url.searchParams.set('viewMode', 'story');
    url.searchParams.set('globals', `theme:${theme};locale:es`);
    const page = await browser.newPage({viewport: {width, height}, locale: 'es', colorScheme: theme, reducedMotion: 'reduce', deviceScaleFactor: 1});
    try {
      await page.goto(url.href, {waitUntil: 'domcontentloaded'});
      await page.locator('vyp-ha-tile').nth(4).waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        const frame = document.querySelector('.catalog-frame');
        const host = document.querySelector('vyp-ha-masonry-view');
        if (!(frame instanceof HTMLElement) || !(host instanceof HTMLElement)) throw Error('Masonry story unavailable');
        frame.style.maxWidth = 'none'; frame.style.margin = '0';
        host.style.width = (innerWidth === 1280 ? 1024 : innerWidth) + 'px';
        host.style.marginInlineStart = innerWidth === 1280 ? '256px' : '0';
      });
      await page.waitForFunction(() => document.querySelector('vyp-ha-masonry-view')?.shadowRoot?.querySelectorAll('.card').length === 5);
      const cards = [];
      for (let index = 0; index < 5; index++) {
        const tile = page.locator('vyp-ha-tile').nth(index);
        const image = await tile.screenshot({animations: 'disabled'});
        await writeFile(join(output, `kit-${theme}-${size}-${index}.png`), image);
        const reference = await readFile(join(output, `native-${theme}-${size}-${index}.png`));
        const pixels = await page.evaluate(async ({a, b}) => {
          const decode = async src => {const image = new Image(); image.src = src; await image.decode(); const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight; const context = canvas.getContext('2d', {willReadFrequently: true}); context.drawImage(image, 0, 0); return {width: canvas.width, height: canvas.height, rgba: context.getImageData(0, 0, canvas.width, canvas.height).data};};
          const native = await decode(a), kit = await decode(b);
          if (native.width !== kit.width || native.height !== kit.height) return {size: [native.width, native.height, kit.width, kit.height]};
          let changed = 0, aboveSix = 0, max = 0;
          const bounds = [native.width, native.height, 0, 0];
          for (let pixel = 0; pixel < native.width * native.height; pixel++) {
            let delta = 0;
            for (let channel = 0; channel < 4; channel++) delta = Math.max(delta, Math.abs(native.rgba[pixel * 4 + channel] - kit.rgba[pixel * 4 + channel]));
            if (delta) changed++;
            if (delta > 6) {aboveSix++; const x = pixel % native.width, y = Math.floor(pixel / native.width); bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y); bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y);}
            max = Math.max(max, delta);
          }
          return {size: [native.width, native.height], changed, aboveSix, max, aboveSixBounds: aboveSix ? bounds : null};
        }, {a: 'data:image/png;base64,' + reference.toString('base64'), b: 'data:image/png;base64,' + image.toString('base64')});
        const details = await tile.evaluate(node => {
          const rect = node.getBoundingClientRect(); const root = node.shadowRoot; const surface = root?.querySelector('.surface'); const style = surface && getComputedStyle(surface);
          return {rect: [rect.x, rect.y, rect.width, rect.height], text: root?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 160), surface: style && {background: style.backgroundColor, border: style.borderColor, borderRadius: style.borderRadius, boxShadow: style.boxShadow}};
        });
        cards.push({index, pixels, ...details});
      }
      console.log(JSON.stringify({theme, size, cards}));
    } finally {await page.close();}
  }
} finally {await browser.close();}
