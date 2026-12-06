import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {registerSwitch,type HaSwitch} from '@vypdev/ha-ui/switch';
registerSwitch();
const query=new URLSearchParams(location.search),root=document.documentElement;
root.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';root.dir=query.get('dir')==='rtl'?'rtl':'ltr';
const fixture=document.getElementById('fixture')!;
fixture.addEventListener('ha-switch-request',event=>{
 const host=event.composedPath()[0] as HaSwitch;fixture.dataset.requests=String(Number(fixture.dataset.requests??'0')+1);
 if(fixture.dataset.reject==='true')event.preventDefault();else host.checked=event.detail.checked;
});
const control=document.createElement('vyp-ha-switch');control.state=switchState({label:query.get('label')??'Notify household'});control.name='alerts';fixture.append(control);await control.updateComplete;
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;document.body.dataset.ready='true';
