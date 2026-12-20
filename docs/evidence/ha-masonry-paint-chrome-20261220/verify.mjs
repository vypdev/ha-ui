import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

const root = import.meta.dirname;
const receipt = JSON.parse(await readFile(`${root}/receipt.json`, 'utf8'));
for (const [file, hash] of Object.entries(receipt.sha256)) {
  const actual = createHash('sha256').update(await readFile(`${root}/${file}`)).digest('hex');
  assert.equal(actual, hash, file);
}
const parse = async name => (await readFile(`${root}/${name}`, 'utf8')).trim().split('\n').map(JSON.parse);
const native = await parse('native-paint.ndjson');
const kit = await parse('kit-paint.ndjson');
assert.equal(native.length, 8);
assert.equal(kit.length, 8);
const sizes = ['390x723', '412x828', '412x514', '1280x840'];
for (const theme of ['light', 'dark']) for (const size of sizes) {
  const key = row => row.theme === theme && row.size === size;
  const original = native.find(key), candidate = kit.find(key);
  assert.ok(original && candidate, `${theme}/${size}`);
  assert.equal(original.cards.length, 5);
  assert.equal(candidate.cards.length, 5);
  let total = 0;
  for (let index = 0; index < 5; index++) {
    const a = original.cards[index], b = candidate.cards[index];
    assert.deepEqual(b.rect, a.rect, `${theme}/${size}/${index} geometry`);
    assert.deepEqual(b.pixels.size, a.rect.slice(2), `${theme}/${size}/${index} raster size`);
    assert.equal(b.pixels.aboveSix, index === 2 ? (size === '390x723' ? 448 : 524) : 136);
    total += b.pixels.aboveSix;
  }
  assert.equal(total, size === '390x723' ? 992 : 1068);
}
assert.equal(Object.keys(receipt.sha256).filter(path => path.endsWith('.png')).length, 80);
console.log('8 profiles, 40 exact Tile rectangles, 80 retained PNG hashes verified');
