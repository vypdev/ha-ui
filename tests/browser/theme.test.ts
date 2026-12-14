/// <reference types="vite/client" />
import {afterEach,expect,test} from 'vitest';
import axe from 'axe-core';
import {textFieldState,textAreaState,selectState,checkboxState,feedbackState} from '../../packages/core/src/index.js';
import {userEvent} from 'vitest/browser';
import theme from '../../packages/core/styles/theme.css?inline';
import {registerButton} from '../../packages/core/src/components/button.js';
import {buttonState} from '../../packages/core/src/button-contracts.js';
import {registerField} from '../../packages/core/src/components/field.js';
import {registerTextArea} from '../../packages/core/src/components/textarea.js';
import {registerSelect} from '../../packages/core/src/components/select.js';
import {registerCheckbox} from '../../packages/core/src/components/checkbox.js';
import {registerCard} from '../../packages/core/src/components/card.js';
import {cardState} from '../../packages/core/src/card-contracts.js';
import {registerGrid,registerRow} from '../../packages/core/src/components/layout.js';
import {registerFeedback} from '../../packages/core/src/components/feedback.js';
import {registerTabs} from '../../packages/core/src/components/tabs.js';
import {registerDialog} from '../../packages/core/src/components/dialog.js';
import {registerTile} from '../../packages/core/src/components/dashboard.js';
import {tileState} from '../../packages/core/src/dashboard-contracts.js';
import {mountAppearance} from '../../packages/core/src/appearance.js';

