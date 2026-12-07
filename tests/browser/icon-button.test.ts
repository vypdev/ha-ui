import {afterEach,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {iconButtonState,IconButtonInputError} from '../../packages/core/src/icon-button-contracts.js';
import {registerIconButton,HaIconButton,type ButtonPressEvent} from '../../packages/core/src/components/icon-button.js';
const native=(host:HaIconButton)=>host.shadowRoot!.querySelector('button')!;
const settle=()=>new Promise<void>(resolve=>setTimeout(resolve,10));
async function mount(){registerIconButton();const form=document.createElement('form'),host=document.createElement('vyp-ha-icon-button');host.state=iconButtonState({label:'Add item'});form.append(host);document.body.append(form);await host.updateComplete;return{form,host};}
afterEach(()=>document.body.replaceChildren());
test('preserves pre-upgrade named icon properties and registers only its own renderer',async()=>{
 const host=document.createElement('vyp-ha-icon-button');host.state=iconButtonState({label:'Add <b>item</b>',pressed:false});host.type='submit';host.name='action';host.value='add';document.body.append(host);expect(customElements.get('vyp-ha-icon-button')).toBeUndefined();registerIconButton();await host.updateComplete;expect(host).toBeInstanceOf(HaIconButton);expect(customElements.get('vyp-ha-button')).toBeUndefined();expect(native(host).getAttribute('aria-label')).toBe('Add <b>item</b>');expect(native(host).title).toBe('Add <b>item</b>');expect(native(host).getAttribute('aria-pressed')).toBe('false');expect(host.hasAttribute('state')).toBe(false);expect(host.shadowRoot!.querySelector('b')).toBeNull();expect(host.submitter!.name).toBe('action');
});
test('has a safe default and validates state before changing accepted presentation',async()=>{
 registerIconButton();const host=new HaIconButton();document.body.append(host);await host.updateComplete;expect(host.state).toMatchObject({label:'Action',iconOnly:true,variant:'plain',size:'large'});const previous=host.state;expect(()=>Reflect.set(host,'state',{label:'Unsafe',iconOnly:false})).toThrow(IconButtonInputError);expect(host.state).toBe(previous);registerIconButton(customElements);expect(registerIconButton()).toBe(HaIconButton);expect(()=>registerIconButton({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
});
test('renders HA circle geometry, inset focus and a real target for custom compact size',async()=>{
 const{host}=await mount();const surface=host.shadowRoot!.querySelector('.surface')!;expect(native(host).getBoundingClientRect().width).toBe(48);expect(surface.getBoundingClientRect().height).toBe(48);expect(getComputedStyle(native(host)).fontSize).toBe('14px');const before=document.createElement('button');before.textContent='Before';document.body.prepend(before);before.focus();await userEvent.keyboard('{Tab}');expect(host.shadowRoot!.activeElement).toBe(native(host));expect(getComputedStyle(surface).outlineOffset).toBe('-4px');
 host.style.setProperty('--ha-icon-button-size','32px');expect(surface.getBoundingClientRect().width).toBe(32);expect(native(host).getBoundingClientRect().width).toBe(44);expect(native(host).getBoundingClientRect().height).toBe(44);
 await userEvent.hover(before);
 expect(getComputedStyle(host, '::after').content).toBe('none');
 await userEvent.hover(host);
 expect(getComputedStyle(host, '::after').content).toBe('""');
 await userEvent.hover(before);
 host.state = iconButtonState({label: 'Add item', pressed: true});
 await host.updateComplete;
 const halo = getComputedStyle(host, '::after');
 expect(halo.content).toBe('""');
 expect(halo.transform).toBe('none');
 expect([halo.width, halo.height, halo.marginInlineStart, halo.marginBlockStart]).toEqual(['32px', '32px', '6px', '6px']);
 expect(host.scrollWidth).toBe(host.clientWidth);
});
test('keeps projected icons decorative, inert and within the icon size hooks',async()=>{
 const{host}=await mount();const icon=document.createElement('button');icon.slot='leading';icon.textContent='Decorative';host.append(icon);await settle();await host.updateComplete;const slot=host.shadowRoot!.querySelector<HTMLSlotElement>('slot[name=leading]')!;expect(slot.assignedElements()).toEqual([icon]);expect(slot.parentElement!.inert).toBe(true);expect(slot.parentElement!.getAttribute('aria-hidden')).toBe('true');expect(host.shadowRoot!.querySelector('.label')!.classList.contains('sr-only')).toBe(true);host.style.setProperty('--mdc-icon-size','20px');expect(slot.parentElement!.getBoundingClientRect().width).toBe(20);
});
test('uses controlled pressed paint without accepting its own intent',async()=>{
 const{host}=await mount();const request=vi.fn();host.addEventListener('ha-press-request',request);host.state=iconButtonState({label:'Pin item',pressed:false});await host.updateComplete;host.click();expect(request).toHaveBeenCalledTimes(1);expect(host.state.pressed).toBe(false);expect(host.hasAttribute('data-selected')).toBe(false);host.state=iconButtonState({label:'Pin item',pressed:true});await host.updateComplete;expect(getComputedStyle(host,'::after').opacity).toBe('0.1');expect(native(host).getAttribute('aria-pressed')).toBe('true');host.disabled=true;await host.updateComplete;expect(getComputedStyle(host,'::after').opacity).toBe('0.1');expect(getComputedStyle(host.shadowRoot!.querySelector('.surface')!).opacity).toBe('1');
});
test('has singular trusted Enter/Space activation, cancelable submission and native submitter identity',async()=>{
 const{form,host}=await mount();host.type='submit';host.name='action';host.value='add';const requests:ButtonPressEvent[]=[],submissions:SubmitEvent[]=[];host.addEventListener('ha-press-request',e=>requests.push(e));form.addEventListener('submit',e=>{e.preventDefault();submissions.push(e as SubmitEvent);});host.focus();await userEvent.keyboard('{Enter}');await settle();await userEvent.keyboard(' ');await settle();expect(requests).toHaveLength(2);expect(submissions).toHaveLength(2);expect(submissions[0].submitter).toBe(host.submitter);expect([...new FormData(form,host.submitter!)]).toEqual([['action','add']]);host.addEventListener('ha-press-request',e=>e.preventDefault(),{once:true});host.click();await settle();expect(requests).toHaveLength(3);expect(submissions).toHaveLength(2);
});
test('retains focus while loading and blocks disabled/fieldset actions with the first-legend exception',async()=>{
 const{form,host}=await mount(),request=vi.fn();host.addEventListener('ha-press-request',request);host.focus();host.state=iconButtonState({label:'Add item',loading:true});await host.updateComplete;expect(host.shadowRoot!.activeElement).toBe(native(host));expect(host.hasAttribute('data-unavailable')).toBe(true);host.click();expect(request).not.toHaveBeenCalled();host.state=iconButtonState({label:'Add item'});await host.updateComplete;expect(host.hasAttribute('data-unavailable')).toBe(false);const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');fieldset.append(legend,host);form.append(fieldset);fieldset.disabled=true;await host.updateComplete;expect(native(host).disabled).toBe(true);expect(host.hasAttribute('data-unavailable')).toBe(true);host.click();expect(request).not.toHaveBeenCalled();legend.append(host);await host.updateComplete;expect(native(host).disabled).toBe(false);expect(host.hasAttribute('data-unavailable')).toBe(false);host.click();expect(request).toHaveBeenCalledTimes(1);
});
test('inherits actual external disclosure targets and clears the relation on teardown',async()=>{
 const{host}=await mount();const panel=document.createElement('section');panel.id='icon-details';document.body.append(panel);host.state=iconButtonState({label:'Details',expanded:false,controlsId:panel.id});await host.updateComplete;expect(native(host).ariaControlsElements).toEqual([panel]);host.state=iconButtonState({label:'Details',expanded:true,controlsId:panel.id});await host.updateComplete;expect(native(host).getAttribute('aria-expanded')).toBe('true');host.remove();expect(native(host).ariaControlsElements??[]).toEqual([]);
});
