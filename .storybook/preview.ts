import {registerAppShell} from '@vypdev/ha-ui/shell';
import {registerSections,registerSectionsView,registerSectionSizePicker,registerSectionCardEditor} from '@vypdev/ha-ui/sections';
import {registerMasonryView} from '@vypdev/ha-ui/masonry-view';
import {registerProgress} from '@vypdev/ha-ui/progress';
import {registerVisibilityEditor} from '@vypdev/ha-ui/visibility';
import {registerSettingsSection,registerFormRow,registerPageActions} from '@vypdev/ha-ui/settings';
import {registerChipSet} from '@vypdev/ha-ui/chip-set';
import {registerBadge} from '@vypdev/ha-ui/badge';
import {addons} from 'storybook/preview-api';
import {observeCatalogCompletion} from '../stories/catalog-completion.js';
import type {Preview} from '@storybook/web-components-vite';
import {registerTabs} from '@vypdev/ha-ui/tabs';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
import {registerSwitch} from '@vypdev/ha-ui/switch';
import {registerRadioGroup} from '@vypdev/ha-ui/radio-group';
import {registerList} from '@vypdev/ha-ui/list';
import {registerTooltip} from '@vypdev/ha-ui/tooltip';
import {registerMenu} from '@vypdev/ha-ui/menu';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {registerCheckbox} from '@vypdev/ha-ui/checkbox';
import {registerSelect} from '@vypdev/ha-ui/select';
import {registerField} from '@vypdev/ha-ui/field';
import {registerHeading,registerStateDisplay,registerTile,registerTileFeatures} from '@vypdev/ha-ui/dashboard';
import {registerCoverControls} from '@vypdev/ha-ui/cover-controls';
import {registerFavoriteColors} from '@vypdev/ha-ui/favorite-colors';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {registerSearchFilters} from '@vypdev/ha-ui/search-filters';
import {registerDataTable} from '@vypdev/ha-ui/data-table';
import {registerDateRangeField} from '@vypdev/ha-ui/date-range-field';
import {registerDateField} from '@vypdev/ha-ui/date-field';
import {registerTimeField} from '@vypdev/ha-ui/time-field';
import {registerNumberField} from '@vypdev/ha-ui/number-field';
import {registerSlider} from '@vypdev/ha-ui/slider';
import {registerToast} from '@vypdev/ha-ui/toast';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerGrid,registerRow} from '@vypdev/ha-ui/layout';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {catalogFrame} from '../stories/catalog-frame.js';
const preview:Preview={
  beforeAll:()=>{registerAppShell();registerSections();registerSectionsView();registerMasonryView();registerSectionSizePicker();registerSectionCardEditor();registerVisibilityEditor();registerProgress();registerSettingsSection();registerFormRow();registerPageActions();registerChipSet();registerBadge();registerTabs();registerField();registerDateField();registerDateRangeField();registerDataTable();registerSearchFilters();registerPicker();registerHeading();registerStateDisplay();registerTile();registerTileFeatures();registerCoverControls();registerFavoriteColors();registerTimeField();registerNumberField();registerSlider();registerToast();registerTextArea();registerButton();registerButtonToggleGroup();registerIconButton();registerSelect();registerCheckbox();registerSwitch();registerRadioGroup();registerList();registerTooltip();registerMenu();registerExpansion();registerDialog();registerCard();registerGrid();registerRow();registerFeedback();return observeCatalogCompletion(addons.getChannel(),document.documentElement);},decorators:[catalogFrame],
  initialGlobals:{theme:'light',locale:'en',width:'wide',motion:'system'},
  globalTypes:{
    theme:{description:'HA-compatible theme',toolbar:{title:'Theme',icon:'circlehollow',items:[{value:'light',title:'Light'},{value:'dark',title:'Dark'}],dynamicTitle:true}},
    locale:{description:'Example language; English fallback',toolbar:{title:'Language',icon:'globe',items:[{value:'en',title:'English'},{value:'es',title:'Español'}],dynamicTitle:true}},
    width:{description:'Example width',toolbar:{title:'Width',icon:'mobile',items:[{value:'wide',title:'Wide'},{value:'narrow',title:'Narrow'}],dynamicTitle:true}},
    motion:{description:'System preference or stronger reduced motion',toolbar:{title:'Motion',icon:'lightning',items:[{value:'system',title:'System'},{value:'reduced',title:'Reduced'}],dynamicTitle:true}},
  },
  parameters:{layout:'fullscreen',a11y:{test:'error'},docs:{codePanel:true},controls:{expanded:true}},
};
export default preview;
