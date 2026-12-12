import Fuse from 'fuse.js';
import {dataTableState, type DataTableCell, type DataTableColumnLayout, type DataTableSort} from '@vypdev/ha-ui/data-table-contracts';
import {formatStateDisplay, stateDisplayState} from '@vypdev/ha-ui/dashboard-contracts';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {searchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import {areaName, areas, displayedDeviceIntegrations, localImage, orderedDeviceIntegrations, temperaturePath, type Copy, type Device, type DeviceBrand, type RegistryFilterCatalog, type RegistryLabel, type Route} from './model.js';
import {createRegistryFilters} from './registry-filters.js';
import {createRegistryLabelRows} from './registry-label-rows.js';

// Material Design Icons 7.4.47 from Pictogrammers, Apache 2.0.
const disabledPath = 'M12 2C17.5 2 22 6.5 22 12S17.5 22 12 22 2 17.5 2 12 6.5 2 12 2M12 4C10.1 4 8.4 4.6 7.1 5.7L18.3 16.9C19.3 15.5 20 13.8 20 12C20 7.6 16.4 4 12 4M16.9 18.3L5.7 7.1C4.6 8.4 4 10.1 4 12C4 16.4 7.6 20 12 20C13.9 20 15.6 19.4 16.9 18.3Z';
const batteryPaths = {
  level: [
    "M14 20H6V6H14M14.67 4H13V2H7V4H5.33C4.6 4 4 4.6 4 5.33V20.67C4 21.4 4.6 22 5.33 22H14.67C15.4 22 16 21.4 16 20.67V5.33C16 4.6 15.4 4 14.67 4M21 7H19V13H21V8M21 15H19V17H21V15Z",
    "M16,18H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,17H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,15H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,14H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,13H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,12H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,10H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,9H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16,8H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
    "M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
  ],
  charging: [
    "M23.05,11H20.05V4L15.05,14H18.05V22M12,20H4L4.05,6H12.05M12.72,4H11.05V2H5.05V4H3.38A1.33,1.33 0 0,0 2.05,5.33V20.67C2.05,21.4 2.65,22 3.38,22H12.72C13.45,22 14.05,21.4 14.05,20.67V5.33A1.33,1.33 0 0,0 12.72,4Z",
    "M23.05,11H20.05V4L15.05,14H18.05V22M12,18H4L4.05,6H12.05M12.72,4H11.05V2H5.05V4H3.38A1.33,1.33 0 0,0 2.05,5.33V20.67C2.05,21.4 2.65,22 3.38,22H12.72C13.45,22 14.05,21.4 14.05,20.67V5.33A1.33,1.33 0 0,0 12.72,4Z",
    "M23.05,11H20.05V4L15.05,14H18.05V22M12.05,17H4.05V6H12.05M12.72,4H11.05V2H5.05V4H3.38A1.33,1.33 0 0,0 2.05,5.33V20.67C2.05,21.4 2.65,22 3.38,22H12.72C13.45,22 14.05,21.4 14.05,20.67V5.33A1.33,1.33 0 0,0 12.72,4Z",
    "M12,15H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4M23,11H20V4L15,14H18V22L23,11Z",
    "M13 4H11V2H5V4H3C2.4 4 2 4.4 2 5V21C2 21.6 2.4 22 3 22H13C13.6 22 14 21.6 14 21V5C14 4.4 13.6 4 13 4M12 14.5H4V6H12V14.5M23 11H20V4L15 14H18V22",
    "M23,11H20V4L15,14H18V22M12,13H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4Z",
    "M12,11H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4M23,11H20V4L15,14H18V22L23,11Z",
    "M12,10H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4M23,11H20V4L15,14H18V22L23,11Z",
    "M23,11H20V4L15,14H18V22M12,9H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4Z",
    "M23,11H20V4L15,14H18V22M12,8H4V6H12M12.67,4H11V2H5V4H3.33A1.33,1.33 0 0,0 2,5.33V20.67C2,21.4 2.6,22 3.33,22H12.67C13.4,22 14,21.4 14,20.67V5.33A1.33,1.33 0 0,0 12.67,4Z",
    "M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.66C6,21.4 6.6,22 7.33,22H16.66C17.4,22 18,21.4 18,20.67V5.33C18,4.6 17.4,4 16.67,4M11,20V14.5H9L13,7V12.5H15",
  ],
  binaryLow: "M13 14H11V8H13M13 18H11V16H13M16.7 4H15V2H9V4H7.3C6.6 4 6 4.6 6 5.3V20.6C6 21.4 6.6 22 7.3 22H16.6C17.3 22 17.9 21.4 17.9 20.7V5.3C18 4.6 17.4 4 16.7 4Z",
};

function validTimestamp(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(new Date(value).getTime());
}

function filterRegistryEntries<Entry>(entries: readonly Entry[], query: string, fields: (entry: Entry) => readonly string[]) {
  const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const needle = normalize(query.trim());
  if (!needle) return entries;
  const terms = needle.split(/\s+/u);
  const searchable = entries.map(entry => ({entry, fields: fields(entry).map(normalize)}));
  const exact = searchable.filter(row => terms.every(term => row.fields.some(field => field.includes(term))));
  if (exact.length) return exact.map(row => row.entry);

  const fuse = new Fuse(searchable, {keys: ['fields'], threshold: 0.2, ignoreLocation: true, shouldSort: false,
    minMatchCharLength: terms.some(term => term.length === 1) ? 1 : 2});
  const expression = terms.length === 1 ? terms[0]! : {$and: terms.map(term => ({fields: term}))};
  return fuse.search(expression).map(({item}) => item.entry);
}

function batteryValue(value: Device['battery']) {
  if (typeof value === 'boolean') return value;
  return value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

function batteryPath(value: number | boolean, charging: boolean) {
  if (typeof value === 'boolean') return value ? batteryPaths.binaryLow : batteryPaths.level[10];
  const bucket = Math.round(value / 10);
  if (charging) return batteryPaths.charging[value < 10 ? 0 : bucket];
  return batteryPaths.level[value <= 5 ? 0 : bucket];
}

export function createDeviceBrandSelector(document: Document, catalog: readonly DeviceBrand[],
  accept: (brand: DeviceBrand) => void, close: () => void) {
  const element = document.createElement('vyp-ha-dialog');
  element.className = 'vyp-ha-registry-brand-dialog';
  const search = document.createElement('vyp-ha-search-filters');
  const list = document.createElement('vyp-ha-list');
  list.className = 'vyp-ha-registry-brand-results';
  search.append(list);
  element.append(search);

  const brands = new Map(catalog.map(brand => [brand.id, brand]));
  const namespace = 'http://www.w3.org/2000/svg';
  for (const brand of brands.values()) {
    const icon = document.createElementNS(namespace, 'svg');
    const path = document.createElementNS(namespace, 'path');
    icon.setAttribute('slot', `trailing-${brand.id}`);
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z');
    icon.append(path);
    list.append(icon);
  }
  let matches: readonly DeviceBrand[] = [];
  let query = '';
  let copy: Copy;
  let locale: string;

  function refresh(nextCopy: Copy, nextLocale: string) {
    copy = nextCopy;
    locale = nextLocale;
    const fold = (text: string) => text.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '');
    const needle = fold(query).trim();
    const terms = needle.split(/\s+/u);
    const sorted = new Intl.Collator(locale, {sensitivity: 'base'});
    matches = [...brands.values()].flatMap(brand => {
      const name = fold(brand.label), id = fold(brand.id);
      const fields = [name, id, ...Array.from(brand.keywords ?? [], fold)];
      if (!terms.every(term => fields.some(field => field.includes(term)))) return [];
      const rank = name === needle || id === needle ? 0 : name.startsWith(needle) || id.startsWith(needle) ? 1 : 2;
      return [{brand, rank}];
    }).sort((a, b) => a.rank - b.rank || sorted.compare(a.brand.label, b.brand.label)).map(({brand}) => brand);
    element.state = dialogState({title: copy.selectBrand, closeLabel: copy.close, cancelLabel: ''});
    search.state = searchFiltersState({label: copy.selectBrand, searchLabel: copy.searchBrand, locale, query,
      labels: {clearQuery: copy.clearBrandSearch}, results: {phase: 'ready', count: matches.length}});
    list.state = listState({label: copy.selectBrand,
      items: matches.map(({id, label, iconPath}) => ({id, label, iconPath: iconPath ?? 'M2 4H22V9H2ZM2 11H22V20H2ZM4 13V18H20V13Z'}))});
  }

  search.addEventListener('ha-search-filters-request', event => {
    if (event.defaultPrevented || event.detail.kind !== 'query') return;
    query = event.detail.value;
    list.scrollTop = 0;
    refresh(copy, locale);
  });
  search.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.repeat ||
        !(event.composedPath()[0] instanceof document.defaultView!.HTMLInputElement)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    if (event.key === 'ArrowDown' && matches.length) {event.preventDefault(); list.focus();}
    if (event.key === 'Enter' && matches.length) {event.preventDefault(); accept(matches[0]);}
  }, {capture: true});
  list.addEventListener('ha-list-request', event => {
    const brand = brands.get(event.detail.id);
    if (!event.defaultPrevented && brand) accept(brand);
  });
  element.addEventListener('ha-dialog-request', event => {
    if (!event.defaultPrevented && event.target === element) close();
  });

  async function open() {
    await search.updateComplete;
    if (!element.isConnected) return;
    element.open = true;
    await element.updateComplete;
    if (element.open && !document.defaultView!.matchMedia('(max-width: 450px), (max-height: 500px)').matches) {
      search.focus({preventScroll: true});
    }
  }

  return {element, refresh, open, dispose() {element.open = false; element.remove();}};
}

