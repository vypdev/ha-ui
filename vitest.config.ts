import {fileURLToPath} from 'node:url';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import {defineConfig} from 'vitest/config';
import {playwright} from '@vitest/browser-playwright';
import {svelte} from '@sveltejs/vite-plugin-svelte';
import {completeCoverage} from './tooling/coverage.mjs';
const contractSources=Object.fromEntries([
  ['@vypdev/ha-ui/masonry-contracts', 'masonry-contracts.ts'],
  ['@vypdev/ha-ui/masonry-view', 'components/masonry-view.ts'],
  ['@vypdev/ha-ui/light-color', 'light-color.ts'],
  ['@vypdev/ha-ui/favorite-colors-contracts', 'favorite-colors-contracts.ts'],
  ['@vypdev/ha-ui/favorite-colors', 'components/favorite-colors.ts'],
  ['@vypdev/ha-ui/button-toggle-group-contracts', 'button-toggle-group-contracts.ts'],
  ['@vypdev/ha-ui/button-toggle-group', 'components/button-toggle-group.ts'],
  ['@vypdev/ha-ui/dashboard-contracts', 'dashboard-contracts.ts'],
  ['@vypdev/ha-ui/visibility-contracts', 'visibility-contracts.ts'],
  ['@vypdev/ha-ui/visibility', 'components/visibility.ts'],
  ['@vypdev/ha-ui/dashboard', 'components/dashboard.ts'],
  ['@vypdev/ha-ui/cover-controls', 'components/cover-controls.ts'],
  ['@vypdev/ha-ui/picker-contracts', 'picker-contracts.ts'],
  ['@vypdev/ha-ui/picker', 'components/picker.ts'],
  ['@vypdev/ha-ui/search-filters-contracts', 'search-filters-contracts.ts'],
  ['@vypdev/ha-ui/search-filters', 'components/search-filters.ts'],
  ['@vypdev/ha-ui/chip-set', 'components/chip-set.ts'],
  ['@vypdev/ha-ui/data-table-contracts','data-table-contracts.ts'],['@vypdev/ha-ui/data-table','components/data-table.ts'],['@vypdev/ha-ui/date-range-field-contracts','date-range-field-contracts.ts'],['@vypdev/ha-ui/date-range-field','components/date-range-field.ts'],['@vypdev/ha-ui/time-field-contracts','time-field-contracts.ts'],['@vypdev/ha-ui/time-field','components/time-field.ts'],['@vypdev/ha-ui/date-field-contracts','date-field-contracts.ts'],['@vypdev/ha-ui/date-field','components/date-field.ts'],['@vypdev/ha-ui/toast-contracts','toast-contracts.ts'],['@vypdev/ha-ui/toast','components/toast.ts'],['@vypdev/ha-ui/slider-contracts','slider-contracts.ts'],['@vypdev/ha-ui/slider','components/slider.ts'],['@vypdev/ha-ui/number-field-contracts','number-field-contracts.ts'],['@vypdev/ha-ui/number-field','components/number-field.ts'],['@vypdev/ha-ui/shell-contracts','shell-contracts.ts'],['@vypdev/ha-ui/shell','components/shell.ts'],['@vypdev/ha-ui/appearance-contracts','appearance-contracts.ts'],['@vypdev/ha-ui/appearance','appearance.ts'],['@vypdev/ha-ui/sections-contracts','sections-contracts.ts'],['@vypdev/ha-ui/sections','components/sections.ts'],['@vypdev/ha-ui/progress-contracts','progress-contracts.ts'],['@vypdev/ha-ui/progress','components/progress.ts'],['@vypdev/ha-ui/settings-contracts','settings-contracts.ts'],['@vypdev/ha-ui/settings','components/settings.ts'],['@vypdev/ha-ui/chip-badge-contracts','chip-badge-contracts.ts'],['@vypdev/ha-ui/chip','components/chip.ts'],['@vypdev/ha-ui/badge','components/badge.ts'],['@vypdev/ha-ui/menu','components/menu.ts'],['@vypdev/ha-ui/menu-contracts','menu-contracts.ts'],['@vypdev/ha-ui/expansion','components/expansion.ts'],['@vypdev/ha-ui/expansion-contracts','expansion-contracts.ts'],['@vypdev/ha-ui/tooltip','components/tooltip.ts'],['@vypdev/ha-ui/tooltip-contracts','tooltip-contracts.ts'],['@vypdev/ha-ui/interactive-row','components/interactive-row.ts'],['@vypdev/ha-ui/list','components/list.ts'],['@vypdev/ha-ui/interactive-row-contracts','interactive-row-contracts.ts'],['@vypdev/ha-ui/radio-contracts','radio-contracts.ts'],['@vypdev/ha-ui/radio','components/radio.ts'],['@vypdev/ha-ui/radio-group','components/radio-group.ts'],['@vypdev/ha-ui/contracts','contracts.ts'],['@vypdev/ha-ui/field-contracts','field-contracts.ts'],['@vypdev/ha-ui/button-contracts','button-contracts.ts'],['@vypdev/ha-ui/tabs','components/tabs.ts'],['@vypdev/ha-ui/field','components/field.ts'],['@vypdev/ha-ui/textarea-contracts','textarea-contracts.ts'],['@vypdev/ha-ui/textarea','components/textarea.ts'],['@vypdev/ha-ui/button','components/button.ts'],['@vypdev/ha-ui/select-contracts','select-contracts.ts'],['@vypdev/ha-ui/select','components/select.ts'],['@vypdev/ha-ui/icon-button-contracts','icon-button-contracts.ts'],['@vypdev/ha-ui/icon-button','components/icon-button.ts'],['@vypdev/ha-ui/switch-contracts','switch-contracts.ts'],['@vypdev/ha-ui/switch','components/switch.ts'],['@vypdev/ha-ui/checkbox-contracts','checkbox-contracts.ts'],['@vypdev/ha-ui/checkbox','components/checkbox.ts'],['@vypdev/ha-ui/dialog-contracts','dialog-contracts.ts'],['@vypdev/ha-ui/dialog','components/dialog.ts'],['@vypdev/ha-ui/card-contracts','card-contracts.ts'],['@vypdev/ha-ui/card','components/card.ts'],['@vypdev/ha-ui/layout-contracts','layout-contracts.ts'],['@vypdev/ha-ui/layout','components/layout.ts'],['@vypdev/ha-ui/feedback-contracts','feedback-contracts.ts'],['@vypdev/ha-ui/feedback','components/feedback.ts']].map(([name,file])=>[name,fileURLToPath(new URL('./packages/core/src/'+file,import.meta.url))]));
