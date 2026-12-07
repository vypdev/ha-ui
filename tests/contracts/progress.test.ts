import {expect,test} from 'vitest';
import {progressState,ProgressInputError} from '../../packages/core/src/progress-contracts.js';
test('progress keeps a frozen explicit unknown or finite application value without coercion',()=>{
 expect(progressState({label:'Loading'})).toEqual({label:'Loading',value:null,max:100,valueText:'',loading:false});
 const state=progressState({label:'<b>Download</b>',value:75,max:200,valueText:'37,5 %',loading:true});expect(state).toEqual({label:'<b>Download</b>',value:75,max:200,valueText:'37,5 %',loading:true});expect(Object.isFrozen(state)).toBe(true);
 for(const [value,max] of [[0,1],[1,1],[Number.MIN_VALUE,Number.MIN_VALUE],[Number.MAX_VALUE,Number.MAX_VALUE]])expect(progressState({label:'Progress',value,max}).value).toBe(value);
 expect(progressState({label:'x'.repeat(256),valueText:'x'.repeat(512)}).label.length).toBe(256);
});
test('progress rejects malformed records, unsupported keys and invalid numeric domains with bounded errors',()=>{
 for(const raw of [null,[],42,'progress',{},{label:''},{label:' '},{label:'\ud800'},{label:'x'.repeat(257)},{label:'Task',unknown:true},{label:'Task',[Symbol()]:true}])expect(()=>progressState(raw)).toThrow(ProgressInputError);
 for(const max of [0,-1,NaN,Infinity,-Infinity,'100',null])expect(()=>progressState({label:'Task',max})).toThrow(ProgressInputError);
 for(const value of [-1,101,NaN,Infinity,-Infinity,'50',false,{}])expect(()=>progressState({label:'Task',value})).toThrow(ProgressInputError);
 for(const patch of [{valueText:null},{valueText:'x'.repeat(513)},{loading:1},{loading:'false'}])expect(()=>progressState({label:'Task',...patch})).toThrow(ProgressInputError);
 const error=new ProgressInputError();expect(error.code).toBe('invalid_progress');expect(error.message).toBe('invalid_progress');
});
