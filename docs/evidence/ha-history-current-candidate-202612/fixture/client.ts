import '@vypdev/ha-ui/fonts-roboto.css';
import {dateRangeFieldState, dateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import {registerDateRangeField} from '@vypdev/ha-ui/date-range-field';
import palette from './palette.json';

const archiveSha256 = '8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268';
const frame = document.querySelector<HTMLElement>('main')!;
for (const [name, value] of Object.entries(palette)) frame.style.setProperty(name, value);
frame.style.setProperty('--ha-color-border-neutral-quiet', '#5e5e5e');
frame.style.setProperty('--primary-color', 'var(--ha-color-fill-primary-loud-resting)');
frame.style.setProperty('--text-primary-color', 'var(--ha-color-on-primary-loud)');

const range = (startDate: string, endDate: string, startTime = '00:00', endTime = '23:59:59.999') =>
  dateRangeValue({start: {date: startDate, time: startTime}, end: {date: endDate, time: endTime}})!;
const presets = [
  {id: 'today', label: 'Hoy', value: range('2026-12-19', '2026-12-19')},
  {id: 'yesterday', label: 'Ayer', value: range('2026-12-18', '2026-12-18')},
  {id: 'this_week', label: 'Esta semana', value: range('2026-12-14', '2026-12-20')},
  {id: 'this_month', label: 'Este mes', value: range('2026-12-01', '2026-12-31')},
  {id: 'this_year', label: 'Este año', value: range('2026-01-01', '2026-12-31')},
  {id: 'now-1h', label: 'Última hora', value: range('2026-12-19', '2026-12-19', '08:00', '09:00')},
  {id: 'now-12h', label: 'Últimas 12 horas', value: range('2026-12-18', '2026-12-19', '21:00', '09:00')},
  {id: 'now-24h', label: 'Últimas 24 horas', value: range('2026-12-18', '2026-12-19', '09:00', '09:00')},
  {id: 'now-7d', label: 'Últimos 7 días', value: range('2026-12-12', '2026-12-19', '09:00', '09:00')},
  {id: 'now-30d', label: 'Últimos 30 días', value: range('2026-11-19', '2026-12-19', '09:00', '09:00')},
];

registerDateRangeField();
const field = document.createElement('vyp-ha-date-range-field');
field.state = dateRangeFieldState({label: 'Intervalo de historial', locale: 'es', today: '2026-12-19',
  appearance: 'toolbar', timePicker: true, presets});
field.value = range('2026-12-19', '2026-12-19', '06:00', '09:00');
frame.appendChild(field);
await field.updateComplete;
await document.fonts.ready;
document.documentElement.dataset.ready = 'true';
(window as Window & {fixture?: unknown}).fixture = {archiveSha256, origin: 'installed archive', presetCount: presets.length};
