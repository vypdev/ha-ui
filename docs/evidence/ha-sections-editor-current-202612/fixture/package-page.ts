import {render} from 'lit';
import {registerSections, registerSectionCardEditor} from '@vypdev/ha-ui/sections';
import {registerVisibilityEditor} from '@vypdev/ha-ui/visibility';
import {registerTabs} from '@vypdev/ha-ui/tabs';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
import {registerSwitch} from '@vypdev/ha-ui/switch';
import {registerList} from '@vypdev/ha-ui/list';
import {registerTooltip} from '@vypdev/ha-ui/tooltip';
import {registerMenu} from '@vypdev/ha-ui/menu';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {registerCheckbox} from '@vypdev/ha-ui/checkbox';
import {registerSelect} from '@vypdev/ha-ui/select';
import {registerField} from '@vypdev/ha-ui/field';
import {registerStateDisplay, registerTile, registerTileFeatures} from '@vypdev/ha-ui/dashboard';
import {registerCoverControls} from '@vypdev/ha-ui/cover-controls';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {registerNumberField} from '@vypdev/ha-ui/number-field';
import {registerTimeField} from '@vypdev/ha-ui/time-field';
import {registerSlider} from '@vypdev/ha-ui/slider';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerGrid, registerRow} from '@vypdev/ha-ui/layout';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {catalogFrame} from './stories/catalog-frame.js';
import {renderCardEditor} from './stories/section-card-editor.example.js';

for (const register of [registerSections, registerSectionCardEditor, registerVisibilityEditor, registerTabs,
  registerButton, registerIconButton, registerSwitch, registerList, registerTooltip, registerMenu,
  registerExpansion, registerCheckbox, registerSelect, registerField, registerStateDisplay, registerTile, registerTileFeatures,
  registerCoverControls, registerPicker, registerNumberField, registerTimeField, registerSlider,
  registerDialog, registerCard, registerGrid, registerRow, registerFeedback]) register();

const options = new URLSearchParams(location.search);
const globals = {locale: options.get('locale') ?? 'en', theme: options.get('theme') ?? 'light', motion: 'reduced'};
document.documentElement.lang = globals.locale;
document.documentElement.dataset.archiveSha256 = 'ce023c9af72dd2b8d90f8d9ca2e11746575cc3ebb1331a39b4b7c4f9fd7f6af4';
const editor = () => renderCardEditor({masonry: false, rtl: false, compact: false, double: true, view: false, dense: false}, {globals});
render(catalogFrame(editor, {id: 'home-assistant-sections--card-editor', globals, parameters: {}}), document.querySelector('#storybook-root')!);
