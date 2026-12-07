import {cardState} from '@vypdev/ha-ui/card-contracts';
import {tileState} from '@vypdev/ha-ui/dashboard-contracts';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
import {textFieldState, textFieldValidity} from '@vypdev/ha-ui/field-contracts';
import {interactiveRowState} from '@vypdev/ha-ui/interactive-row-contracts';
import {gridState} from '@vypdev/ha-ui/layout-contracts';
import {areaPickerState} from '@vypdev/ha-ui/picker-contracts';
import {opaquePickerColor} from '@vypdev/ha-ui/picker';
import {selectState, type SelectActionDetail} from '@vypdev/ha-ui/select-contracts';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {areaName, effectiveDeviceArea, orderedDeviceIntegrations, registryAreaPath, registryAreas, registryFloors, registryLabelIcons, routeHref, temperaturePath, type Copy, type Device,
  type DeviceRegistration, type RegistryFilterCatalog, type RegistryLabel, type Route, type createLabelRegistry} from './model.js';
import {createLabelEditor} from './label-view.js';
import {createRegistryArtwork, createRegistryView, icon} from './registry-view.js';

type Save = (next: Device, signal: AbortSignal) => Promise<void>;

function createFields(document: Document, editable: boolean, catalog?: RegistryFilterCatalog) {
  const name = document.createElement('vyp-ha-field');
  const area = document.createElement('vyp-ha-field');
  const picker = document.createElement('vyp-ha-picker');
  const notes = document.createElement('vyp-ha-textarea');
  name.name = 'name';
  area.name = 'area';
  notes.name = 'notes';
  function refresh(device: Device, copy: Copy, locale: string, pending = false, didValidate = false) {
    const originalName = device.registration?.originalName;
    const policy = textFieldState({
      label: originalName ? copy.registryName : copy.name, placeholder: originalName ?? '',
      required: editable && !originalName, readOnly: !editable, maxLength: 80,
      requiredMessage: copy.requiredName, tooLongMessage: copy.longName,
    });
    const error = didValidate ? textFieldValidity(device.name.trim(), policy).message : '';
    name.state = {...policy, error};
    if (name.value !== device.name) name.value = device.name;
    name.disabled = pending;
    if (editable) {
      const floors = new Map(registryFloors(copy, catalog).map(({id, label}) => [id, label]));
      picker.state = areaPickerState({label: copy.area, value: device.area, locale, disabled: pending,
        labels: {...copy.pickerLabels, placeholder: copy.area},
        options: registryAreas(copy, catalog).map(({id, label, iconPath, floorId}) => ({
          id, label, iconPath, floor: floorId ? floors.get(floorId) : undefined,
        }))});
    } else {
      area.state = textFieldState({label: copy.area, readOnly: true});
      area.value = registryAreas(copy, catalog).find(item => item.id === device.area)?.label ?? areaName(copy, device.area);
    }
    notes.state = textAreaState({label: copy.notes, rows: editable ? 5 : 2, readOnly: !editable});
    if (notes.value !== (device.notes ?? '')) notes.value = device.notes ?? '';
    notes.disabled = pending;
    return error;
  }

  return {name, area, notes, picker, refresh};
}

