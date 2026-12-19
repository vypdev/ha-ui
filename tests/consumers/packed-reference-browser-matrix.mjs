import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium, firefox, webkit} from 'playwright';
import {exerciseReferencePages} from './reference-pages.ts';
import {isolatedMacFirefoxHome} from './browser-environment.ts';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const results = join(repo, 'test-results');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const archiveName = (await readdir(join(results, 'packages'))).find(name => /^vypdev-ha-ui-[0-9].*\.tgz$/u.test(name));
assert.ok(archiveName, 'packed Core archive is required');
const archive = join(results, 'packages', archiveName);
const primaryBytes = await readFile(join(results, 'packed-reference-pages.json'));
const primary = JSON.parse(primaryBytes.toString());
const coreArchiveSha256 = digest(await readFile(archive));
assert.equal(primary.candidate.coreArchiveSha256, coreArchiveSha256);
assert.match(primary.candidate.sourceRevision, /^[0-9a-f]{40}$/u);
const sourceRevision = primary.candidate.sourceRevision;
const contract = JSON.parse(await readFile(join(results, 'packed-contract.json'), 'utf8'));
assert.equal(contract.sha256, coreArchiveSha256);

function checkReceipt(receipt, name, channel) {
  assert.equal(receipt.production, true);
  assert.equal(receipt.candidate.sourceRevision, sourceRevision);
  assert.equal(receipt.candidate.coreArchiveSha256, coreArchiveSha256);
  assert.equal(receipt.mobileContextMatrix.engine, name);
  assert.equal(receipt.mobileContextMatrix.channel, channel);
  const cases = receipt.mobileContextMatrix.cases;
  assert.equal(cases.length, 9);
  const expected = new Set([[390, 723], [412, 828], [412, 514]]
    .flatMap(viewport => ['standalone', 'embedded', 'ingress'].map(context => `${viewport.join('x')}:${context}`)));
  for (const item of cases) {
    const key = `${item.viewport.join('x')}:${item.context}`;
    assert.ok(expected.delete(key), `unexpected or repeated ${name} case: ${key}`);
    assert.deepEqual(item.pages, ['list', 'detail', 'editor']);
    assert.equal(item.draftAndFocusPreserved, true);
    assert.equal(item.historyDraftAndFocusPreserved, true);
    assert.equal(item.horizontalOverflow, false);
  }
  assert.equal(expected.size, 0);
}

const primaryChannel = primary.mobileContextMatrix.channel;
assert.ok(primaryChannel === 'bundled' || primaryChannel === 'chrome');
checkReceipt(primary, 'chromium', primaryChannel);
const browserRuns = [{name: primaryChannel === 'chrome' ? 'installed-chrome' : 'bundled-chromium',
  engine: 'chromium', channel: primaryChannel, version: contract.packedBrowser.version,
  rawReceiptSha256: digest(primaryBytes), receipt: primary}];
const requested = (process.env.HA_UI_REFERENCE_EXTRA_ENGINES ?? 'firefox,webkit').split(',').map(name => name.trim()).filter(Boolean);
assert.equal(new Set(requested).size, requested.length, 'duplicate requested engine');
assert.ok(requested.every(name => ['chromium', 'firefox', 'webkit'].includes(name)), 'unsupported requested engine');
if (primaryChannel === 'bundled') assert.ok(!requested.includes('chromium'), 'primary Chromium is already covered');

await mkdir(join(repo, 'work'), {recursive: true});
const scratch = await mkdtemp(join(repo, 'work/packed-reference-matrix-'));
try {
  const packageModules = join(scratch, 'package/node_modules');
  const core = join(packageModules, '@vypdev/ha-ui');
  await mkdir(core, {recursive: true});
  execFileSync('tar', ['-xf', archive, '-C', core, '--strip-components', '1']);
  const manifest = JSON.parse(await readFile(join(core, 'package.json'), 'utf8'));
  assert.equal(manifest.name, '@vypdev/ha-ui');
  for (const [name, version] of Object.entries(manifest.dependencies)) {
    const installed = resolve(repo, 'node_modules', name);
    assert.equal(JSON.parse(await readFile(join(installed, 'package.json'), 'utf8')).version, version);
    await symlink(installed, join(packageModules, name));
  }
  for (const name of requested) {
    const engine = {chromium, firefox, webkit}[name];
    const root = join(scratch, name);
    const consumer = join(root, 'consumer');
    await mkdir(join(root, 'examples/consumers'), {recursive: true});
    await mkdir(join(root, 'test-results'), {recursive: true});
    await mkdir(join(consumer, 'node_modules/@vypdev'), {recursive: true});
    await cp(join(repo, 'examples/consumers/native-ui-kit'), join(root, 'examples/consumers/native-ui-kit'), {recursive: true});
    await symlink(core, join(consumer, 'node_modules/@vypdev/ha-ui'));
    await symlink(resolve(repo, 'node_modules/fuse.js'), join(consumer, 'node_modules/fuse.js'));
    const parentServer = createServer(async (req, res) => {
      if (req.url !== '/reference-pages-host.html') { res.writeHead(404).end(); return; }
      res.writeHead(200, {'Content-Type': 'text/html;charset=utf-8'}).end(await readFile(join(consumer, 'reference-pages-host.html')));
    });
    await new Promise(done => parentServer.listen(0, '127.0.0.1', done));
    const address = parentServer.address();
    assert.ok(address && typeof address === 'object');
    const isolated = name === 'firefox' && process.platform === 'darwin' ? await isolatedMacFirefoxHome() : null;
    let browser;
    try {
      browser = await engine.launch(isolated?.options ?? {});
      await exerciseReferencePages(root, consumer, browser, `http://127.0.0.1:${address.port}`, {sourceRevision, coreArchiveSha256});
      const rawBytes = await readFile(join(root, 'test-results/packed-reference-pages.json'));
      const receipt = JSON.parse(rawBytes.toString());
      checkReceipt(receipt, name, 'bundled');
      browserRuns.push({name: `bundled-${name}`, engine: name, channel: 'bundled', version: browser.version(),
        rawReceiptSha256: digest(rawBytes), receipt});
      console.log(`${name}: 9 reference-page cases passed`);
    } finally {
      await browser?.close();
      await isolated?.dispose();
      await new Promise(done => parentServer.close(done));
    }
  }
  const record = {schemaVersion: 1, sourceRevision, coreArchiveSha256, coreArchiveName: archiveName,
    platform: process.platform, architecture: process.arch, browserRuns,
    totalMobileContextCases: browserRuns.length * 9,
    limits: ['Synthetic iframe is not authenticated Supervisor Ingress.',
      'These journeys validate behavior and layout, not whole-page pixel equality.',
      'Chrome viewport sizes do not establish physical mobile or Companion acceptance.']};
  await writeFile(join(results, 'packed-reference-browser-matrix.json'), JSON.stringify(record, null, 2) + '\n');
  console.log(`Reference-page matrix passed: ${record.totalMobileContextCases} cases across ${browserRuns.length} browsers`);
} finally {
  if (process.env.HA_UI_KEEP_REFERENCE_SCRATCH !== '1') await rm(scratch, {recursive: true});
  else console.log(`Reference-page scratch retained: ${scratch}`);
}
