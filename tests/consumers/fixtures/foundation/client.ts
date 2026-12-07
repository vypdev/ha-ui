import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerField} from '@vypdev/ha-ui/field';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {registerCheckbox} from '@vypdev/ha-ui/checkbox';
import {registerSelect} from '@vypdev/ha-ui/select';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerRow} from '@vypdev/ha-ui/layout';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {buttonState,textFieldState,textAreaState,checkboxState,selectState,cardState,rowState,feedbackState} from '@vypdev/ha-ui';
registerButton();registerField();registerTextArea();registerCheckbox();registerSelect();registerCard();registerRow();registerFeedback();
const query=new URLSearchParams(location.search),root=document.createElement('main');
root.dataset.vypHaContext='standalone';root.dataset.vypHaTheme=query.get('theme')??'light';root.dataset.vypHaProfile=query.get('profile')??'ha';root.dataset.vypHaMotion=query.get('motion')??'system';root.dir=query.get('dir')??'ltr';root.lang=query.get('lang')??'en';root.style.cssText='padding:16px;min-height:100vh;box-sizing:border-box';
const title=document.createElement('h1');title.textContent=root.lang==='es'?'Configuración de ejemplo':'Example settings';root.append(title);
const variants=['primary','neutral','danger','success','warning','plain','outlined','filled'];
const actions=document.createElement('section');actions.setAttribute('aria-label','Actions');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
for(const variant of variants){const button=document.createElement('vyp-ha-button');button.dataset.variant=variant;button.state=buttonState({label:variant,variant});actions.append(button);}
root.append(actions);
const card=document.createElement('vyp-ha-card');card.state=cardState({title:root.lang==='es'?'Preferencias':'Preferences'});
const form=document.createElement('form');form.style.cssText='display:grid;gap:16px';
const field=document.createElement('vyp-ha-field');field.state=textFieldState({label:'Name'});field.value='Kitchen';field.name='name';
const textarea=document.createElement('vyp-ha-textarea');textarea.state=textAreaState({label:'Description'});textarea.value='Literal 😀\nSecond line';textarea.name='description';
const check=document.createElement('vyp-ha-checkbox');check.state=checkboxState({label:'Enabled'});check.checked=true;check.name='enabled';
const select=document.createElement('vyp-ha-select');select.state=selectState({label:'Period',options:[{value:'day',label:'Every day'},{value:'week',label:'Every week'}]});select.value='day';select.name='period';
form.append(field,textarea,check,select);card.append(form);root.append(card);
const narrowTitle=document.createElement('h2');narrowTitle.textContent='Flexible form';root.append(narrowTitle);
const inlineForm=document.createElement('form');inlineForm.id='inline-form';inlineForm.style.cssText='display:flex;flex-wrap:wrap;gap:8px 16px;width:296px;max-width:100%';
const interval=document.createElement('vyp-ha-select');interval.id='inline-period';interval.name='interval';interval.style.cssText='flex:1;min-width:0;max-width:100%';interval.state=selectState({label:'Synchronization interval with a long label',options:[{value:'10',label:'Every 10 minutes with a long translated value'},{value:'30',label:'Every 30 minutes'}]});interval.value='10';inlineForm.dataset.changes='0';
interval.addEventListener('ha-select-request',event=>{interval.value=event.detail.value;inlineForm.dataset.changes=String(Number(inlineForm.dataset.changes)+1);});
const inlineLabel=document.createElement('label');inlineLabel.style.cssText='display:inline-flex;align-items:center;gap:8px;min-height:44px';const inlineCheck=document.createElement('input');inlineCheck.type='checkbox';inlineLabel.append(inlineCheck,'Enable automatic synchronization');inlineForm.append(interval,inlineLabel);root.append(inlineForm);
const row=document.createElement('vyp-ha-row');row.state=rowState({label:'Appearance',description:'Application-owned preferences'});root.append(row);
const feedback=document.createElement('vyp-ha-feedback');feedback.state=feedbackState({kind:'notice',tone:'info',message:'Example data. No Home Assistant connection.'});root.append(feedback);
const disclosure=document.createElement('vyp-ha-button');disclosure.id='foundation-disclosure';disclosure.state=buttonState({label:'Integration details',expanded:false,controlsId:'foundation-details'});disclosure.dataset.requests='0';
const details=document.createElement('section');details.id='foundation-details';details.hidden=true;details.textContent='Application-owned integration details';
disclosure.addEventListener('ha-press-request',()=>{disclosure.dataset.requests=String(Number(disclosure.dataset.requests)+1);disclosure.state=buttonState({...disclosure.state,expanded:!disclosure.state.expanded});const panel=document.getElementById('foundation-details');if(panel)panel.hidden=!disclosure.state.expanded;});root.append(disclosure,details);
const arabic=document.createElement('p');arabic.lang='ar';arabic.textContent='إعدادات المنزل';root.append(arabic);
const mount=document.getElementById('mount')!;
mount.append(root);
if(query.has('legacy'))mount.append(reportedIntegration());
await Promise.all([...mount.querySelectorAll('*')].map(element=>'updateComplete' in element?(element as typeof card).updateComplete:undefined));
const fontLoads=await Promise.allSettled([document.fonts.load('300 14px Roboto'),document.fonts.load('400 14px Roboto'),document.fonts.load('700 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;root.dataset.fontLoadErrors=String(fontLoads.filter(result=>result.status==='rejected').length);
root.dataset.ready='true';

function reportedIntegration(){
 const integration=document.createElement('section');
 integration.dataset.vypHaContext='embedded';
 integration.dataset.vypHaTheme='light';
 integration.lang='es';
 integration.style.cssText='background:white;--primary-color:rgb(24,188,242)';

 for(const clearable of [true,false]){
  const form=document.createElement('form');
  form.dataset.reportedSelect=clearable?'default':'without-clear';
  form.style.cssText='display:flex;flex-wrap:wrap;gap:8px 16px;width:296px;margin-block:8px';
  const period=document.createElement('vyp-ha-select');
  period.style.cssText='display:block;flex:1;min-width:0;max-width:100%';
  period.name='period';
  period.state=selectState({
   label:'Periodo',mode:'dropdown',
   options:[{value:'10',label:'Últimos 10 días'},{value:'30',label:'Últimos 30 días'}],
   ...(clearable?{}:{clearable:false}),
  });
  period.value='10';
  period.addEventListener('ha-select-request',event=>{period.value=event.detail.value;});
  const label=document.createElement('label');
  label.style.cssText='display:inline-flex;align-items:center;gap:8px;min-height:44px';
  const checkbox=document.createElement('input');
  checkbox.type='checkbox';
  label.append(checkbox,' Incluir limpiezas breves canceladas');
  form.append(period,label);
  integration.append(form);
 }

 for(const profile of ['legacy','accessible','semantic']){
  const actions=document.createElement('section');
  actions.dataset.legacyPalette=profile;
  actions.dataset.vypHaContext='embedded';
  actions.dataset.vypHaTheme='light';
  actions.dataset.vypHaProfile=profile==='accessible'?'accessible':'ha';
  actions.style.backgroundColor='white';
  if(profile==='semantic'){
   // Keep in sync with the scoped example in docs/button-contract.md.
   actions.style.setProperty('--ha-color-on-primary-quiet','#005582');
   actions.style.setProperty('--ha-color-on-primary-normal','#005582');
   actions.style.setProperty('--ha-color-fill-primary-normal-resting','#def6fc');
   actions.style.setProperty('--ha-color-fill-primary-normal-hover','#c5edf9');
   actions.style.setProperty('--ha-color-fill-primary-normal-active','#b5e5f4');
   actions.style.setProperty('--ha-color-fill-primary-quiet-active','#eff9fe');
  }
  for(const variant of ['outlined','filled','plain'] as const){
   const button=document.createElement('vyp-ha-button');
   button.dataset.variant=variant;
   button.state=buttonState({label:variant,variant});
   actions.append(button);
  }
  integration.append(actions);
 }
 // Keep keyboard traversal inside the document after the last measured action.
 const next=document.createElement('button');
 next.type='button';
 next.textContent='Continuar';
 integration.append(next);
 return integration;
}
