import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerIconButton,type HaIconButton} from '@vypdev/ha-ui/icon-button';
registerIconButton();
const query=new URLSearchParams(location.search),root=document.documentElement;
root.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';root.dir=query.get('dir')==='rtl'?'rtl':'ltr';
const fixture=document.getElementById('fixture')!;
fixture.addEventListener('ha-press-request',event=>{
 const host=event.composedPath()[0] as HaIconButton;fixture.dataset.requests=String(Number(fixture.dataset.requests??'0')+1);
 if(fixture.dataset.reject==='true')event.preventDefault();else if(host.state.pressed!==null)host.state=iconButtonState({...host.state,pressed:!host.state.pressed});
});
const control=document.createElement('vyp-ha-icon-button');control.state=iconButtonState({label:query.get('label')??'Add item'});fixture.append(control);await control.updateComplete;
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto'),document.fonts.load('400 14px Noto','إعدادات')]);await document.fonts.ready;document.body.dataset.ready='true';
