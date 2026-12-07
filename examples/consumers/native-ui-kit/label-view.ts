import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import {colorPickerState, iconPickerState} from '@vypdev/ha-ui/picker-contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {registryLabelIcons, type Copy, type LabelDraft, type RegistryLabel} from './model.js';

export function createLabelEditor(
  document: Document,
  original: RegistryLabel | undefined,
  suggestedName: string,
  save: (label: LabelDraft) => boolean,
  close: () => void,
) {
  const element = document.createElement('vyp-ha-dialog');
  element.className = 'reference-label-editor';
  const form = document.createElement('form');
  form.className = 'vyp-ha-registry-label-fields';
  form.noValidate = true;
  const name = document.createElement('vyp-ha-field');
  name.setAttribute('autofocus', '');
  const icon = document.createElement('vyp-ha-picker');
  const color = document.createElement('vyp-ha-picker');
  const description = document.createElement('vyp-ha-textarea');
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.hidden = true;
  form.append(name, icon, color, description, submit);
  element.append(form);

  const initial: LabelDraft = original ?? {name: suggestedName, icon: null, color: null, description: ''};
  let draft = {...initial};
  let duplicate = false;
  let copy: Copy;
  let locale: string;

  function refresh(nextCopy: Copy, nextLocale: string) {
    copy = nextCopy;
    locale = nextLocale;
    const invalidName = /[\u0000-\u001f\u007f-\u009f]/u.test(draft.name);
    name.state = textFieldState({label: copy.labelName, maxLength: 256, required: true, validateOnBlur: false,
      requiredMessage: copy.requiredName, error: invalidName ? copy.invalidLabelName : duplicate ? copy.duplicateLabel : ''});
    if (name.value !== draft.name) name.value = draft.name;
    icon.state = iconPickerState({label: copy.labelIcon, value: draft.icon, locale, allowCustomValue: true,
      labels: {...copy.pickerLabels, placeholder: copy.labelIcon, close: copy.close},
      options: registryLabelIcons.map(option => ({...option, label: option.id}))});
    color.state = colorPickerState({label: copy.labelColor, value: draft.color, locale,
      labels: {...copy.pickerLabels, placeholder: copy.labelColor}});
    description.state = textAreaState({label: copy.labelDescription, maxLength: 512});
    if (description.value !== draft.description) description.value = draft.description;
    element.state = dialogState({title: original?.name ?? copy.newLabel, closeLabel: copy.close,
      cancelLabel: copy.cancel, confirmLabel: original ? copy.update : copy.createLabel,
      confirmDisabled: !draft.name.trim() || invalidName || (!!original && !changed())});
  }

  function changed() {
    return draft.name.trim() !== initial.name || draft.icon !== initial.icon
      || draft.color !== initial.color
      || draft.description.trim() !== initial.description;
  }

  name.addEventListener('ha-value-request', event => {
    if (event.defaultPrevented) return;
    draft.name = event.detail.value;
    duplicate = false;
    refresh(copy, locale);
  });
  icon.addEventListener('ha-picker-request', event => {
    if (event.defaultPrevented) return;
    draft.icon = event.detail.value;
    refresh(copy, locale);
  });
  color.addEventListener('ha-picker-request', event => {
    if (event.defaultPrevented) return;
    draft.color = event.detail.value;
    refresh(copy, locale);
  });
  description.addEventListener('ha-value-request', event => {
    if (event.defaultPrevented) return;
    draft.description = event.detail.value;
    refresh(copy, locale);
  });
  element.addEventListener('ha-dialog-request', event => {
    if (event.target !== element || event.defaultPrevented) return;
    event.stopPropagation();
    if (event.detail.action === 'confirm') form.requestSubmit();
    else if (event.detail.action !== 'scrim' || !changed()) close();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!element.open || element.state.confirmDisabled) return;
    if (save({...draft, name: draft.name.trim(), description: draft.description.trim()})) {
      close();
      return;
    }
    duplicate = true;
    refresh(copy, locale);
    name.focus();
  });

  async function open() {
    await name.updateComplete;
    if (element.isConnected) element.open = true;
  }

  function dispose() {
    element.open = false;
    element.remove();
  }

  return {element, refresh, open, dispose};
}
