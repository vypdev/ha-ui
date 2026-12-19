import {expect,test} from 'vitest';
import {radioState,radioChecked,radioName,radioValue,radioValidity,radioChangeDetail,radioRestoreState,radioRestoreValue,RadioInputError} from '../../packages/core/src/radio-contracts.js';
import {radioGroupState,radioSelection,radioGroupValidity,radioGroupEntries,radioValueDetail,radioGroupRestoreState,radioGroupRestoreValue} from '../../packages/core/src/radio-contracts.js';
const state=(patch:Record<string,unknown>={})=>radioState({label:'Completed',...patch});
const invalid=(action:()=>unknown)=>{try{action();throw Error('Expected rejection');}catch(error){expect(error).toBeInstanceOf(RadioInputError);expect((error as RadioInputError).code).toBe('invalid_radio');expect((error as Error).message).toBe('invalid_radio');}};
test('defaults and localized explicit inputs stay frozen without changing label text',()=>{
 expect(state()).toEqual({label:'Completed',description:'',error:'',required:false,labelHidden:false,requiredMessage:'Select this option.'});expect(Object.isFrozen(state())).toBe(true);
 const value=state({label:'Completada 🧹 <b>literal</b>',description:'A description',error:'Review',required:true,labelHidden:true,requiredMessage:'Marca esta opción.'});expect(value.label).toBe('Completada 🧹 <b>literal</b>');expect(value.required).toBe(true);expect(value.labelHidden).toBe(true);
});
test.each([null,[],true,1,'label',{}, {label:''},{label:'Label',extra:true},Object.assign({label:'Label'},{[Symbol('x')]:true}),Object.defineProperty({label:'Label'},'extra',{value:1})].map(raw=>({raw})))('rejects malformed state case %#',({raw})=>invalid(()=>radioState(raw)));
test.each(['label','description','error','requiredMessage'])('rejects unsafe or excessive %s presentation',key=>{invalid(()=>state({[key]:'secret\ntext'}));invalid(()=>state({[key]:'x'.repeat(513)}));});
test.each(['required','labelHidden'])('rejects nonboolean %s instead of coercing it',key=>invalid(()=>state({[key]:'false'})));
test.each([undefined,null,0,1,'true',{},new Boolean(false)].map(raw=>({raw})))('rejects a malformed checked model case %#',({raw})=>invalid(()=>radioChecked(raw)));
test('boolean model, literal submission payload and name bounds preserve their separate semantics',()=>{
 expect(radioChecked(false)).toBe(false);expect(radioChecked(true)).toBe(true);expect(radioName('')).toBe('');expect(radioName('n'.repeat(128))).toHaveLength(128);invalid(()=>radioName('n'.repeat(129)));invalid(()=>radioName(undefined));
 expect(radioValue('')).toBe('');expect(radioValue('\n<script>literal</script>')).toBe('\n<script>literal</script>');expect(radioValue('x'.repeat(16384))).toHaveLength(16384);invalid(()=>radioValue('x'.repeat(16385)));invalid(()=>radioValue('\ud800'));invalid(()=>radioValue(1));
 expect(state({label:'🧹'.repeat(256)}).label).toBe('🧹'.repeat(256));invalid(()=>state({label:'x'.repeat(257)}));
});
test('native validity depends on checked rather than the controlled visual labelHidden flag',()=>{
 expect(radioValidity(false,state())).toEqual({flags:{valueMissing:false,customError:false},message:''});expect(radioValidity(false,state({required:true}))).toEqual({flags:{valueMissing:true,customError:false},message:'Select this option.'});
 expect(radioValidity(true,state({required:true,labelHidden:true})).flags.valueMissing).toBe(false);expect(radioValidity(false,state({required:true,labelHidden:true})).flags.valueMissing).toBe(true);
 expect(radioValidity(true,state({error:'State error'})).message).toBe('State error');expect(radioValidity(false,state({required:true,error:'State error'}),'Custom error').message).toBe('Custom error');expect(Object.isFrozen(radioValidity(true,state()).flags)).toBe(true);expect(Object.isFrozen(radioValidity(true,state()))).toBe(true);invalid(()=>radioValidity(false,state(),42));
});
test('request payloads keep closed frozen boolean snapshots and only the documented reasons',()=>{
 for(const reason of ['change','reset','restore','autocomplete']){const value=radioChangeDetail({checked:true,reason});expect(value).toEqual({checked:true,reason});expect(Object.isFrozen(value)).toBe(true);}
 for(const raw of [null,[],{}, {checked:'true',reason:'change'},{checked:false,reason:'input'},{checked:false,reason:'change',extra:1},Object.assign({checked:true,reason:'change'},{[Symbol('x')]:1})])invalid(()=>radioChangeDetail(raw));
});
test('restoration uses exact closed boolean text and rejects malformed or coerced state',()=>{
 for(const value of [true,false])expect(radioRestoreValue(radioRestoreState(value))).toBe(value);
 for(const raw of [true,1,null,{},'', ' true','false ','1','True','secret'])invalid(()=>radioRestoreValue(raw));invalid(()=>radioRestoreState('true'));
});

