import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const directory = new URL('./', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, directory), 'utf8'));
const hash = name => createHash('sha256').update(readFileSync(new URL(name, directory))).digest('hex');
const receipt = read('receipt.json');
for (const [file, expected] of Object.entries(receipt.sha256)) {
  assert.equal(hash(file), expected, `changed evidence: ${file}`);
}

const before = read('baseline-exact-matrix.json');
const after = read('final-matrix.json');
assert.equal(before.length, 16);
assert.equal(after.length, 16);
const sums = {light: {before: 0, after: 0, beforeSix: 0, afterSix: 0},
  dark: {before: 0, after: 0, beforeSix: 0, afterSix: 0}};
let maxCoordinateDelta = 0;
for (let index = 0; index < before.length; index++) {
  const baseline = before[index], candidate = after[index];
  assert.deepEqual([baseline.engine, baseline.locale, baseline.theme, baseline.viewport],
    [candidate.engine, candidate.locale, candidate.theme, candidate.viewport]);
  assert.equal(candidate.engine, 'chrome');
  assert.equal(candidate.browser, '159.0.8154.108');
  for (const panel of ['configuration', 'visibility', 'layout']) {
    const old = baseline.paint[panel], next = candidate.paint[panel];
    assert.deepEqual(old.native, next.native);
    assert.deepEqual(next.native, next.packaged);
    assert(next.changedPixels <= old.changedPixels + 3);
    assert(next.aboveSix <= old.aboveSix);
    const group = sums[candidate.theme];
    group.before += old.changedPixels;
    group.after += next.changedPixels;
    group.beforeSix += old.aboveSix;
    group.afterSix += next.aboveSix;
    for (let coordinate = 0; coordinate < 4; coordinate++) {
      maxCoordinateDelta = Math.max(maxCoordinateDelta,
        Math.abs(candidate.native[panel].bounds[coordinate] - candidate.packaged[panel].bounds[coordinate]));
    }
  }
}
assert.deepEqual(sums, {
  light: {before: 151689, after: 79160, beforeSix: 88955, afterSix: 25974},
  dark: {before: 100582, after: 71185, beforeSix: 40788, afterSix: 18474},
});
assert.equal(maxCoordinateDelta, 0.015625);

const journey = read('candidate5-journeys-matrix.json')[0];
assert.deepEqual(journey.sizing.native.initial, [6, 1]);
for (const side of ['native', 'packaged']) {
  assert.deepEqual(journey.sizing[side].turnedVertical, [6, 2]);
  assert.deepEqual(journey.sizing[side].returnedHorizontal, [6, 1]);
  assert.equal(journey.condition[side].cancelled, true);
  assert.match(journey.condition[side].tree, /20/);
}
assert.equal(journey.sizing.native.saveEnabledAfterReversion, true);
assert.equal(journey.sizing.packaged.saveEnabledAfterReversion, false);

console.log(JSON.stringify({pairs: 48, sums, maxCoordinateDeltaCssPixels: maxCoordinateDelta,
  knownSaveStateDifference: true, checkedFiles: Object.keys(receipt.sha256).length}, null, 2));