export function createDeviceList(document: Document, navigate: (route: Route) => void, appearance: 'registry' | undefined,
  catalog: RegistryFilterCatalog | undefined, getLabels: (copy: Copy) => readonly RegistryLabel[]) {
  const element = document.createElement('vyp-ha-data-table');
  element.className = 'vyp-ha-registry-device-list';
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
  const registryFilters = registry ? createRegistryFilters(catalog, getLabels) : undefined;
  const labelRows = registry ? createRegistryLabelRows(document, element) : undefined;
  element.toggleAttribute('data-vyp-ha-registry-list', registry);
  const defaultSort: DataTableSort | null = registry ? {column: 'name', direction: 'ascending'} : null;
  let sort = defaultSort;
  let groupBy: string | null = null;
  let columnLayout: DataTableColumnLayout | undefined;
  let collapsed: readonly DataTableCell[] = [];
  let groupsBeforeSearch: readonly DataTableCell[] = [];
  let page = 0;
  let selectionMode = false;
  const selected = new Set<string>();
  const images = new Map<string, {source: string; fallback: string | null; image: HTMLImageElement}>();
  const batteries = new Map<string, {element: HTMLSpanElement; signature: string}>();
  const parents = new Map<string, HTMLDivElement>();
  const parentCells = new Map<string, HTMLSpanElement>();
  const metadataCells = new Map<string, HTMLElement>();
  let current: {devices: readonly Device[]; copy: Copy; locale: string; dark: boolean; direction: 'ltr' | 'rtl'};

  function updateIcons(devices: readonly Device[], dark: boolean) {
    const active = new Set<string>();
    for (const device of devices) {
      const {id} = device;
      const integrationIcon = device.integrations ? orderedDeviceIntegrations(device)[0]?.icon : device.integrationIcon;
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

  function updateBatteries(devices: readonly Device[], copy: Copy, locale: string) {
    const active = new Set<string>();
    for (const device of devices) {
      const {id} = device;
      const value = batteryValue(device.battery);
      if (value === null) continue;
      active.add(id);
      const charging = typeof value === 'number' && device.batteryCharging === true;
      const signature = JSON.stringify([value, charging, locale]);
      if (batteries.get(id)?.signature === signature) continue;
      batteries.get(id)?.element.remove();
      const battery = document.createElement('span');
      battery.className = 'vyp-ha-registry-battery';
      battery.slot = `cell-battery:${id}`;
      if (typeof value === 'number') {
        const label = formatStateDisplay(stateDisplayState({locale, state: {kind: 'number', value, unit: '%'}}));
        battery.append(label, ' ');
      }
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      const path = document.createElementNS(ns, 'path');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      path.setAttribute('d', batteryPath(value, charging));
      svg.append(path);
      battery.append(svg);
      if (typeof value === 'boolean' || charging) {
        const status = document.createElement('span');
        status.className = 'vyp-ha-registry-battery-status';
        status.textContent = charging ? copy.batteryCharging : value ? copy.batteryLow : copy.batteryNormal;
        battery.append(status);
      }
      batteries.set(id, {element: battery, signature});
      element.append(battery);
    }
    for (const [id, {element: battery}] of batteries) if (!active.has(id)) {
      battery.remove();
      batteries.delete(id);
    }
  }

  function updateParents(matches: readonly {device: Device; groupCells: Readonly<Record<string, string | null>>; parentName?: string}[], copy: Copy) {
    const active = new Set<string>();
    const activeFamily = new Set<string>();
    for (const {device: {id}, groupCells, parentName} of matches) {
      if (groupCells.parent !== null) {
        activeFamily.add(id);
        let cell = parentCells.get(id);
        if (!cell) {
          cell = document.createElement('span');
          cell.slot = `cell-parent:${id}`;
          element.append(cell);
          parentCells.set(id, cell);
        }
        cell.textContent = parentName ?? '';
      }
      if (!parentName) continue;
      active.add(id);
      let note = parents.get(id);
      if (!note) {
        note = document.createElement('div');
        note.className = 'vyp-ha-registry-device-parent-name';
        note.slot = `row-extra-${id}`;
        element.prepend(note);
        parents.set(id, note);
      }
      note.textContent = `${copy.registryPartOf} ${parentName}`;
    }
    for (const [id, note] of parents) if (!active.has(id)) {
      note.remove();
      parents.delete(id);
    }
    for (const [id, cell] of parentCells) if (!activeFamily.has(id)) {
      cell.remove();
      parentCells.delete(id);
    }
  }

  function updateMetadata(devices: readonly Device[], copy: Copy, locale: string) {
    const active = new Set<string>();
    if (columnLayout) {
      const {hidden} = columnLayout;
      const year = new Date().getFullYear();
      const time = {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'} as const;
      const shortTime = new Intl.DateTimeFormat(locale, time);
      const withYear = new Intl.DateTimeFormat(locale, {...time, year: 'numeric'});
      for (const {id, registration} of devices) {
        const timestamps = {created: registration?.createdAt, modified: registration?.modifiedAt};
        for (const [key, value] of Object.entries(timestamps)) {
          if (hidden.includes(key) || !validTimestamp(value)) continue;
          const date = new Date(value), slot = `cell-${key}:${id}`;
          active.add(slot);
          let cell = metadataCells.get(slot) as HTMLTimeElement | undefined;
          if (!cell) {
            cell = document.createElement('time');
            cell.slot = slot;
            element.append(cell);
            metadataCells.set(slot, cell);
          }
          cell.dateTime = date.toISOString();
          cell.textContent = (date.getFullYear() === year ? shortTime : withYear).format(date);
        }
        if (registration?.enabled !== false || hidden.includes('status')) continue;
        const slot = `cell-status:${id}`;
        active.add(slot);
        let icon = metadataCells.get(slot);
        if (!icon) {
          icon = document.createElement('span');
          icon.className = 'vyp-ha-registry-status';
          icon.slot = slot;
          icon.tabIndex = 0;
          icon.setAttribute('role', 'img');
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          const path = document.createElementNS(svg.namespaceURI, 'path');
          svg.setAttribute('viewBox', '0 0 24 24');
          svg.setAttribute('aria-hidden', 'true');
          path.setAttribute('d', disabledPath);
          svg.append(path);
          icon.append(svg);
          element.append(icon);
          metadataCells.set(slot, icon);
        }
        icon.title = copy.registryDisabledFilter;
        icon.setAttribute('aria-label', copy.registryDisabledFilter);
      }
    }
    for (const [slot, cell] of metadataCells) if (!active.has(slot)) {
      cell.remove();
      metadataCells.delete(slot);
    }
  }

  function refresh(devices: readonly Device[], copy: Copy, locale: string, dark: boolean, direction: 'ltr' | 'rtl') {
    current = {devices, copy, locale, dark, direction};
    headerActions.hidden = false;
    for (const menu of [searchMenu, headerMenu]) {
      menu.state = menuState({label: copy.registryMenu, placement: 'bottom-end',
        open: menu.state?.open ?? false, items: [{id: 'reset', label: copy.reset}]});
    }
    const needle = query.trim().toLocaleLowerCase(locale);
    const projection = registryFilters?.resolve(devices, copy, locale, direction);
    const available = projection?.available ?? (selectedAreas.length === 0 ? devices
      : devices.filter(device => selectedAreas.includes(device.area ?? 'unassigned')));
    const entries = available.map(device => {
      const location = projection?.location(device);
      const displayArea = location ? location.label : areaName(copy, device.area);
      const integration = registry ? displayedDeviceIntegrations(device, copy, catalog).join(', ') || copy.registryNoIntegration : '';
      const groupCells: Readonly<Record<string, string | null>> = {
        area: displayArea, floor: location?.floorName ?? null, integration, parent: location?.familyName ?? null,
        manufacturer: device.registration?.manufacturer || copy.registryUnknown,
      };
      const groupKeys: Readonly<Record<string, DataTableCell>> = location ? {
        area: location.areaKey, floor: location.floorKey,
        integration: integration === copy.exampleIntegration ? null : integration === copy.registryNoIntegration ? '' : integration,
        manufacturer: groupCells.manufacturer === copy.registryUnknown ? null : groupCells.manufacturer,
      } : {area: device.area};
      return {device, groupCells, groupKeys, parentName: location?.parentName};
    });
    const groupColumn = groupBy;
    groupsBeforeSearch = groupColumn === null ? [] : [...new Set(entries.map(({groupCells, groupKeys}) => {
      const key = groupKeys[groupColumn];
      return key === undefined ? groupCells[groupColumn] ?? null : key;
    }))];
    const matches = registry
      ? filterRegistryEntries(entries, query, ({device, groupCells, parentName}) => [
        device.name, groupCells.area ?? copy.unassigned, groupCells.integration ?? '',
        groupCells.floor ?? '', parentName ?? '', device.registration?.model ?? '',
        device.registration?.manufacturer ?? '', device.registration?.version ?? '',
      ])
      : entries.filter(({device, groupCells}) => [device.name, device.entityId, groupCells.area ?? copy.unassigned]
        .some(value => value.toLocaleLowerCase(locale).includes(needle)));
    const filtered = matches.map(({device}) => device);
    if (registry) {
      updateIcons(filtered, dark);
      updateBatteries(filtered, copy, locale);
      updateParents(matches, copy);
      updateMetadata(filtered, copy, locale);
      labelRows?.update(filtered, getLabels(copy), copy.registryLabels, locale);
    }
    const searchTemplate = available.length === 1 ? copy.registrySearchOne : copy.registrySearchMany;
    const placeholder = registry ? searchTemplate.replace('{count}', new Intl.NumberFormat(locale).format(available.length)) : undefined;
    const emptyMessage = registry ? (available.length ? copy.registryNoRows : copy.registryNoData) : copy.noResults;
    const search = searchFiltersState({
      label: copy.devices, searchLabel: copy.search, locale, query, filtersOpen: panelOpen,
      placeholder,
      filterResultCount: registry ? available.length : undefined,
      labels: registry ? {
        ...copy.filterToolbarLabels,
        close: copy.registryCloseFilters,
        showResults: available.length === 1 ? copy.registryResultsOne : copy.registryResultsMany,
      } : copy.filterToolbarLabels,
      groups: projection?.groups ?? [{id: 'area', label: copy.area, mode: 'multiple', selected: selectedAreas,
        options: [...areas, 'unassigned'].map(id => ({id, label: areaName(copy, id === 'unassigned' ? null : id)}))}],
      actions: registry ? [] : [{id: 'reset', label: copy.reset}],
      results: filtered.length ? {phase: 'ready', count: filtered.length} : {phase: 'empty', message: emptyMessage},
    });
    element.state = dataTableState({
      label: copy.devices, locale, primary: 'name', sort, groupBy, collapsed, page, pageSize: 100, pagination: 'auto',
      search, columnLayout: columnLayout ?? {}, iconColumn: registry,
      labels: registry ? {...copy.tableLabels, clearGrouping: copy.registryGroupingNone, collapseAllGroups: copy.registryCollapseAll,
        expandAllGroups: copy.registryExpandAll} : copy.tableLabels,
      selectable: true, selectionMode, selected: [...selected],
      columns: registry ? [
        {id: 'name', label: copy.deviceColumn, sortable: true, minWidth: 150, grow: 2},
        {id: 'area', label: copy.area, sortable: true, groupable: true, minWidth: 120, empty: 'blank'},
        {id: 'floor', label: copy.registryFloor, sortable: true, groupable: true, minWidth: 120, empty: 'blank', defaultHidden: true},
        {id: 'integration', label: copy.integrationColumn, sortable: true, groupable: true, minWidth: 120, empty: 'blank'},
        {id: 'parent', label: copy.registryParentDevice, sortable: true, groupable: true,
          minWidth: 120, empty: 'blank', defaultHidden: true, projected: true},
        {id: 'manufacturer', label: copy.registryManufacturer, sortable: true, groupable: true, minWidth: 120},
        {id: 'model', label: copy.registryModel, sortable: true, minWidth: 120},
        {id: 'firmware', label: copy.registryFirmware, sortable: true, minWidth: 120, empty: 'blank', defaultHidden: true},
        {id: 'battery', label: copy.registryBattery, sortable: true, numeric: true, showNarrow: true, projected: true, width: 101, narrowWidth: 101},
        {id: 'created', label: copy.registryCreated, sortable: true, minWidth: 128, empty: 'blank', defaultHidden: true, projected: true},
        {id: 'modified', label: copy.registryModified, sortable: true, minWidth: 128, empty: 'blank', defaultHidden: true, projected: true},
        {id: 'status', label: copy.registryState, sortable: true, width: 80, defaultHidden: true, projected: true},
      ] : [{id: 'name', label: copy.name, sortable: true},
        {id: 'area', label: copy.area, sortable: true, groupable: true},
        {id: 'temperature', label: copy.temperature, numeric: true, showNarrow: true, width: 112,
          ...(selectionMode ? {} : {narrowWidth: 96})}],
      rows: matches.map(({device, groupCells, groupKeys}) => {
        const registration = device.registration;
        const primaryDomain = device.integrationIds?.[0];
        let iconPath: string | null = temperaturePath;
        if (registry && device.integrations) iconPath = orderedDeviceIntegrations(device)[0]?.iconPath ?? null;
        else if (registry && device.integrationIds) iconPath = catalog?.integrations.find(entry => entry.id === primaryDomain)?.iconPath ?? null;
        return {
          id: device.id, iconPath, groupKeys, openable: true, actions: registry ? [] : [{id: 'edit', label: copy.edit}],
          cells: registry ? {
            name: device.name, ...groupCells, model: registration?.model || copy.registryUnknown, firmware: registration?.version || null,
            battery: batteryValue(device.battery),
            created: validTimestamp(registration?.createdAt) ? registration.createdAt : null,
            modified: validTimestamp(registration?.modifiedAt) ? registration.modifiedAt : null,
            status: registration?.enabled === false ? copy.registryDisabledFilter : null,
          } : {name: device.name, area: groupCells.area, temperature: formatStateDisplay(stateDisplayState({
            locale, state: device.temperature === null ? {kind: 'unavailable'} : {kind: 'number', value: device.temperature, unit: '°C'},
          }))},
        };
      }),
    });
  }

  function reset() {
    query = ''; selectedAreas = []; sort = defaultSort; groupBy = null; collapsed = []; page = 0;
    registryFilters?.clear();
    selectionMode = false; selected.clear();
    refresh(current.devices, current.copy, current.locale, current.dark, current.direction);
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
      case 'filter':
        if (registryFilters) registryFilters.set(intent.groupId, intent.selected);
        else selectedAreas = intent.selected;
        page = 0;
        break;
      case 'clear-filters': registryFilters?.clear(); selectedAreas = []; page = 0; break;
      case 'action':
        if (intent.actionId === 'reset') reset();
        return;
      case 'retry': return;
    }
    refresh(current.devices, current.copy, current.locale, current.dark, current.direction);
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
      case 'groups-toggle': collapsed = intent.expanded ? [] : registry ? groupsBeforeSearch : intent.groups; page = 0; break;
      case 'page': page = intent.page; break;
      case 'selection':
        for (const id of intent.rows) {
          if (intent.checked) selected.add(id);
          else selected.delete(id);
        }
        break;
      case 'selection-mode': selectionMode = intent.enabled; break;
    }
    refresh(current.devices, current.copy, current.locale, current.dark, current.direction);
  });

  return {element, headerActions, refresh, deactivate() {
    headerActions.hidden = true;
    labelRows?.close();
    for (const menu of [searchMenu, headerMenu]) {
      if (menu.state?.open) menu.state = menuState({...menu.state, open: false});
    }
  }, dispose() {labelRows?.dispose();}};
}
