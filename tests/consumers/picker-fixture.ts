import {areaPickerState, colorPickerState, entityPickerState, genericPickerState, iconPickerState, type PickerIntent, type PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {AreaPickerAddEvent, PickerEvent} from '@vypdev/ha-ui/picker';

export const installedPickers: readonly PickerState[] = [
  entityPickerState({
    label: 'Installed entity picker',
    options: [
      {id: 'sensor.rejected', label: 'Rejected meter', group: 'Meters'},
      {id: 'sensor.power', label: 'Power meter', description: 'Utility room', group: 'Meters', keywords: ['watts'], unavailable: true},
    ],
  }),
  areaPickerState({label: 'Installed area picker', allowAddArea: true, options: [{id: 'hall', label: 'Hall', floor: 'Ground floor'}]}),
  iconPickerState({label: 'Installed icon picker', allowCustomValue: true, labels: {search: 'Search'},
    suggestedIcons: ['mdi:lamp', 'local:porch'], options: [{id: 'mdi:lamp', label: 'Lamp', iconPath: 'M3 3H21V18H3Z'}, {id: 'mdi:lock', label: 'Lock'}]}),
  colorPickerState({label: 'Installed color picker'}),
  genericPickerState({label: 'Installed time zone', clearable: false, options: [
    {id: 'Europe/Madrid', label: 'Madrid', description: 'Central European Time'},
  ]}),
];

export function guardInstalledPicker(event: PickerEvent): void {
  if (event.detail.value === 'sensor.rejected' || (event.detail.custom && event.detail.value === 'Blocked icon')) event.preventDefault();
}

export function acceptInstalledPicker(states: readonly PickerState[], intent: PickerIntent): readonly PickerState[] {
  return states.map(state => state.kind === intent.kind ? {...state, value: intent.value} : state);
}

export function acceptInstalledArea(states: readonly PickerState[], name: string): readonly PickerState[] {
  return states.map(state => state.kind === 'area' ? areaPickerState({
    ...state, options: [...state.options, {id: 'fixture_annex', label: name}], value: 'fixture_annex',
  }) : state);
}

export function openInstalledAreaEditor(event: AreaPickerAddEvent, save: (name: string) => void): void {
  if (event.detail.suggestedName === 'Blocked area') {
    event.preventDefault();
    return;
  }
  const editor = document.createElement('dialog');
  editor.setAttribute('aria-label', 'Create installed area');
  const form = document.createElement('form');
  const name = document.createElement('input');
  name.setAttribute('aria-label', 'Area name');
  name.required = true;
  name.autofocus = true;
  name.value = event.detail.suggestedName ?? '';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Cancel creation';
  cancel.onclick = () => editor.close();
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = 'Create fixture area';
  form.append(name, cancel, submit);
  form.onsubmit = submission => {
    submission.preventDefault();
    save(name.value);
    editor.close();
  };
  editor.addEventListener('close', () => editor.remove(), {once: true});
  editor.append(form);
  document.body.append(editor);
  queueMicrotask(() => editor.showModal());
}
