import {expect,test} from 'vitest';
import {interactiveRowState,listState,rowPressDetail,moveListFocus,RowListInputError} from '../../packages/core/src/interactive-row-contracts.js';

const row=(patch:Record<string,unknown>={})=>({id:'general',label:'General',...patch});
const list=(patch:Record<string,unknown>={})=>listState({label:'Configuration',items:[row(),row({id:'disabled',disabled:true}),row({id:'areas',href:'#areas'})],...patch});
test('sidebar appearance preserves the accepted list contract',()=>{
 expect(list()).not.toHaveProperty('appearance');
 const state=list({appearance:'sidebar'});
 expect(listState(state).appearance).toBe('sidebar');
 expect(moveListFocus(state,null,'last')).toBe('areas');
 expect(()=>list({appearance:'unknown'})).toThrow('invalid_list');
});
test('sidebar counters and avatars are bounded, immutable, application-supplied data',()=>{
 const sidebarCount={text:'٩+',description:'تسعة إشعارات جديدة'};
 const sidebarAvatar={initials:'AXL',image:'./profile.png'};
 const item=list({appearance:'sidebar',items:[row({sidebarCount,sidebarAvatar})]}).items[0];
 sidebarCount.text='Updated';sidebarAvatar.initials='Updated';
 expect(item.sidebarCount).toEqual({text:'٩+',description:'تسعة إشعارات جديدة'});
 expect(item.sidebarAvatar).toEqual({initials:'AXL',image:'./profile.png'});
 expect(Object.isFrozen(item.sidebarCount)&&Object.isFrozen(item.sidebarAvatar)).toBe(true);
 expect(interactiveRowState(row({sidebarAvatar:{initials:'HA'}})).sidebarAvatar).toEqual({initials:'HA'});
 for(const count of [false,null,{}, {text:'9+'}, {text:'123456789',description:'Queue'}, {text:'3',description:' '}, {text:'3',description:'x'.repeat(257)}, {text:'3',description:'3 messages',html:true}]){
  expect(()=>interactiveRowState(row({sidebarCount:count}))).toThrow('invalid_interactive_row');
 }
 for(const avatar of [null,{}, {initials:'x'.repeat(13)}, {initials:'\n'}, {initials:'HA',image:'javascript:alert(1)'}, {initials:'HA',image:null}, {initials:'HA',extra:true}]){
  expect(()=>interactiveRowState(row({sidebarAvatar:avatar}))).toThrow('invalid_interactive_row');
 }
});
const invalid=(read:()=>unknown,code='invalid_interactive_row')=>{expect(read).toThrow(RowListInputError);try{read();}catch(error){expect((error as RowListInputError).code).toBe(code);expect((error as Error).message).toBe(code);}};

