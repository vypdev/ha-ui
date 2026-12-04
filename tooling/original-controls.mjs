import {createHash} from 'node:crypto';
import {readFile,writeFile,cp,realpath} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
import {build} from 'vite';
import ts from 'typescript';
import assert from 'node:assert/strict';

/** @typedef {{format:number,frontend:string,sources:{path:string,sha256:string}[],patches:{path:string,sha256:string}[],lockSha256:string,packages:Record<string,string>,fonts:{source:string,path:string,sha256:string}[],compiler:{typescript:string}}} OriginalManifest */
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
 if(!manifest||manifest.format!==1||manifest.frontend!=='20261028.8'||!Array.isArray(manifest.sources)||manifest.sources.length!==45||!Array.isArray(manifest.fonts)||manifest.fonts.length!==3||!Array.isArray(manifest.patches)||manifest.patches.length!==1||!manifest.packages||Object.keys(manifest.packages).length!==5||!manifest.compiler)throw new Error('invalid_original_reference_manifest');
 const accepted=/** @type {OriginalManifest} */ (manifest);
 if(accepted.compiler.typescript!==ts.version)throw new Error('original_reference_compiler_changed');
 const sources=accepted.sources.map(source=>{
  if(!source.path.startsWith('upstream/'))throw new Error('invalid_original_reference_path');
  return {file:sourcePath(reference,source.path),sha256:source.sha256};
 });
 const patches=accepted.patches.map(patch=>{
  if(patch.path!=='patches/tinykeys@4.0.1.patch')throw new Error('invalid_original_reference_path');
  return {file:sourcePath(reference,patch.path),sha256:patch.sha256};
 });
 const packages=Object.entries(accepted.packages).map(([name,version])=>({
  file:sourcePath(reference,'node_modules/'+name+'/package.json'),version,
 }));
 const fonts=accepted.fonts.map(font=>{
  if(font.source!=='reference'&&font.source!=='repository')throw new Error('invalid_original_reference_path');
  return {file:sourcePath(font.source==='reference'?reference:root,font.path),sha256:font.sha256};
 });
 for(const {file,sha256} of sources){
  if(digest(await readFile(file))!==sha256)throw new Error('original_reference_source_changed');
 }
 if(digest(await readFile(resolve(reference,'pnpm-lock.yaml')))!==accepted.lockSha256)throw new Error('original_reference_lock_changed');
 for(const {file,sha256} of patches){
  if(digest(await readFile(file))!==sha256)throw new Error('original_reference_patch_changed');
 }
 for(const {file,version} of packages){
  const installed=JSON.parse(await readFile(file,'utf8'));
  if(installed.version!==version)throw new Error('original_reference_package_changed');
 }
 for(const {file,sha256} of fonts){
  if(digest(await readFile(file))!==sha256)throw new Error('original_reference_font_changed');
 }
 return accepted;
}
/** Strictly check all originals, retaining their exact on-disk and runtime bytes.
 * Hash-bound TS6 annotations exist only inside this compiler host.
 * @param {string} root repository root
 */
export async function checkOriginalControls(root){
 await verifyOriginalControls(root);
 const reference=resolve(root,'tests/original-controls');
 const config=ts.readConfigFile(resolve(reference,'tsconfig.json'),ts.sys.readFile);
 if(config.error)throw new Error('invalid_original_reference_typecheck_config');
 const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,reference);
 if(parsed.errors.length||parsed.options.strict!==true||parsed.options.skipLibCheck!==false||parsed.options.noImplicitAny===false)throw new Error('invalid_original_reference_typecheck_config');
 const annotations=[
  {path:'upstream/common/dom/compare-node-order.ts',sha256:'5e075ac131003713320a36f69c8c89f08bb8912554b4eb9b107ccbd4b336d73b',replacements:[['const parent = cur.parentNode;','const parent: ParentNode | null = cur.parentNode;']]},
  {path:'upstream/components/ha-expansion-panel.ts',sha256:'7d5f248348e7a21dece73ebccd04754d53c857951ff9de8fb4d3b82572358ea7',replacements:[['_toggleContainer(ev):','_toggleContainer(ev: Event & {readonly key?: string}):'],['_focusChanged(ev) {','_focusChanged(ev: FocusEvent) {']]},
 ];
 const annotatedSources=new Map(),receipts=[];
 for(const annotation of annotations){
  const file=resolve(reference,annotation.path),source=await readFile(file,'utf8');
  if(digest(source)!==annotation.sha256)throw new Error('original_reference_annotation_source_changed');
  let annotated=source;for(const [before,after]of annotation.replacements)annotated=annotated.replace(before,after);
  const emit=/** @param {string} text */text=>ts.transpileModule(text,{fileName:file,compilerOptions:{...parsed.options,noEmit:false,sourceMap:false}}).outputText;
  assert.equal(emit(source),emit(annotated),'original_reference_annotation_runtime_changed');
  annotatedSources.set(file,annotated);receipts.push({file:annotation.path,runtimeBytesIdentical:true});
 }
 // The pinned declaration infers an invariant subtype validator in a static
 // override. The reference subclass does not access this internal getter.
 const sliderTypes='node_modules/@home-assistant/webawesome/dist/components/slider/slider.d.ts';
 const sliderFile=resolve(reference,sliderTypes),declaration=await readFile(sliderFile,'utf8');
 assert.equal(digest(declaration),'6ecbbe4d2983bb7e73eef7d1e2901b450cb62969a84aa4f047380bee2f29972f','original_reference_slider_declaration_changed');
 const sliderOverride=declaration.replace(/static get validators\(\): [^;]+;/u,'static get validators(): typeof WebAwesomeFormAssociatedElement.validators;');
 assert.notEqual(sliderOverride,declaration);
 annotatedSources.set(sliderFile,sliderOverride);
 annotatedSources.set(await realpath(sliderFile),sliderOverride);
 receipts.push({file:sliderTypes,runtimeBytesIdentical:true});
 const host=ts.createCompilerHost(parsed.options),read=host.readFile.bind(host);
 host.readFile=name=>annotatedSources.get(name)??read(name);
 const program=ts.createProgram(parsed.fileNames,parsed.options,host),diagnostics=ts.getPreEmitDiagnostics(program);
 if(diagnostics.length)throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:name=>name,getCurrentDirectory:()=>reference,getNewLine:()=> '\n'}));
 return{compiler:ts.version,strict:true,skipLibCheck:false,originalSourcesUnmodified:true,compilerOnlyAnnotation:receipts[0],compilerOnlyAnnotations:receipts,diagnostics:0};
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
 await build({root:reference,configFile:false,base:'./',plugins:[legacyDecorators],resolve:{alias:[{find:/^lit\/decorators$/u,replacement:'lit/decorators.js'},{find:/^lit\/directives\/(if-defined|class-map|style-map)$/u,replacement:'lit/directives/$1.js'},{find:/^@home-assistant\/webawesome\/dist\/internal\/slot$/u,replacement:'@home-assistant/webawesome/dist/internal/slot.js'}]},logLevel:'error',build:{outDir:output,emptyOutDir:true,minify:false}});
 await verifyOriginalControls(root);
 await cp(resolve(reference,'LICENSES'),resolve(output,'LICENSES'),{recursive:true});
 await cp(resolve(reference,'NOTICE'),resolve(output,'NOTICE'));
 await writeFile(resolve(output,'source-provenance.json'),JSON.stringify(manifest,null,2)+'\n');
 return{directory:relative(root,output),frontend:manifest.frontend,sources:manifest.sources.length,lockSha256:manifest.lockSha256};
}
