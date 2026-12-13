import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {gzipSync,gunzipSync} from 'node:zlib';
import {beforeEach,expect,test,vi} from 'vitest';
import {parse} from 'yaml';
import {inspectToolchain} from '../tooling/compatibility.mjs';
import {observeNpmVersion,publishNpmPrerelease} from '../tooling/npm-prerelease.mjs';
import {observeNpmDistTag,publishNpmStable} from '../tooling/npm-stable.mjs';
import {captureCandidate,verifyCandidate,assertShippedManifest,resumePublication,packageCoordinates,sha256,canonicalPackageArchive} from '../tooling/packaging.mjs';

test('the gzip OS marker cannot change a candidate’s bytes across pack hosts',()=>{
 const payload=Buffer.from('same deterministic tar payload'),mac=gzipSync(payload),linux=Buffer.from(mac);
 mac[9]=19;linux[9]=3;
 const canonical=canonicalPackageArchive(mac);
 expect(canonical).toEqual(canonicalPackageArchive(linux));
 expect(canonical[9]).toBe(255);
 expect(canonical.subarray(10)).toEqual(mac.subarray(10));
 expect(gunzipSync(canonical)).toEqual(payload);
 expect(canonicalPackageArchive(canonical)).toEqual(canonical);
 expect([mac[9],linux[9]]).toEqual([19,3]);
});
test('fails closed for truncated, stamped or decorated package headers',()=>{
 const bytes=gzipSync('package payload');
 expect(()=>canonicalPackageArchive(bytes.subarray(0,10))).toThrow('invalid_package_gzip_header');
 for(const [offset,value] of [[0,0],[1,0],[2,7],[3,2],[4,1],[7,1]]){
  const modified=Buffer.from(bytes);modified[offset]=value;
  expect(()=>canonicalPackageArchive(modified)).toThrow('invalid_package_gzip_header');
 }
});

const rootLock=readFileSync('pnpm-lock.yaml');
const sourceRevision='a'.repeat(40),lockSha256=sha256(rootLock);
const pins={node:'24.20.0',pnpm:'10.34.0',typescript:'6.0.3',angularCompiler:'22.2.4'};
function toolchain(){
 return{node:pins.node,pnpm:pins.pnpm,manifest:JSON.parse(readFileSync('package.json','utf8')),lock:parse(rootLock.toString())};
}

test('accepts the real reviewed compatible toolchain and every locked transitive reference',()=>{
 expect(inspectToolchain(toolchain())).toEqual(pins);
});
test('UIFD-C01 rejects TypeScript 7 before package acceptance without changing the reviewed lock',()=>{
 const input=toolchain(),frozen=structuredClone(input.lock);
 input.manifest.devDependencies.typescript='7.0.2';
 expect(()=>inspectToolchain(input)).toThrow('incompatible_typescript');
 expect(input.lock).toEqual(frozen);
 expect(readFileSync('pnpm-lock.yaml')).toEqual(rootLock);
});
test.each([
 ['node','unsupported_node',x=>{x.node='26.0.0';}],
 ['pnpm','unsupported_pnpm',x=>{x.pnpm='11.0.0';}],
 ['package manager','unsupported_pnpm',x=>{x.manifest.packageManager='pnpm@11.0.0';}],
 ['Angular compiler','incompatible_angular_compiler',x=>{x.manifest.devDependencies['@angular/compiler-cli']='23.0.0';}],
 ['missing lock','invalid_lock',x=>{x.lock=null;}],
 ['unknown format','invalid_lock',x=>{x.lock.lockfileVersion='8.0';}],
 ['missing package table','invalid_lock',x=>{delete x.lock.packages;}],
 ['missing snapshots','invalid_lock',x=>{delete x.lock.snapshots;}],
 ['missing root','invalid_lock',x=>{delete x.lock.importers['.'];}],
 ['peer policy mismatch','incompatible_angular_compiler',x=>{x.lock.packages['@angular/compiler-cli@22.2.4'].peerDependencies.typescript='^7.0.0';}],
 ['missing direct dependency','inconsistent_lock',x=>{delete x.lock.importers['.'].devDependencies.typescript;}],
 ['changed exact pin','inconsistent_lock',x=>{x.lock.importers['.'].devDependencies.typescript.specifier='^6.0.0';}],
 ['broken direct reference','inconsistent_lock',x=>{x.lock.importers['.'].devDependencies.typescript.version='6.0.4';}],
 ['unlocked workspace archive','inconsistent_lock',x=>{x.lock.importers['.'].devDependencies['@vypdev/ha-ui'].version='file:/private/candidate';}],
 ['unreviewed direct addition','inconsistent_lock',x=>{x.lock.importers['.'].devDependencies.unreviewed={specifier:'1.0.0',version:'1.0.0'};}],
 ['missing resolution','inconsistent_lock',x=>{delete x.lock.packages['lit@3.3.3'].resolution;}],
 ['missing integrity','inconsistent_lock',x=>{delete x.lock.packages['lit@3.3.3'].resolution.integrity;}],
 ['missing transitive package','inconsistent_lock',x=>{delete x.lock.packages['lit-html@3.3.3'];}],
 ['missing transitive snapshot','inconsistent_lock',x=>{delete x.lock.snapshots['lit-html@3.3.3'];}],
 ['invalid transitive target','inconsistent_lock',x=>{x.lock.snapshots['lit@3.3.3'].dependencies['lit-html']='3.3.4';}],
 ['invalid optional target','inconsistent_lock',x=>{x.lock.snapshots['lit@3.3.3'].optionalDependencies={unlocked:'1.0.0'};}],
])('UIFD-C02 rejects %s instead of resolving an implicit version',(_label,reason,change)=>{
 const input=toolchain();change(input);
 expect(()=>inspectToolchain(input)).toThrow(reason);
});

