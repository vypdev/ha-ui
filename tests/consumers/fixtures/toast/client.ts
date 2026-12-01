import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerToast} from '@vypdev/ha-ui/toast';
import {toastState} from '@vypdev/ha-ui/toast-contracts';

registerToast();
const theme = new URLSearchParams(location.search).get('theme');
document.documentElement.dataset.vypHaTheme = theme === 'dark' ? 'dark' : 'light';
const toast = document.createElement('vyp-ha-toast');
toast.state = toastState({message: 'Settings saved', open: true});
document.getElementById('fixture')!.append(toast);
await toast.updateComplete;
await document.fonts.ready;
document.body.dataset.ready = 'true';
