/// <reference types="vite/client" />
import {afterEach,beforeAll,expect,test} from 'vitest';
import {userEvent} from 'vitest/browser';
import theme from '../../packages/core/styles/theme.css?inline';
import roboto from '../../packages/core/styles/fonts/Roboto-Regular.woff2?url';
import {registerTextArea} from '../../packages/core/src/components/textarea.js';
import {textAreaState} from '../../packages/core/src/textarea-contracts.js';
beforeAll(async()=>{const font=new FontFace('Roboto',`url("${roboto}")`);await font.load();document.fonts.add(font);});
afterEach(()=>document.body.replaceChildren());
async function mount(patch:Record<string,unknown>={},value='',appearance='light'){
 registerTextArea();const sheet=document.createElement('style');sheet.textContent=theme;document.body.append(sheet);
 const root=document.createElement('main');root.dataset.vypHaContext='standalone';root.dataset.vypHaTheme=appearance;root.dataset.vypHaMotion='reduced';root.style.width='400px';
 const field=document.createElement('vyp-ha-textarea');field.state=textAreaState({label:'Description',...patch});field.value=value;root.append(field);document.body.append(root);await field.updateComplete;
 return {root,field,input:field.shadowRoot!.querySelector('textarea')!,label:field.shadowRoot!.querySelector('label')!,surface:field.shadowRoot!.querySelector<HTMLElement>('[part=control]')!};
}
// Independent original measurements: docs/evidence/textarea-reference.json.
test.each(['light','dark'])('retains original four-row geometry and floating label in %s',async appearance=>{
 const {field,input,label,surface}=await mount({},'',appearance);
 expect(input.rows).toBe(4);expect(getComputedStyle(input).resize).toBe('none');expect(surface.getBoundingClientRect().height).toBeCloseTo(121.59375,1);expect(input.getBoundingClientRect().height).toBeCloseTo(89.59375,1);
 expect(getComputedStyle(label).fontSize).toBe('14px');expect(getComputedStyle(label).paddingTop).toBe('16px');expect(getComputedStyle(label).lineHeight).toBe('16.8px');
 field.focus();expect(getComputedStyle(label).fontSize).toBe('10px');expect(getComputedStyle(label).paddingTop).toBe('8px');expect(getComputedStyle(surface,'::after').height).toBe('2px');
 field.blur();field.value='Fictional description\nSecond line';await field.updateComplete;expect(getComputedStyle(label).fontSize).toBe('10px');expect(surface.getBoundingClientRect().height).toBeCloseTo(121.59375,1);
});
test('placeholder, disabled and invalid states match the independently captured original colors',async()=>{
 const {field,input,label,surface}=await mount({placeholder:'Describe it'});expect(getComputedStyle(label).fontSize).toBe('10px');
 field.disabled=true;await field.updateComplete;expect(input.disabled).toBe(true);expect(getComputedStyle(surface).backgroundColor).toBe('rgb(204, 204, 204)');expect(getComputedStyle(surface).opacity).toBe('0.5');
 field.disabled=false;field.state=textAreaState({label:'Description',error:'Review this value'});await field.updateComplete;
 expect(getComputedStyle(label).color).toBe('rgb(220, 49, 70)');expect(field.shadowRoot!.getElementById('error')!.textContent).toBe('Review this value');
 expect(getComputedStyle(surface,'::after').height).toBe('1px');
 field.focus();expect(getComputedStyle(surface,'::after').height).toBe('2px');
 field.blur();expect(getComputedStyle(surface,'::after').height).toBe('1px');
 field.readOnly=true;await field.updateComplete;expect(input.readOnly).toBe(true);expect(input.value).toBe('');
});
test('uses the HA hint color and reserves the required hint row in dark RTL',async()=>{
 const {root,field,surface}=await mount({required:true},'','dark');
 root.dir='rtl';
 expect(field.getBoundingClientRect().height-surface.getBoundingClientRect().height).toBe(20);
 field.state=textAreaState({label:'Description',description:'Use plain text'});await field.updateComplete;
 const help=field.shadowRoot!.getElementById('help')!;
 expect(getComputedStyle(help).color).toBe('rgb(204, 204, 204)');
 expect(field.getBoundingClientRect().right-help.getBoundingClientRect().right).toBe(12);
 field.style.setProperty('--vyp-ha-text-secondary','#abcdef');
 expect(getComputedStyle(help).color).toBe('rgb(171, 205, 239)');
});
test.each(['none','vertical','horizontal','both'])('supports native %s resizing and explicit three rows without losing controlled editing',async resize=>{
 const {field,input,surface}=await mount({resize,rows:3},'First\n😀');expect(input.rows).toBe(3);expect(getComputedStyle(input).resize).toBe(resize);expect(surface.getBoundingClientRect().height).toBeCloseTo(99.1875,1);
 field.addEventListener('ha-value-request',event=>{field.value=event.detail.value;});await userEvent.fill(input,'Literal 😀\nNew line');expect(field.value).toBe('Literal 😀\nNew line');
});
test('auto grows, caps, shrinks and remeasures wrapping after container changes and remount',async()=>{
 const {root,field,input}=await mount({resize:'auto',rows:3},'Short');const initial=input.getBoundingClientRect().height;
 field.value=Array.from({length:30},(_,index)=>'Fictional line '+index).join('\n');await field.updateComplete;expect(input.getBoundingClientRect().height).toBe(200);expect(input.scrollHeight).toBeGreaterThan(200);
 field.value='Short';await field.updateComplete;expect(input.getBoundingClientRect().height).toBeCloseTo(initial,1);
 field.value='Words that wrap within the current container. '.repeat(12);await field.updateComplete;const wide=input.getBoundingClientRect().height;root.style.width='200px';await expect.poll(()=>input.getBoundingClientRect().height).toBeGreaterThanOrEqual(wide);
 field.style.setProperty('--ha-textarea-max-height','100px');await expect.poll(()=>input.getBoundingClientRect().height).toBe(100);
 field.remove();root.append(field);await field.updateComplete;expect(input.getBoundingClientRect().height).toBe(100);
 field.state=textAreaState({label:'Description',resize:'none',rows:3});await field.updateComplete;expect(input.style.height).toBe('');expect(input.rows).toBe(3);
});
