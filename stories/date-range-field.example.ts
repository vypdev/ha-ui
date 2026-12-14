import {html, nothing} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {dateRangeFieldState, dateRangeValue, type DateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import type {DateRangeEvent} from '@vypdev/ha-ui/date-range-field';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export const defaultRange = dateRangeValue({start: {date: '2024-02-28', time: '08:05'}, end: {date: '2024-03-01', time: '10:00'}})!;
export interface DateRangeArgs {
  value: DateRangeValue;
  appearance: 'field' | 'toolbar';
  timePicker: boolean;
  rtl: boolean;
  readOnly: boolean;
  disabled: boolean;
  error: string;
  submitted: string;
}
export const initialArgs: DateRangeArgs = {value: defaultRange, appearance: 'field', timePicker: false, rtl: false, readOnly: false, disabled: false, error: '', submitted: ''};

const labels = {
  en: {label: 'History range', save: 'Save range', reset: 'Reset range', submitted: 'Saved interval', today: 'Today only', week: 'This week', last: 'Last seven days'},
  es: {label: 'Intervalo de historial', save: 'Guardar intervalo', reset: 'Restablecer intervalo', submitted: 'Intervalo guardado', today: 'Solo hoy', week: 'Esta semana', last: 'Últimos siete días'},
};

const historyLabels = {
  en: {today: 'Today', yesterday: 'Yesterday', week: 'This week', month: 'This month', year: 'This year',
    hour: 'Last hour', twelveHours: 'Last 12 hours', day: 'Last 24 hours', sevenDays: 'Last 7 days', thirtyDays: 'Last 30 days'},
  es: {today: 'Hoy', yesterday: 'Ayer', week: 'Esta semana', month: 'Este mes', year: 'Este año',
    hour: 'Última hora', twelveHours: 'Últimas 12 horas', day: 'Últimas 24 horas', sevenDays: 'Últimos 7 días', thirtyDays: 'Últimos 30 días'},
};

const historyWeekDates = {
  en: ['2024-02-25', '2024-03-02'],
  es: ['2024-02-26', '2024-03-03'],
} as const;

// Freeze the catalog's clock at 2024-02-29 10:00 so each relative choice remains reproducible.
function fixedRange(startDate: string, endDate: string, startTime = '00:00', endTime = '23:59:59.999') {
  return dateRangeValue({start: {date: startDate, time: startTime}, end: {date: endDate, time: endTime}})!;
}

export function renderExample(controls: DateRangeArgs, context: {globals: Record<string, unknown>}, extendedHistory = false) {
  const {locale} = catalogSettings(context.globals);
  const t = labels[locale];
  const presets = [
    {id: 'today', label: t.today, value: dateRangeValue({start: {date: '2024-02-29'}, end: {date: '2024-02-29'}})},
    {id: 'week', label: t.week, value: dateRangeValue({start: {date: '2024-02-26'}, end: {date: '2024-03-03'}})},
    {id: 'last-seven', label: t.last, value: dateRangeValue({start: {date: '2024-02-23'}, end: {date: '2024-02-29'}})},
  ];
  const h = historyLabels[locale];
  const [weekStart, weekEnd] = historyWeekDates[locale];
  const extendedPresets = [
    {id: 'today', label: h.today, value: fixedRange('2024-02-29', '2024-02-29')},
    {id: 'yesterday', label: h.yesterday, value: fixedRange('2024-02-28', '2024-02-28')},
    {id: 'this_week', label: h.week, value: fixedRange(weekStart, weekEnd)},
    {id: 'this_month', label: h.month, value: fixedRange('2024-02-01', '2024-02-29')},
    {id: 'this_year', label: h.year, value: fixedRange('2024-01-01', '2024-12-31')},
    {id: 'now-1h', label: h.hour, value: fixedRange('2024-02-29', '2024-02-29', '09:00', '10:00')},
    {id: 'now-12h', label: h.twelveHours, value: fixedRange('2024-02-28', '2024-02-29', '22:00', '10:00')},
    {id: 'now-24h', label: h.day, value: fixedRange('2024-02-28', '2024-02-29', '10:00', '10:00')},
    {id: 'now-7d', label: h.sevenDays, value: fixedRange('2024-02-22', '2024-02-29', '10:00', '10:00')},
    {id: 'now-30d', label: h.thirtyDays, value: fixedRange('2024-01-30', '2024-02-29', '10:00', '10:00')},
  ];
  return catalogExample(controls, (args, update) => html`<form dir=${args.rtl ? 'rtl' : nothing} @submit=${(event: SubmitEvent) => {
    event.preventDefault();
    const submitted = new FormData(event.currentTarget as HTMLFormElement).get('window');
    update({...args, submitted: typeof submitted === 'string' ? submitted : ''});
  }}>
    <vyp-ha-date-range-field .state=${dateRangeFieldState({label: t.label, locale, today: '2024-02-29',
      appearance: args.appearance, timePicker: args.timePicker, readOnly: args.readOnly,
      presets: extendedHistory ? extendedPresets : presets, error: args.error})}
      .value=${args.value} .defaultValue=${defaultRange} .disabled=${args.disabled} name="window"
      @ha-date-range-request=${(event: DateRangeEvent) => update({...args, value: event.detail.value})}></vyp-ha-date-range-field>
    <vyp-ha-page-actions .state=${{label: t.label}}>
      <vyp-ha-button type="reset" .state=${buttonState({label: t.reset, variant: 'plain'})}></vyp-ha-button>
      <vyp-ha-button type="submit" .state=${buttonState({label: t.save})}></vyp-ha-button>
    </vyp-ha-page-actions>
  </form><output aria-label=${t.submitted}>${args.submitted}</output>`);
}
