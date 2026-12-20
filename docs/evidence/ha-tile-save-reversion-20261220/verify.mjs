import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const receipt = JSON.parse(readFileSync(new URL('./receipt.json', import.meta.url), 'utf8'));
for (const [file, expected] of Object.entries(receipt.sha256)) {
  assert.equal(createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('hex'), expected);
}
const lines = readFileSync(new URL('./native-trace.ndjson', import.meta.url), 'utf8').trim().split('\n');
const rows = lines.map(line => JSON.parse(line));
assert.deepEqual(rows.map(row => [row.stage, row.saveEnabled]), [
  ['initial', false], ['vertical', true], ['returned-horizontal', true], ['reopened-after-cancel', false],
]);
assert.equal(Object.hasOwn(rows[0].value, 'vertical'), false);
assert.equal(Object.hasOwn(rows[0].value, 'features_position'), false);
assert.equal(rows[1].value.vertical, true);
assert.equal(rows[2].value.vertical, false);
assert.equal(rows[2].value.features_position, 'bottom');
console.log('Native Tile orientation Save sequence verified.');
