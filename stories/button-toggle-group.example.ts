import {html, nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {buttonToggleGroupState} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent, HaButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
import {catalogSettings} from './catalog-state.js';

const labels = {
  en: {group: 'Calendar view', month: 'Month', week: 'Week', day: 'Day', list: 'List'},
  es: {group: 'Vista del calendario', month: 'Mes', week: 'Semana', day: 'Día', list: 'Lista'},
  ar: {group: 'عرض التقويم', month: 'الشهر', week: 'الأسبوع', day: 'اليوم', list: 'القائمة'},
};

const icons = {
  month: 'M3 3h18v18H3zM5 8v11h14V8zM7 10h3v3H7zM14 10h3v3h-3zM7 15h3v2H7z',
  week: 'M3 3h18v18H3zM5 8v11h14V8zM7 11h2v6H7zM11 11h2v6h-2zM15 11h2v6h-2z',
  day: 'M3 3h18v18H3zM5 8v11h14V8zM9 10h6v7H9z',
  list: 'M3 5h2v2H3zM8 5h13v2H8zM3 11h2v2H3zM8 11h13v2H8zM3 17h2v2H3zM8 17h13v2H8z',
};

export type Args = {rtl: boolean; icons: boolean; fullWidth: boolean; nowrap: boolean};
export const initialArgs: Args = {rtl: false, icons: true, fullWidth: false, nowrap: true};

export const renderExample = (controls: Args, context: {globals: Record<string, unknown>}) => catalogExample(controls, ({rtl, icons: iconOnly, fullWidth, nowrap}) => {
  const {locale, theme, motion} = catalogSettings(context.globals);
  const copy = labels[rtl ? 'ar' : locale];
  const state = buttonToggleGroupState({
    label: copy.group,
    size: iconOnly ? 'small' : 'medium',
    fullWidth, nowrap,
    options: (['month', 'week', 'day', 'list'] as const).map(value => ({
      value, label: copy[value], ...(iconOnly ? {iconPath: icons[value]} : {}),
    })),
  });
  return html`
    <div lang=${rtl ? 'ar' : locale} dir=${rtl ? 'rtl' : 'ltr'} data-vyp-ha-theme=${theme}
      data-vyp-ha-context="standalone" data-vyp-ha-motion=${motion}
      data-vyp-ha-profile=${iconOnly ? nothing : 'accessible'}>
      <vyp-ha-button-toggle-group .state=${state} .value=${'list'}
        @ha-button-toggle-request=${(event: ButtonToggleGroupEvent) => {
          (event.currentTarget as HaButtonToggleGroup).value = event.detail.value;
        }}></vyp-ha-button-toggle-group>
    </div>
  `;
});
