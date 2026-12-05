import {expect,test} from 'vitest';
import {switchState,switchChecked,switchName,switchValue,switchValidity,switchChangeDetail,switchRestoreState,switchRestoreValue,SwitchInputError} from '../../packages/core/src/switch-contracts.js';
const state=(patch:Record<string,unknown>={})=>switchState({label:'Completed',...patch});
const invalid=(action:()=>unknown)=>{try{action();throw Error('Expected rejection');}catch(error){expect(error).toBeInstanceOf(SwitchInputError);expect((error as SwitchInputError).code).toBe('invalid_switch');expect((error as Error).message).toBe('invalid_switch');}};
test('defaults and localized explicit inputs stay frozen without changing label text',()=>{
 expect(state()).toEqual({label:'Completed',description:'',error:'',required:false,labelHidden:false,requiredMessage:'Turn on this switch.'});expect(Object.isFrozen(state())).toBe(true);
 const value=state({label:'Completada 🧹 <b>literal</b>',description:'A description',error:'Review',required:true,labelHidden:true,requiredMessage:'Marca esta opción.'});expect(value.label).toBe('Completada 🧹 <b>literal</b>');expect(value.required).toBe(true);expect(value.labelHidden).toBe(true);
});
test.each([null,[],true,1,'label',{}, {label:''},{label:'Label',extra:true},Object.assign({label:'Label'},{[Symbol('x')]:true}),Object.defineProperty({label:'Label'},'extra',{value:1})].map(raw=>({raw})))('rejects malformed state case %#',({raw})=>invalid(()=>switchState(raw)));
test.each(['label','description','error','requiredMessage'])('rejects unsafe or excessive %s presentation',key=>{invalid(()=>state({[key]:'secret\ntext'}));invalid(()=>state({[key]:'x'.repeat(513)}));});
test.each(['required','labelHidden'])('rejects nonboolean %s instead of coercing it',key=>invalid(()=>state({[key]:'false'})));
test.each([undefined,null,0,1,'true',{},new Boolean(false)].map(raw=>({raw})))('rejects a malformed checked model case %#',({raw})=>invalid(()=>switchChecked(raw)));
test('boolean model, literal submission payload and name bounds preserve their separate semantics',()=>{
 expect(switchChecked(false)).toBe(false);expect(switchChecked(true)).toBe(true);expect(switchName('')).toBe('');expect(switchName('n'.repeat(128))).toHaveLength(128);invalid(()=>switchName('n'.repeat(129)));invalid(()=>switchName(undefined));
 expect(switchValue('')).toBe('');expect(switchValue('\n<script>literal</script>')).toBe('\n<script>literal</script>');expect(switchValue('x'.repeat(16384))).toHaveLength(16384);invalid(()=>switchValue('x'.repeat(16385)));invalid(()=>switchValue('\ud800'));invalid(()=>switchValue(1));
 expect(state({label:'🧹'.repeat(256)}).label).toBe('🧹'.repeat(256));invalid(()=>state({label:'x'.repeat(257)}));
});
test('native validity depends on checked rather than the controlled visual labelHidden flag',()=>{
 expect(switchValidity(false,state())).toEqual({flags:{valueMissing:false,customError:false},message:''});expect(switchValidity(false,state({required:true}))).toEqual({flags:{valueMissing:true,customError:false},message:'Turn on this switch.'});
 expect(switchValidity(true,state({required:true,labelHidden:true})).flags.valueMissing).toBe(false);expect(switchValidity(false,state({required:true,labelHidden:true})).flags.valueMissing).toBe(true);
 expect(switchValidity(true,state({error:'State error'})).message).toBe('State error');expect(switchValidity(false,state({required:true,error:'State error'}),'Custom error').message).toBe('Custom error');expect(Object.isFrozen(switchValidity(true,state()).flags)).toBe(true);expect(Object.isFrozen(switchValidity(true,state()))).toBe(true);invalid(()=>switchValidity(false,state(),42));
});
test('request payloads keep closed frozen boolean snapshots and only the documented reasons',()=>{
 for(const reason of ['change','reset','restore','autocomplete']){const value=switchChangeDetail({checked:true,reason});expect(value).toEqual({checked:true,reason});expect(Object.isFrozen(value)).toBe(true);}
 for(const raw of [null,[],{}, {checked:'true',reason:'change'},{checked:false,reason:'input'},{checked:false,reason:'change',extra:1},Object.assign({checked:true,reason:'change'},{[Symbol('x')]:1})])invalid(()=>switchChangeDetail(raw));
});
test('restoration uses exact closed boolean text and rejects malformed or coerced state',()=>{
 for(const value of [true,false])expect(switchRestoreValue(switchRestoreState(value))).toBe(value);
 for(const raw of [true,1,null,{},'', ' true','false ','1','True','secret'])invalid(()=>switchRestoreValue(raw));invalid(()=>switchRestoreState('true'));
});

test('switch state rejects the checkbox mixed flag',()=>invalid(()=>switchState({label:'Notify',indeterminate:true})));
