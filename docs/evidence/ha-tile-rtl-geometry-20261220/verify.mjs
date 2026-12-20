import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const receipt = JSON.parse(readFileSync(new URL('./receipt.json', import.meta.url), 'utf8'));
for (const [file, expected] of Object.entries(receipt.sha256)) {
  assert.equal(createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('hex'), expected);
}
const rows = readFileSync(new URL('./geometry.ndjson', import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(rows.length, 8);
for (const row of rows) {
  assert.equal(row.native.direction, 'rtl');
  assert.equal(row.kit.direction, 'rtl');
  assert.deepEqual(row.native.bounds.slice(0, 3), row.kit.bounds.slice(0, 3));
  assert.equal(row.native.bounds[3] - row.kit.bounds[3], row.viewport[0] === 1280 ? 8 : 0);
  assert.equal(row.native.editor[3] - row.kit.editor[3], 8);
  assert.equal(row.native.preview[0], row.kit.preview[0]);
  if (row.viewport[0] < 1000) assert.equal(row.native.preview[1] - row.kit.preview[1], 8);
}
const diagnostic = readFileSync(new URL('./spanish-diagnostic.ndjson', import.meta.url), 'utf8')
  .trim().split('\n').map(JSON.parse);
assert.equal(diagnostic.length, 2);
for (const row of diagnostic) {
  assert.equal(row.native.direction, 'ltr');
  assert.equal(row.kit.direction, 'rtl');
  assert.equal(row.native.editor[3], row.kit.editor[3]);
  assert.equal(row.native.bounds[3], row.kit.bounds[3]);
}
console.log('Eight RTL geometry records verified; language-matched paint remains open.');
