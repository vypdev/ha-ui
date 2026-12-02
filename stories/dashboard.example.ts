import {html, nothing} from 'lit';
import {badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {headingState, stateDisplayState, tileState, type DashboardIntent} from '@vypdev/ha-ui/dashboard-contracts';
import type {HeadingEvent, TileEvent} from '@vypdev/ha-ui/dashboard';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface DashboardArgs {
  variant: 'horizontal' | 'vertical' | 'unavailable' | 'heading' | 'units' | 'interactive';
  rtl: boolean;
  selected: boolean;
  active: boolean;
  lastAction: string;
}

export const initialArgs: DashboardArgs = {variant: 'horizontal', rtl: false, selected: false, active: true, lastAction: ''};

const translations = {
  en: {climate: 'Climate', temperature: 'Indoor temperature', heading: 'Climate controls', details: 'Details',
    toggle: 'Adjust temperature', options: 'Options', activity: 'Last action', zones: 'Zones'},
  es: {climate: 'Climatización', temperature: 'Temperatura interior', heading: 'Control de climatización', details: 'Detalles',
    toggle: 'Ajustar temperatura', options: 'Opciones', activity: 'Última acción', zones: 'Zonas'},
};
const temperatureIcon = 'M10 3H14V14A5 5 0 1 1 10 14ZM12 5V15L11 16A3 3 0 1 0 13 16L12 15Z';

export function renderExample(controls: DashboardArgs, context: {globals: Record<string, unknown>}) {
  const {locale} = catalogSettings(context.globals);
  const t = translations[locale];
  return catalogExample(controls, (args, update) => {
    const interactive = args.variant === 'interactive';
    const handle = (intent: DashboardIntent) => {
      switch (intent.kind) {
        case 'heading': update({...args, lastAction: t.heading}); break;
        case 'tile': update({...args, selected: !args.selected, lastAction: t.details}); break;
        case 'tile-icon': update({...args, active: !args.active, lastAction: t.toggle}); break;
      }
    };
    const state = stateDisplayState({locale, state: args.variant === 'unavailable'
      ? {kind: 'unavailable'} : {kind: 'number', value: 21.5, unit: '°C', precision: 1}});
    const heading = headingState({id: 'climate', label: t.climate, iconPath: temperatureIcon,
      size: args.variant === 'heading' ? 'subtitle' : 'title', actionable: interactive});
    const tile = tileState({id: 'temperature', label: t.temperature, display: state, iconPath: temperatureIcon,
      iconLabel: interactive ? t.toggle : '', layout: args.variant === 'vertical' ? 'vertical' : 'horizontal',
      selected: interactive || args.variant === 'vertical' ? args.selected : null, actionable: interactive, active: args.active});
    return html`<div dir=${args.rtl ? 'rtl' : nothing} style="display:grid;gap:8px;inline-size:min(100%,360px)">
      ${args.variant === 'units' ? html`<vyp-ha-state-display .state=${state}></vyp-ha-state-display>` : html`
        <vyp-ha-heading .state=${heading} @ha-heading-request=${(event: HeadingEvent) => handle(event.detail)}>
          <vyp-ha-badge .state=${badgeState({id: 'zones', value: '2', label: t.zones, appearance: 'heading'})}></vyp-ha-badge>
        </vyp-ha-heading>
        ${args.variant === 'heading' ? nothing : html`<vyp-ha-tile .state=${tile} @ha-tile-request=${(event: TileEvent) => handle(event.detail)}>
          ${interactive ? html`<vyp-ha-button .state=${buttonState({label: t.options, variant: 'plain'})}
            @ha-press-request=${() => update({...args, lastAction: t.options})}></vyp-ha-button>` : nothing}
        </vyp-ha-tile>`}
      `}
      ${args.lastAction ? html`<output aria-label=${t.activity}>${args.lastAction}</output>` : nothing}
    </div>`;
  });
}
