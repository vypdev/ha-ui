import {afterEach,expect,test,vi} from 'vitest';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,renameSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {componentCohortSource,writeComponentCohort,checkComponentCohort} from '../tooling/component-cohort.mjs';

const owned=[];
afterEach(()=>{vi.restoreAllMocks();for(const path of owned.splice(0))rmSync(path,{recursive:true,force:true});});
function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ha-ui-cohort-'));owned.push(root);
 mkdirSync(join(root,'packages/core/src/components'),{recursive:true});
 writeFileSync(join(root,'packages/core/src/index.ts'),'export const contract=1;\n');
 writeFileSync(join(root,'packages/core/src/components/button.ts'),'export class Button {}\n');
 manifest(root,{version:'0.1.0-next.5',dependencies:{lit:'3.3.3',other:'1.0.0'}});
 return root;
}
function manifest(root,value){writeFileSync(join(root,'packages/core/package.json'),JSON.stringify(value));}
function metadata(root){return JSON.parse(componentCohortSource(root).match(/Object\.freeze\(([\s\S]*) as const\)/u)[1]);}

test('compatibility follows authored source and runtime dependencies, not package metadata or bundler names',()=>{
 const root=fixture(),first=metadata(root);
 expect(first.fingerprint).toMatch(/^sha256:[a-f0-9]{64}$/u);expect(first.protocol).toBe(1);
 manifest(root,{version:'0.1.0-next.6',description:'Metadata-only release',dependencies:{other:'1.0.0',lit:'3.3.3'}});
 expect(metadata(root)).toEqual({...first,version:'0.1.0-next.6'});
 writeFileSync(join(root,'packages/core/src/cohort.ts'),'previous generated output');
 writeFileSync(join(root,'packages/core/src/readme.txt'),'not runtime source');
 expect(metadata(root).fingerprint).toBe(first.fingerprint);
 writeFileSync(join(root,'packages/core/src/components/button.ts'),'export class Button {changed=true;}\n');
 const changed=metadata(root).fingerprint;expect(changed).not.toBe(first.fingerprint);
 renameSync(join(root,'packages/core/src/components/button.ts'),join(root,'packages/core/src/components/action.ts'));
 const moved=metadata(root).fingerprint;expect(moved).not.toBe(changed);
 manifest(root,{version:'0.1.0-next.6',dependencies:{lit:'3.3.4',other:'1.0.0'}});
 expect(metadata(root).fingerprint).not.toBe(moved);
});

test('generation is deterministic and verification fails closed without silently rewriting stale source',()=>{
 const root=fixture();vi.spyOn(process,'cwd').mockReturnValue(root);
 const source=componentCohortSource();writeComponentCohort();checkComponentCohort();
 expect(readFileSync(join(root,'packages/core/src/cohort.ts'),'utf8')).toBe(source);
 writeComponentCohort(root);checkComponentCohort(root);
 writeFileSync(join(root,'packages/core/src/new-contract.ts'),'export const added=true;\n');
 expect(()=>checkComponentCohort()).toThrow('component_cohort_stale');
 expect(readFileSync(join(root,'packages/core/src/cohort.ts'),'utf8')).toBe(source);
 writeComponentCohort();checkComponentCohort();
 expect(readFileSync(join(root,'packages/core/src/cohort.ts'),'utf8')).not.toBe(source);
});

test('a symbolic source cannot silently contribute external bytes to the advertised cohort',()=>{
 const root=fixture();writeFileSync(join(root,'external.ts'),'external bytes');
 symlinkSync(join(root,'external.ts'),join(root,'packages/core/src/link.ts'));
 expect(()=>componentCohortSource(root)).toThrow('unsupported_component_cohort_source');
});
