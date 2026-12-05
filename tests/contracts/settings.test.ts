import {expect,test} from 'vitest';
import {settingsSectionState,formRowState,pageActionsState,SettingsInputError} from '../../packages/core/src/settings-contracts.js';
test('settings records are immutable bounded presentation and preserve literal application text',()=>{
 expect(settingsSectionState({heading:'<b>Settings</b>'})).toEqual({heading:'<b>Settings</b>',description:'',level:2});
 expect(formRowState({heading:'Name'})).toEqual({heading:'Name',description:'',error:'',layout:'auto',slim:false,threeLine:false});
 expect(formRowState({heading:'Version',empty:true}).empty).toBe(true);
 expect(pageActionsState({label:'Actions'})).toEqual({label:'Actions',sticky:false});
 for(const state of [settingsSectionState({heading:'x'.repeat(256),description:'x'.repeat(1024),level:6}),formRowState({heading:'عنوان',description:'تفاصيل',error:'خطأ',layout:'stacked',slim:true,threeLine:true}),pageActionsState({label:'Guardar',sticky:true})])expect(Object.isFrozen(state)).toBe(true);
 expect(formRowState({heading:'Name',layout:'inline'}).layout).toBe('inline');
});
test('all settings contracts reject malformed records and unknown or symbolic keys with bounded diagnostics',()=>{
 for(const parse of [settingsSectionState,formRowState,pageActionsState])for(const raw of [null,[],1,'settings',{extra:true},{[Symbol()]:true}])expect(()=>parse(raw)).toThrow(SettingsInputError);
 const error=new SettingsInputError();expect(error.code).toBe('invalid_settings');expect(error.message).toBe('invalid_settings');
 for(const heading of [undefined,null,'',' ','x'.repeat(257),'\u0085','\ud800'])for(const parse of [settingsSectionState,formRowState])expect(()=>parse({heading})).toThrow('invalid_settings');
 for(const description of [null,42,'x'.repeat(1025)])for(const parse of [settingsSectionState,formRowState])expect(()=>parse({heading:'Settings',description})).toThrow(SettingsInputError);
 for(const level of [1,7,2.5,NaN,Infinity,'2',null])expect(()=>settingsSectionState({heading:'Settings',level})).toThrow(SettingsInputError);
 for(const patch of [{layout:'grid'},{layout:null},{error:'x'.repeat(1025)},{slim:'false'},{threeLine:1},{empty:'true'}])expect(()=>formRowState({heading:'Name',...patch})).toThrow(SettingsInputError);
 for(const patch of [{label:''},{label:'x'.repeat(257)},{sticky:'true'}])expect(()=>pageActionsState({label:'Actions',...patch})).toThrow(SettingsInputError);
});
