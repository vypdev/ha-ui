import {html, nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import type {ShellRequestEvent} from '@vypdev/ha-ui/shell';
import {settingsSectionState, formRowState} from '@vypdev/ha-ui/settings-contracts';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface ShellArgs {embedded: boolean; drawerOpen: boolean; compact: boolean}
export const initialArgs: ShellArgs = {embedded: false, drawerOpen: false, compact: false};
const copy = {
  en: {title: 'Integration settings', nav: 'Navigation', open: 'Open sidebar', close: 'Close sidebar',
    overview: 'Overview', preferences: 'Preferences', general: 'General', schedule: 'Update schedule',
    help: 'Choose when this integration refreshes its data.', edit: 'Edit'},
  es: {title: 'Ajustes de la integración', nav: 'Navegación', open: 'Abrir menú', close: 'Cerrar menú',
    overview: 'Resumen', preferences: 'Preferencias', general: 'General', schedule: 'Horario de actualización',
    help: 'Elige cuándo se actualizan los datos de esta integración.', edit: 'Editar'},
};

export const renderExample = (controls: ShellArgs, context: {globals: Record<string, unknown>}) => catalogExample(controls, (args, setArgs) => {
  const settings = catalogSettings(context.globals);
  const text = copy[settings.locale];
  const state = shellState({
    title: text.title, context: args.embedded ? 'embedded' : 'standalone', drawerOpen: !args.embedded && args.drawerOpen,
    navigationLabel: text.nav, openLabel: text.open, closeLabel: text.close,
  });
  const request = (event: ShellRequestEvent) => {
    setArgs({...args, drawerOpen: event.detail.open});
  };
  return html`<section data-vyp-ha-theme=${settings.theme} lang=${settings.locale}
    style=${args.compact ? 'max-inline-size: 360px' : nothing}>
    <vyp-ha-app-shell .state=${state} @ha-shell-request=${request}>
      ${args.embedded ? nothing : html`<vyp-ha-list slot="sidebar" .state=${listState({label: text.nav, items: [
        {id: 'overview', label: text.overview, href: '#overview'},
        {id: 'preferences', label: text.preferences, href: '#preferences', current: true},
      ]})}></vyp-ha-list>`}
      <vyp-ha-settings-section .state=${settingsSectionState({heading: text.general})}>
        <vyp-ha-form-row .state=${formRowState({heading: text.schedule, description: text.help})}>
          <vyp-ha-button .state=${buttonState({label: text.edit, variant: 'plain'})}></vyp-ha-button>
        </vyp-ha-form-row>
      </vyp-ha-settings-section>
    </vyp-ha-app-shell>
  </section>`;
});
