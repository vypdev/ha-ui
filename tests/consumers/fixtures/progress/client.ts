import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerProgress} from '@vypdev/ha-ui/progress';
import {progressState} from '@vypdev/ha-ui/progress-contracts';

registerProgress();
const theme = new URLSearchParams(location.search).get('theme');
document.documentElement.dataset.vypHaTheme = theme === 'dark' ? 'dark' : 'light';
const progress = document.createElement('vyp-ha-progress');
progress.state = progressState({label: 'Application progress', value: 0});
document.getElementById('fixture')!.append(progress);
await progress.updateComplete;
await document.fonts.ready;
document.body.dataset.ready = 'true';