function createRegistrationFields(document: Document, change: (value: Partial<Pick<DeviceRegistration, 'labels' | 'enabled'>>) => void,
  openLabel: (detail: SelectActionDetail) => void) {
  const labels = document.createElement('vyp-ha-select');
  labels.className = 'vyp-ha-registry-labels';
  labels.name = 'labels';
  const availability = document.createElement('div');
  availability.className = 'vyp-ha-registry-switch';
  const enable = document.createElement('vyp-ha-switch');
  enable.name = 'enabled';
  const summary = document.createElement('div');
  summary.setAttribute('aria-hidden', 'true');
  const name = document.createElement('div');
  const description = document.createElement('div');
  description.className = 'vyp-ha-registry-device-secondary';
  summary.append(name, description);
  availability.append(enable, summary);

  labels.addEventListener('ha-select-request', event => {
    if (event.defaultPrevented || labels.disabled || !Array.isArray(event.detail.value)) return;
    change({labels: event.detail.value.filter((value): value is string => typeof value === 'string')});
  });
  labels.addEventListener('ha-select-action-request', event => {
    if (!event.defaultPrevented && !labels.disabled) openLabel(event.detail);
  });
  enable.addEventListener('ha-switch-request', event => {
    if (!event.defaultPrevented && !enable.disabled) change({enabled: event.detail.checked});
  });

  let previousLocale: string | undefined;
  let previousLabels: readonly string[] | undefined;
  let previousCatalog: readonly RegistryLabel[] | undefined;
  let previousPalette: string | undefined;
  function refresh(registration: DeviceRegistration, copy: Copy, locale: string, pending: boolean, catalog: readonly RegistryLabel[]) {
    let style: CSSStyleDeclaration | undefined;
    const colors = catalog.map(({color}) => {
      if (color === null || color.startsWith('#')) return color;
      style ??= document.defaultView!.getComputedStyle(labels);
      return opaquePickerColor(document, style.getPropertyValue(`--${color}-color`));
    });
    const palette = colors.join('|');
    if (locale !== previousLocale || catalog !== previousCatalog || palette !== previousPalette) {
      const collator = new Intl.Collator(locale);
      labels.state = selectState({label: copy.addLabel, multiple: true, mode: 'dropdown', chipLayout: 'inline',
        searchLabel: copy.searchLabels, emptyMessage: copy.noLabels, removeLabel: copy.removeLabel, closeLabel: copy.close,
        editChipLabel: copy.editLabel,
        ...(catalog.length < 256 ? {createOption: {label: copy.addNewLabel, suggestion: copy.labelSuggestion}} : {}),
        options: catalog.map((label, index) => ({value: label.id, label: label.name, color: colors[index],
          iconPath: registryLabelIcons.find(icon => icon.id === label.icon)?.iconPath})).sort((a, b) => collator.compare(a.label, b.label))});
      previousLocale = locale;
      previousCatalog = catalog;
      previousPalette = palette;
    }
    if (registration.labels !== previousLabels) {
      labels.value = registration.labels;
      previousLabels = registration.labels;
    }
    labels.disabled = pending;
    name.textContent = registration.kind === 'service' ? copy.enableService : copy.enableDevice;
    description.textContent = copy.enableDescription;
    enable.state = switchState({label: name.textContent, description: copy.enableDescription, labelHidden: true});
    enable.checked = registration.enabled;
    enable.disabled = pending;
  }
  return {labels, availability, refresh};
}

