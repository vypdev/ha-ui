import {areaPickerState, colorPickerState, entityPickerState, genericPickerState, iconPickerState, type PickerIntent, type PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {PickerEvent} from '@vypdev/ha-ui/picker';

export const installedPickers: readonly PickerState[] = [
  entityPickerState({
    label: 'Installed entity picker',
    options: [
      {id: 'sensor.rejected', label: 'Rejected meter', group: 'Meters'},
      {id: 'sensor.power', label: 'Power meter', description: 'Utility room', group: 'Meters', keywords: ['watts'], unavailable: true},
    ],
  }),
  areaPickerState({label: 'Installed area picker', options: [{id: 'hall', label: 'Hall', description: 'Ground floor'}]}),
  iconPickerState({label: 'Installed icon picker', allowCustomValue: true, labels: {search: 'Search'}, options: [{id: 'mdi:lamp', label: 'Lamp', iconPath: 'M3 3H21V18H3Z'}]}),
  colorPickerState({label: 'Installed color picker'}),
  genericPickerState({label: 'Installed time zone', clearable: false, options: [
    {id: 'Europe/Madrid', label: 'Madrid', description: 'Central European Time'},
  ]}),
];

export function guardInstalledPicker(event: PickerEvent): void {
  if (event.detail.value === 'sensor.rejected') event.preventDefault();
}

export function acceptInstalledPicker(states: readonly PickerState[], intent: PickerIntent): readonly PickerState[] {
  return states.map(state => state.kind === intent.kind ? {...state, value: intent.value} : state);
}
