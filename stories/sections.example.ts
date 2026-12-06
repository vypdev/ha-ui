import {html, nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {headingState, stateDisplayState, tileState} from '@vypdev/ha-ui/dashboard-contracts';
import {sectionsState, sectionsViewState, SECTION_COLUMNS} from '@vypdev/ha-ui/sections-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface SectionsArgs {masonry: boolean; rtl: boolean; compact: boolean; double: boolean; view: boolean; dense: boolean}
export const initialArgs: SectionsArgs = {masonry: false, rtl: false, compact: false, double: false, view: false, dense: false};
const copy = {
  en: {dashboard: 'Home overview', climate: 'Climate', temperature: '21 °C · Heating', lighting: 'Lighting', lights: '3 lights on', energy: 'Energy', usage: '4.8 kWh today', security: 'Entry', door: 'Front door closed'},
  es: {dashboard: 'Resumen del hogar', climate: 'Clima', temperature: '21 °C · Calefacción', lighting: 'Iluminación', lights: '3 luces encendidas', energy: 'Energía', usage: '4,8 kWh hoy', security: 'Entrada', door: 'Puerta principal cerrada'},
};

export const renderExample = (controls: SectionsArgs, context: {globals: Record<string, unknown>}) => catalogExample(controls, args => {
  const settings = catalogSettings(context.globals);
  const text = copy[settings.locale];
  if (args.view) {
    const groups = [
      {id: 'climate', title: text.climate, details: text.temperature, columns: 1, rows: 2},
      {id: 'lighting', title: text.lighting, details: text.lights, columns: 4, rows: 1},
      {id: 'energy', title: text.energy, details: text.usage, columns: 1, rows: 1},
      {id: 'entry', title: text.security, details: text.door, columns: 1, rows: 1},
    ];
    const view = sectionsViewState({label: text.dashboard, items: groups.map(({id, columns, rows}) => ({id, columns, rows})), layout: args.dense ? 'dense' : 'grid'});
    return html`<vyp-ha-sections-view .state=${view} data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme}
      lang=${settings.locale} dir=${args.rtl ? 'rtl' : nothing}>
      ${groups.map(({id, title, details, columns, rows}) => html`
        <vyp-ha-sections slot=${id} .state=${sectionsState({columns: columns * SECTION_COLUMNS,
          layout: args.masonry ? 'masonry' : 'grid', items: [{id: 'heading'}, {id: 'tile', rows}]})}>
          <vyp-ha-heading slot="heading" .state=${headingState({id, label: title})}></vyp-ha-heading>
          <vyp-ha-tile slot="tile" .state=${tileState({id, label: title, layout: rows === 2 ? 'vertical' : 'horizontal',
            display: stateDisplayState({locale: settings.locale, state: {kind: 'text', value: details}})})}></vyp-ha-tile>
        </vyp-ha-sections>`)}
    </vyp-ha-sections-view>`;
  }
  const cards = [
    {id: 'climate', label: text.climate, details: text.temperature, columns: 6, compactColumns: 12, rows: 3},
    {id: 'lighting', label: text.lighting, details: text.lights, columns: 6, compactColumns: 12, rows: 2},
    {id: 'energy', label: text.energy, details: text.usage, columns: 6, compactColumns: 12, rows: 2},
    {id: 'entry', label: text.security, details: text.door, columns: 6, compactColumns: 12, rows: 2},
  ];
  const state = sectionsState({
    label: text.dashboard,
    columns: args.double ? 24 : 12,
    layout: args.masonry ? 'masonry' : 'grid',
    items: cards.map(({id, columns, compactColumns, rows}, index) => ({
      id, columns: args.double && index === 0 ? 18 : columns, compactColumns, rows,
    })),
  });
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} lang=${settings.locale} dir=${args.rtl ? 'rtl' : nothing}>
    <h2>${text.dashboard}</h2>
    <vyp-ha-sections .state=${state} style=${args.compact ? 'max-inline-size: 320px' : nothing}>
      ${cards.map(card => html`<vyp-ha-card slot=${card.id} .state=${cardState({title: card.label, headingLevel: 3})}>${card.details}</vyp-ha-card>`)}
    </vyp-ha-sections>
  </section>`;
});
