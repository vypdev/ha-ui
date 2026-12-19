import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const directory = new URL('./', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, directory), 'utf8'));
const hash = name => createHash('sha256').update(readFileSync(new URL(name, directory))).digest('hex');
const original = read('native-light-geometry.json');
const before = read('candidate-geometry-before.json');
const after = read('candidate-geometry-after.json');
const features = read('feature-gaps.json');
const key = profile => `${profile.size}:${profile.panel}`;
const indexed = profiles => new Map(profiles.map(profile => [key(profile), profile]));
const baseline = indexed(before.profiles);
const candidate = indexed(after.profiles);
const seen = new Set();
let maxCoordinateDelta = 0;

assert.equal(original.profiles.length, 12);
assert.equal(before.profiles.length, 9);
assert.equal(after.profiles.length, 12);
for (const native of original.profiles) {
  const id = key(native);
  assert(!seen.has(id), `duplicate ${id}`);
  seen.add(id);
  const old = baseline.get(id);
  const next = candidate.get(id);
  assert(next, `missing ${id}`);
  for (const part of ['dialog', 'content', 'editor', 'preview']) {
    const expected = part === 'dialog' ? native.dialog : native.geometry[part];
    const actual = part === 'dialog' ? next.dialog : next.geometry[part];
    assert.equal(expected.length, 4);
    assert.equal(actual.length, 4);
    for (let index = 0; index < 4; index++) {
      const difference = Math.abs(expected[index] - actual[index]);
      maxCoordinateDelta = Math.max(maxCoordinateDelta, difference);
      assert(difference <= 0.5, `${id} ${part}[${index}]: ${difference}px`);
    }
  }
  if (native.size === '1280x840') {
    assert(old, `missing baseline ${id}`);
    assert.equal(native.geometry.editor[2], 510);
    assert.equal(native.geometry.preview[2], 498);
    assert.equal(old.data.geometry.editor[2], 498);
    assert.equal(old.data.geometry.preview[0] - old.data.geometry.editor[0] - old.data.geometry.editor[2], 12);
    assert.equal(next.geometry.editor[2], 510);
    assert.equal(next.geometry.preview[2], 498);
    assert.equal(next.geometry.preview[0] - next.geometry.editor[0] - next.geometry.editor[2], 0);
  } else {
    assert.equal(next.geometry.preview[1] - next.geometry.editor[1] - next.geometry.editor[3], 12);
  }
}
assert.equal(features.native.below.editorHeight - features.packed.below.editorHeight, 178.9921875);
assert.equal(features.native.below.previewHeight, features.packed.below.previewHeight);
assert.equal(features.native.inline.previewHeight, features.packed.inline.previewHeight);

const result = {
  pairs: seen.size,
  maxCoordinateDeltaCssPixels: maxCoordinateDelta,
  archiveSha256: after.archiveSha256,
  nativeGeometrySha256: hash('native-light-geometry.json'),
  correctedGeometrySha256: hash('candidate-geometry-after.json'),
  featureGapSha256: hash('feature-gaps.json'),
  featureEditorHeightGapCssPixels: features.native.below.editorHeight - features.packed.below.editorHeight,
};
console.log(JSON.stringify(result, null, 2));
