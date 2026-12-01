import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
registerExpansion();registerIconButton();
const query=new URLSearchParams(location.search);document.documentElement.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';
const panel=document.createElement('vyp-ha-expansion');panel.state=expansionState({label:'Advanced preferences',description:'Application-owned controls',expanded:query.get('expanded')==='1',outlined:query.get('outlined')==='1',leftChevron:query.get('leftChevron')==='1'});const content=document.createElement('p');content.textContent='Application-owned content';panel.append(content);document.getElementById('fixture')!.append(panel);await panel.updateComplete;
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
