import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,readdir,symlink,writeFile} from 'node:fs/promises';
import {join,relative,resolve} from 'node:path';
import {build} from 'vite';

const builder=import.meta.dirname;
const lab=resolve(builder,'..');
const repo=resolve(lab,'../..');
const archive=resolve(process.argv[2]);
const sha=async file=>createHash('sha256').update(await readFile(file)).digest('hex');
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim();
const consumer=join(builder,'consumer');
const installed=join(consumer,'node_modules/@vypdev/ha-ui');
await mkdir(installed,{recursive:true});
execFileSync('tar',['-xf',archive,'-C',installed,'--strip-components','1']);
for(const name of ['lit','fuse.js']) await symlink(resolve(repo,'node_modules',name),join(consumer,'node_modules',name));
const sample=join(repo,'examples/consumers/native-ui-kit');
for(const entry of await readdir(sample,{withFileTypes:true})) {
  if(!entry.isFile() && entry.name!=='public') continue;
  await cp(join(sample,entry.name),join(consumer,entry.name),{recursive:entry.isDirectory()});
}
const slug='ha_ui_current_core_lab';
const addon=join(builder,slug);
await cp(join(sample,'ingress'),addon,{recursive:true});
const config=join(addon,'config.yaml');
await writeFile(config,(await readFile(config,'utf8')).replace('HA UI Reference','HA UI Current Core Lab').replace('slug: ha_ui_reference','slug: '+slug)+'panel_admin: true\n');
const dist=join(addon,'dist');
await build({root:consumer,configFile:false,base:'./',logLevel:'error',build:{outDir:dist}});
const files={};
for(const entry of await readdir(dist,{recursive:true,withFileTypes:true})) {
  if(!entry.isFile()) continue;
  const file=join(entry.parentPath,entry.name);
  files[relative(dist,file)]=await sha(file);
}
const packageSha256=await sha(archive);
const out=join(lab,'.scratch/guest-share/reference-app.tar.gz');
await mkdir(resolve(out,'..'),{recursive:true});
execFileSync('tar',['-czf',out,'-C',builder,slug],{env:{...process.env,COPYFILE_DISABLE:'1'}});
const addonSha256=await sha(out);
await writeFile(join(lab,'.scratch/bundle.json'),JSON.stringify({revision,packageSha256,addonSha256,slug:'local_'+slug,files},null,2)+'\n');
console.log(JSON.stringify({revision,packageSha256,addonSha256,slug:'local_'+slug,assets:Object.keys(files).length}));
