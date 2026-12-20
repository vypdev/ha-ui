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
assert.equal(hash('../ha-sections-packed-chrome-20261220/packages/candidate-vypdev-ha-ui-0.1.0.tgz'),
  'b5c758652a3b3f7c665c50dc3092d2b4daace2f6343d0c1fe48e0df377593ffa');

const paint = read('paint.json');
assert.equal(paint.length, 8);
const totals = {};
for (const theme of ['light', 'dark']) {
  const rows = paint.filter(row => row.theme === theme);
  assert.equal(rows.length, 4);
  totals[theme] = {baseline: 0, candidate: 0};
  for (const row of rows) {
    assert.deepEqual(row.native, row.viewport === '1280x840' ? [1024, 783] : row.viewport.split('x').map(Number));
    assert(row.candidate.changed < row.baseline.changed);
    assert(row.candidate.aboveSix < row.baseline.aboveSix);
    totals[theme].baseline += row.baseline.aboveSix;
    totals[theme].candidate += row.candidate.aboveSix;
    for (const side of ['native', 'baseline', 'candidate']) {
      assert(receipt.sha256[`samples/${row.viewport}-${theme}-${side}.png`]);
    }
  }
}
assert.deepEqual(totals, {light: {baseline: 36551, candidate: 13950}, dark: {baseline: 24689, candidate: 12657}});
const scroll = read('scroll-stable.json');
assert.equal(scroll.length, 6);
for (const stage of ['expanded', 'menu', 'brightness']) {
  assert.deepEqual(scroll.find(row => row.stage === `native-${stage}`).body,
    scroll.find(row => row.stage === `kit-${stage}`).body);
}
console.log(JSON.stringify({pairs: paint.length, totals, settledScrollStages: 3,
  checkedFiles: Object.keys(receipt.sha256).length}, null, 2));
