import {createHash} from 'node:crypto';
import {readFile,writeFile,cp} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
import {build} from 'vite';
import ts from 'typescript';

/** @typedef {{format:number,frontend:string,sources:{path:string,sha256:string}[],lockSha256:string,packages:Record<string,string>,fonts:{source:string,path:string,sha256:string}[],compiler:{typescript:string}}} OriginalManifest */
/** @param {Buffer|string} bytes */
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
/** @param {string} base @param {string} path */
function sourcePath(base,path){
 if(typeof path!=='string'||path.includes('\\')||path.startsWith('/')||path.split('/').some(part=>!part||part==='.'||part==='..'))throw new Error('invalid_original_reference_path');
 return resolve(base,path);
}
/** Verify original source/lock/font bytes before a reference can be built.
 * @param {string} root repository root
 * @returns {Promise<OriginalManifest>}
 */
export async function verifyOriginalControls(root){
 const reference=resolve(root,'tests/original-controls');let manifest;
 try{manifest=JSON.parse(await readFile(resolve(reference,'manifest.json'),'utf8'));}catch{throw new Error('invalid_original_reference_manifest');}
 if(!manifest||manifest.format!==1||manifest.frontend!=='20261028.8'||!Array.isArray(manifest.sources)||manifest.sources.length!==18||!Array.isArray(manifest.fonts)||manifest.fonts.length!==3||!manifest.packages||Object.keys(manifest.packages).length!==3||!manifest.compiler)throw new Error('invalid_original_reference_manifest');
 const accepted=/** @type {OriginalManifest} */ (manifest);
 if(accepted.compiler.typescript!==ts.version)throw new Error('original_reference_compiler_changed');
 for(const source of accepted.sources){
  if(!source.path.startsWith('upstream/'))throw new Error('invalid_original_reference_path');
  if(digest(await readFile(sourcePath(reference,source.path)))!==source.sha256)throw new Error('original_reference_source_changed');
 }
 if(digest(await readFile(resolve(reference,'pnpm-lock.yaml')))!==accepted.lockSha256)throw new Error('original_reference_lock_changed');
 for(const [name,version] of Object.entries(accepted.packages)){
  const installed=JSON.parse(await readFile(sourcePath(reference,'node_modules/'+name+'/package.json'),'utf8'));
  if(installed.version!==version)throw new Error('original_reference_package_changed');
 }
 for(const font of accepted.fonts){
  if(font.source!=='reference'&&font.source!=='repository')throw new Error('invalid_original_reference_path');
  if(digest(await readFile(sourcePath(font.source==='reference'?reference:root,font.path)))!==font.sha256)throw new Error('original_reference_font_changed');
 }
 return accepted;
}
/** Build a separate immutable-original runtime, never an SDK renderer.
 * @param {string} root repository root
 * @param {string} directory output below the repository build directory
 */
export async function buildOriginalControls(root,directory){
 const output=resolve(root,directory);
 if(!output.startsWith(resolve(root,'build')+sep))throw new Error('invalid_original_reference_output');
 const manifest=await verifyOriginalControls(root),reference=resolve(root,'tests/original-controls');
 /** @type {import('vite').Plugin} */
 const legacyDecorators={name:'original-ha-legacy-decorators',enforce:'pre',transform(code,id){
  if(!id.startsWith(reference+'/')||!id.endsWith('.ts'))return;
  const result=ts.transpileModule(code,{fileName:id,compilerOptions:{target:ts.ScriptTarget.ES2024,module:ts.ModuleKind.ESNext,experimentalDecorators:true,useDefineForClassFields:false,sourceMap:true}});
  return{code:result.outputText,map:result.sourceMapText};
 }};
 await build({root:reference,configFile:false,base:'./',plugins:[legacyDecorators],resolve:{alias:[{find:/^lit\/decorators$/u,replacement:'lit/decorators.js'},{find:/^lit\/directives\/if-defined$/u,replacement:'lit/directives/if-defined.js'}]},logLevel:'error',build:{outDir:output,emptyOutDir:true,minify:false}});
 await verifyOriginalControls(root);
 await cp(resolve(reference,'LICENSES'),resolve(output,'LICENSES'),{recursive:true});
 await cp(resolve(reference,'NOTICE'),resolve(output,'NOTICE'));
 await writeFile(resolve(output,'source-provenance.json'),JSON.stringify(manifest,null,2)+'\n');
 return{directory:relative(root,output),frontend:manifest.frontend,sources:manifest.sources.length,lockSha256:manifest.lockSha256};
}