test('radio state rejects the checkbox mixed flag',()=>invalid(()=>radioState({label:'Notify',indeterminate:true})));

const group=(patch:Record<string,unknown>={})=>radioGroupState({label:'Mode',options:[{label:'No',value:false},{label:'One',value:1},{label:'All',value:'all'},{label:'Unavailable',value:'disabled',disabled:true}],...patch});
test('named radio validity uses the whole group requiredness and checked state',()=>{
 expect(radioValidity(false,state(),'',true,true).flags.valueMissing).toBe(false);expect(radioValidity(false,state(),'',false,true).flags.valueMissing).toBe(true);expect(radioValidity(true,state({required:true}),'',true,false).flags.valueMissing).toBe(false);invalid(()=>radioValidity(false,state(),'',0,true));invalid(()=>radioValidity(false,state(),'',false,'true'));invalid(()=>radioValidity('true',state()));
});
test('radio groups expose one frozen typed selection, options and orientation without select-only settings',()=>{
 const value=group();expect(value.orientation).toBe('vertical');expect(value.options.map(option=>option.value)).toEqual([false,1,'all','disabled']);expect(Object.isFrozen(value)&&Object.isFrozen(value.options)&&value.options.every(Object.isFrozen)).toBe(true);expect(group({orientation:'horizontal',description:'Ayuda',required:true,requiredMessage:'Elige.',unavailableMessage:'Otra opción.',emptyMessage:'Vacío.'}).orientation).toBe('horizontal');
 for(const raw of [null,[],true,{}, {label:'Mode',options:[],multiple:false},{label:'Mode',options:[],orientation:'grid'},Object.assign({label:'Mode',options:[]},{[Symbol('x')]:1}),{label:'Mode',options:[{label:'A',value:1},{label:'B',value:1}]}])invalid(()=>radioGroupState(raw));
});
test('radio groups normalize bounded card columns and inert option descriptions',()=>{
 const options=[{label:'Metric',value:1,description:'<b>Kilograms</b>'},{label:'Customary',value:false,description:''}];
 const value=group({appearance:'cards',columns:2,options});
 expect(value).toMatchObject({appearance:'cards',columns:2,options});
 expect(Object.isFrozen(value.options[0])).toBe(true);
 for(const columns of [1,3])expect(group({appearance:'cards',columns}).columns).toBe(columns);
 expect(radioGroupEntries(1,value)).toEqual(['1']);
 expect(radioGroupValidity(false,value).message).toBe('');
 for(const patch of [{appearance:'table'},{columns:2},{appearance:'cards',columns:4},{appearance:'cards',columns:1.5},
  {options:[{label:'One',value:1,description:null}]},{options:[{label:'One',value:1,description:'bad\nline'}]},
  {options:[{label:'One',value:1,description:'a'.repeat(513)}]},{options:[{label:'One',value:1,description:'Valid',extra:true}]},
  ...[null,1,[]].map(option=>({options:[option]})),{options:Array(257).fill({label:'One',value:1})},
  ...[{extra:true},{[Symbol('extra')]:true},{'4294967295':true}].map(extra=>({options:Object.assign(options.slice(),extra)}))])invalid(()=>group(patch));
});
test('illustrated radio choices keep bounded light and dark images separate from form values',()=>{
 const state=group({appearance:'illustrated',columns:2,theme:'dark',options:[
  {label:'Below',value:'bottom',description:'Stacked features',image:{src:'/bottom.svg',src_dark:'/bottom-dark.svg',flip_rtl:true}},
  {label:'Inline',value:'inline',image:'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E'},
 ]});
 expect(state).toMatchObject({appearance:'illustrated',columns:2,theme:'dark'});
 expect(state.options[0].image).toEqual({src:'/bottom.svg',src_dark:'/bottom-dark.svg',flip_rtl:true});
 expect(state.options[1].image?.src).toMatch(/^data:image\/svg\+xml,/u);
 expect(Object.isFrozen(state.options[0].image)).toBe(true);
 expect(radioGroupEntries('bottom',state)).toEqual(['bottom']);
 for(const patch of [
  {theme:'dark'}, {appearance:'cards',theme:'light'}, {appearance:'illustrated',theme:'system'},
  {options:[{label:'No',value:'no',image:'/image.svg'}]},
  ...['javascript:alert(1)','file:///private/image.svg','data:text/html,hi',''].map(image=>({appearance:'illustrated',options:[{label:'No',value:'no',image}]})),
  ...[{src:'/image.svg',src_dark:'javascript:alert(1)'},{src:'/image.svg',flip_rtl:'yes'},{src:'/image.svg',extra:true}].map(image=>({appearance:'illustrated',options:[{label:'No',value:'no',image}]})),
 ])invalid(()=>group(patch));
});
test('one scalar value preserves false, zero, strings and null while rejecting arrays/coercion',()=>{
 for(const value of [false,true,0,-1,'', 'literal\n<script>',null])expect(radioSelection(value)).toBe(value);for(const value of [[],[1],{},NaN,Infinity,undefined,()=>1,'\ud800'])invalid(()=>radioSelection(value));
});
test('group validity and successful native entries omit unavailable selections without accepting a replacement',()=>{
 expect(radioGroupEntries(false,group())).toEqual(['false']);expect(radioGroupEntries(1,group())).toEqual(['1']);expect(radioGroupEntries('disabled',group())).toEqual([]);expect(radioGroupEntries(null,group())).toEqual([]);expect(Object.isFrozen(radioGroupEntries('all',group()))).toBe(true);expect(radioGroupValidity(null,group({required:true}))).toEqual({flags:{valueMissing:true,customError:false},message:'Select an option.'});expect(radioGroupValidity('missing',group()).message).toBe('Select an available option.');expect(radioGroupValidity('disabled',group()).flags.customError).toBe(true);expect(radioGroupValidity(1,group(),'Review').message).toBe('Review');invalid(()=>radioGroupValidity([],group()));invalid(()=>radioGroupEntries(1,{}));
});
test('group request and restore retain types, closed reasons, bounded diagnostics and frozen snapshots',()=>{
 for(const reason of ['change','reset','restore','autocomplete']){const detail=radioValueDetail({value:false,reason});expect(detail).toEqual({value:false,reason});expect(Object.isFrozen(detail)).toBe(true);}
 for(const raw of [null,[],{},{value:false},{reason:'change'},{value:false,reason:'other'},{value:[],reason:'change'},{value:1,reason:'change',extra:1},Object.assign({value:1,reason:'change'},{[Symbol('x')]:1})])invalid(()=>radioValueDetail(raw));
 for(const value of [false,true,0,1,'all',null])expect(radioGroupRestoreValue(radioGroupRestoreState(value))).toBe(value);for(const raw of [null,1,{},new FormData(),'undefined','[1]','{}','"\ud800"','x'.repeat(16385)])invalid(()=>radioGroupRestoreValue(raw));invalid(()=>radioGroupRestoreState([]));
});
