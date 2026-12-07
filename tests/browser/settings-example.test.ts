import {afterEach,expect,test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {renderExample,initialArgs} from '../../stories/settings.example.js';
import {registerSettingsSection,registerFormRow,registerPageActions} from '../../packages/core/src/components/settings.js';
import {registerField,type HaTextField} from '../../packages/core/src/components/field.js';
import {registerSwitch,type HaSwitch} from '../../packages/core/src/components/switch.js';
import {registerButton} from '../../packages/core/src/components/button.js';
registerSettingsSection();registerFormRow();registerPageActions();registerField();registerSwitch();registerButton();
afterEach(()=>document.body.replaceChildren());
async function example(patch:Partial<typeof initialArgs>={},globals:Record<string,unknown>={}){document.body.append(renderExample({...initialArgs,...patch},{globals}));await Promise.all(Array.from(document.querySelectorAll('vyp-ha-settings-section,vyp-ha-form-row,vyp-ha-page-actions,vyp-ha-field,vyp-ha-switch,vyp-ha-button')).map(host=>(host as HaTextField).updateComplete));}
test('public settings example accepts actual native edits and switch requests, then submits and resets its form',async()=>{
 await example();const field=document.querySelector<HaTextField>('vyp-ha-field')!,input=field.shadowRoot!.querySelector('input')!,toggle=document.querySelector<HaSwitch>('vyp-ha-switch')!;
 input.focus();await userEvent.clear(input);await userEvent.type(input,'Studio');await field.updateComplete;expect(field.value).toBe('Studio');
 toggle.focus();await userEvent.keyboard(' ');await toggle.updateComplete;expect(toggle.checked).toBe(false);
 await userEvent.click(document.querySelectorAll('vyp-ha-button')[1].shadowRoot!.querySelector<HTMLButtonElement>('button')!);expect(document.querySelector('[role=status]')!.textContent).toBe('Preferences saved in this example.');
 await userEvent.click(document.querySelector('vyp-ha-button')!.shadowRoot!.querySelector<HTMLButtonElement>('button')!);await field.updateComplete;expect(field.value).toBe('Kitchen');expect(document.querySelector('[role=status]')!.textContent).toBe('Ready.');
});
test('localized narrow and pending variants preserve visible errors, long labels and control state',async()=>{
 await example({narrow:true,rtl:true,long:true,prefix:true,invalid:true,pending:true,slim:true,sticky:true},{locale:'es'});
 const form=document.querySelector('form')!,row=document.querySelector('vyp-ha-form-row')!,field=document.querySelector<HaTextField>('vyp-ha-field')!;
 expect(form.lang).toBe('es');expect(form.dir).toBe('rtl');expect(form.style.maxWidth).toBe('320px');expect(row.state!.heading).toContain('todos los ajustes');expect(row.state!.error).toBe('Revisa el nombre antes de guardar.');expect(row.querySelector('[slot=prefix]')).not.toBeNull();expect(field.disabled).toBe(true);expect(document.querySelector('vyp-ha-page-actions')!.state!.sticky).toBe(true);
});
