import {afterEach,expect,test} from 'vitest';
import {page,userEvent} from 'vitest/browser';
import {settingsSectionState,formRowState,pageActionsState} from '../../packages/core/src/settings-contracts.js';
import {registerSettingsSection,registerFormRow,registerPageActions} from '../../packages/core/src/components/settings.js';
registerSettingsSection();registerFormRow();registerPageActions();
afterEach(()=>document.body.replaceChildren());
test('unconfigured settings components expose no empty landmarks, then render literal named content',async()=>{
 const section=document.createElement('vyp-ha-settings-section'),row=document.createElement('vyp-ha-form-row'),actions=document.createElement('vyp-ha-page-actions');document.body.append(section,row,actions);
 await Promise.all([section.updateComplete,row.updateComplete,actions.updateComplete]);
 expect(section.shadowRoot!.querySelector('section')).toBeNull();expect(row.shadowRoot!.querySelector('.row')).toBeNull();expect(actions.shadowRoot!.querySelector('[role=group]')).toBeNull();
 section.state=settingsSectionState({heading:'<b>General</b>',description:'Application preferences',level:3});row.state=formRowState({heading:'Name',description:'This app only',error:'Review the name',layout:'stacked',slim:true,threeLine:true});actions.state=pageActionsState({label:'Save preferences',sticky:true});
 await Promise.all([section.updateComplete,row.updateComplete,actions.updateComplete]);
 await expect.element(page.getByRole('region',{name:'<b>General</b>'})).toBeVisible();await expect.element(page.getByRole('heading',{level:3,name:'<b>General</b>'})).toBeVisible();
 expect(section.shadowRoot!.querySelector('b')).toBeNull();await expect.element(page.getByRole('alert')).toHaveTextContent('Review the name');await expect.element(page.getByRole('group',{name:'Save preferences'})).toBeVisible();
 expect(actions.hasAttribute('data-sticky')).toBe(true);expect(getComputedStyle(actions).position).toBe('sticky');
 for(const host of [section,row,actions]){const original=host.state;expect(()=>{host.state={} as never;}).toThrow('invalid_settings');expect(host.state).toBe(original);host.hidden=true;expect(getComputedStyle(host).display).toBe('none');}
});
test('settings form projection preserves native labels, values, field ownership, focus and tab order through updates',async()=>{
 const form=document.createElement('form'),section=document.createElement('vyp-ha-settings-section'),row=document.createElement('vyp-ha-form-row'),actions=document.createElement('vyp-ha-page-actions');
 section.state=settingsSectionState({heading:'General'});row.state=formRowState({heading:'Display name',description:'Visible inside this integration',layout:'inline'});actions.state=pageActionsState({label:'Form actions'});
 const label=document.createElement('label'),input=document.createElement('input'),save=document.createElement('button');label.textContent='Application name';input.name='name';input.value='Kitchen';label.append(input);save.textContent='Save';save.type='submit';
 row.append(label);actions.append(save);section.append(row,actions);form.append(section);document.body.append(form);await Promise.all([section.updateComplete,row.updateComplete,actions.updateComplete]);
 input.focus();await expect.element(page.getByRole('textbox',{name:'Application name'})).toBeVisible();expect(document.activeElement).toBe(input);
 row.state=formRowState({heading:'Nombre para mostrar',description:'Solo en esta integración',error:'Revisa el nombre',layout:'stacked'});section.state=settingsSectionState({heading:'Ajustes',level:4});actions.state=pageActionsState({label:'Guardar cambios'});
 await Promise.all([section.updateComplete,row.updateComplete,actions.updateComplete]);
 expect(document.activeElement).toBe(input);expect(new FormData(form).get('name')).toBe('Kitchen');expect(input.form).toBe(form);expect(input.labels![0]).toBe(label);expect(input.hasAttribute('aria-labelledby')).toBe(false);
 await userEvent.keyboard('{Tab}');expect(document.activeElement).toBe(save);let submitted=0;form.onsubmit=event=>{event.preventDefault();submitted++;};await userEvent.keyboard('{Enter}');expect(submitted).toBe(1);
 expect(row.children[0]).toBe(label);expect(actions.children[0]).toBe(save);expect(row.shadowRoot!.querySelector('.body')!.hasAttribute('data-two-line')).toBe(true);
 row.state=formRowState({heading:'Name'});section.state=settingsSectionState({heading:'General'});await Promise.all([section.updateComplete,row.updateComplete]);expect(row.shadowRoot!.querySelector('[part=description],[part=error]')).toBeNull();expect(section.shadowRoot!.querySelector('[part=description]')).toBeNull();expect(section.shadowRoot!.querySelector('section')!.hasAttribute('aria-describedby')).toBe(false);
});
test('container reflow supports long RTL content at 320px and retains explicit layout and density',async()=>{
 const row=document.createElement('vyp-ha-form-row');row.dir='rtl';row.style.width='640px';row.state=formRowState({heading:'إعدادات التطبيق '.repeat(8),description:'وصف الإعدادات '.repeat(12)});const input=document.createElement('input');input.setAttribute('aria-label','الاسم');row.append(input);document.body.append(row);await row.updateComplete;
 const surface=row.shadowRoot!.querySelector<HTMLElement>('.row')!,body=row.shadowRoot!.querySelector<HTMLElement>('.body')!,content=row.shadowRoot!.querySelector<HTMLElement>('.content')!;
 expect(getComputedStyle(surface).flexDirection).toBe('row');expect(getComputedStyle(body).minHeight).toBe('72px');expect(getComputedStyle(content).paddingTop).toBe('16px');input.focus();
 row.style.width='320px';expect(getComputedStyle(surface).flexDirection).toBe('column');expect(row.scrollWidth).toBe(320);expect(document.activeElement).toBe(input);expect(getComputedStyle(content).paddingTop).toBe('0px');expect(input.getBoundingClientRect().width).toBe(288);
 row.state=formRowState({heading:'Name',layout:'inline',threeLine:true});await row.updateComplete;expect(getComputedStyle(surface).flexDirection).toBe('row');expect(getComputedStyle(body).minHeight).toBe('104px');
 row.state=formRowState({heading:'Name',layout:'stacked',slim:true});await row.updateComplete;expect(getComputedStyle(surface).paddingTop).toBe('0px');expect(getComputedStyle(body).minHeight).toBe('0px');
 row.state=formRowState({heading:'Name',slim:true});await row.updateComplete;expect(getComputedStyle(surface).paddingBottom).toBe('0px');
});
test('all explicit settings registrations reuse canonical definitions and reject foreign constructors',()=>{
 class Foreign extends HTMLElement{}const registry={get:()=>Foreign} as unknown as CustomElementRegistry;
 for(const register of [registerSettingsSection,registerFormRow,registerPageActions]){expect(register()).toBe(register(customElements));expect(()=>register(registry)).toThrow(/registration conflict/u);}
});
