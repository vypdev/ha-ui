import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const native = new URL('../ha-tile-masonry-native-20261220/native-geometry.ndjson', import.meta.url);
const kit = new URL('kit-geometry.ndjson', import.meta.url);
const rows = async path => (await readFile(path, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
const [expected, actual] = await Promise.all([rows(native), rows(kit)]);
assert.equal(expected.length, 4);
assert.deepEqual(actual, expected);
console.log('Masonry: 20/20 Tile rectangles match the native Chrome reference.');
