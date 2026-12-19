import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const root='work/current-registry-lab';
const out=join(root,'durable');
const sha256=data=>createHash('sha256').update(data).digest('hex');
const archive=await readFile('test-results/packages/vypdev-ha-ui-0.1.0.tgz');
const coreSha256=sha256(archive);
assert.equal(coreSha256,'8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268');
const names={
  bundled:{es:'matrix-es-final',en:'matrix-en-fixed',ar:'matrix-ar'},
  chromeGpu:{'390x723':'chrome-final-390x723','412x828':'chrome-final-412x828','412x514':'chrome-final-412x514'},
  chromeSoftware:{'390x723':'chrome-software-raster','412x828':'chrome-software-412x828','412x514':'chrome-software-412x514'},
};
const pixelRecords=record=>record.cases.flatMap(c=>[
  {profile:{engine:c.engine,browser:c.browser,width:c.width,theme:c.theme},page:'list',...c.list.pixels},
  {profile:{engine:c.engine,browser:c.browser,width:c.width,theme:c.theme},page:'detail',...c.detail.pixels},
  {profile:{engine:c.engine,browser:c.browser,width:c.width,theme:c.theme},page:'editor',...c.editor.pixels.whole},
]);
const summarize=record=>{
  const rows=pixelRecords(record);
  return {profiles:record.cases.length,pairs:rows.length,accepted:rows.filter(r=>r.accepted).length,exact:rows.filter(r=>r.exact).length,
    maximumChangedPixels:Math.max(...rows.map(r=>r.changedPixels)),maximumChannelDelta:Math.max(...rows.map(r=>r.peakChannelDelta)),
    matchingEditorBounds:record.cases.every(c=>c.editor.matchingBounds),matchingInitialNameFocus:record.cases.every(c=>c.editor.stockNameFocused===c.editor.kitNameFocused),
    pageErrors:record.cases.flatMap(c=>c.problems),
    byPage:Object.fromEntries(['list','detail','editor'].map(page=>{const set=rows.filter(r=>r.page===page);return [page,{pairs:set.length,accepted:set.filter(r=>r.accepted).length,exact:set.filter(r=>r.exact).length,maximumChangedPixels:Math.max(...set.map(r=>r.changedPixels)),maximumChannelDelta:Math.max(...set.map(r=>r.peakChannelDelta))}]})),
  };
};
async function load(name){
  const bytes=await readFile(join(root,name,'results.json'));
  const raw=JSON.parse(bytes);
  assert.equal(raw.core,'2026.12.2');
  return {rawSha256:sha256(bytes),summary:summarize(raw),result:raw};
}
const bundled={};
for(const [locale,name] of Object.entries(names.bundled))bundled[locale]=await load(name);
const chromeGpu={},chromeSoftware={};
for(const [size,name] of Object.entries(names.chromeGpu))chromeGpu[size]=await load(name);
for(const [size,name] of Object.entries(names.chromeSoftware))chromeSoftware[size]=await load(name);
const chromeGpuRepeat390=await load('chrome-es-current-logo-settled');
const allBundled=Object.values(bundled).flatMap(({result})=>pixelRecords(result));
assert.equal(allBundled.length,180);
assert.ok(allBundled.every(row=>row.accepted));
assert.equal(Object.values(chromeSoftware).reduce((n,r)=>n+r.summary.accepted,0),18);
const samples=[
  ['matrix-es-final','chromium-871-dark-list','bundled-es-871-dark-list'],
  ['chrome-final-390x723','chromium-390-light-detail','chrome-gpu-es-390-light-detail'],
  ['chrome-final-390x723','chromium-390-dark-detail','chrome-gpu-es-390-dark-detail'],
  ['chrome-software-raster','chromium-390-dark-detail','chrome-software-es-390-dark-detail'],
];
await mkdir(join(out,'samples'),{recursive:true});
const screenshots=[];
for(const [dir,stem,name] of samples)for(const side of ['native','installed']){
  const source=join(root,dir,`${stem}-${side}.png`);
  const target=join(out,'samples',`${name}-${side}.png`);
  const bytes=await readFile(source);
  await copyFile(source,target);
  screenshots.push({path:`samples/${name}-${side}.png`,sha256:sha256(bytes),bytes:bytes.length});
}
const officialLogos=JSON.parse(await readFile(join(root,'official-logo-hashes.json')));
const buildIdentity=JSON.parse(await readFile(join(root,'registry-current-matched-identity.json')));
const receipt={
  schemaVersion:1,
  candidate:{package:'@vypdev/ha-ui',version:'0.1.0 candidate',coreSourceRevision:'77d9ca5033411c00093cb3d4dad1160dfb3ccc72',exampleSourceRevision:buildIdentity.base,coreArchiveSha256:coreSha256,fixtureHashes:buildIdentity.artifacts},
  reference:{homeAssistantCore:'2026.12.2',homeAssistantFrontend:'20261125.5',source:'Official PyPI packages in a disposable loopback installation with the Demo integration',officialLogos},
  fixture:{device:'AC',search:'AC',matchedRows:12,sidebarSettingsCount:6,navigationLocales:['es','en','ar'],logo:'Official Demo image bytes from the isolated instance; original light and dark screenshots are unmodified',standalone:true},
  method:{comparison:'Uncropped viewport PNG pairs; decoded RGBA pixels; no masks, resampling, blur or alpha substitution',tolerance:{peakChannelDelta:6,meanChannelDelta:0.01,changedFraction:0.01,alphaChanges:0},bundled:{engines:['chromium','firefox','webkit'],widths:[390,412,871,1280],height:840,deviceScaleFactor:1,themes:['light','dark'],locales:['es','en','ar'],settling:'document.fonts.ready, image decode, repeated equal list and editor frames, three animation frames for detail, reduced motion'},installedChrome:{browser:'Google Chrome',viewports:[[390,723],[412,828],[412,514]],deviceScaleFactor:1,themes:['light','dark'],locale:'es',settling:'document.fonts.ready, image decode, repeated equal detail and editor frames, reduced motion; the native list did not reach two equal frames within twelve samples, so list is captured after three animation frames',softwareControl:'Chrome launched with --disable-gpu; original and installed pages use the same flag'}},
  summary:{bundled:{profiles:Object.values(bundled).reduce((n,r)=>n+r.summary.profiles,0),pairs:allBundled.length,accepted:allBundled.filter(r=>r.accepted).length,exact:allBundled.filter(r=>r.exact).length,maximumChangedPixels:Math.max(...allBundled.map(r=>r.changedPixels)),maximumChannelDelta:Math.max(...allBundled.map(r=>r.peakChannelDelta)),allEditorBoundsAndFocusMatch:Object.values(bundled).every(r=>r.summary.matchingEditorBounds&&r.summary.matchingInitialNameFocus)},chromeGpu:{profiles:Object.values(chromeGpu).reduce((n,r)=>n+r.summary.profiles,0),pairs:Object.values(chromeGpu).reduce((n,r)=>n+r.summary.pairs,0),accepted:Object.values(chromeGpu).reduce((n,r)=>n+r.summary.accepted,0),repeat390Accepted:chromeGpuRepeat390.summary.accepted},chromeSoftware:{profiles:Object.values(chromeSoftware).reduce((n,r)=>n+r.summary.profiles,0),pairs:Object.values(chromeSoftware).reduce((n,r)=>n+r.summary.pairs,0),accepted:Object.values(chromeSoftware).reduce((n,r)=>n+r.summary.accepted,0)}},
  observations:['All 180 bundled-browser whole-viewport pairs meet the repository quantization rule; only some are pixel-exact.','Chrome GPU residual above threshold is concentrated in the 30x30 Demo brand artwork region at the upper right of the device detail, which also remains visible behind the editor. The original and fixture use the same decoded PNG pixels and matching image bounds.','The installed Chrome GPU result varied between runs at 390x723 with unchanged source and fixture: 2/6 and 4/6 accepted page pairs. Disabling GPU gave 18/18 accepted across the three viewports.','Changing object-fit, parent flex, transform, will-change and isolation in the scratch fixture did not provide a stable improvement. No production CSS change is supported by this experiment.'],
  limits:['The isolated Demo data is synthetic; this is not a pixel comparison of a user installation.','Standalone paired pages only; same-document, iframe and authenticated Supervisor Ingress have separate behavioral evidence.','Chrome mobile uses equivalent viewports, not physical mobile or Companion hardware.','The deferred Chromium/Linux Chip focus pixel is outside this comparison.','VoiceOver is outside the requested scope.'],
  screenshots,
  runs:{bundled,chromeGpu,chromeSoftware,chromeGpuRepeat390},
};
await writeFile(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({summary:receipt.summary,screenshots:screenshots.length,bytes:(await readFile(join(out,'receipt.json'))).length}));
