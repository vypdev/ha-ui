import {expect,test} from 'vitest';
import {expansionState,expansionRequestDetail,ExpansionInputError} from '../../packages/core/src/expansion-contracts.js';
const invalid=(read:()=>unknown)=>{expect(read).toThrow(ExpansionInputError);try{read();}catch(error){expect((error as Error).message).toBe('invalid_expansion');expect((error as ExpansionInputError).code).toBe('invalid_expansion');}};
test('expansion snapshots literal summary/help and application-owned expansion',()=>{
 const input={label:'More <b>literal</b> options 🧹'},state=expansionState(input);input.label='Changed';expect(state).toEqual({label:'More <b>literal</b> options 🧹',description:'',expanded:false,disabled:false,outlined:false,leftChevron:false});expect(Object.isFrozen(state)).toBe(true);
 expect(expansionState({label:'Options',description:'Application-owned content',expanded:true,disabled:true,outlined:true,leftChevron:true})).toMatchObject({expanded:true,disabled:true,outlined:true,leftChevron:true});
 expect(expansionState({label:'🧹'.repeat(256),description:'🧹'.repeat(1024)}).description).toHaveLength(2048);
});
test('invalid summary data cannot replace an accepted snapshot or escape through an error',()=>{
 for(const raw of [null,7,[],{},Object.create({label:'Options'}),{label:''},{label:' '},{label:'private\nsummary'},{label:'\ud800'},{label:'x'.repeat(257)},{label:'Options',description:' '},{label:'Options',description:7},{label:'Options',description:'x'.repeat(1025)},{label:'Options',expanded:1},{label:'Options',disabled:'false'},{label:'Options',outlined:null},{label:'Options',leftChevron:[]},{label:'Options',secret:'private'},{label:'Options',[Symbol('extra')]:1}])invalid(()=>expansionState(raw));
 invalid(()=>expansionState({get label(){throw Error('private');}}));invalid(()=>expansionState(new Proxy({label:'Options'},{ownKeys(){throw Error('private');}})));
});
test('foreign properties are read once before freezing the accepted state',()=>{
 const calls:Record<string,number>={label:0,description:0,expanded:0,disabled:0,outlined:0,leftChevron:0};
 const raw=Object.defineProperties({},Object.fromEntries(Object.keys(calls).map(key=>[key,{enumerable:true,get(){calls[key]++;return key==='label'?'Options':key==='description'?'More information':false;}}]))),state=expansionState(raw);
 expect(calls).toEqual({label:1,description:1,expanded:1,disabled:1,outlined:1,leftChevron:1});expect(state.label).toBe('Options');expect(state.description).toBe('More information');
});
test('the typed request snapshots only a boolean and rejects foreign payloads',()=>{
 const raw={expanded:true},detail=expansionRequestDetail(raw);raw.expanded=false;expect(detail).toEqual({expanded:true});expect(Object.isFrozen(detail)).toBe(true);expect(expansionRequestDetail({expanded:false}).expanded).toBe(false);
 for(const raw of [null,[],{}, {expanded:1},{expanded:true,secret:'private'}])invalid(()=>expansionRequestDetail(raw));
});
