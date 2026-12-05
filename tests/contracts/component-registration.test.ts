import {afterEach,expect,test,vi} from 'vitest';
import {componentCohort} from '../../packages/core/src/index.js';
import {componentCohortKey,markComponent,registerComponent,ComponentRegistrationError} from '../../packages/core/src/components/registration.js';

const tag='vyp-ha-cohort-test',browserMessage='A browser registry is required';
afterEach(()=>vi.unstubAllGlobals());
function element(){return class {} as unknown as CustomElementConstructor;}
function reviewed(){const ctor=element();markComponent(ctor,tag);return ctor;}
function registry(){
 const entries=new Map<string,CustomElementConstructor>();
 const define=vi.fn((name:string,ctor:CustomElementConstructor)=>{entries.set(name,ctor);});
 return {entries,define,value:{get:(name:string)=>entries.get(name),define} as unknown as CustomElementRegistry};
}
function foreign(metadata:unknown){const ctor=element();Object.defineProperty(ctor,componentCohortKey,{value:metadata});return ctor;}

test('metadata imports and marking are DOM-free and do not register elements',()=>{
 expect(typeof document).toBe('undefined');const ctor=reviewed();
 const descriptor=Object.getOwnPropertyDescriptor(ctor,componentCohortKey)!;
 expect(descriptor.value).toEqual({...componentCohort,tag});expect(Object.isFrozen(descriptor.value)).toBe(true);
 expect(descriptor.writable).toBe(false);expect(descriptor.configurable).toBe(false);expect(descriptor.enumerable).toBe(false);
 expect(Object.isFrozen(componentCohort)).toBe(true);
 expect(()=>registerComponent(undefined,tag,ctor,browserMessage)).toThrow(browserMessage);
 const target=registry();expect(()=>registerComponent(target.value,tag,ctor,browserMessage)).toThrow(browserMessage);expect(target.define).not.toHaveBeenCalled();
});

test('independent compatible constructors resolve to one canonical definition, including metadata-only versions',()=>{
 vi.stubGlobal('document',{});const target=registry(),first=reviewed(),second=reviewed();
 expect(first).not.toBe(second);expect(registerComponent(target.value,tag,first,browserMessage)).toBe(first);
 expect(registerComponent(target.value,tag,second,browserMessage)).toBe(first);expect(target.define).toHaveBeenCalledTimes(1);
 const alternate=registry(),sameSourceOtherVersion=foreign({...componentCohort,tag,version:'0.1.0-next.6'});
 alternate.entries.set(tag,sameSourceOtherVersion);
 expect(registerComponent(alternate.value,tag,second,browserMessage)).toBe(sameSourceOtherVersion);
 expect(alternate.define).not.toHaveBeenCalled();
});

test.each([
 undefined,null,1,{},componentCohort,
 {...componentCohort,tag,protocol:2},
 {...componentCohort,tag,fingerprint:'sha256:'+'0'.repeat(64)},
 {...componentCohort,tag:'vyp-ha-other'},
 {fingerprint:componentCohort.fingerprint,tag,version:componentCohort.version},
 {protocol:1,tag,version:componentCohort.version},
 {...componentCohort,tag:undefined},
 {...componentCohort,tag,version:undefined},
 {...componentCohort,tag,version:''},
 {...componentCohort,tag,version:'x'.repeat(65)},
])('incompatible or incomplete metadata preserves the existing definition and bounds the diagnostic',metadata=>{
 vi.stubGlobal('document',{});const target=registry(),existing=foreign(metadata),dependency=vi.fn();target.entries.set(tag,existing);
 expect(()=>registerComponent(target.value,tag,reviewed(),browserMessage,dependency)).toThrow(ComponentRegistrationError);
 try{registerComponent(target.value,tag,reviewed(),browserMessage);}catch(error){expect((error as ComponentRegistrationError).code).toBe('incompatible_component_cohort');expect((error as Error).message).toBe(tag+' registration conflict; load one compatible ha-ui component cohort');}
 expect(target.entries.get(tag)).toBe(existing);expect(target.define).not.toHaveBeenCalled();expect(dependency).not.toHaveBeenCalled();
});

test('unknown and inherited branding are rejected and cannot become a first definition',()=>{
 vi.stubGlobal('document',{});const target=registry(),unknown=element();
 expect(()=>registerComponent(target.value,tag,unknown,browserMessage)).toThrow(ComponentRegistrationError);
 const parent=reviewed(),child=class extends parent {};
 target.entries.set(tag,child);
 expect(()=>registerComponent(target.value,tag,reviewed(),browserMessage)).toThrow(ComponentRegistrationError);
 expect(target.define).not.toHaveBeenCalled();
});

test('accessors and malformed proxies do not execute or leak their errors as registration diagnostics',()=>{
 vi.stubGlobal('document',{});const target=registry(),getter=vi.fn(()=>{throw new Error('private fixture value');});
 const metadata={...componentCohort,tag};Object.defineProperty(metadata,'protocol',{get:getter});
 const onClass=element();Object.defineProperty(onClass,componentCohortKey,{get:getter});
 const classProxy=new Proxy(element(),{getOwnPropertyDescriptor(){throw new Error('private fixture value');}});
 const dataProxy=foreign(new Proxy({},{ownKeys(){throw new Error('private fixture value');}}));
 for(const ctor of [foreign(metadata),onClass,classProxy,dataProxy]){
  target.entries.set(tag,ctor);expect(()=>registerComponent(target.value,tag,reviewed(),browserMessage)).toThrow(ComponentRegistrationError);expect(target.entries.get(tag)).toBe(ctor);
 }
 expect(getter).not.toHaveBeenCalled();expect(target.define).not.toHaveBeenCalled();
});

test('dependencies run after compatibility checks and before definition, including canonical reuse',()=>{
 vi.stubGlobal('document',{});const target=registry(),ctor=reviewed();
 const dependency=vi.fn(()=>{expect(target.define).toHaveBeenCalledTimes(0);});
 expect(registerComponent(target.value,tag,ctor,browserMessage,dependency)).toBe(ctor);
 expect(dependency).toHaveBeenCalledTimes(1);
 const again=vi.fn();expect(registerComponent(target.value,tag,reviewed(),browserMessage,again)).toBe(ctor);expect(again).toHaveBeenCalledTimes(1);
 const failed=registry();expect(()=>registerComponent(failed.value,tag,ctor,browserMessage,()=>{throw new Error('dependency_refused');})).toThrow('dependency_refused');expect(failed.define).not.toHaveBeenCalled();
});