const version='0.1.0';
let archives,record,registry,ports;
beforeEach(()=>{
 archives=new Map(packageCoordinates.map(name=>[name,Buffer.from(name+' reviewed archive')]));
 record=captureCandidate({sourceRevision,lockSha256,artifacts:packageCoordinates.map(coordinate=>({coordinate,version,bytes:archives.get(coordinate)}))});
 registry=new Map();
 ports={
  readArchive:vi.fn(coordinate=>archives.get(coordinate)),
  authorize:vi.fn(async()=>true),
  observe:vi.fn(async coordinate=>registry.get(coordinate)??null),
  publish:vi.fn(async({coordinate,version},bytes)=>{registry.set(coordinate,{version,sha256:sha256(bytes)});}),
  append:vi.fn(async()=>{}),
 };
});
const review=()=>({sourceRevision,lockSha256,gateway:record.id,domus:record.id});
test('capture freezes a complete ordered cohort, including revision, lock and package identity',()=>{
 expect(Object.isFrozen(record.artifacts)).toBe(true);expect(Object.isFrozen(record.artifacts[0])).toBe(true);
 expect(record.artifacts.map(entry=>entry.coordinate)).toEqual(packageCoordinates);
 expect(record.sourceRevision).toBe(sourceRevision);expect(record.lockSha256).toBe(lockSha256);
 expect(verifyCandidate(record,review(),ports.readArchive)).toEqual(archives);
});
test.each([
 ['source','invalid_candidate',x=>{x.sourceRevision='wrong';}],
 ['lock','invalid_candidate',x=>{x.lockSha256='wrong';}],
 ['missing member','invalid_candidate',x=>{x.artifacts.pop();}],
 ['duplicate member','invalid_candidate',x=>{x.artifacts[1]={...x.artifacts[0]};}],
 ['invalid version','invalid_candidate',x=>{x.artifacts[0].version='latest';}],
 ['conflicting version','invalid_candidate',x=>{x.artifacts[4].version='0.2.0';}],
 ['invalid bytes','invalid_candidate',x=>{x.artifacts[0].bytes='not archive bytes';}],
])('rejects %s when capturing a candidate',(_label,reason,change)=>{
 const input={sourceRevision,lockSha256,artifacts:record.artifacts.map(entry=>({...entry,bytes:archives.get(entry.coordinate)}))};
 change(input);expect(()=>captureCandidate(input)).toThrow(reason);
});
test('UIFD-C03 rejects modified bytes and mismatched source, lock or record before promotion',()=>{
 archives.set(packageCoordinates[0],Buffer.from('different'));
 expect(()=>verifyCandidate(record,review(),ports.readArchive)).toThrow('candidate_bytes_changed');
 expect(record.artifacts[0].sha256).toBe(sha256(Buffer.from(packageCoordinates[0]+' reviewed archive')));
 archives.set(packageCoordinates[0],Buffer.alloc(record.artifacts[0].size));
 expect(()=>verifyCandidate(record,review(),ports.readArchive)).toThrow('candidate_bytes_changed');
 expect(()=>verifyCandidate(record,{...review(),sourceRevision:'b'.repeat(40)},ports.readArchive)).toThrow('candidate_identity_changed');
 expect(()=>verifyCandidate(record,{...review(),lockSha256:'c'.repeat(64)},ports.readArchive)).toThrow('candidate_identity_changed');
 expect(()=>verifyCandidate({...record,id:'d'.repeat(64)},review(),ports.readArchive)).toThrow('invalid_candidate');
 expect(()=>verifyCandidate({...record,artifacts:record.artifacts.slice(0,4)},review(),ports.readArchive)).toThrow('invalid_candidate');
 expect(()=>verifyCandidate({...record,artifacts:[{...record.artifacts[0],sha256:'no'},...record.artifacts.slice(1)]},review(),ports.readArchive)).toThrow('invalid_candidate');
 expect(()=>verifyCandidate(record,review(),()=>null)).toThrow('candidate_bytes_changed');
});
test('UIFD-C04 ships exact versions, rejecting local candidate paths in any dependency or override',()=>{
 expect(assertShippedManifest({dependencies:{[packageCoordinates[0]]:version},devDependencies:{other:'workspace:*'},pnpm:{}},record)).toBe(true);
 for(const field of ['dependencies','devDependencies','optionalDependencies','peerDependencies','overrides','resolutions'])
  expect(()=>assertShippedManifest({[field]:{[packageCoordinates[0]]:'file:/private/candidate.tgz'}},record)).toThrow('unshippable_manifest');
 expect(()=>assertShippedManifest({pnpm:{overrides:{['parent@1>'+packageCoordinates[0]]:'link:../private'}}},record)).toThrow('unshippable_manifest');
 expect(()=>assertShippedManifest({overrides:{parent:{[packageCoordinates[1]]:'workspace:*'}}},record)).toThrow('unshippable_manifest');
 expect(()=>assertShippedManifest({dependencies:{[packageCoordinates[0]]:'^0.1.0-next.1'}},record)).toThrow('unshippable_manifest');
 expect(()=>assertShippedManifest({dependencies:{}},record)).toThrow('unshippable_manifest');
 expect(()=>assertShippedManifest({dependencies:null},record)).toThrow('unshippable_manifest');
 expect(()=>assertShippedManifest(null,record)).toThrow('unshippable_manifest');
});
test('publishes the reviewed prerelease without requiring installed app acceptance',async()=>{
 const preview=captureCandidate({sourceRevision,lockSha256,artifacts:packageCoordinates.map(coordinate=>({
  coordinate,version:'0.1.0-next.1',bytes:archives.get(coordinate),
 }))});
 await expect(resumePublication(preview,review(),ports)).resolves.toMatchObject({state:'blocked',reason:'release_channel_mismatch'});
 await expect(resumePublication(record,{...review(),channel:'next'},ports)).resolves.toMatchObject({state:'blocked',reason:'release_channel_mismatch'});
 expect(ports.authorize).not.toHaveBeenCalled();
 await expect(resumePublication(preview,{...review(),channel:'next',gateway:null,domus:null},ports)).resolves.toMatchObject({
  state:'published',published:preview.artifacts,
 });
 expect(ports.publish.mock.calls.map(([artifact])=>artifact.coordinate)).toEqual(packageCoordinates);
});
test('release retains verified archives when either application has not accepted them or rights are absent',async()=>{
 await expect(resumePublication(record,{...review(),gateway:null},ports)).resolves.toMatchObject({state:'blocked',reason:'consumer_evidence_missing',published:[]});
 await expect(resumePublication(record,{...review(),domus:null},ports)).resolves.toMatchObject({state:'blocked',reason:'consumer_evidence_missing'});
 expect(ports.authorize).not.toHaveBeenCalled();
 ports.authorize.mockResolvedValue(false);
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'blocked',reason:'publisher_rights_unverified'});
 ports.authorize.mockRejectedValueOnce(Error('publisher rights unavailable'));
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'blocked',reason:'publisher_rights_unverified'});
 expect(ports.publish).not.toHaveBeenCalled();
});
test('UIFD-C05 observes and persists partial exact outcomes, then resumes missing members only',async()=>{
 ports.publish.mockRejectedValueOnce(new Error('temporary error'));
 const first=await resumePublication(record,review(),ports);
 expect(first).toMatchObject({state:'partial',reason:'publish_unconfirmed',published:[]});
 ports.publish.mockImplementation(async({coordinate,version},bytes)=>{
  if(coordinate===packageCoordinates[2])throw Error('temporary error');
  registry.set(coordinate,{version,sha256:sha256(bytes)});
 });
 const second=await resumePublication(record,review(),ports);
 expect(second).toMatchObject({state:'partial',reason:'publish_unconfirmed',published:record.artifacts.slice(0,2)});
 expect(ports.append.mock.calls.map(([entry])=>entry)).toEqual(record.artifacts.slice(0,2));
 const published=ports.publish.mock.calls.length;
 ports.publish.mockImplementation(async({coordinate,version},bytes)=>{registry.set(coordinate,{version,sha256:sha256(bytes)});});
 const complete=await resumePublication(record,review(),ports);
 expect(complete).toMatchObject({state:'published',published:record.artifacts});
 expect(ports.publish.mock.calls.slice(published).map(([entry])=>entry.coordinate)).toEqual(packageCoordinates.slice(2));
});
test('UIFD-C06 conflicting registry digest or version blocks without an overwrite',async()=>{
 registry.set(packageCoordinates[0],{version,sha256:'0'.repeat(64)});
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'blocked',reason:'registry_identity_conflict',published:[]});
 registry.set(packageCoordinates[0],{version:'0.2.0',sha256:record.artifacts[0].sha256});
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'blocked',reason:'registry_identity_conflict'});
 expect(ports.publish).not.toHaveBeenCalled();expect(ports.append).not.toHaveBeenCalled();
});
test('uncertain publish is inspected before retry; registry and journal failures preserve earlier observations',async()=>{
 ports.observe.mockRejectedValueOnce(Error('private details'));
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'blocked',reason:'registry_unavailable'});
 ports.publish.mockResolvedValueOnce(undefined);
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'partial',reason:'publish_unconfirmed'});
 ports.append.mockRejectedValueOnce(Error('private details'));
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'partial',reason:'observation_not_recorded',published:[]});
 expect(registry.size).toBe(1);
 const published=ports.publish.mock.calls.length;
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'published',published:record.artifacts});
 expect(ports.publish.mock.calls.slice(published).map(([entry])=>entry.coordinate)).toEqual(packageCoordinates.slice(1));
});
test('an unavailable read after a publish cannot cause an overwrite on the next attempt',async()=>{
 ports.observe.mockResolvedValueOnce(null).mockRejectedValueOnce(Error('registry response lost'));
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'partial',reason:'publish_unconfirmed',published:[]});
 expect(registry.get(packageCoordinates[0])).toEqual({version,sha256:record.artifacts[0].sha256});
 const published=ports.publish.mock.calls.length;
 await expect(resumePublication(record,review(),ports)).resolves.toMatchObject({state:'published',published:record.artifacts});
 expect(ports.publish.mock.calls.slice(published).map(([entry])=>entry.coordinate)).toEqual(packageCoordinates.slice(1));
});