export default defineConfig({test: {
  // Bound source-browser and compiler contention on CI as well as local runs.
  maxWorkers:2,
  projects: [
    {resolve:{alias:contractSources},test: {name:'node', include:['tests/**/*.test.{ts,mjs}'], exclude:['tests/browser/**','tests/coverage-evidence.test.mjs','tests/consumers/packed.test.ts','tests/consumers/ssr.test.mjs','tests/storybook/**']}},
    {resolve:{alias:contractSources},optimizeDeps:{include:['react','react-dom','react-dom/client','storybook/internal/core-events','storybook/internal/channels','axe-core','fuse.js','lit/static-html.js','lit/directives/style-map.js','lit/directives/repeat.js','lit/directives/ref.js','lit/directives/live.js','lit/directives/keyed.js']},plugins:[svelte({configFile:'packages/svelte/svelte.config.js'})],test: {name:'browser', include:['tests/browser/**/*.test.{ts,mjs}'], browser:{enabled:true,provider:playwright(),headless:true,instances:[{browser:'chromium'}]}}},
    {extends:true,resolve:{alias:contractSources},optimizeDeps:{include:['fuse.js','lit','lit/static-html.js','lit/directives/style-map.js','lit/directives/repeat.js','lit/directives/ref.js','lit/directives/live.js','lit/directives/keyed.js','storybook/internal/core-events']},plugins:[storybookTest({configDir:fileURLToPath(new URL('./.storybook',import.meta.url))})],test:{name:'storybook',browser:{enabled:true,provider:playwright(),headless:true,instances:[{browser:'chromium'}]}}},
  ],
  coverage: {...completeCoverage(['packages/*/src', 'tooling', 'stories', '.storybook'], 'coverage'),exclude:['stories/**/*.stories.ts']},
}});
