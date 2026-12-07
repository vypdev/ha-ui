import {html, nothing} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {numberFieldState, type NumberFieldValue} from '@vypdev/ha-ui/number-field-contracts';
import type {NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface NumberFieldArgs {
  value: NumberFieldValue;
  readOnly: boolean;
  disabled: boolean;
  error: boolean;
  rtl: boolean;
  submitted: string;
}

export const initialArgs: NumberFieldArgs = {
  value: 21.5, readOnly: false, disabled: false, error: false, rtl: false, submitted: '',
};

const copy = {
  en: {label: 'Target temperature', help: 'Choose between −10 and 35 °C.', error: 'Check the room temperature.',
    save: 'Save temperature', reset: 'Reset temperature', submitted: 'Saved temperature'},
  es: {label: 'Temperatura objetivo', help: 'Elige entre −10 y 35 °C.', error: 'Revisa la temperatura de la habitación.',
    save: 'Guardar temperatura', reset: 'Restablecer temperatura', submitted: 'Temperatura guardada'},
};

export function renderExample(controls: NumberFieldArgs, context: {globals: Record<string, unknown>}) {
  const {locale} = catalogSettings(context.globals);
  const text = copy[locale];
  const formatter = new Intl.NumberFormat(locale);
  return catalogExample(controls, (args, update) => html`
    <form dir=${args.rtl ? 'rtl' : nothing} @submit=${(event: SubmitEvent) => {
      event.preventDefault();
      const submitted = new FormData(event.currentTarget as HTMLFormElement).get('temperature');
      update({...args, submitted: typeof submitted === 'string' && submitted !== '' ? formatter.format(Number(submitted)) + ' °C' : ''});
    }}>
      <vyp-ha-number-field .state=${numberFieldState({label: text.label, description: text.help, unit: '°C',
        min: -10, max: 35, step: 0.5, required: true, readOnly: args.readOnly, error: args.error ? text.error : ''})}
        .value=${args.value} .defaultValue=${21.5} .disabled=${args.disabled} name="temperature"
        @ha-number-value-request=${(event: NumberFieldEvent) => update({...args, value: event.detail.value})}>
      </vyp-ha-number-field>
      <vyp-ha-page-actions .state=${{label: text.label}}>
        <vyp-ha-button type="reset" .state=${buttonState({label: text.reset, variant: 'plain'})}></vyp-ha-button>
        <vyp-ha-button type="submit" .state=${buttonState({label: text.save})}></vyp-ha-button>
      </vyp-ha-page-actions>
    </form>
    <output aria-label=${text.submitted}>${args.submitted}</output>`);
}
