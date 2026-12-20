import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const receipt = JSON.parse(readFileSync(new URL('./receipt.json', import.meta.url), 'utf8'));
for (const [file, expected] of Object.entries(receipt.sha256)) {
  assert.equal(createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('hex'), expected);
}
const rows = readFileSync(new URL('./native-geometry.ndjson', import.meta.url), 'utf8')
  .trim().split('\n').map(JSON.parse);
assert.deepEqual(rows.map(row => row.size), ['390x723', '412x828', '412x514', '1280x840']);
for (const row of rows) {
  assert.equal(row.tiles.length, 5);
  if (row.size === '1280x840') assert.deepEqual([...new Set(row.tiles.map(tile => tile[0]))], [272, 772]);
  else assert.deepEqual([...new Set(row.tiles.map(tile => tile[0]))], [8]);
}
console.log('Four native Masonry geometry records verified; packaged comparison remains open.');