const npmName=packageCoordinates[0];
const npmVersion='0.1.0-next.1';
const npmTarball='https://registry.npmjs.org/@vypdev/ha-ui/-/ha-ui-0.1.0-next.1.tgz';
const npmMetadata=()=>Response.json({name:npmName,version:npmVersion,dist:{tarball:npmTarball}});

test('npm observation downloads only the exact version from the public registry and hashes the bytes',async()=>{
 const bytes=Buffer.from('immutable package');
 const request=vi.fn().mockResolvedValueOnce(npmMetadata()).mockResolvedValueOnce(new Response(bytes));
 vi.stubGlobal('fetch',request);
 try{
  await expect(observeNpmVersion(npmName,npmVersion)).resolves.toEqual({version:npmVersion,sha256:sha256(bytes)});
  expect(request.mock.calls.map(([url])=>String(url))).toEqual([
   'https://registry.npmjs.org/%40vypdev%2Fha-ui/0.1.0-next.1',npmTarball,
  ]);
  expect(request.mock.calls.every(([,options])=>options.redirect==='error')).toBe(true);
 }finally{vi.unstubAllGlobals();}
});

test('only an npm metadata 404 permits an initial publish',async()=>{
 const request=vi.fn().mockResolvedValueOnce(new Response(null,{status:404}))
  .mockResolvedValueOnce(new Response(null,{status:503}));
 await expect(observeNpmVersion(npmName,npmVersion,request)).resolves.toBeNull();
 await expect(observeNpmVersion(npmName,npmVersion,request)).rejects.toThrow('npm_metadata_unavailable');
});

