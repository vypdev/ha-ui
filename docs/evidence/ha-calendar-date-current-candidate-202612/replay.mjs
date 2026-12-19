import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {PNG} = require('../../../node_modules/.pnpm/pngjs@7.0.0/node_modules/pngjs');
const profiles = [
  {size: '390x723', top: 198, width: 390, height: 525},
  {size: '412x828', top: 303, width: 412, height: 525},
  {size: '412x514', top: 51, width: 412, height: 463},
  {size: '1280x840-panel', top: 157, width: 320, height: 526, hostDependent: true},
];

function read(name) {
  const bytes = readFileSync(new URL(name, import.meta.url));
  return {png: PNG.sync.read(bytes), sha256: createHash('sha256').update(bytes).digest('hex')};
}

function compare(a, b, bounds) {
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  const {left, top, right, bottom} = bounds;
  const score = {pixels: (right - left) * (bottom - top), changed: 0, above6: 0, peak: 0, alphaChanged: 0};
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const offset = (y * a.width + x) * 4;
      let delta = 0;
      for (let channel = 0; channel < 4; channel++) {
        delta = Math.max(delta, Math.abs(a.data[offset + channel] - b.data[offset + channel]));
      }
      score.changed += Number(delta > 0);
      score.above6 += Number(delta > 6);
      score.alphaChanged += Number(a.data[offset + 3] !== b.data[offset + 3]);
      score.peak = Math.max(score.peak, delta);
    }
  }
  return score;
}

function profile({size, top, width, height, hostDependent = false}) {
  const images = Object.fromEntries(['native', 'matched', 'candidate'].map(side => [side, read(`${side}-${size}.png`)]));
  for (const {png} of Object.values(images)) {
    assert.equal(png.width, width);
    assert.equal(png.height, height);
  }
  const bounds = {left: 0, top: 0, right: width, bottom: height};
  const interior = {left: 20, top: 20, right: width - 20, bottom: height - 20};
  return {
    viewport: size, cropOriginY: top, hostDependent,
    pngSha256: Object.fromEntries(Object.entries(images).map(([side, image]) => [side, image.sha256])),
    wholePanel: {
      before: compare(images.native.png, images.matched.png, bounds),
      after: compare(images.native.png, images.candidate.png, bounds),
    },
    interiorDiagnostic: hostDependent ? null : {
      before: compare(images.native.png, images.matched.png, interior),
      after: compare(images.native.png, images.candidate.png, interior),
    },
  };
}

const selected = Object.fromEntries(['native', 'candidate'].map(side => [side, read(`${side}-selected-390x723.png`)]));
const source = readFileSync(new URL('../../../packages/core/src/components/date-field.ts', import.meta.url));
const receipt = {
  schemaVersion: 1,
  issue: 'https://github.com/vypdev/ha-ui/issues/227',
  reference: 'Official Home Assistant OS 18.4, Core 2026.12.2, frontend 20261125.5',
  source: {
    beforeArchiveSha256: '8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268',
    afterArchiveSha256: '795e25ca0060ae87697e65e8438025ce1fb58144a115610a6bb2698bf91beeee',
    finalArchiveSha256: '57e566a8ec1d9e731d58934c59699f7b3ce1824c56fdd8f3f0b4f975ea201143',
    archiveDelta: 'Only src/cohort.ts and dist/cohort.{js,js.map,d.ts} differ; DateField and every other packaged file are byte-identical.',
    afterDateFieldSourceSha256: createHash('sha256').update(source).digest('hex'),
    input: 'Calendar Add event, unsaved Start date 2026-12-19, es/dark/LTR, secondary-text-color #9b9b9b',
    browser: 'Installed Google Chrome 159, DPR 1',
    capture: 'Fresh tab per viewport; Chrome CDP Page.captureScreenshot PNG; pointer away from picker',
  },
  profiles: profiles.map(profile),
  selectedDraft: {
    viewport: '390x723', draftDay: '2026-12-20',
    pngSha256: Object.fromEntries(Object.entries(selected).map(([side, image]) => [side, image.sha256])),
    wholePanel: compare(selected.native.png, selected.candidate.png,
      {left: 0, top: 0, right: 390, bottom: 525}),
    behavior: 'Cancel retained 2026-12-19; OK updated the unsaved editor/controlled field to 2026-12-20; both returned focus to Start date.',
  },
};

const output = JSON.stringify(receipt, null, 2) + '\n';
const target = new URL('receipt.json', import.meta.url);
if (process.argv.includes('--write')) writeFileSync(target, output);
else assert.equal(readFileSync(target, 'utf8'), output, 'receipt is stale');
console.log(JSON.stringify(receipt.profiles.map(({viewport, wholePanel, interiorDiagnostic}) =>
  ({viewport, wholePanel, interiorDiagnostic}))));
