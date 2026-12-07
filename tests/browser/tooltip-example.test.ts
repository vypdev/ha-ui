import {afterEach,expect,test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {initialArgs,renderExample} from '../../stories/tooltip.example.js';
import {registerTooltip,type HaTooltip} from '../../packages/core/src/components/tooltip.js';
import {registerButton,type HaButton} from '../../packages/core/src/components/button.js';
registerTooltip();registerButton();
afterEach(()=>document.body.replaceChildren());
async function mount(patch:Partial<typeof initialArgs>={},globals:Record<string,unknown>={}){document.body.append(renderExample({...initialArgs,...patch},{globals}));const tooltip=document.querySelector<HaTooltip>('vyp-ha-tooltip')!,button=document.querySelector<HaButton>('vyp-ha-button')!;await tooltip.updateComplete;await button.updateComplete;return{tooltip,button};}
test('the shipped named button receives help only as a description and the app accepts focus and Escape',async()=>{
 const{tooltip,button}=await mount();button.focus();await tooltip.updateComplete;expect(tooltip.state!.open).toBe(true);expect(tooltip.descriptionElement.matches(':popover-open')).toBe(true);const native=button.shadowRoot!.querySelector('button')!;expect(native.ariaDescribedByElements).toEqual([tooltip.descriptionElement]);await expect.element(native).toHaveAccessibleName('Save changes');await userEvent.keyboard('{Escape}');await tooltip.updateComplete;expect(tooltip.state!.open).toBe(false);expect(button.shadowRoot!.activeElement).toBe(native);
});
test('keyboard command acceptance closes help and keeps the accepted command status',async()=>{
 const{tooltip,button}=await mount();button.focus();await tooltip.updateComplete;await userEvent.keyboard('{Enter}');await tooltip.updateComplete;expect(tooltip.state!.open).toBe(false);expect(document.querySelector('[role=status]')!.textContent).toBe('Changes saved.');
});
test('cancellation and disabled help leave the named command usable',async()=>{
 const{tooltip,button}=await mount({cancel:true});button.focus();await tooltip.updateComplete;expect(tooltip.state!.open).toBe(false);expect(document.querySelector('[role=status]')!.textContent).toContain('canceled');document.body.replaceChildren();const disabled=await mount({disabled:true});disabled.button.focus();await disabled.tooltip.updateComplete;expect(disabled.tooltip.descriptionElement.matches(':popover-open')).toBe(false);disabled.button.click();expect(document.querySelector('[role=status]')!.textContent).toBe('Changes saved.');
});
test('Spanish dark RTL long help uses the shipped profile and bounded placement',async()=>{
 const{tooltip,button}=await mount({longHelp:true,rtl:true,placement:'bottom-end'},{locale:'es',theme:'dark',width:'narrow',motion:'reduced'});button.focus();await tooltip.updateComplete;const section=document.querySelector('section')!;expect(section.lang).toBe('es');expect(section.dir).toBe('rtl');expect(section.getAttribute('data-vyp-ha-theme')).toBe('dark');expect(tooltip.descriptionElement.textContent).toContain('Las demás aplicaciones');const box=tooltip.descriptionElement.getBoundingClientRect();expect(box.left).toBeGreaterThanOrEqual(8);expect(box.right).toBeLessThanOrEqual(window.innerWidth-8);expect(tooltip.descriptionElement.dataset.placement).toMatch(/-end$/u);
});
