import {dataTableState, type DataTableCell, type DataTableColumnLayout, type DataTableSort} from '@vypdev/ha-ui/data-table-contracts';
import {formatStateDisplay, stateDisplayState} from '@vypdev/ha-ui/dashboard-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {searchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import {areaName, areas, temperaturePath, type Copy, type Device, type Route} from './model.js';

function localImage(document: Document, source: string | undefined) {
  if (!source) return null;
  try {
    const url = new URL(source, document.baseURI);
    return url.origin === document.location.origin && (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : null;
  } catch {
    return null;
  }
}

export function createDeviceList(document: Document, navigate: (route: Route) => void, appearance: 'registry' | undefined) {
  const element = document.createElement('vyp-ha-data-table');
  element.className = 'reference-device-list';
  const searchMenu = createMenu();
  const headerMenu = createMenu();
  const headerActions = document.createElement('div');
  headerActions.slot = 'actions';
  headerActions.append(headerMenu);
  searchMenu.slot = 'search-action';
  element.append(searchMenu);

  let query = '';
  let panelOpen = false;
  let selectedAreas: readonly string[] = [];
  const registry = appearance === 'registry';
  const defaultSort: DataTableSort | null = registry ? {column: 'name', direction: 'ascending'} : null;
  let sort = defaultSort;
  let groupBy: string | null = null;
  let columnLayout: DataTableColumnLayout | undefined;
  let collapsed: readonly DataTableCell[] = [];
  let page = 0;
  let selectionMode = false;
  const selected = new Set<string>();
  const images = new Map<string, {source: string; fallback: string | null; image: HTMLImageElement}>();
  let current: {devices: readonly Device[]; copy: Copy; locale: string; dark: boolean};

  function updateIcons(devices: readonly Device[], dark: boolean) {
    const active = new Set<string>();
    for (const {id, integrationIcon} of devices) {
      if (!integrationIcon) continue;
      const light = localImage(document, integrationIcon.light);
      const source = dark ? localImage(document, integrationIcon.dark) ?? light : light;
      if (!source) continue;
      active.add(id);
      const fallback = source === light ? null : light;
      const previous = images.get(id);
      if (previous?.source === source && previous.fallback === fallback) continue;
      previous?.image.remove();
      const image = document.createElement('img');
      image.slot = `icon-${id}`;
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => {
        if (fallback && image.src !== fallback) image.src = fallback;
        else image.remove();
      });
      image.src = source;
      images.set(id, {source, fallback, image});
      element.append(image);
    }
    for (const [id, {image}] of images) if (!active.has(id)) {
      image.remove();
      images.delete(id);
    }
  }

  function refresh(devices: readonly Device[], copy: Copy, locale: string, dark: boolean) {
    if (current && current.locale !== locale) collapsed = [];
    current = {devices, copy, locale, dark};
    headerActions.hidden = false;
    for (const menu of [searchMenu, headerMenu]) {
      menu.state = menuState({label: copy.registryMenu, placement: 'bottom-end',
        open: menu.state?.open ?? false, items: [{id: 'reset', label: copy.reset}]});
    }
    const needle = query.trim().toLocaleLowerCase(locale);
    const integrationName = (device: Device) => device.integration ?? device.registration?.detail?.integration.label ?? copy.exampleIntegration;
    const filtered = devices.filter(device =>
      (selectedAreas.length === 0 || selectedAreas.includes(device.area ?? 'unassigned'))
      && [device.name, device.entityId, areaName(copy, device.area), ...(registry
        ? [integrationName(device), device.registration?.model ?? '', device.registration?.manufacturer ?? ''] : [])]
        .some(value => value.toLocaleLowerCase(locale).includes(needle)),
    );
    if (registry) updateIcons(filtered, dark);
    const search = searchFiltersState({
      label: copy.devices, searchLabel: copy.search, locale, query, filtersOpen: panelOpen,
      groups: [{id: 'area', label: copy.area, mode: 'multiple', selected: selectedAreas,
        options: [...areas, 'unassigned'].map(id => ({id, label: areaName(copy, id === 'unassigned' ? null : id)}))}],
      actions: [{id: 'reset', label: copy.reset}],
      results: filtered.length ? {phase: 'ready', count: filtered.length} : {phase: 'empty', message: copy.noResults},
    });
    element.state = dataTableState({
      label: copy.devices, locale, primary: 'name', sort, groupBy, collapsed, page, pageSize: 100, pagination: 'auto',
      search, columnLayout: columnLayout ?? {},
      selectable: true, selectionMode, selected: [...selected],
      columns: registry ? [
        {id: 'name', label: copy.deviceColumn, sortable: true, minWidth: 150, grow: 2},
        {id: 'area', label: copy.area, sortable: true, groupable: true, minWidth: 120, empty: 'blank'},
        {id: 'integration', label: copy.integrationColumn, sortable: true, groupable: true, minWidth: 120, empty: 'blank'},
        {id: 'manufacturer', label: copy.registryManufacturer, sortable: true, groupable: true, minWidth: 120},
        {id: 'model', label: copy.registryModel, sortable: true, minWidth: 120},
        {id: 'battery', label: copy.registryBattery, sortable: true, numeric: true, showNarrow: true, width: 101, narrowWidth: 101},
      ] : [{id: 'name', label: copy.name, sortable: true},
        {id: 'area', label: copy.area, sortable: true, groupable: true},
        {id: 'temperature', label: copy.temperature, numeric: true, showNarrow: true, width: 112,
          ...(selectionMode ? {} : {narrowWidth: 96})}],
      rows: filtered.map(device => ({
        id: device.id, iconPath: temperaturePath, openable: true, actions: registry ? [] : [{id: 'edit', label: copy.edit}],
        cells: registry ? {
          name: device.name, area: device.area === null ? null : areaName(copy, device.area), integration: integrationName(device),
          manufacturer: device.registration?.manufacturer || copy.registryUnknown, model: device.registration?.model || copy.registryUnknown,
          battery: device.battery === undefined ? null : formatStateDisplay(stateDisplayState({
            locale, state: {kind: 'number', value: device.battery, unit: '%'},
          })),
        } : {name: device.name, area: areaName(copy, device.area), temperature: formatStateDisplay(stateDisplayState({
          locale, state: device.temperature === null ? {kind: 'unavailable'} : {kind: 'number', value: device.temperature, unit: '°C'},
        }))},
      })),
    });
  }

  function reset() {
    query = ''; selectedAreas = []; sort = defaultSort; groupBy = null; collapsed = []; page = 0;
    selectionMode = false; selected.clear();
    refresh(current.devices, current.copy, current.locale, current.dark);
  }

  function createMenu() {
    const menu = document.createElement('vyp-ha-menu');
    menu.addEventListener('ha-menu-request', event => {
      if (!event.defaultPrevented) menu.state = menuState({...menu.state, open: event.detail.open});
    });
    menu.addEventListener('ha-menu-select', event => {
      if (!event.defaultPrevented && event.detail.id === 'reset') reset();
    });
    return menu;
  }

  element.addEventListener('ha-search-filters-request', event => {
    if (event.defaultPrevented) return;
    const intent = event.detail;
    switch (intent.kind) {
      case 'query': query = intent.value; page = 0; break;
      case 'filter-pane': panelOpen = intent.open; break;
      case 'filter': selectedAreas = intent.selected; page = 0; break;
      case 'clear-filters': selectedAreas = []; page = 0; break;
      case 'action':
        if (intent.actionId === 'reset') reset();
        return;
      case 'retry': return;
    }
    refresh(current.devices, current.copy, current.locale, current.dark);
  });

  element.addEventListener('ha-data-table-request', event => {
    if (event.defaultPrevented) return;
    const intent = event.detail;
    switch (intent.kind) {
      case 'open-row': navigate({kind: 'detail', id: intent.rowId}); return;
      case 'row-action':
        if (intent.actionId === 'edit') navigate({kind: 'edit', id: intent.rowId});
        return;
      case 'sort': sort = {column: intent.column, direction: intent.direction}; page = 0; break;
      case 'group': groupBy = intent.column; collapsed = []; page = 0; break;
      case 'column-layout': columnLayout = intent.layout; break;
      case 'group-toggle':
        collapsed = intent.expanded ? collapsed.filter(group => group !== intent.group) : [...collapsed, intent.group];
        page = 0;
        break;
      case 'page': page = intent.page; break;
      case 'selection':
        for (const id of intent.rows) {
          if (intent.checked) selected.add(id);
          else selected.delete(id);
        }
        break;
      case 'selection-mode': selectionMode = intent.enabled; break;
    }
    refresh(current.devices, current.copy, current.locale, current.dark);
  });

  return {element, headerActions, refresh, deactivate() {
    headerActions.hidden = true;
    for (const menu of [searchMenu, headerMenu]) {
      if (menu.state?.open) menu.state = menuState({...menu.state, open: false});
    }
  }};
}
