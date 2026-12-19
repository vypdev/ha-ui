import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {PNG} = require('../../../node_modules/.pnpm/pngjs@7.0.0/node_modules/pngjs');
const profiles = [
  {size: '390x723', cropTop: 73},
  {size: '412x828', cropTop: 150},
  {size: '412x514', cropTop: 52},
];

function read(name) {
  const bytes = readFileSync(new URL(name, import.meta.url));
  return {bytes, png: PNG.sync.read(bytes), sha256: createHash('sha256').update(bytes).digest('hex')};
}

function compare(a, b, bounds) {
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  const {left, top, right, bottom} = bounds;
  const result = {pixels: (right - left) * (bottom - top), changed: 0, above6: 0, peak: 0, alphaChanged: 0};
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const offset = (y * a.width + x) * 4;
      let delta = 0;
      for (let channel = 0; channel < 4; channel++) {
        delta = Math.max(delta, Math.abs(a.data[offset + channel] - b.data[offset + channel]));
      }
      result.changed += Number(delta > 0);
      result.above6 += Number(delta > 6);
      result.alphaChanged += Number(a.data[offset + 3] !== b.data[offset + 3]);
      result.peak = Math.max(result.peak, delta);
    }
  }
  return result;
}

const mobile = profiles.map(({size, cropTop}) => {
  const native = read(`native-${size}.png`);
  const packed = read(`packed-${size}.png`);
  const [width, height] = size.split('x').map(Number);
  assert.equal(native.png.width, width);
  assert.equal(packed.png.width, width);
  assert.equal(native.png.height, height - cropTop);
  assert.equal(packed.png.height, height - cropTop);
  return {
    viewport: size, cropTop, nativeSha256: native.sha256, packedSha256: packed.sha256,
    wholeSheet: compare(native.png, packed.png, {left: 0, top: 0, right: width, bottom: height - cropTop}),
    interiorDiagnostic: compare(native.png, packed.png,
      {left: 20, top: 12, right: width - 20, bottom: height - cropTop - 20}),
  };
});

const desktop = Object.fromEntries(['native', 'packed'].map(side => {
  const image = read(`${side}-1280x840-panel.png`);
  assert.equal(image.png.width, 475);
  assert.equal(image.png.height, 604);
  return [side, {sha256: image.sha256, width: image.png.width, height: image.png.height}];
}));

const receipt = {
  schemaVersion: 1,
  source: {
    issue: 'https://github.com/vypdev/ha-ui/issues/225',
    reference: 'Official Home Assistant OS 18.4, Core 2026.12.2, frontend 20261125.5',
    page: 'History date-range panel, 2026-12-19, 06:00–09:00, es/dark/LTR',
    archiveSha256: '8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268',
    browser: 'Installed Google Chrome 159, DPR 1',
    capture: 'Chrome CDP Page.captureScreenshot PNG, fresh tab per mobile viewport, pointer away from panel',
  },
  mobile,
  desktop: {...desktop, nativeRectCss: [646, 100.5, 473.484375, 601.796875],
    packedSurfaceRectCss: [209, 49, 475.484375, 603.796875],
    interpretation: 'Panel crops are a visual desktop reference. Half-pixel host anchoring and outer-versus-inner rects preclude a same-origin pixel verdict.'},
};

const output = JSON.stringify(receipt, null, 2) + '\n';
const target = new URL('receipt.json', import.meta.url);
if (process.argv.includes('--write')) writeFileSync(target, output);
else assert.equal(readFileSync(target, 'utf8'), output, 'receipt is stale');
console.log(JSON.stringify(mobile.map(({viewport, wholeSheet, interiorDiagnostic}) =>
  ({viewport, wholeSheet, interiorDiagnostic}))));