test.each([
 ['different package','npm_version_identity_mismatch',metadata=>{metadata.name='@other/ha-ui';}],
 ['different version','npm_version_identity_mismatch',metadata=>{metadata.version='0.1.0-next.3';}],
 ['foreign host','npm_tarball_origin_mismatch',metadata=>{metadata.dist.tarball='https://example.com/package.tgz';}],
 ['username','npm_tarball_origin_mismatch',metadata=>{metadata.dist.tarball=npmTarball.replace('https://','https://name@');}],
 ['password','npm_tarball_origin_mismatch',metadata=>{metadata.dist.tarball=npmTarball.replace('https://','https://:secret@');}],
])('refuses to follow metadata with a %s',async(_scenario,message,change)=>{
 const metadata=await npmMetadata().json();
 change(metadata);
 const request=vi.fn().mockResolvedValue(Response.json(metadata));
 await expect(observeNpmVersion(npmName,npmVersion,request)).rejects.toThrow(message);
 expect(request).toHaveBeenCalledTimes(1);
});

test('a missing tarball for a published version is a registry error',async()=>{
 const request=vi.fn().mockResolvedValueOnce(npmMetadata()).mockResolvedValueOnce(new Response(null,{status:404}));
 await expect(observeNpmVersion(npmName,npmVersion,request)).rejects.toThrow('npm_tarball_unavailable');
});

