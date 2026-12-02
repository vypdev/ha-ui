import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import {iconPickerState} from '@vypdev/ha-ui/picker-contracts';
import {selectState} from '@vypdev/ha-ui/select-contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {registryLabelIcons, type Copy, type LabelDraft, type RegistryLabel} from './model.js';

const palette = [
  ['primary', 'Primary', 'Primario'], ['accent', 'Accent', 'Acento'],
  ['red', 'Red', 'Rojo'], ['pink', 'Pink', 'Rosa'], ['purple', 'Purple', 'Morado'],
  ['deep-purple', 'Deep purple', 'Morado oscuro'], ['indigo', 'Indigo', 'Índigo'],
  ['blue', 'Blue', 'Azul'], ['light-blue', 'Light blue', 'Azul claro'], ['cyan', 'Cyan', 'Cian'],
  ['teal', 'Teal', 'Verde azulado'], ['green', 'Green', 'Verde'], ['light-green', 'Light green', 'Verde claro'],
  ['lime', 'Lime', 'Lima'], ['yellow', 'Yellow', 'Amarillo'], ['amber', 'Amber', 'Ámbar'],
  ['orange', 'Orange', 'Naranja'], ['deep-orange', 'Deep orange', 'Naranja oscuro'], ['brown', 'Brown', 'Marrón'],
  ['light-grey', 'Light grey', 'Gris claro'], ['grey', 'Grey', 'Gris'], ['dark-grey', 'Dark grey', 'Gris oscuro'],
  ['blue-grey', 'Blue grey', 'Gris azulado'], ['black', 'Black', 'Negro'], ['white', 'White', 'Blanco'],
] as const;
const custom = 'custom';
const hexColor = /^#[0-9a-f]{6}$/iu;

function parseColor(document: Document, value: string): string | null {
  const raw = value.trim().toLowerCase();
  if (hexColor.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/u.test(raw)) return '#' + raw.slice(1).replace(/./gu, digit => digit + digit);
  if (!/^[a-z]+$/u.test(raw) || raw === 'currentcolor') return null;
  const canvas = document.createElement('canvas').getContext('2d');
  if (!canvas) return null;
  canvas.fillStyle = '#010203';
  canvas.fillStyle = raw;
  const color = canvas.fillStyle;
  return typeof color === 'string' && color !== '#010203' && hexColor.test(color) ? color : null;
}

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
  form.className = 'reference-label-fields';
  form.noValidate = true;
  const name = document.createElement('vyp-ha-field');
  name.setAttribute('autofocus', '');
  const icon = document.createElement('vyp-ha-picker');
  const color = document.createElement('vyp-ha-select');
  const customColor = document.createElement('vyp-ha-field');
  const description = document.createElement('vyp-ha-textarea');
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.hidden = true;
  form.append(name, icon, color, customColor, description, submit);
  element.append(form);

  const initial: LabelDraft = original ?? {name: suggestedName, icon: null, color: null, description: ''};
  let draft = {...initial};
  let colorChoice = initial.color;
  let customText = '';
  let invalidColor = false;
  let duplicate = false;
  let copy: Copy;
  let locale: string;

  function refresh(nextCopy: Copy, nextLocale: string) {
    const appearanceChanged = copy !== nextCopy || locale !== nextLocale;
    copy = nextCopy;
    locale = nextLocale;
    const invalidName = /[\u0000-\u001f\u007f-\u009f]/u.test(draft.name);
    name.state = textFieldState({label: copy.labelName, maxLength: 256, required: true,
      requiredMessage: copy.requiredName, error: invalidName ? copy.invalidLabelName : duplicate ? copy.duplicateLabel : ''});
    if (name.value !== draft.name) name.value = draft.name;
    icon.state = iconPickerState({label: copy.labelIcon, value: draft.icon, locale,
      labels: {placeholder: copy.labelIcon, close: copy.close},
      options: registryLabelIcons.map(option => ({...option, label: option.id}))});
    if (appearanceChanged) {
      const style = document.defaultView!.getComputedStyle(element);
      const language = new Intl.Locale(locale).language;
      const options: {value: string; label: string; color: string}[] = palette.flatMap(([token, english, spanish]) => {
        const value = style.getPropertyValue(`--${token}-color`).trim().toLowerCase();
        return hexColor.test(value) ? [{value, label: language === 'es' ? spanish : english, color: value}] : [];
      }).filter((option, index, list) => list.findIndex(item => item.value === option.value) === index);
      if (initial.color && !options.some(option => option.value === initial.color)) {
        options.push({value: initial.color, label: initial.color, color: initial.color});
      }
      color.state = selectState({label: copy.labelColor, placeholder: copy.labelColor,
        options: [...options, {value: custom, label: copy.customColor}]});
    }
    if (color.value !== colorChoice) color.value = colorChoice;
    customColor.hidden = colorChoice !== custom;
    customColor.state = textFieldState({label: copy.customColor, placeholder: '#RRGGBB', maxLength: 64,
      error: invalidColor ? copy.invalidLabelColor : ''});
    if (customColor.value !== customText) customColor.value = customText;
    description.state = textAreaState({label: copy.labelDescription, maxLength: 512});
    if (description.value !== draft.description) description.value = draft.description;
    element.state = dialogState({title: original?.name ?? copy.newLabel, closeLabel: copy.close,
      cancelLabel: copy.cancel, confirmLabel: original ? copy.update : copy.createLabel,
      confirmDisabled: !draft.name.trim() || invalidName || (!!original && !changed())});
  }

  function changed() {
    return draft.name.trim() !== initial.name || draft.icon !== initial.icon
      || (colorChoice === custom ? customText.toLowerCase() : draft.color) !== initial.color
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
  color.addEventListener('ha-select-request', event => {
    if (event.defaultPrevented) return;
    const value = event.detail.value;
    if (value !== null && typeof value !== 'string') return;
    colorChoice = value;
    invalidColor = false;
    if (value !== custom) draft.color = value;
    refresh(copy, locale);
    if (value === custom) void customColor.updateComplete.then(() => {
      if (colorChoice === custom && element.open) customColor.focus();
    });
  });
  customColor.addEventListener('ha-value-request', event => {
    if (event.defaultPrevented) return;
    customText = event.detail.value;
    invalidColor = false;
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
    const parsedColor = colorChoice === custom ? parseColor(document, customText) : draft.color;
    if (colorChoice === custom && parsedColor === null) {
      invalidColor = true;
      refresh(copy, locale);
      customColor.focus();
      return;
    }
    if (save({...draft, name: draft.name.trim(), color: parsedColor, description: draft.description.trim()})) {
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