afterEach(()=>document.body.replaceChildren());
function root(context='standalone',appearance='light',profile='ha'){
 const style=document.createElement('style');style.textContent=theme;document.body.append(style);
 const element=document.createElement('main');element.dataset.vypHaContext=context;element.dataset.vypHaTheme=appearance;element.dataset.vypHaProfile=profile;document.body.append(element);return element;
}
async function button(holder:HTMLElement,variant='primary'){
 registerButton();const element=document.createElement('vyp-ha-button');element.state=buttonState({label:'Save',variant});holder.append(element);await element.updateComplete;return element;
}
const surface=(element:HTMLElement)=>element.shadowRoot!.querySelector<HTMLElement>('[part=surface]')!;
test('scopes exact HA light/dark surfaces without changing the document or an embedded host',async()=>{
 const before=getComputedStyle(document.body).backgroundColor;
 const light=root(),dark=root('standalone','dark');
 expect(getComputedStyle(light).backgroundColor).toBe('rgb(250, 250, 250)');expect(getComputedStyle(dark).backgroundColor).toBe('rgb(17, 17, 17)');
 expect(getComputedStyle(light).getPropertyValue('--ha-color-primary-40').trim()).toBe('#009ac7');
 expect(getComputedStyle(document.body).backgroundColor).toBe(before);
 const embedded=root('embedded');embedded.style.cssText='--primary-color:rgb(80,30,140);--primary-text-color:rgb(10,20,30);--primary-font-family:monospace';
 const control=await button(embedded);expect(getComputedStyle(surface(control)).backgroundColor).toBe('rgb(80, 30, 140)');expect(getComputedStyle(control).fontFamily).toBe('monospace');
 expect(getComputedStyle(embedded).getPropertyValue('--ha-color-primary-40')).toBe('');
});
test('consumer hooks override versioned defaults and adjacent subtrees stay independent',async()=>{
 const a=root(),b=root('standalone','dark');a.style.setProperty('--vyp-ha-primary','rgb(80,30,140)');
 const first=await button(a),second=await button(b);expect(getComputedStyle(surface(first)).backgroundColor).toBe('rgb(80, 30, 140)');
 expect(getComputedStyle(surface(second)).backgroundColor).toBe('rgb(0, 154, 199)');
 a.dataset.vypHaTheme='dark';expect(getComputedStyle(a).backgroundColor).toBe('rgb(17, 17, 17)');expect(getComputedStyle(surface(first)).backgroundColor).toBe('rgb(80, 30, 140)');
 expect(getComputedStyle(b).getPropertyValue('--vyp-ha-primary')).toBe('');
});
test('active cover tiles use the current standalone state color and honor host overrides',async()=>{
 registerTile();
 const light=root(),dark=root('standalone','dark'),embedded=root('embedded');
 const host=document.createElement('section');
 host.style.setProperty('--state-cover-active-color','#c37850');
 host.append(embedded);
 document.body.append(host);

 const [lightTile,darkTile,embeddedTile]=[light,dark,embedded].map(holder=>{
  const tile=document.createElement('vyp-ha-tile');
  tile.state=tileState({id:'cover',label:'Living room blind',active:true,iconPath:'M3 3H21V5H3Z'});
  tile.style.setProperty('--tile-color','var(--state-cover-active-color)');
  holder.append(tile);
  return tile;
 });
 await Promise.all([lightTile,darkTile,embeddedTile].map(tile=>tile.updateComplete));
 const iconColor=(tile:HTMLElement)=>getComputedStyle(tile.shadowRoot!.querySelector('.icon-shape')!).color;
 expect(iconColor(lightTile)).toBe('rgb(33, 150, 243)');
 expect(iconColor(darkTile)).toBe('rgb(33, 150, 243)');
 expect(iconColor(embeddedTile)).toBe('rgb(195, 120, 80)');

 light.style.setProperty('--state-cover-active-color','var(--purple-color)');
 expect(iconColor(lightTile)).toBe('rgb(146, 107, 199)');
 expect(iconColor(darkTile)).toBe('rgb(33, 150, 243)');
});
test('applies HA scrollbars to the standalone root while respecting embedded scrolling',()=>{
 const section=root();
 const documentRoot=document.documentElement;
 const width=getComputedStyle(documentRoot).scrollbarWidth;
 const snapshot={version:1,revision:0,locale:'en',theme:'light'};
 const inspect=(element:HTMLElement)=>{
  const {scrollbarWidth,scrollbarColor}=getComputedStyle(element);
  return [scrollbarWidth,scrollbarColor];
 };
 expect(getComputedStyle(documentRoot).scrollbarWidth).toBe(width);
 expect(inspect(section)).toEqual(['thin','rgb(194, 194, 194) rgba(0, 0, 0, 0)']);
 section.dataset.vypHaContext='embedded';
 expect(inspect(section)).toEqual(inspect(documentRoot));

 const appearance=mountAppearance(documentRoot,'standalone',snapshot);
 try{
  expect(inspect(documentRoot)).toEqual(['thin','rgb(194, 194, 194) rgba(0, 0, 0, 0)']);
  appearance.update({...snapshot,revision:1,theme:'dark'});
  expect(inspect(documentRoot)).toEqual(['thin','rgb(110, 110, 110) rgba(0, 0, 0, 0)']);
 }finally{appearance.dispose();}
 expect(getComputedStyle(documentRoot).scrollbarWidth).toBe(width);
});
test('role and body font aliases and size scale reach every public family consistently',async()=>{
 registerField();registerTextArea();registerSelect();registerCheckbox();registerCard();registerGrid();registerRow();registerFeedback();registerTabs();registerDialog();
 const holder=root();holder.style.cssText='--ha-font-family-body:monospace;--ha-font-size-scale:1.25';
 const selected=document.createElement('vyp-ha-select');selected.state=selectState({label:'Period',options:[{value:'day',label:'Every day'}]});selected.value='day';
 const controls=[await button(holder),document.createElement('vyp-ha-field'),document.createElement('vyp-ha-textarea'),selected,document.createElement('vyp-ha-checkbox'),document.createElement('vyp-ha-card'),document.createElement('vyp-ha-row'),document.createElement('vyp-ha-feedback'),document.createElement('vyp-ha-tabs'),document.createElement('vyp-ha-dialog')];
 holder.append(...controls);await Promise.all(controls.map(item=>item.updateComplete));
 for(const item of controls){expect(getComputedStyle(item).fontFamily,item.tagName).toBe('monospace');expect(getComputedStyle(item).fontSize,item.tagName).toBe('17.5px');}
 expect(getComputedStyle(selected.shadowRoot!.querySelector('.overline')!).fontFamily).toBe('monospace');expect(getComputedStyle(selected.shadowRoot!.querySelector('.overline')!).fontSize).toBe('15px');expect(getComputedStyle(selected.shadowRoot!.querySelector('.overline')!).lineHeight).toBe('23px');
 holder.style.setProperty('--mdc-typography-caption-font-family','serif');expect(getComputedStyle(selected.shadowRoot!.querySelector('.overline')!).fontFamily).toBe('serif');holder.style.removeProperty('--mdc-typography-caption-font-family');
 holder.style.setProperty('--ha-font-family-action','serif');expect(getComputedStyle(controls[0]).fontFamily).toBe('serif');expect(getComputedStyle(controls[8]).fontFamily).toBe('serif');
 holder.style.setProperty('--ha-font-family-heading','cursive');const card=controls[5];card.state=cardState({title:'Heading'});await card.updateComplete;expect(getComputedStyle(card.shadowRoot!.querySelector('.heading')!).fontFamily).toBe('cursive');
 holder.style.setProperty('--vyp-ha-font-family','sans-serif');for(const item of controls)expect(getComputedStyle(item).fontFamily).toBe('sans-serif');
});
test('explicit reduced motion pauses loading animation and keeps status, keyboard focus and RTL geometry',async()=>{
 const holder=root();holder.dataset.vypHaMotion='reduced';holder.dir='rtl';const control=await button(holder);control.state=buttonState({label:'Save',loading:true});await control.updateComplete;
 const spinner=control.shadowRoot!.querySelector<SVGSVGElement>('.spinner svg')!;expect(getComputedStyle(spinner).animationPlayState).toBe('paused');expect(control.shadowRoot!.querySelector('button')!.getAttribute('aria-busy')).toBe('true');
 control.state=buttonState({label:'Save'});await control.updateComplete;await userEvent.tab();expect(getComputedStyle(surface(control)).outlineStyle).toBe('solid');expect(getComputedStyle(control).direction).toBe('rtl');
 expect(control.shadowRoot!.querySelector('button')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
});
test('the accessible profile is explicit and leaves the exact palette independently available',async()=>{
 const exact=root(),adapted=root('standalone','light','accessible'),dark=root('standalone','dark','accessible');
 const originals=await button(exact),light=await button(adapted),night=await button(dark);
 expect(getComputedStyle(surface(originals)).backgroundColor).toBe('rgb(0, 154, 199)');expect(getComputedStyle(surface(light)).backgroundColor).toBe('rgb(0, 111, 174)');expect(getComputedStyle(surface(night)).backgroundColor).toBe('rgb(144, 202, 249)');expect(getComputedStyle(surface(night)).color).toBe('rgb(20, 20, 20)');
 expect(getComputedStyle(adapted).getPropertyValue('--ha-color-primary-40').trim()).toBe('#009ac7');
 // A consumer using the supported legacy on-accent alias must retain the adapted dark contrast.
 for(const control of [light,night])control.style.setProperty('--vyp-ha-on-accent','var(--text-primary-color)');
 expect(getComputedStyle(surface(light)).color).toBe('rgb(255, 255, 255)');expect(getComputedStyle(surface(night)).color).toBe('rgb(20, 20, 20)');
 adapted.style.setProperty('--text-primary-color','rgb(1, 2, 3)');expect(getComputedStyle(surface(light)).color).toBe('rgb(1, 2, 3)');
 const warning=await button(dark,'warning');expect(getComputedStyle(surface(warning)).backgroundColor).toBe('rgb(255, 147, 66)');expect(getComputedStyle(surface(warning)).color).toBe('rgb(36, 27, 12)');
});

test.each(['light','dark'])('accessible %s form text remains readable in invalid and focused states',async appearance=>{
 registerField();registerTextArea();registerSelect();registerCheckbox();registerFeedback();
 const holder=root('standalone',appearance,'accessible');holder.dataset.vypHaMotion='reduced';
 const field=document.createElement('vyp-ha-field');field.state=textFieldState({label:'Name',error:'Review the name'});field.value='Kitchen';
 const textarea=document.createElement('vyp-ha-textarea');textarea.state=textAreaState({label:'Notes',error:'Review the notes'});textarea.value='Description';
 const select=document.createElement('vyp-ha-select');select.state=selectState({label:'Period',options:[{value:'day',label:'Every day'}],error:'Choose a period'});select.value='day';
 const checkbox=document.createElement('vyp-ha-checkbox');checkbox.state=checkboxState({label:'Enabled',error:'Confirm this setting'});
 const notice=document.createElement('vyp-ha-feedback');notice.state=feedbackState({kind:'notice',tone:'error',message:'Review these fields'});
 holder.append(field,textarea,select,checkbox,notice);await Promise.all([field,textarea,select,checkbox,notice].map(item=>item.updateComplete));
 const placeholder=document.createElement('vyp-ha-field');placeholder.state=textFieldState({label:'Summary',placeholder:'Describe this setting'});holder.append(placeholder);await placeholder.updateComplete;
 const parking=document.createElement('button');parking.textContent='Pointer parking';parking.style.cssText='position:fixed;right:8px;bottom:8px';document.body.append(parking);
 for(const control of [field,textarea,select,placeholder])for(const mode of ['rest','hover','focus','focus-hover']){
  await userEvent.hover(parking);control.blur();
  if(mode.includes('hover'))await userEvent.hover(control.shadowRoot!.querySelector<HTMLElement>('input,textarea,button')!);
  if(mode.includes('focus'))control.focus();
  const result=await axe.run(holder,{runOnly:{type:'rule',values:['color-contrast']}});
  expect(result.violations.map(item=>({id:item.id,targets:item.nodes.map(node=>({target:node.target,summary:node.failureSummary}))})),appearance+' '+control.state.label+' '+mode).toEqual([]);
 }
});

test('standalone RGB aliases and large shadows track the active theme without leaking into an embedded host',()=>{
 const light=root(),dark=root('standalone','dark'),system=root('standalone','system'),embedded=root('embedded','dark');
 embedded.style.setProperty('--rgb-primary-text-color','9, 8, 7');
 const token=(element:HTMLElement,name:string)=>getComputedStyle(element).getPropertyValue(name).trim();
 const rgb=(element:HTMLElement)=>['--rgb-primary-text-color','--rgb-secondary-text-color','--rgb-card-background-color'].map(name=>token(element,name));
 expect(rgb(light)).toEqual(['33, 33, 33','114, 114, 114','255, 255, 255']);
 expect(rgb(dark)).toEqual(['225, 225, 225','155, 155, 155','28, 28, 28']);
 expect(rgb(system)).toEqual(rgb(window.matchMedia('(prefers-color-scheme: dark)').matches?dark:light));
 expect(token(dark,'--chip-background-color')).toBe('rgba(225, 225, 225, 0.15)');
 expect(token(dark,'--ha-assist-chip-filled-container-color')).toBe('rgba(225, 225, 225, 0.15)');
 expect(token(dark,'--label-badge-text-color')).toBe('rgba(225, 225, 225, 0.8)');
 for(const element of [light,dark,system])expect(token(element,'--wa-shadow-l')).toBe(token(element,'--ha-box-shadow-l'));
 light.dataset.vypHaTheme='dark';
 expect(rgb(light)).toEqual(rgb(dark));
 expect(token(light,'--chip-background-color')).toBe(token(dark,'--chip-background-color'));
 light.dataset.vypHaTheme='light';
 expect(rgb(light)).toEqual(['33, 33, 33','114, 114, 114','255, 255, 255']);
 expect(token(embedded,'--rgb-primary-text-color')).toBe('9, 8, 7');
 expect(token(embedded,'--chip-background-color')).toBe('');
});
