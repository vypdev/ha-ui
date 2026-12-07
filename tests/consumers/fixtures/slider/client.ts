import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerSlider} from '@vypdev/ha-ui/slider';
import {sliderState} from '@vypdev/ha-ui/slider-contracts';

registerSlider();
const theme = new URLSearchParams(location.search).get('theme');
document.documentElement.dataset.vypHaTheme = theme === 'dark' ? 'dark' : 'light';
const slider = document.createElement('vyp-ha-slider');
slider.state = sliderState({label: 'Brightness'});
document.getElementById('fixture')!.append(slider);
await slider.updateComplete;
await document.fonts.ready;
document.body.dataset.ready = 'true';
