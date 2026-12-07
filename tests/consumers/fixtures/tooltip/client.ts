import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerTooltip} from '@vypdev/ha-ui/tooltip';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
registerTooltip();registerIconButton();
document.documentElement.dataset.vypHaTheme=new URLSearchParams(location.search).get('theme')==='dark'?'dark':'light';
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
