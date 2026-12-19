import '@vypdev/ha-ui/fonts-roboto.css';
import {dateFieldState} from '@vypdev/ha-ui/date-field-contracts';
import {registerDateField} from '@vypdev/ha-ui/date-field';
import palette from './palette.json';

const archiveSha256 = '795e25ca0060ae87697e65e8438025ce1fb58144a115610a6bb2698bf91beeee';
const frame = document.querySelector<HTMLElement>('main')!;
for (const [name, value] of Object.entries(palette)) frame.style.setProperty(name, value);
frame.style.setProperty('--ha-color-border-neutral-quiet', '#5e5e5e');
frame.style.setProperty('--primary-color', 'var(--ha-color-fill-primary-loud-resting)');
frame.style.setProperty('--text-primary-color', 'var(--ha-color-on-primary-loud)');
registerDateField();
const field = document.createElement('vyp-ha-date-field');
field.state = dateFieldState({label: 'Inicio', locale: 'es', today: '2026-12-19',
  min: '1970-01-01', hideLabel: true, clearable: false});
field.value = '2026-12-19';
field.addEventListener('ha-date-value-request', (event) => {if (!event.defaultPrevented) field.value = event.detail.value;});
document.querySelector('dialog.editor')!.appendChild(field);
await field.updateComplete;
await document.fonts.ready;
document.documentElement.dataset.ready = 'true';
(window as Window & {fixture?: unknown}).fixture = {archiveSha256, origin: 'installed archive'};
