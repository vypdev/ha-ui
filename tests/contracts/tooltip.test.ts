import {expect,test} from 'vitest';
import {tooltipState,tooltipRequestDetail,TooltipInputError} from '../../packages/core/src/tooltip-contracts.js';
const invalid=(read:()=>unknown)=>{expect(read).toThrow(TooltipInputError);try{read();}catch(error){expect((error as Error).message).toBe('invalid_tooltip');expect((error as TooltipInputError).code).toBe('invalid_tooltip');}};
test('tooltip snapshots literal supplemental text with explicit app-owned visibility',()=>{
 const input={content:'More <b>literal</b> information 🧹'},state=tooltipState(input);input.content='Changed';expect(state).toEqual({content:'More <b>literal</b> information 🧹',open:false,disabled:false,placement:'top'});expect(Object.isFrozen(state)).toBe(true);
 expect(tooltipState({content:'Help',open:true,disabled:true,placement:'right-end'})).toEqual({content:'Help',open:true,disabled:true,placement:'right-end'});
});
test('all twelve physical placements retain logical alignment without coercion',()=>{
 for(const side of ['top','bottom','left','right'])for(const suffix of ['','-start','-end'])expect(tooltipState({content:'Help',placement:side+suffix}).placement).toBe(side+suffix);
 for(const placement of ['auto','block-start','Top',null,7,{}])invalid(()=>tooltipState({content:'Help',placement}));
});
test('closed bounded state rejects missing, hostile, nonliteral and unexpected data without echoing it',()=>{
 expect(tooltipState({content:'🧹'.repeat(1024)}).content).toHaveLength(2048);
 for(const raw of [null,7,[],{},Object.create({content:'Help'}),{content:''},{content:' '},{content:'secret\nhelp'},{content:'\ud800'},{content:'x'.repeat(1025)},{content:'Help',open:1},{content:'Help',disabled:'false'},{content:'Help',extra:'private'},{content:'Help',[Symbol('extra')]:1}])invalid(()=>tooltipState(raw));
 invalid(()=>tooltipState({get content(){throw Error('private data');}}));
 invalid(()=>tooltipState(new Proxy({content:'Help'},{ownKeys(){throw Error('private');}})));
});
test('foreign getters are read exactly once and returned snapshots are independent',()=>{
 const calls={content:0,open:0,disabled:0,placement:0};const state=tooltipState({get content(){calls.content++;return 'Help';},get open(){return ++calls.open===1;},get disabled(){calls.disabled++;return false;},get placement(){return ++calls.placement===1?'top':'bad';}});
 expect(calls).toEqual({content:1,open:1,disabled:1,placement:1});expect(state.open).toBe(true);expect(state.placement).toBe('top');
});
test('typed requests distinguish opening triggers and dismissal reasons, without carrying content',()=>{
 for(const reason of ['hover','focus'])expect(tooltipRequestDetail({open:true,reason})).toEqual({open:true,reason});
 for(const reason of ['leave','blur','escape','press','outside','unavailable'])expect(tooltipRequestDetail({open:false,reason})).toEqual({open:false,reason});
 const raw={open:false,reason:'escape'},detail=tooltipRequestDetail(raw);raw.reason='outside';expect(detail.reason).toBe('escape');expect(Object.isFrozen(detail)).toBe(true);
 for(const value of [null,[],{}, {open:true},{reason:'focus'},{open:'true',reason:'focus'},{open:false,reason:'focus'},{open:true,reason:'escape'},{open:false,reason:'bad'},{open:false,reason:'escape',content:'private'}])invalid(()=>tooltipRequestDetail(value));
 let reads=0;expect(tooltipRequestDetail({open:true,get reason(){return ++reads===1?'focus':'escape';}}).reason).toBe('focus');expect(reads).toBe(1);
});