export function createDeviceDetail(document: Document, toggle: (id: string, checked: boolean) => void,
  navigate: (route: Route) => void, catalog?: RegistryFilterCatalog, onDeviceAction?: (deviceId: string, actionId: string) => boolean | void) {
  const element = document.createElement('div');
  element.className = 'vyp-ha-registry-device-detail';
  const entity = document.createElement('div');
  entity.className = 'vyp-ha-registry-device-entity';
  const areaLink = document.createElement('a');
  areaLink.className = 'vyp-ha-registry-device-area';
  const areaIcon = icon(document, registryAreaPath);
  const areaLabel = document.createElement('span');
  areaLink.append(areaIcon, areaLabel);
  const brand = document.createElement('span');
  brand.className = 'vyp-ha-registry-device-brand';
  const entityText = document.createElement('span');
  brand.append(entityText);
  const logo = createRegistryArtwork(document, brand);
  entity.append(areaLink, brand);
  const grid = document.createElement('vyp-ha-grid');
  grid.className = 'vyp-ha-registry-device-cards';
  grid.state = gridState({columns: 3, minColumnWidth: 320});
  const identity = document.createElement('vyp-ha-card');
  const registryView = createRegistryView(document, identity, toggle, navigate, onDeviceAction);
  const current = document.createElement('vyp-ha-card');
  const maintenance = document.createElement('vyp-ha-card');
  const currentReading = document.createElement('vyp-ha-tile');
  const fields = createFields(document, false, catalog);
  const fieldGroup = document.createElement('div');
  fieldGroup.className = 'vyp-ha-registry-device-fields';
  fieldGroup.append(fields.name, fields.area);
  const registrationInfo = document.createElement('div');
  const model = document.createElement('div');
  const manufacturer = document.createElement('div');
  const version = document.createElement('div');
  const status = document.createElement('div');
  const parent = createRelationship();
  const via = createRelationship();
  model.className = manufacturer.className = 'vyp-ha-registry-device-secondary';
  version.className = 'vyp-ha-registry-device-version';
  registrationInfo.append(model, manufacturer, parent.row, via.row, version, status);
  identity.append(fieldGroup);
  current.append(currentReading);
  maintenance.append(fields.notes);
  grid.append(identity, current, maintenance);
  element.append(entity, grid, registryView.element);

  function createRelationship() {
    const row = document.createElement('div');
    const label = document.createElement('span');
    const link = document.createElement('a');
    row.className = 'vyp-ha-registry-device-relationship';
    row.append(label, link);
    let destination: Route | undefined;
    link.addEventListener('click', event => {
      if (!destination || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      navigate(destination);
    });
    return {row, refresh(related: Device | undefined, prefix: string) {
      destination = related ? {kind: 'detail', id: related.id} : undefined;
      row.hidden = !destination;
      label.textContent = `${prefix} `;
      link.textContent = related?.name ?? '';
      if (destination) link.href = routeHref(destination);
      else link.removeAttribute('href');
    }};
  }

  function refresh(device: Device, copy: Copy, locale: string, dark: boolean, devices: ReadonlyMap<string, Device>) {
    const registration = device.registration;
    const registryDetail = registration?.detail;
    const entries = orderedDeviceIntegrations(device);
    const brandName = device.integrations ? entries[0]?.label : registryDetail?.brand;
    entityText.textContent = registryDetail ? brandName ?? '' : device.entityId;
    brand.hidden = !!registryDetail && !brandName;
    entity.toggleAttribute('data-registration-brand', !!registryDetail);
    const areaId = effectiveDeviceArea(device, devices);
    const areas = registryAreas(copy, catalog);
    const area = areas.find(item => item.id === areaId);
    areaLink.hidden = !registryDetail || !area;
    if (registryDetail && area) {
      areaLabel.textContent = copy.registryInArea.replace('{area}', () => area.label);
      areaIcon.firstElementChild!.setAttribute('d', area.iconPath ?? registryAreaPath);
      const {href} = interactiveRowState({id: 'device-area', label: areaLabel.textContent, href: area.href});
      if (href) areaLink.href = href;
      else areaLink.removeAttribute('href');
    }
    logo(registryDetail ? device.integrations ? entries[0]?.logo : device.integrationLogo : undefined, dark, brandName);
    const info = registration?.kind === 'service' ? copy.serviceInfo : copy.deviceInfo;
    identity.state = cardState({title: registration ? info : copy.identity});
    identity.classList.toggle('vyp-ha-registry-identity', !!registryDetail);
    const identityBody = registration ? registrationInfo : fieldGroup;
    if (identity.firstElementChild !== identityBody) identity.replaceChildren(identityBody);
    if (registration) {
      model.hidden = !registration.model;
      manufacturer.hidden = !registration.manufacturer;
      version.hidden = !registration.version;
      model.textContent = registration.model;
      manufacturer.textContent = registration.manufacturer ? `${copy.by} ${registration.manufacturer}` : '';
      parent.refresh(device.parentDeviceId ? devices.get(device.parentDeviceId) : undefined, copy.registryPartOf);
      via.refresh(device.viaDeviceId ? devices.get(device.viaDeviceId) : undefined, copy.registryVia);
      version.textContent = registration.version ? `${copy.version} ${registration.version}` : '';
      status.textContent = registration.enabled ? '' : registration.kind === 'service' ? copy.disabledService : copy.disabledDevice;
    }
    current.state = cardState({title: copy.review});
    current.hidden = !device.entityId || registration?.enabled === false;
    maintenance.state = cardState({title: copy.maintenance});
    maintenance.hidden = device.notes === undefined;
    if (device.entityId) currentReading.state = reading(device, copy, locale);
    fields.refresh(areaId === device.area ? device : {...device, area: areaId}, copy, locale);
    grid.hidden = !!registryDetail;
    if (registration && registryDetail) registryView.refresh(device.id, registryDetail, registration, copy, locale, entries, dark, devices, areas);
    else {
      registryView.deactivate();
      if (identity.parentElement !== grid) grid.prepend(identity);
    }
  }

  return {element, refresh, deactivate: registryView.deactivate, dispose: registryView.dispose};
}

export function createDeviceEditor(document: Document, original: Device, save: Save, accept: (next: Device) => void, close: () => void,
  labelRegistry: ReturnType<typeof createLabelRegistry>, catalog?: RegistryFilterCatalog, mode: 'edit' | 'add' = 'edit') {
  const element = document.createElement('vyp-ha-dialog');
  const form = document.createElement('form');
  form.className = 'vyp-ha-registry-device-fields vyp-ha-registry-editor-fields';
  const {name, notes, picker, refresh: refreshFields} = createFields(document, true, catalog);
  const failure = document.createElement('vyp-ha-feedback');
  const submit = document.createElement('button');
  const opensAsDialog = document.defaultView!.matchMedia('(width > 870px) and (height > 500px)').matches;
  const focusNameOnOpen = !original.registration || opensAsDialog;
  submit.type = 'submit';
  submit.hidden = true;
  form.noValidate = true;
  form.append(failure, name, picker);
  if (focusNameOnOpen) name.setAttribute('autofocus', '');
  element.append(form);

  const initialName = original.name === original.registration?.originalName ? '' : original.name;
  let draft = {...original, name: initialName};
  let pending: AbortController | undefined;
  let didValidate = false;
  let didFail = false;
  let copy: Copy;
  let locale: string;
  let labelEditor: ReturnType<typeof createLabelEditor> | undefined;
  const registryFields = original.registration ? createRegistrationFields(document, change => {
    draft = {...draft, registration: {...draft.registration!, ...change}};
    refresh(copy, locale);
  }, openLabel) : undefined;
  if (registryFields) form.append(registryFields.labels, registryFields.availability);
  if (original.notes !== undefined) form.append(notes);
  form.append(submit);

  function openLabel(detail: SelectActionDetail) {
    if (labelEditor || pending || !element.open) return;
    const existing = detail.kind === 'edit' ? labelRegistry.get(copy).find(label => label.id === detail.value) : undefined;
    if (detail.kind === 'edit' && !existing) return;
    const opener = registryFields!.labels.shadowRoot?.activeElement;
    const activeEditor = createLabelEditor(document, existing, detail.kind === 'create' ? detail.query : '', value => {
      const id = labelRegistry.save(existing, value, copy);
      if (id === null) return false;
      if (detail.kind === 'create') {
        const registration = draft.registration!;
        draft = {...draft, registration: {...registration, labels: [...registration.labels, id]}};
      }
      return true;
    }, () => {
      if (labelEditor !== activeEditor) return;
      labelEditor = undefined;
      activeEditor.dispose();
      refresh(copy, locale);
      void registryFields!.labels.updateComplete.then(() => {
        if (element.open && !labelEditor && opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll: true});
      });
    });
    labelEditor = activeEditor;
    element.append(activeEditor.element);
    activeEditor.refresh(copy, locale);
    void activeEditor.open();
  }

  function refresh(nextCopy: Copy, nextLocale: string) {
    copy = nextCopy;
    locale = nextLocale;
    refreshFields(draft, copy, locale, !!pending, didValidate);
    if (registryFields) registryFields.refresh(draft.registration!, copy, locale, !!pending, labelRegistry.get(copy));
    labelEditor?.refresh(copy, locale);
    failure.state = feedbackState({kind: 'notice', tone: 'error', message: copy.failure});
    failure.hidden = !didFail;
    const hasChanges = changed();
    element.state = dialogState({
      title: mode === 'add' ? copy.addDevice : original.name, presentation: 'adaptive', initialFocus: focusNameOnOpen ? 'auto' : 'surface',
      allowModeChange: mode === 'add' || !original.registration,
      closeLabel: copy.close, cancelLabel: copy.cancel,
      confirmLabel: didFail ? copy.retry : mode === 'add' ? copy.addDevice : original.registration ? copy.update : copy.save,
      pending: !!pending, pendingLabel: copy.saving,
      guardDismiss: !!pending || (!!original.registration && hasChanges), confirmDisabled: !hasChanges,
    });
  }

  function changed() {
    const {registration} = draft;
    const previous = original.registration;
    return draft.name.trim() !== initialName || draft.area !== original.area || draft.notes !== original.notes
      || !!(registration && previous && (registration.enabled !== previous.enabled
        || registration.labels.length !== previous.labels.length || registration.labels.some((label, index) => label !== previous.labels[index])));
  }

  name.addEventListener('ha-value-request', event => {
    if (event.defaultPrevented || pending) return;
    draft = {...draft, name: event.detail.value};
    refresh(copy, locale);
  });
  notes.addEventListener('ha-value-request', event => {
    if (event.defaultPrevented || pending) return;
    draft = {...draft, notes: event.detail.value};
    refresh(copy, locale);
  });
  picker.addEventListener('ha-picker-request', event => {
    if (event.defaultPrevented || pending) return;
    draft = {...draft, area: event.detail.value};
    refresh(copy, locale);
  });
  element.addEventListener('ha-dialog-request', event => {
    if (event.target !== element || event.defaultPrevented) return;
    if (pending) {event.preventDefault(); return;}
    if (event.detail.action === 'confirm') form.requestSubmit();
    else close();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    void submitDraft();
  });

  async function submitDraft() {
    if (pending || !changed()) return;
    didValidate = true;
    const error = refreshFields(draft, copy, locale, false, didValidate);
    if (error) {name.focus(); return;}
    const next = Object.freeze({...draft, name: draft.name.trim() || draft.registration?.originalName || original.name});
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
    labelEditor?.dispose();
    labelEditor = undefined;
    element.open = false;
    element.remove();
  }

  async function open() {
    await name.updateComplete;
    if (!element.isConnected) return;
    element.open = true;
    await element.updateComplete;
    if (focusNameOnOpen && element.open && element.isConnected) name.focus({preventScroll: true});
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
