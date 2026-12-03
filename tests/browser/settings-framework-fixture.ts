import {afterEach,expect,test,vi} from 'vitest';
import {page} from 'vitest/browser';
import {settingsSectionState,formRowState,pageActionsState,type SettingsSectionState,type FormRowState,type PageActionsState} from '../../packages/core/src/settings-contracts.js';
import {registerSettingsSection,registerFormRow,registerPageActions} from '../../packages/core/src/components/settings.js';
export interface SettingsOptions{section:SettingsSectionState;row:FormRowState;actions:PageActionsState;project:boolean;onSave:()=>void;}
type Mount={update(patch:Partial<SettingsOptions>):Promise<void>;unmount():Promise<void>;};
export const initialSettings=():SettingsOptions=>({section:settingsSectionState({heading:'General'}),row:formRowState({heading:'Application name',empty:true}),actions:pageActionsState({label:'Form actions'}),project:false,onSave:()=>{}});
export function settingsAdapterCases(mount:(target:HTMLElement,initial:SettingsOptions)=>Promise<Mount>):void{
 afterEach(()=>document.body.replaceChildren());
 test('the actual binding projects controls, updates all shared records and preserves focus and singular native activation',async()=>{
  registerSettingsSection();registerFormRow();registerPageActions();const target=document.createElement('main');target.dataset.testid='settings-app';document.body.append(target);const onSave=vi.fn(),app=await mount(target,{...initialSettings(),onSave});
  try{
   const scope=page.getByTestId('settings-app');await expect.element(scope.getByRole('region',{name:'General'})).toBeVisible();const section=target.querySelector('vyp-ha-settings-section')!,row=target.querySelector('vyp-ha-form-row')!,actions=target.querySelector('vyp-ha-page-actions')!;
   expect(section.hasAttribute('state')||row.hasAttribute('state')||actions.hasAttribute('state')).toBe(false);
   await expect.element(scope.getByText('Application name')).toBeVisible();
   expect(getComputedStyle(row.shadowRoot!.querySelector('[part=content]')!).display).toBe('none');
   await app.update({section:settingsSectionState({heading:'Ajustes',description:'Integración',level:3}),row:formRowState({heading:'Nombre',description:'Solo esta app',error:'Revisa el nombre',layout:'stacked'}),actions:pageActionsState({label:'Guardar cambios',sticky:true}),project:true});
   await expect.element(scope.getByRole('heading',{name:'Ajustes',level:3})).toBeVisible();await expect.element(scope.getByRole('alert')).toHaveTextContent('Revisa el nombre');await expect.element(scope.getByText('Prefix')).toBeVisible();
   await expect.element(scope.getByRole('textbox',{name:'App name'})).toBeVisible();
   const input=target.querySelector('input')!;input.value='Kitchen';input.focus();await app.update({row:formRowState({heading:'Nuevo nombre',layout:'inline'})});expect(target.querySelector('input')).toBe(input);expect(document.activeElement).toBe(input);expect(input.value).toBe('Kitchen');
   const command=scope.getByRole('button',{name:'Save'});await command.click();expect(onSave).toHaveBeenCalledTimes(1);expect(target.querySelector('vyp-ha-settings-section')).toBe(section);expect(target.querySelector('vyp-ha-form-row')).toBe(row);expect(target.querySelector('vyp-ha-page-actions')).toBe(actions);
   await app.update({project:false});await expect.element(command).not.toBeInTheDocument();await expect.element(scope.getByText('Prefix')).not.toBeInTheDocument();
  }finally{await app.unmount();}
  expect(target.querySelector('vyp-ha-settings-section')).toBeNull();
 });
}
