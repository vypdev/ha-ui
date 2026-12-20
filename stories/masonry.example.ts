import {html} from 'lit';
import {masonryViewState} from '@vypdev/ha-ui/masonry-contracts';
import {stateDisplayState, tileState} from '@vypdev/ha-ui/dashboard-contracts';
import {sliderState} from '@vypdev/ha-ui/slider-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

const cards = [
  {id: 'first-light', size: 1, label: 'First light', light: true},
  {id: 'first-power', size: 1, label: 'First power', light: false},
  {id: 'brightness', size: 2, label: 'Brightness', light: true},
  {id: 'second-power', size: 1, label: 'Second power', light: false},
  {id: 'second-light', size: 1, label: 'Second light', light: true},
];
const lightbulb = 'M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z';
const flash = 'M7,2V13H10V22L17,10H13L17,2H7Z';

export const renderExample = (_args: unknown, context: {globals: Record<string, unknown>}) => {
  const {locale, theme} = catalogSettings(context.globals);
  const controls = {};
  return catalogExample(controls, () => html`<div data-vyp-ha-theme=${theme} lang=${locale} style="min-height:100dvh;padding-top:56px;box-sizing:border-box">
    <vyp-ha-masonry-view .state=${masonryViewState({items: cards, maxColumns: 3, label: 'Board'})}>
      ${cards.map(card => html`<vyp-ha-tile slot=${card.id}
        style=${card.light ? '--tile-color:#ffc107' : '--tile-inactive-color:#44739e'}
        .state=${tileState({id: card.id, label: card.label, active: card.light,
          iconPath: card.light ? lightbulb : flash, iconLabel: card.light ? `Toggle ${card.label}` : '',
          actionable: true,
          display: stateDisplayState({locale, state: card.light
            ? {kind: 'number', value: 55, unit: '%', precision: 0}
            : {kind: 'number', value: 21.5, unit: 'W', precision: 0}})})}>
        ${card.id === 'brightness' ? html`<vyp-ha-tile-features><vyp-ha-slider
          style="--control-slider-color:var(--tile-color);--control-slider-background:var(--tile-color)"
          .state=${sliderState({label: 'Brightness', min: 0, max: 100, locale, unit: '%', appearance: 'control', showHandle: true})}
          .value=${55}></vyp-ha-slider></vyp-ha-tile-features>` : null}
      </vyp-ha-tile>`)}
    </vyp-ha-masonry-view>
  </div>`);
};
