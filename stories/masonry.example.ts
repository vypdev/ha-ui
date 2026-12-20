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

export const renderExample = (_args: unknown, context: {globals: Record<string, unknown>}) => {
  const {locale, theme} = catalogSettings(context.globals);
  const controls = {};
  return catalogExample(controls, () => html`<div data-vyp-ha-theme=${theme} lang=${locale} style="min-height:100dvh;padding-top:56px;box-sizing:border-box">
    <vyp-ha-masonry-view .state=${masonryViewState({items: cards, maxColumns: 3, label: 'Board'})}>
      ${cards.map(card => html`<vyp-ha-tile slot=${card.id}
        .state=${tileState({id: card.id, label: card.label, active: card.light,
          display: stateDisplayState({locale, state: card.light ? {kind: 'binary', value: true} : {kind: 'number', value: 12.4, unit: 'W'}})})}>
        ${card.id === 'brightness' ? html`<vyp-ha-tile-features><vyp-ha-slider
          style="--control-slider-color:var(--tile-color);--control-slider-background:var(--tile-color);--control-slider-thickness:44px"
          .state=${sliderState({label: 'Brightness', min: 0, max: 100, locale, unit: '%', appearance: 'control'})}
          .value=${55}></vyp-ha-slider></vyp-ha-tile-features>` : null}
      </vyp-ha-tile>`)}
    </vyp-ha-masonry-view>
  </div>`);
};
