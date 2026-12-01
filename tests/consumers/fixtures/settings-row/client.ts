import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerFormRow} from '@vypdev/ha-ui/settings';
import {formRowState} from '@vypdev/ha-ui/settings-contracts';
registerFormRow();const query=new URLSearchParams(location.search);document.documentElement.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';
const host=document.createElement('vyp-ha-form-row');host.state=formRowState({heading:'Application name'});document.getElementById('fixture')!.append(host);await host.updateComplete;
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
