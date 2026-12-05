import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerBadge} from '@vypdev/ha-ui/badge';
import {badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
registerBadge();
const host=document.createElement('vyp-ha-badge');host.state=badgeState({id:'climate',value:'21 °C',label:'Climate'});document.getElementById('fixture')!.append(host);await host.updateComplete;
const query=new URLSearchParams(location.search);document.documentElement.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
