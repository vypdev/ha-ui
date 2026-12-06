import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {radioState,radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import {registerRadioGroup} from '@vypdev/ha-ui/radio-group';
import type {HaRadio} from '@vypdev/ha-ui/radio';
import type {HaRadioGroup} from '@vypdev/ha-ui/radio-group';
registerRadioGroup();
const query=new URLSearchParams(location.search),root=document.documentElement;
root.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';root.dir=query.get('dir')==='rtl'?'rtl':'ltr';
const fixture=document.getElementById('fixture')!,form=document.createElement('form');form.id='radio-form';form.style.margin='0';fixture.append(form);
fixture.addEventListener('ha-radio-request',event=>{
 const host=event.composedPath()[0] as HaRadio;fixture.dataset.requests=String(Number(fixture.dataset.requests??'0')+1);if(fixture.dataset.reject==='true')event.preventDefault();else host.checked=event.detail.checked;
});
fixture.addEventListener('ha-radio-group-request',event=>{
 const host=event.composedPath()[0] as HaRadioGroup;fixture.dataset.requests=String(Number(fixture.dataset.requests??'0')+1);if(fixture.dataset.reject==='true')event.preventDefault();else host.value=event.detail.value;
});
if(query.get('family')==='radio'){
 const control=document.createElement('vyp-ha-radio');control.state=radioState({label:query.get('label')??'Notify household'});control.name='notify';control.value='notify';control.checked=query.get('checked')==='1';control.disabled=query.get('disabled')==='1';form.append(control);await control.updateComplete;
}else{
 const control=document.createElement('vyp-ha-radio-group');control.state=radioGroupState({label:query.get('label')??'Notification mode',options:[{label:'Off',value:'off'},{label:'Mentions only',value:'mentions'},{label:'All updates',value:'all'}]});control.name='mode';control.value=query.get('value');form.append(control);await control.updateComplete;await Promise.all([...control.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(radio=>radio.updateComplete));
}
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;document.body.dataset.ready='true';
