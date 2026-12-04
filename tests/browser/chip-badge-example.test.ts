import {afterEach,expect,test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {initialArgs as chipArgs,renderExample as renderChip,renderToolbar} from '../../stories/chip.example.js';
import {initialArgs as badgeArgs,renderExample as renderBadge} from '../../stories/badge.example.js';
import type {HaChip} from '../../packages/core/src/components/chip.js';
import {registerChipSet} from '../../packages/core/src/components/chip-set.js';
import {registerBadge,type HaBadge} from '../../packages/core/src/components/badge.js';
registerChipSet();registerBadge();afterEach(()=>document.body.replaceChildren());
async function chip(patch:Partial<typeof chipArgs>={},globals:Record<string,unknown>={}){document.body.append(renderChip({...chipArgs,...patch},{globals:{motion:'reduced',...globals}}));const host=document.querySelector<HaChip>('vyp-ha-chip')!;await host.updateComplete;return host;}
async function badge(patch:Partial<typeof badgeArgs>={},globals:Record<string,unknown>={}){document.body.append(renderBadge({...badgeArgs,...patch},{globals:{motion:'reduced',...globals}}));const host=document.querySelector<HaBadge>('vyp-ha-badge')!;await host.updateComplete;return host;}
test('the application accepts filter keyboard selection and keeps the existing native control',async()=>{
 const host=await chip(),native=host.focusTarget!;native.focus();await userEvent.keyboard('{Enter}');await host.updateComplete;expect(host.state!.selected).toBe(true);expect(host.focusTarget).toBe(native);expect(document.querySelector('[role=status]')!.textContent).toBe('Selection updated.');await userEvent.keyboard(' ');await host.updateComplete;expect(host.state!.selected).toBe(false);
});
test('the application owns chip removal and can restore its localized example',async()=>{
 const host=await chip({kind:'input',removeOnly:true,longLabel:true,icon:true},{locale:'es',theme:'dark'});expect(host.state!.label).toBe('Preferencias del salón para esta aplicación');const remove=host.shadowRoot!.querySelector<HTMLButtonElement>('.remove')!;await expect.element(remove).toHaveAccessibleName('Quitar Salón');remove.click();expect(host.isConnected).toBe(false);expect(document.querySelector('[role=status]')!.textContent).toBe('Chip eliminado.');document.querySelector<HTMLButtonElement>('button')!.click();const restored=document.querySelector<HaChip>('vyp-ha-chip')!;await restored.updateComplete;expect(restored.state!.kind).toBe('input');expect(document.querySelector('[role=status]')!.textContent).toBe('Preparado.');
});
test('canceled select, primary and removal requests leave the application state intact',async()=>{
 const selected=await chip({cancel:true});selected.click();await selected.updateComplete;expect(selected.state!.selected).toBe(false);document.body.replaceChildren();const input=await chip({kind:'input',cancel:true,rtl:true});input.shadowRoot!.querySelector<HTMLButtonElement>('.remove')!.click();expect(input.isConnected).toBe(true);expect(document.querySelector('[role=status]')!.textContent).toContain('canceled');document.body.replaceChildren();const assist=await chip({kind:'assist'});assist.click();expect(document.querySelector('[role=status]')!.textContent).toBe('Action requested.');
});
test('status and disabled chips stay inert and ignore unrelated selection controls',async()=>{
 const status=await chip({kind:'status',selected:true,icon:true});expect(status.state!.selected).toBe(false);expect(status.shadowRoot!.querySelector('button')).toBeNull();document.body.replaceChildren();const disabled=await chip({disabled:true});disabled.click();expect(document.querySelector('[role=status]')!.textContent).toBe('Ready.');
});
test('the toolbar example keeps the filter and removal decisions with the application',async()=>{
 for(const [locale,rtl,label] of [['en',false,'Area filters'],['es',true,'Filtros de zona']] as const){
  const example=renderToolbar({...chipArgs,rtl},{globals:{locale}});document.body.append(example);
  const group=example.querySelector('vyp-ha-chip-set')!, chips=example.querySelectorAll('vyp-ha-chip');
  await Promise.all([...chips].map(chip=>chip.updateComplete));
  await expect.element(group).toHaveAccessibleName(label);
  expect(group.dir).toBe(rtl?'rtl':'');
  chips[0].click();await chips[0].updateComplete;expect(chips[0].state!.selected).toBe(true);
  chips[2].click();expect(chips[2].isConnected).toBe(true);
  chips[2].shadowRoot!.querySelector<HTMLButtonElement>('.remove')!.click();
  expect(chips[2].isConnected).toBe(false);expect(chips[0].state!.selected).toBe(true);
  example.remove();
 }
});
test('badge native keyboard requests application details while status stays noninteractive',async()=>{
 const command=await badge({action:true,label:true,icon:true});command.focus();await userEvent.keyboard('{Enter}');expect(document.querySelector('[role=status]')!.textContent).toBe('Details requested.');document.body.replaceChildren();const status=await badge();expect(status.shadowRoot!.querySelector('button,[role=button]')).toBeNull();expect(status.state!.value).toBe('Ready');
});
test('icon-only Spanish badge commands and status have explicit names',async()=>{
 const command=await badge({action:true,iconOnly:true,rtl:true},{locale:'es',theme:'dark'});await expect.element(command.focusTarget!).toHaveAccessibleName('Detalles de la aplicación');command.click();expect(document.querySelector('[role=status]')!.textContent).toBe('Detalles solicitados.');document.body.replaceChildren();const status=await badge({iconOnly:true},{locale:'es'});await expect.element(status.shadowRoot!.querySelector<HTMLElement>('[role=img]')!).toHaveAccessibleName('Detalles de la aplicación');
});
test('canceled badge commands report rejection and disabled commands stay silent',async()=>{
 const canceled=await badge({action:true,cancel:true});canceled.click();expect(document.querySelector('[role=status]')!.textContent).toContain('canceled');document.body.replaceChildren();const disabled=await badge({action:true,disabled:true});disabled.click();expect(document.querySelector('[role=status]')!.textContent).toBe('Ready.');
});