test('independent actions normalize immutable literal text without changing the passive Row contract',()=>{
 const input=row({description:'Configure <b>literal</b> 🧹'}),state=interactiveRowState(input);input.label='Changed';
 expect(state).toEqual({id:'general',label:'General',description:'Configure <b>literal</b> 🧹',href:null,disabled:false,current:false,pressed:null,iconPath:null});expect(Object.isFrozen(state)).toBe(true);
 expect(interactiveRowState(row({pressed:false})).pressed).toBe(false);expect(interactiveRowState(row({pressed:true,disabled:true})).pressed).toBe(true);
});
test('links use the retained navigation URL and local SVG policy, with explicit current state',()=>{
 for(const href of ['#areas','/config/areas','../detail?id=1','https://example.com/settings','http://localhost/settings'])expect(interactiveRowState(row({href,current:true,disabled:true}))).toMatchObject({href,current:true,disabled:true});
 const path='M12 2L22 22H2Z';expect(interactiveRowState(row({iconPath:path})).iconPath).toBe(path);
 for(const href of ['javascript:alert(1)','data:text/html,test','//example.com','https://user:password@example.com',' /areas','\\areas',17])invalid(()=>interactiveRowState(row({href})));
 for(const patch of [{current:true},{href:'#a',pressed:false},{current:null},{pressed:0},{disabled:'false'},{iconPath:'<svg>'}])invalid(()=>interactiveRowState(row(patch)));
});
test('closed row state bounds identifiers, text, Unicode and unexpected keys',()=>{
 expect(interactiveRowState(row({id:'a'.repeat(128),label:'🧹'.repeat(256),description:'x'.repeat(512)})).id).toHaveLength(128);
 for(const patch of [{id:'a'.repeat(129)},{id:'invalid id'},{id:''},{label:''},{label:'x'.repeat(257)},{description:'x'.repeat(513)},{label:'secret\nlabel'},{label:'\ud800'},{unknown:'secret'}])invalid(()=>interactiveRowState(row(patch)));
 for(const raw of [null,[],{},17,{...row(),[Symbol('extra')]:true}])invalid(()=>interactiveRowState(raw));
 const inherited=Object.create(row());invalid(()=>interactiveRowState(inherited));
 const source=row();Object.defineProperty(source,'label',{get(){throw Error('private data');}});invalid(()=>interactiveRowState(source));
});
test('labeled lists allow mixed native actions/links and freeze independent snapshots',()=>{
 const input=[row(),row({id:'areas',href:'#areas',current:true})],state=listState({label:'Settings',items:input});input[0].label='Changed';input.push(row({id:'extra'}));
 expect(state.kind).toBe('list');expect(state.wrapFocus).toBe(false);expect(state.items).toHaveLength(2);expect(state.items[0].label).toBe('General');expect(Object.isFrozen(state)&&Object.isFrozen(state.items)&&state.items.every(Object.isFrozen)).toBe(true);
 expect(listState({label:'Navigation',kind:'navigation',items:[row({href:'#general'})],wrapFocus:true}).kind).toBe('navigation');expect(listState({label:'Empty',items:[]}).items).toEqual([]);
});
test('list cardinality, duplicate/current identities and navigation semantics are bounded',()=>{
 expect(list({items:Array.from({length:256},(_,index)=>row({id:'item-'+index}))}).items).toHaveLength(256);
 for(const patch of [{items:Array.from({length:257},(_,index)=>row({id:'i'+index}))},{items:[row(),row()]},{items:Array(1)},{items:{}},{items:[row({href:'#a',current:true}),row({id:'b',href:'#b',current:true})]},{kind:'navigation'},{kind:'menu'},{label:''},{wrapFocus:0},{unknown:true}])invalid(()=>list(patch),'invalid_list');
 for(const raw of [null,[],{}, {label:'Missing items'}, {items:[]},{label:'X',items:[],[Symbol('extra')]:true}])invalid(()=>listState(raw),'invalid_list');
});
test('row requests snapshot only bounded identity and activation kind',()=>{
 for(const kind of ['action','navigation']){const raw={id:'general',kind},detail=rowPressDetail(raw);raw.id='changed';expect(detail).toEqual({id:'general',kind});expect(Object.isFrozen(detail)).toBe(true);}
 for(const raw of [null,[],{}, {id:'x'}, {kind:'action'}, {id:'bad id',kind:'action'},{id:'x',kind:'submit'},{id:'x',kind:'action',value:'secret'}, {id:'x',kind:'action',[Symbol('extra')]:1}])invalid(()=>rowPressDetail(raw));
});
test('foreign getters are read once before validation and array traversal stays bounded',()=>{
 let hrefReads=0;const state=interactiveRowState({...row(),get href(){return ++hrefReads===1?'#general':'javascript:changed';}});expect(state.href).toBe('#general');expect(hrefReads).toBe(1);
 let kindReads=0;expect(rowPressDetail({id:'general',get kind(){return ++kindReads===1?'action':'submit';}}).kind).toBe('action');expect(kindReads).toBe(1);
 let itemsReads=0;expect(listState({label:'List',get items(){itemsReads++;return itemsReads===1?[row()]:Array(257);}}).items).toHaveLength(1);expect(itemsReads).toBe(1);
 for(const length of [NaN,-1,1.5,'1',257])invalid(()=>list({items:new Proxy([],{get(target,key,receiver){return key==='length'?length:Reflect.get(target,key,receiver);}})}),'invalid_list');
});
test('vertical focus skips disabled rows, clamps boundaries and has explicit first/last movement',()=>{
 const state=list();expect(moveListFocus(state,'general','next')).toBe('areas');expect(moveListFocus(state,'areas','next')).toBe('areas');expect(moveListFocus(state,'areas','previous')).toBe('general');expect(moveListFocus(state,'general','previous')).toBe('general');expect(moveListFocus(state,'general','last')).toBe('areas');expect(moveListFocus(state,'areas','first')).toBe('general');
 for(const current of [null,'missing','disabled']){expect(moveListFocus(state,current,'next')).toBe('general');expect(moveListFocus(state,current,'previous')).toBe('areas');}
 expect(moveListFocus(list({items:[]} ),null,'next')).toBe(null);expect(moveListFocus(list({items:[row({disabled:true})]}),null,'first')).toBe(null);
});
test('optional wrap and ten-enabled-item page movement follow the pinned list convention',()=>{
 const wrapping=list({wrapFocus:true});expect(moveListFocus(wrapping,'areas','next')).toBe('general');expect(moveListFocus(wrapping,'general','previous')).toBe('areas');
 const state=list({items:Array.from({length:24},(_,index)=>row({id:'i'+index,disabled:index%2===1}))});expect(moveListFocus(state,'i0','next-page')).toBe('i20');expect(moveListFocus(state,'i22','next-page')).toBe('i22');expect(moveListFocus(state,'i22','previous-page')).toBe('i2');expect(moveListFocus(state,'i0','previous-page')).toBe('i0');
 // The original scans at most one complete cycle even when fewer than ten rows are enabled.
 expect(moveListFocus(wrapping,'general','next-page')).toBe('general');expect(moveListFocus(list({items:[row()],wrapFocus:true}),'general','next')).toBe('general');
 for(const [current,move]of [[undefined,'next'],['bad id','next'],[null,'sideways']])invalid(()=>moveListFocus(state,current,move),'invalid_list');
});