test('npm prerelease rejects stale tags and an absent workflow identity before writing',async()=>{
 const preview=captureCandidate({sourceRevision,lockSha256,artifacts:packageCoordinates.map(coordinate=>({
  coordinate,version:npmVersion,bytes:archives.get(coordinate),
 }))});
 const input={record:preview,sourceRevision,lockSha256,tag:'v'+npmVersion,oidc:true,archives,...ports};
 await expect(publishNpmPrerelease({...input,tag:'v0.1.0'})).rejects.toThrow('npm_release_tag_mismatch');
 await expect(publishNpmPrerelease({...input,tag:'v0.1.0-next.3'})).rejects.toThrow('npm_release_tag_mismatch');
 await expect(publishNpmPrerelease({...input,record:{...preview,artifacts:[]}})).rejects.toThrow('npm_release_tag_mismatch');
 for(const invalid of ['00.1.0-next.1','0.01.0-next.1','0.1.00-next.1','0.1.0-next.01']){
  const invalidPreview=captureCandidate({sourceRevision,lockSha256,artifacts:packageCoordinates.map(coordinate=>({
   coordinate,version:invalid,bytes:archives.get(coordinate),
  }))});
  await expect(publishNpmPrerelease({...input,record:invalidPreview,tag:'v'+invalid})).rejects.toThrow('npm_release_tag_mismatch');
 }
 await expect(publishNpmPrerelease({...input,oidc:false})).resolves.toMatchObject({
  state:'blocked',reason:'publisher_rights_unverified',
 });
 expect(ports.publish).not.toHaveBeenCalled();
 await expect(publishNpmPrerelease(input)).resolves.toMatchObject({state:'published',published:preview.artifacts});
});

test('inventory2-C01 rechecks stable evidence and OIDC before any cohort publication',async()=>{
 const input={record,sourceRevision,lockSha256,tag:'v0.1.0',archives,...ports};
 await expect(publishNpmStable({...input,gateway:null,domus:record.id,oidc:true})).resolves.toMatchObject({state:'blocked',reason:'consumer_evidence_missing',published:[]});
 await expect(publishNpmStable({...input,gateway:record.id,domus:'stale',oidc:true})).resolves.toMatchObject({state:'blocked',reason:'consumer_evidence_missing',published:[]});
 expect(ports.authorize).not.toHaveBeenCalled();
 expect(ports.publish).not.toHaveBeenCalled();
 await expect(publishNpmStable({...input,gateway:record.id,domus:record.id,oidc:false})).resolves.toMatchObject({state:'blocked',reason:'publisher_rights_unverified',published:[]});
 expect(ports.publish).not.toHaveBeenCalled();
 await expect(publishNpmStable({...input,gateway:record.id,domus:record.id,oidc:true})).resolves.toMatchObject({state:'published',published:record.artifacts});
 expect(ports.publish.mock.calls.map(([entry])=>entry.coordinate)).toEqual(packageCoordinates);
});

