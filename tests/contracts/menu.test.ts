import {expect,test} from 'vitest';
import {menuState,menuRequestDetail,menuSelectDetail,moveMenuFocus,findMenuItem,MenuInputError} from '../../packages/core/src/menu-contracts.js';
const items=[{id:'one',label:'Áreas'},{id:'off',label:'Disabled',disabled:true},{id:'two',label:'Backup'},{id:'three',label:'Browse',href:'#browse',current:true},{id:'danger',label:'Delete',danger:true}];
const input=(patch:Record<string,unknown>={})=>({label:'Application commands',items,...patch});
const invalid=(read:()=>unknown)=>{expect(read).toThrow(MenuInputError);try{read();}catch(error){expect((error as Error).message).toBe('invalid_menu');expect((error as MenuInputError).code).toBe('invalid_menu');}};
test('menu snapshots literal named commands and links without accepting visibility or business operations',()=>{
 const original={label:'Actions <b>literal</b> 🧹',items:items.map(item=>({...item}))},state=menuState(original);original.label='Changed';original.items[0].label='Changed';
 expect(state.label).toBe('Actions <b>literal</b> 🧹');expect(state.items[0].label).toBe('Áreas');expect(state).toMatchObject({open:false,disabled:false,placement:'bottom-start',trigger:'icon'});expect(Object.isFrozen(state)&&Object.isFrozen(state.items)&&state.items.every(Object.isFrozen)).toBe(true);
 expect(state.items[3]).toMatchObject({href:'#browse',current:true,disabled:false});expect(state.items[4].danger).toBe(true);
 expect(menuState(input({open:true,disabled:true,trigger:'button'}))).toMatchObject({open:true,disabled:true,trigger:'button'});
 for(const placement of ['bottom-start','bottom-end','top-start','top-end'])expect(menuState(input({placement})).placement).toBe(placement);
});
test('the closed state rejects malformed or hostile input with a bounded error',()=>{
 for(const raw of [null,7,[],{},Object.create(input()),input({label:''}),input({label:'private\nhelp'}),input({label:'\ud800'}),input({label:'x'.repeat(257)}),input({open:1}),input({disabled:'false'}),input({placement:'left'}),input({trigger:'custom'}),input({secret:'private'}),input({[Symbol('extra')]:1}),input({items:[]}),input({items:{}}),input({items:new Array(1)}),input({items:Array.from({length:257},(_,i)=>({id:String(i),label:'Item'}))}),input({items:[items[0],items[0]]}),input({items:[{id:'one',label:'Item',danger:1}]}),input({items:[{id:'one',label:'Item',extra:1}]}),input({items:[{id:'one',label:'Item',href:'javascript:secret()'}]}),input({items:[{id:'one',label:'Item',current:true}]}),input({items:[{id:'one',label:'One',href:'#one',current:true},{id:'two',label:'Two',href:'#two',current:true}]})])invalid(()=>menuState(raw));
 invalid(()=>menuState(new Proxy(input(),{ownKeys(){throw Error('private');}})));invalid(()=>menuState({label:'Actions',get items(){throw Error('private');}}));
 invalid(()=>menuState(input({items:new Proxy(items,{get(target,key,receiver){return key==='length'?NaN:Reflect.get(target,key,receiver);}})})));
});
test('foreign values are read once and the maximum item count remains bounded',()=>{
 const calls={label:0,items:0,itemLabel:0,length:0};const source=new Proxy([{id:'one',get label(){calls.itemLabel++;return 'One';}}],{get(target,key,receiver){if(key==='length')calls.length++;return Reflect.get(target,key,receiver);}});
 const state=menuState({get label(){calls.label++;return 'Actions';},get items(){calls.items++;return source;}});expect(calls).toEqual({label:1,items:1,itemLabel:1,length:1});expect(state.items[0].label).toBe('One');
 expect(menuState(input({items:Array.from({length:256},(_,index)=>({id:'i'+index,label:'Item '+index}))})).items).toHaveLength(256);
});
test('menu presentation accepts grouped items and a link-only navigation chevron',()=>{
 const next=menuState(input({items:[
  {id:'details',label:'Details',href:'#details',navigationChevron:true},
  {id:'reload',label:'Reload',separatorBefore:true},
  {id:'edit',label:'Edit',separatorBefore:false,navigationChevron:false},
 ]}));
 expect(next.items[0].navigationChevron).toBe(true);
 expect(next.items[1].separatorBefore).toBe(true);
 expect(next.items[2]).not.toHaveProperty('separatorBefore');
 expect(next.items[2]).not.toHaveProperty('navigationChevron');
 expect(menuState(next)).toEqual(next);
 for(const patch of [{separatorBefore:1},{navigationChevron:'true'},{navigationChevron:true}]){
  invalid(()=>menuState(input({items:[{id:'one',label:'Item',...patch}]})));
 }
});
test('menu choices snapshot one accepted checked command',()=>{
 const first={id:'area',label:'Area',description:'Ascending',checked:true},second={id:'none',label:'No grouping',checked:false};
 const state=menuState(input({items:[first,second]}));
 expect(state.items.map(item=>item.checked)).toEqual([true,false]);
 expect(state.items[0].description).toBe('Ascending');
 expect(state.items[1]).not.toHaveProperty('description');
 expect(menuState(state)).toEqual(state);
 for(const choices of [[{...first,checked:'true'}],[{...first,href:'#area'}],[first,{...second,checked:true}]]){
  invalid(()=>menuState(input({items:choices})));
 }
 for(const description of ['', 'Sort\norder', 'x'.repeat(257), 2]){
  invalid(()=>menuState(input({items:[{...first,description}]})));
 }
});
test('vertical focus wraps and skips disabled entries without invoking or selecting anything',()=>{
 expect(moveMenuFocus(input(),null,'first')).toBe('one');expect(moveMenuFocus(input(),null,'last')).toBe('danger');expect(moveMenuFocus(input(),'one','next')).toBe('two');expect(moveMenuFocus(input(),'two','previous')).toBe('one');expect(moveMenuFocus(input(),'danger','next')).toBe('one');expect(moveMenuFocus(input(),'one','previous')).toBe('danger');expect(moveMenuFocus(input(),'off','next')).toBe('two');expect(moveMenuFocus(input(),'gone','next')).toBe('one');expect(moveMenuFocus(input(),'gone','previous')).toBe('danger');expect(moveMenuFocus(input({items:items.map(item=>({...item,disabled:true}))}),'one','next')).toBe(null);
 for(const [current,move]of [[null,'page'],['','next'],[7,'previous'],['\ud800','first']])invalid(()=>moveMenuFocus(input(),current,move));
});
test('literal prefix search is accent-insensitive and cycles after the current item',()=>{
 expect(findMenuItem(input(),null,'a')).toBe('one');expect(findMenuItem(input(),'one','b')).toBe('two');expect(findMenuItem(input(),'two','b')).toBe('three');expect(findMenuItem(input(),'three','b')).toBe('two');expect(findMenuItem(input(),null,'BRO')).toBe('three');expect(findMenuItem(input(),null,'disabled')).toBe(null);expect(findMenuItem(input(),null,'absent')).toBe(null);
 for(const [current,query]of [[null,''],[null,' '],[null,7],[null,'x'.repeat(257)],['','a']])invalid(()=>findMenuItem(input(),current,query));
});
test('typed open and selection requests snapshot identifiers and carry no application data',()=>{
 for(const reason of ['trigger','keyboard'])expect(menuRequestDetail({open:true,reason})).toEqual({open:true,reason});
 for(const reason of ['trigger','keyboard','escape','outside','blur','select','unavailable'])expect(menuRequestDetail({open:false,reason})).toEqual({open:false,reason});
 for(const raw of [null,[],{}, {open:1,reason:'trigger'},{open:true,reason:'escape'},{open:false,reason:'bad'},{open:false,reason:'escape',secret:'private'}])invalid(()=>menuRequestDetail(raw));
 const raw={id:'one',kind:'action'},detail=menuSelectDetail(raw);raw.id='two';expect(detail).toEqual({id:'one',kind:'action'});expect(Object.isFrozen(detail)).toBe(true);expect(menuSelectDetail({id:'three',kind:'navigation'}).kind).toBe('navigation');
 for(const raw of [null,[],{}, {id:'one',kind:'operation'},{id:'one',kind:'action',secret:'private'}])invalid(()=>menuSelectDetail(raw));
});
