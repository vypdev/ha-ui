import {tileState} from '@vypdev/ha-ui/dashboard-contracts';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
import {textFieldState, textFieldValidity} from '@vypdev/ha-ui/field-contracts';
import {gridState} from '@vypdev/ha-ui/layout-contracts';
import {areaPickerState} from '@vypdev/ha-ui/picker-contracts';
import {formRowState, settingsSectionState} from '@vypdev/ha-ui/settings-contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {areaName, areas, temperaturePath, type Copy, type Device} from './model.js';

type Save = (next: Device, signal: AbortSignal) => Promise<void>;

function createFields(document: Document, editable: boolean) {
  const form = document.createElement('form');
  const identity = document.createElement('vyp-ha-settings-section');
  const maintenance = document.createElement('vyp-ha-settings-section');
  const nameRow = document.createElement('vyp-ha-form-row');
  const areaRow = document.createElement('vyp-ha-form-row');
  const notesRow = document.createElement('vyp-ha-form-row');
  const name = document.createElement('vyp-ha-field');
  const area = document.createElement('vyp-ha-field');
  const picker = document.createElement('vyp-ha-picker');
  const notes = document.createElement('vyp-ha-textarea');
  name.name = 'name';
  area.name = 'area';
  notes.name = 'notes';
  nameRow.append(name);
  areaRow.append(editable ? picker : area);
  notesRow.append(notes);
  identity.append(nameRow, areaRow);
  maintenance.append(notesRow);
  form.append(identity, maintenance);

  function refresh(device: Device, copy: Copy, locale: string, pending = false, didValidate = false) {
    identity.state = settingsSectionState({heading: copy.identity, description: copy.identityDescription});
    maintenance.state = settingsSectionState({heading: copy.maintenance, description: copy.notesDescription});
    nameRow.state = formRowState({heading: copy.name, layout: editable ? 'stacked' : 'auto'});
    areaRow.state = formRowState({heading: copy.area, layout: editable ? 'stacked' : 'auto'});
    notesRow.state = formRowState({heading: copy.notes, layout: 'stacked'});
    const policy = textFieldState({
      label: copy.name, required: editable, readOnly: !editable, maxLength: 80,
      requiredMessage: copy.requiredName, tooLongMessage: copy.longName,
    });
    const error = didValidate ? textFieldValidity(device.name.trim(), policy).message : '';
    name.state = {...policy, error};
    if (name.value !== device.name) name.value = device.name;
    name.disabled = pending;
    if (editable) {
      picker.state = areaPickerState({label: copy.area, value: device.area, locale, disabled: pending,
        options: areas.map(id => ({id, label: copy[id]}))});
    } else {
      area.state = textFieldState({label: copy.area, readOnly: true});
      area.value = areaName(copy, device.area);
    }
    notes.state = textAreaState({label: copy.notes, rows: editable ? 5 : 2, readOnly: !editable});
    if (notes.value !== device.notes) notes.value = device.notes;
    notes.disabled = pending;
    return error;
  }

  return {form, name, notes, picker, refresh};
}

export function createDeviceDetail(document: Document) {
  const element = document.createElement('vyp-ha-grid');
  element.state = gridState({columns: 1});
  const currentReading = document.createElement('vyp-ha-tile');
  const fields = createFields(document, false);
  element.append(currentReading, fields.form);

  function refresh(device: Device, copy: Copy, locale: string) {
    currentReading.state = reading(device, copy, locale);
    fields.refresh(device, copy, locale);
  }

  return {element, refresh};
}

export function createDeviceEditor(document: Document, original: Device, save: Save, accept: (next: Device) => void, close: () => void) {
  const element = document.createElement('vyp-ha-dialog');
  const {form, name, notes, picker, refresh: refreshFields} = createFields(document, true);
  const failure = document.createElement('vyp-ha-feedback');
  const review = document.createElement('vyp-ha-settings-section');
  const currentReading = document.createElement('vyp-ha-tile');
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.hidden = true;
  form.noValidate = true;
  form.prepend(failure);
  review.append(currentReading);
  form.append(review, submit);
  name.setAttribute('autofocus', '');
  element.append(form);

  let draft = {...original};
  let pending: AbortController | undefined;
  let didValidate = false;
  let didFail = false;
  let copy: Copy;
  let locale: string;

  function refresh(nextCopy: Copy, nextLocale: string) {
    copy = nextCopy;
    locale = nextLocale;
    refreshFields(draft, copy, locale, !!pending, didValidate);
    review.state = settingsSectionState({heading: copy.review});
    currentReading.state = reading(original, copy, locale);
    failure.state = feedbackState({kind: 'notice', tone: 'error', message: copy.failure});
    failure.hidden = !didFail;
    element.state = dialogState({
      title: copy.edit, subtitle: original.name, description: copy.editDescription,
      closeLabel: copy.close, cancelLabel: copy.cancel, confirmLabel: didFail ? copy.retry : copy.save,
      pending: !!pending, pendingLabel: copy.saving, guardDismiss: !!pending,
    });
  }

  name.addEventListener('ha-value-request', event => {
    if (event.defaultPrevented || pending) return;
    draft = {...draft, name: event.detail.value};
    refreshFields(draft, copy, locale, false, didValidate);
  });
  notes.addEventListener('ha-value-request', event => {
    if (!event.defaultPrevented && !pending) {draft = {...draft, notes: event.detail.value}; notes.value = draft.notes;}
  });
  picker.addEventListener('ha-picker-request', event => {
    if (event.defaultPrevented || pending) return;
    draft = {...draft, area: event.detail.value};
    refreshFields(draft, copy, locale, false, didValidate);
  });
  element.addEventListener('ha-dialog-request', event => {
    if (event.defaultPrevented) return;
    if (pending) {event.preventDefault(); return;}
    if (event.detail.action === 'confirm') form.requestSubmit();
    else close();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    void submitDraft();
  });

  async function submitDraft() {
    if (pending) return;
    didValidate = true;
    const error = refreshFields(draft, copy, locale, false, didValidate);
    if (error) {name.focus(); return;}
    const next = Object.freeze({...draft, name: draft.name.trim()});
    const operation = new AbortController();
    pending = operation;
    didFail = false;
    refresh(copy, locale);
    try {await save(next, operation.signal);}
    catch {
      if (operation.signal.aborted) return;
      pending = undefined;
      didFail = true;
      refresh(copy, locale);
      return;
    }
    if (!operation.signal.aborted) accept(next);
  }

  function dispose() {
    pending?.abort();
    element.open = false;
    element.remove();
  }

  async function open() {
    await name.updateComplete;
    if (!element.isConnected) return;
    element.open = true;
    await element.updateComplete;
    if (element.open && element.isConnected) name.focus({preventScroll: true});
  }

  return {element, refresh, open, dispose};
}

function reading(device: Device, copy: Copy, locale: string) {
  return tileState({
    id: device.id, label: copy.temperature, iconPath: temperaturePath,
    display: {locale, state: device.temperature === null
      ? {kind: 'unavailable'}
      : {kind: 'number', value: device.temperature, unit: '°C'}},
  });
}
