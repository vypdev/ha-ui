import {buttonToggleGroupState} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent} from '@vypdev/ha-ui/button-toggle-group';

const icons = [
  'M3 3h18v18H3zM5 8v11h14V8zM7 10h3v3H7zM14 10h3v3h-3z',
  'M3 3h18v18H3zM5 8v11h14V8zM7 11h2v6H7zM11 11h2v6h-2z',
  'M3 3h18v18H3zM5 8v11h14V8zM9 10h6v7H9z',
  'M3 5h2v2H3zM8 5h13v2H8zM3 11h2v2H3zM8 11h13v2H8z',
] as const;

export const toggleGroupFixtureState = buttonToggleGroupState({
  label: 'Calendar view',
  size: 'small',
  nowrap: true,
  options: [
    {label: 'Month', value: 1, iconPath: icons[0]},
    {label: 'Week', value: '1', iconPath: icons[1]},
    {label: 'Day', value: false, iconPath: icons[2]},
    {label: 'List', value: 'list', iconPath: icons[3]},
  ],
});
export type {ButtonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';

export function rejectList(event: ButtonToggleGroupEvent) {
  if (event.detail.value === 'list') event.preventDefault();
}
