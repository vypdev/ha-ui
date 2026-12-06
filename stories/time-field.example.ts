import {html, nothing} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {timeFieldState, type TimeFieldClock, type TimeFieldPrecision, type TimeFieldValue} from '@vypdev/ha-ui/time-field-contracts';
import type {TimeFieldEvent} from '@vypdev/ha-ui/time-field';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface TimeFieldArgs {
  value: TimeFieldValue;
  clock: TimeFieldClock;
  precision: TimeFieldPrecision;
  disabled: boolean;
  readOnly: boolean;
  rtl: boolean;
  error: string;
  submitted: string;
}

const defaultValue = '08:05';
export const initialArgs: TimeFieldArgs = {
  value: defaultValue, clock: 'locale', precision: 'minute', disabled: false, readOnly: false, rtl: false, error: '', submitted: '',
};

const labels = {
  en: {label: 'Start time', save: 'Save time', reset: 'Reset time', submitted: 'Saved time'},
  es: {label: 'Hora de inicio', save: 'Guardar hora', reset: 'Restablecer hora', submitted: 'Hora guardada'},
};

export function renderExample(controls: TimeFieldArgs, context: {globals: Record<string, unknown>}) {
  const {locale} = catalogSettings(context.globals);
  const text = labels[locale];
  return catalogExample(controls, (args, update) => html`
    <form dir=${args.rtl ? 'rtl' : nothing} @submit=${(event: SubmitEvent) => {
      event.preventDefault();
      const submitted = new FormData(event.currentTarget as HTMLFormElement).get('time');
      update({...args, submitted: typeof submitted === 'string' ? submitted : ''});
    }}>
      <vyp-ha-time-field .state=${timeFieldState({label: text.label, locale, clock: args.clock,
        precision: args.precision, readOnly: args.readOnly, error: args.error, clearable: true})}
        .value=${args.value} .defaultValue=${defaultValue} .disabled=${args.disabled} name="time"
        @ha-time-value-request=${(event: TimeFieldEvent) => update({...args, value: event.detail.value})}>
      </vyp-ha-time-field>
      <vyp-ha-page-actions .state=${{label: text.label}}>
        <vyp-ha-button type="reset" .state=${buttonState({label: text.reset, variant: 'plain'})}></vyp-ha-button>
        <vyp-ha-button type="submit" .state=${buttonState({label: text.save})}></vyp-ha-button>
      </vyp-ha-page-actions>
    </form>
    <output aria-label=${text.submitted}>${args.submitted}</output>`);
}
