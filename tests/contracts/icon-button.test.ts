import {expect,test} from 'vitest';
import {iconButtonState,IconButtonInputError} from '../../packages/core/src/icon-button-contracts.js';
test('requires a frozen named icon command with fixed toolbar presentation and inert text',()=>{
 const state=iconButtonState({label:'Add <b>item</b>'});expect(state.label).toBe('Add <b>item</b>');expect(state.variant).toBe('plain');expect(state.size).toBe('large');expect(state.iconOnly).toBe(true);expect(state.pressed).toBeNull();expect(Object.isFrozen(state)).toBe(true);expect(iconButtonState(state)).toEqual(state);
 const controlled=iconButtonState({label:'Details',pressed:true,loading:true,loadingLabel:'Cargando…',expanded:false,controlsId:'details'});expect(controlled).toMatchObject({pressed:true,loading:true,loadingLabel:'Cargando…',expanded:false,controlsId:'details'});
});
for(const raw of [null,undefined,[],true,()=>{},'label',{}, {label:''},{label:'x',foreign:true},{label:'x',[Symbol('foreign')]:true},{label:'x',variant:'primary'},{label:'x',size:'small'},{label:'x',iconOnly:false},{label:'x',loading:1},{label:'x',pressed:'true'},{label:'x',expanded:true},{label:'x',expanded:null,controlsId:'details'},{label:'x',controlsId:'private\nvalue'},{label:'x',loadingLabel:''},{label:'\ud800'},{label:'x'.repeat(257)}])test('rejects invalid or non-icon configuration with a bounded diagnostic '+String(raw),()=>{
 try{iconButtonState(raw);throw Error('accepted');}catch(error){expect(error).toBeInstanceOf(IconButtonInputError);expect((error as IconButtonInputError).code).toBe('invalid_icon_button');expect((error as Error).message).toBe('invalid_icon_button');expect((error as Error).name).toBe('IconButtonInputError');}
});
