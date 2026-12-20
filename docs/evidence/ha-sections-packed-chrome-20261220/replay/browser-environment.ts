import {mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

/** Firefox 157 on macOS 27 needs a separate app-data root (Playwright #42768). */
export async function isolatedMacFirefoxHome(){
 const ownedHome=await mkdtemp(join(tmpdir(),'ha-ui-firefox-home-'));
 const options={env:{...process.env,CFFIXED_USER_HOME:ownedHome},firefoxUserPrefs:{'network.proxy.type':0}};
 // Loopback fixtures must reach their own server even when macOS has a system proxy.
 return{options,dispose:async()=>{
  // Only our disposable tree: macOS adds deny-delete ACLs to synthetic standard folders.
  // Directory entries are inspected without following links to any personal profile.
  const directories=[ownedHome];
  for(const directory of directories)for(const entry of await readdir(directory,{withFileTypes:true}))
   if(entry.isDirectory())directories.push(join(directory,entry.name));
  for(const directory of directories.reverse())await promisify(execFile)('/bin/chmod',['-N',directory]);
  await rm(ownedHome,{recursive:true});
 }};
}
