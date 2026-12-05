import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerList} from '@vypdev/ha-ui/list';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
registerList();registerIconButton();
const query=new URLSearchParams(location.search);document.documentElement.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
