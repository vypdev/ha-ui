import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerChipSet} from '@vypdev/ha-ui/chip-set';
import {chipState} from '@vypdev/ha-ui/chip-badge-contracts';
registerChipSet();
const host=document.createElement('vyp-ha-chip');host.state=chipState({id:'room',label:'Living room',kind:'assist'});document.getElementById('fixture')!.append(host);await host.updateComplete;
const query=new URLSearchParams(location.search);document.documentElement.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
