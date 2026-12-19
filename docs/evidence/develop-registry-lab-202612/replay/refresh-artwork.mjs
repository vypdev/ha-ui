import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {PNG}=createRequire(import.meta.url)('pngjs');

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const results=[];
for(const [theme,file] of [['light','chrome-icon-probe'],['dark','chrome-icon-probe-dark']]){
  const [native]=JSON.parse(await readFile(`work/current-registry-lab/${file}/chromium-390-${theme}-icon.json`,'utf8'));
  const original=Buffer.from(await (await fetch(native.src)).arrayBuffer());
  const path=`work/current-registry-lab/assets/logo-${theme}.png`;
  const previous=await readFile(path);
  const image=PNG.sync.read(original);
  if(image.width!==256||image.height!==256)throw Error('unexpected official logo dimensions');
  await writeFile(path,original);
  results.push({theme,previousSha256:digest(previous),officialSha256:digest(original),sameBytes:original.equals(previous),width:image.width,height:image.height});
}
await writeFile('work/current-registry-lab/official-logo-hashes.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results));