test('stable publication rejects non-stable or mismatched tags before any write',async()=>{
 const input={record,sourceRevision,lockSha256,gateway:record.id,domus:record.id,oidc:true,archives,...ports};
 for(const tag of ['v0.1.0-next.7','v0.1.1','v00.1.0','v0.01.0','v0.1.00','v0.1.0-beta.1'])
  await expect(publishNpmStable({...input,tag})).rejects.toThrow('npm_release_tag_mismatch');
 expect(ports.authorize).not.toHaveBeenCalled();
 expect(ports.publish).not.toHaveBeenCalled();
});

test('stable publication never reports a complete cohort after a registry conflict or denied npm write',async()=>{
 const input={record,sourceRevision,lockSha256,tag:'v0.1.0',gateway:record.id,domus:record.id,oidc:true,archives,...ports};
 registry.set(packageCoordinates[0],{version,sha256:'f'.repeat(64)});
 await expect(publishNpmStable(input)).resolves.toMatchObject({state:'blocked',reason:'registry_identity_conflict',published:[]});
 expect(ports.publish).not.toHaveBeenCalled();
 registry.clear();
 ports.publish.mockRejectedValueOnce(new Error('npm Trusted Publisher denied the write'));
 await expect(publishNpmStable(input)).resolves.toMatchObject({state:'partial',reason:'publish_unconfirmed',published:[]});
 expect(registry.size).toBe(0);
});

test('stable completion observes the public latest tag for the exact package',async()=>{
 const metadata={name:packageCoordinates[0],'dist-tags':{latest:'0.1.0',next:'0.1.0-next.7'}};
 const request=vi.fn().mockResolvedValue(Response.json(metadata));
 await expect(observeNpmDistTag(packageCoordinates[0],'latest',request)).resolves.toBe('0.1.0');
 expect(request).toHaveBeenCalledWith('https://registry.npmjs.org/%40vypdev%2Fha-ui',expect.objectContaining({redirect:'error'}));
 await expect(observeNpmDistTag(packageCoordinates[0],'next',request)).rejects.toThrow('npm_dist_tag_invalid');
 request.mockResolvedValueOnce(Response.json({...metadata,name:'@other/ha-ui'}));
 await expect(observeNpmDistTag(packageCoordinates[0],'latest',request)).rejects.toThrow('npm_dist_tag_unavailable');
 request.mockResolvedValueOnce(new Response(null,{status:503}));
 await expect(observeNpmDistTag(packageCoordinates[0],'latest',request)).rejects.toThrow('npm_dist_tag_unavailable');
 request.mockResolvedValueOnce(Response.json({name:packageCoordinates[0],'dist-tags':{}}));
 await expect(observeNpmDistTag(packageCoordinates[0],'latest',request)).rejects.toThrow('npm_dist_tag_unavailable');
 request.mockResolvedValueOnce(Response.json(null));
 await expect(observeNpmDistTag(packageCoordinates[0],'latest',request)).rejects.toThrow('npm_dist_tag_unavailable');
});

test('stable workflow keeps the reviewed artifact and separate environment evidence gates',()=>{
 const workflow=parse(readFileSync('.github/workflows/npm_release.yml','utf8'));
 expect(workflow.on.push.tags).toContain('v*.*.*');
 expect(workflow.jobs.candidate.steps[0].run).toContain('branch=master&head_sha=$GITHUB_SHA&status=success');
 const publish=workflow.jobs.publish;
 expect(publish.environment).toBe('npm');
 expect(publish['runs-on']).toBe('ubuntu-latest');
 expect(publish.permissions['id-token']).toBe('write');
 const step=publish.steps.at(-1);
 expect(step.env.HA_UI_GATEWAY_ACCEPTED_CANDIDATE_ID).toBe('${{ vars.HA_UI_GATEWAY_ACCEPTED_CANDIDATE_ID }}');
 expect(step.env.HA_UI_DOMUS_ACCEPTED_CANDIDATE_ID).toBe('${{ vars.HA_UI_DOMUS_ACCEPTED_CANDIDATE_ID }}');
 expect(step.run).toContain('publishNpmStable');
 expect(step.run).toContain('observeNpmDistTag');
 expect(step.run).toContain("'--tag',channel");
 expect(step.run).toContain("const channel=stable?'latest':'next'");
 const inline=step.run.match(/^node --input-type=module <<'NODE'\n([\s\S]*)\nNODE\n?$/u);
 expect(inline).not.toBeNull();
 expect(spawnSync(process.execPath,['--check','--input-type=module'],{input:inline[1],encoding:'utf8'}).status).toBe(0);
 expect(spawnSync('bash',['-n'],{input:workflow.jobs.candidate.steps[0].run,encoding:'utf8'}).status).toBe(0);
});
