import {html, nothing} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {dateFieldState, type DateFieldValue} from '@vypdev/ha-ui/date-field-contracts';
import type {DateFieldEvent} from '@vypdev/ha-ui/date-field';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface DateFieldArgs {
  value: DateFieldValue;
  readOnly: boolean;
  disabled: boolean;
  error: boolean;
  rtl: boolean;
  submitted: string;
}

const defaultValue = '2024-02-28';
export const initialArgs: DateFieldArgs = {
  value: defaultValue, readOnly: false, disabled: false, error: false, rtl: false, submitted: '',
};

const labels = {
  en: {label: 'Start date', help: 'Choose a day from February to April.', error: 'Choose a date in the available period.',
    save: 'Save date', reset: 'Reset date', submitted: 'Saved date'},
  es: {label: 'Fecha de inicio', help: 'Elige un día entre febrero y abril.', error: 'Elige una fecha del periodo disponible.',
    save: 'Guardar fecha', reset: 'Restablecer fecha', submitted: 'Fecha guardada'},
};

export function renderExample(controls: DateFieldArgs, context: {globals: Record<string, unknown>}) {
  const {locale} = catalogSettings(context.globals);
  const text = labels[locale];
  return catalogExample(controls, (args, update) => html`
    <form dir=${args.rtl ? 'rtl' : nothing} @submit=${(event: SubmitEvent) => {
      event.preventDefault();
      const submitted = new FormData(event.currentTarget as HTMLFormElement).get('date');
      update({...args, submitted: typeof submitted === 'string' ? submitted : ''});
    }}>
      <vyp-ha-date-field .state=${dateFieldState({label: text.label, description: text.help,
        locale, min: '2024-02-01', max: '2024-04-30',
        today: '2024-02-28', required: true, clearable: true, readOnly: args.readOnly, error: args.error ? text.error : ''})}
        .value=${args.value} .defaultValue=${defaultValue} .disabled=${args.disabled} name="date"
        @ha-date-value-request=${(event: DateFieldEvent) => update({...args, value: event.detail.value})}>
      </vyp-ha-date-field>
      <vyp-ha-page-actions .state=${{label: text.label}}>
        <vyp-ha-button type="reset" .state=${buttonState({label: text.reset, variant: 'plain'})}></vyp-ha-button>
        <vyp-ha-button type="submit" .state=${buttonState({label: text.save})}></vyp-ha-button>
      </vyp-ha-page-actions>
    </form>
    <output aria-label=${text.submitted}>${args.submitted}</output>`);
}
