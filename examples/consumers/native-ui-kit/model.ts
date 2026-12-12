import type {StateDisplayValue} from '@vypdev/ha-ui/dashboard-contracts';
import type {DataTableLabels} from '@vypdev/ha-ui/data-table-contracts';
import type {MenuItem} from '@vypdev/ha-ui/menu-contracts';
import type {PickerLabels} from '@vypdev/ha-ui/picker-contracts';
import type {SearchFiltersLabels} from '@vypdev/ha-ui/search-filters-contracts';
import {arabic} from './arabic.js';

export interface RegistryDestination {
  readonly label: string;
  readonly href: string;
}

export interface RegistryArtwork {
  readonly light: string;
  readonly dark?: string;
}

export interface RegistryIntegration extends RegistryDestination {
  readonly id: string;
  readonly domain: string;
  readonly iconPath?: string;
  readonly icon?: RegistryArtwork;
  readonly logo?: RegistryArtwork;
}

export type RegistryAction = Pick<MenuItem, 'id' | 'label'> &
  Partial<Pick<MenuItem, 'href' | 'iconPath' | 'disabled' | 'danger' | 'separatorBefore' | 'navigationChevron'>>;
export type RegistryToolbarItem = RegistryAction;

export interface RegistryEntity {
  /** The application's registry identifier, including Home Assistant entity IDs such as sensor.temperature. */
  readonly id: string;
  readonly label: string;
  readonly iconPath?: string;
  readonly main?: boolean;
  readonly href?: string;
  readonly state?: StateDisplayValue;
  readonly checked?: boolean;
  readonly disabled?: boolean;
}

export const registryAdditionalEntityCategories = ['notify', 'event', 'assist', 'config', 'diagnostic'] as const;
type RegistryAdditionalEntityCategory = typeof registryAdditionalEntityCategories[number];

export interface RegistryEntityGroup {
  readonly entities?: readonly RegistryEntity[];
  readonly disabledEntities?: readonly RegistryDestination[];
}

export type RegistryRelation = 'automation' | 'script' | 'scene';

export interface RegistryActivityStep {
  readonly kind: 'user' | 'origin' | 'run' | 'effect';
  readonly label: string;
  readonly description?: string;
  readonly iconPath?: string;
  readonly entityId?: string;
  readonly href?: string;
  readonly traceHref?: string;
  readonly value?: string;
  /** Unix time in milliseconds. */
  readonly when?: number;
  readonly status?: RegistryActivityEntry['status'];
}

export interface RegistryActivityEntry {
  /** Unix time in milliseconds. */
  readonly when: number;
  readonly subject: string;
  readonly value: string;
  readonly previousValue?: string;
  readonly entity?: Pick<RegistryEntity, 'id' | 'iconPath' | 'href'> & {readonly area?: string};
  readonly context?: string;
  readonly actor?: string;
  readonly status?: 'active' | 'inactive' | 'unavailable';
  readonly category?: 'automation' | 'integration';
  /** The application's resolved cause path, ordered from origin to effect. */
  readonly causeChain?: readonly RegistryActivityStep[];
}

export interface RegistryDetail {
  readonly brand?: string;
  readonly integration?: RegistryDestination & {readonly iconPath?: string};
  readonly visitHref?: string;
  /** Visit leads when supplied. Within the device actions, warnings follow ordinary actions. */
  readonly actions?: readonly RegistryAction[];
  readonly menu: readonly RegistryDestination[];
  readonly related: readonly RegistryDestination[];
  readonly relatedItems?: Readonly<Partial<Record<RegistryRelation, readonly RegistryDestination[]>>>;
  /** Other registry entries sharing the same hardware, as resolved by the application. */
  readonly linkedDeviceIds?: readonly string[];
  readonly controls?: readonly RegistryEntity[];
  readonly sensors?: readonly RegistryEntity[];
  readonly entityGroups?: Readonly<Partial<Record<RegistryAdditionalEntityCategory, RegistryEntityGroup>>>;
  readonly disabledControls: readonly RegistryDestination[];
  readonly disabledSensors: readonly RegistryDestination[];
  readonly update?: {readonly href: string; readonly available: boolean; readonly iconPath?: string};
  readonly activityHref?: string;
  readonly activity?: readonly RegistryActivityEntry[];
}

export function registryEntityLocation(detail: RegistryDetail, id: string) {
  for (const category of ['controls', 'sensors', ...registryAdditionalEntityCategories] as const) {
    const entities = category === 'controls' || category === 'sensors'
      ? detail[category] : detail.entityGroups?.[category]?.entities;
    const entity = entities?.find(item => item.id === id);
    if (entities && entity) return {category, entities, entity};
  }
  return undefined;
}

export interface DeviceRegistration {
  readonly kind: 'device' | 'service';
  readonly originalName: string;
  readonly model: string;
  readonly manufacturer: string;
  readonly version: string;
  readonly enabled: boolean;
  /** Registry timestamps in Unix milliseconds. */
  readonly createdAt?: number;
  readonly modifiedAt?: number;
  readonly labels: readonly string[];
  readonly detail?: RegistryDetail;
}

export interface LabelDraft {
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly description: string;
}

export interface RegistryLabel extends LabelDraft {
  readonly id: string;
}

export interface Device {
  readonly id: string;
  readonly entityId: string;
  readonly name: string;
  readonly area: string | null;
  readonly parentDeviceId?: string;
  readonly viaDeviceId?: string;
  /** Number of registry entities associated with this device, when supplied. */
  readonly entityCount?: number;
  readonly notes?: string;
  readonly temperature: number | null;
  readonly integration?: string;
  readonly integrationIds?: readonly string[];
  readonly integrations?: readonly RegistryIntegration[];
  readonly primaryIntegrationId?: string;
  readonly relatedAreas?: readonly string[];
  readonly integrationIcon?: RegistryArtwork;
  readonly integrationLogo?: RegistryArtwork;
  readonly toolbarActions?: readonly RegistryToolbarItem[];
  /** A numeric percentage or a binary low-battery reading. */
  readonly battery?: number | boolean;
  readonly batteryCharging?: boolean;
  readonly registration?: DeviceRegistration;
}

export interface RegistryFilterCatalog {
  readonly floors: readonly {readonly id: string; readonly label: string; readonly iconPath?: string}[];
  readonly areas: readonly RegistryArea[];
  readonly integrations: readonly {readonly id: string; readonly label: string; readonly iconPath?: string}[];
}

export interface RegistryArea {
  readonly id: string;
  readonly label: string;
  readonly floorId?: string;
  readonly iconPath?: string;
  readonly href?: string;
}

export interface DeviceBrand {
  readonly id: string;
  readonly label: string;
  readonly keywords?: readonly string[];
  readonly iconPath?: string;
}

export const initialDeviceBrands: readonly DeviceBrand[] = [
  {id: 'demo', label: 'Demo'},
  {id: 'matter', label: 'Matter'},
  {id: 'mqtt', label: 'MQTT'},
  {id: 'zha', label: 'Zigbee Home Automation', keywords: ['Zigbee']},
];

export const temperaturePath = 'M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 20A3 3 0 0 1 11 14V5A1 1 0 0 1 13 5V14A3 3 0 0 1 12 20Z';

// Device toolbar glyphs use Material Design Icons from Pictogrammers. See packages/core/NOTICE.
export const initialDevices: readonly Device[] = [
  {id: 'hall-sensor', entityId: 'sensor.hall_temperature', name: 'Hall temperature sensor', area: 'hall', notes: '', temperature: 21.5},
  {id: 'patio-sensor', entityId: 'sensor.patio_temperature', name: 'Patio temperature sensor', area: 'patio', notes: '', temperature: null},
  {id: 'workshop-sensor', entityId: 'sensor.workshop_temperature', name: 'Workshop temperature sensor', area: 'workshop', temperature: 19.2, battery: 92,
    toolbarActions: [{id: 'entities', label: 'Entities', href: '#/entities', navigationChevron: true,
      iconPath: 'M11 13.5V21.5H3V13.5H11M9 15.5H5V19.5H9V15.5M12 2L17.5 11H6.5L12 2M12 5.86L10.08 9H13.92L12 5.86M17.5 13A4.5 4.5 0 1 1 17.5 22A4.5 4.5 0 0 1 17.5 13M17.5 15A2.5 2.5 0 1 0 17.5 20A2.5 2.5 0 0 0 17.5 15Z'}],
    registration: {kind: 'device', originalName: 'Workshop temperature sensor', model: 'Temperature sensor',
      manufacturer: 'Example integration', version: '1.0.0', enabled: true, labels: [],
      detail: {
        brand: 'Example integration',
        integration: {label: 'Example integration', href: 'https://www.home-assistant.io/integrations/sensor/'},
        visitHref: 'https://www.home-assistant.io/docs/configuration/',
        menu: [{label: 'Integration documentation', href: 'https://www.home-assistant.io/docs/'}],
        related: [
          {label: 'Automation', href: 'https://www.home-assistant.io/docs/automation/'},
          {label: 'Script', href: 'https://www.home-assistant.io/docs/scripts/'},
        ],
        relatedItems: {automation: [{label: 'Workshop temperature alert', href: 'https://www.home-assistant.io/docs/automation/'}]},
        controls: [{id: 'reporting', label: 'Temperature reporting', iconPath: 'M12 2A10 10 0 1 0 12 22A10 10 0 0 0 12 2ZM11 5H13V12H11Z', main: true, checked: true},
          {id: 'reporting-interval', label: 'Reporting interval', iconPath: 'M12 2A10 10 0 1 0 12 22A10 10 0 0 0 12 2ZM13 7V11.6L16 14L14.7 15.5L11 12.5V7Z',
            state: {kind: 'number', value: 5, unit: 'min', precision: null}}],
        sensors: [{id: 'sensor.workshop_temperature', label: 'Temperature', iconPath: temperaturePath,
          state: {kind: 'number', value: 19.2, unit: '°C', precision: null}}],
        disabledControls: [{label: 'Reporting controls', href: 'https://www.home-assistant.io/integrations/sensor/'}],
        disabledSensors: [{label: 'Diagnostic temperature', href: 'https://www.home-assistant.io/integrations/sensor/'}],
        update: {href: 'https://www.home-assistant.io/integrations/update/', available: false},
        activityHref: 'https://www.home-assistant.io/integrations/logbook/',
        activity: [
          {when: Date.UTC(2026, 9, 28, 12, 0), subject: 'Temperature', value: '19.2 °C', previousValue: '18.4 °C',
            entity: {id: 'sensor.workshop_temperature', area: 'Workshop'}, context: 'Workshop'},
          {when: Date.UTC(2026, 9, 28, 11, 50), subject: 'Temperature reporting', value: 'On', status: 'active', actor: 'Workshop operator',
            causeChain: [
              {kind: 'user', label: 'Workshop operator'},
              {kind: 'run', label: 'Workshop temperature alert', iconPath: 'M12,2A2,2 0 0,1 14,4C14,4.74 13.6,5.39 13,5.73V7H14A7,7 0 0,1 21,14H22A1,1 0 0,1 23,15V18A1,1 0 0,1 22,19H21V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V19H2A1,1 0 0,1 1,18V15A1,1 0 0,1 2,14H3A7,7 0 0,1 10,7H11V5.73C10.4,5.39 10,4.74 10,4A2,2 0 0,1 12,2M7.5,13A2.5,2.5 0 0,0 5,15.5A2.5,2.5 0 0,0 7.5,18A2.5,2.5 0 0,0 10,15.5A2.5,2.5 0 0,0 7.5,13M16.5,13A2.5,2.5 0 0,0 14,15.5A2.5,2.5 0 0,0 16.5,18A2.5,2.5 0 0,0 19,15.5A2.5,2.5 0 0,0 16.5,13Z',
                traceHref: 'https://www.home-assistant.io/docs/automation/troubleshooting/#traces'},
              {kind: 'effect', label: 'Temperature reporting', description: 'Workshop', entityId: 'reporting',
                value: 'On', when: Date.UTC(2026, 9, 28, 11, 50), status: 'active'},
            ]},
          {when: Date.UTC(2026, 9, 27, 16, 0), subject: 'Workshop temperature alert', value: '18.4 °C', category: 'automation'},
        ],
      }}},
];

export const areas = ['hall', 'patio', 'workshop'] as const;
// The priority glyph uses Material Design Icons from Pictogrammers. See packages/core/NOTICE.
export const registryAreaPath = 'M20 2H4C2.9 2 2 2.9 2 4V20C2 21.11 2.9 22 4 22H20C21.11 22 22 21.11 22 20V4C22 2.9 21.11 2 20 2M4 6L6 4H10.9L4 10.9V6M4 13.7L13.7 4H18.6L4 18.6V13.7M20 18L18 20H13.1L20 13.1V18M20 10.3L10.3 20H5.4L20 5.4V10.3Z';
export const deviceLabels = [
  {value: 'priority', color: '#005a64', iconPath: 'M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z'},
  {value: 'guest', color: '#ffc107'},
] as const;

// Material Design Icons from Pictogrammers. See packages/core/NOTICE.
export const registryLabelIcons = [
  {id: 'mdi:star', iconPath: deviceLabels[0].iconPath},
  {id: 'mdi:thermometer', iconPath: temperaturePath},
  {id: 'mdi:home', iconPath: 'M10 20V14H14V20H19V12H22L12 3 2 12H5V20Z'},
] as const;

export function createLabelRegistry(initial?: readonly RegistryLabel[]) {
  const updated = new Map(initial?.map(label => [label.id, label]));
  const cached = new Map<Copy, readonly RegistryLabel[]>();
  let nextId = 1;

  function get(copy: Copy): readonly RegistryLabel[] {
    const previous = cached.get(copy);
    if (previous) return previous;
    const defaults = (initial === undefined ? deviceLabels : []).filter(label => !updated.has(label.value)).map(label => ({
      id: label.value, name: copy[label.value], color: label.color,
      icon: label.value === 'priority' ? 'mdi:star' : null, description: '',
    }));
    const entries = [...defaults, ...updated.values()];
    cached.set(copy, entries);
    return entries;
  }

  function save(current: RegistryLabel | undefined, draft: LabelDraft, copy: Copy): string | null {
    const entries = get(copy);
    if ((!current && entries.length === 256) || entries.some(label =>
      label.id !== current?.id && label.name.toLowerCase() === draft.name.toLowerCase())) return null;
    let id = current?.id;
    if (id === undefined) {
      do {id = `label-${nextId++}`;} while (updated.has(id));
    }
    updated.set(id, {...draft, id});
    cached.clear();
    return id;
  }

  return {get, save};
}

export const registrySections = ['integrations', 'devices', 'entities', 'helpers'] as const;
export type RegistrySection = typeof registrySections[number];

// Material Design Icons 7.4.47, Pictogrammers, Apache 2.0. See packages/core/NOTICE.
export const registrySectionIcons: Readonly<Record<RegistrySection, string>> = {
  integrations: 'M20.5,11H19V7C19,5.89 18.1,5 17,5H13V3.5A2.5,2.5 0 0,0 10.5,1A2.5,2.5 0 0,0 8,3.5V5H4A2,2 0 0,0 2,7V10.8H3.5C5,10.8 6.2,12 6.2,13.5C6.2,15 5,16.2 3.5,16.2H2V20A2,2 0 0,0 4,22H7.8V20.5C7.8,19 9,17.8 10.5,17.8C12,17.8 13.2,19 13.2,20.5V22H17A2,2 0 0,0 19,20V16H20.5A2.5,2.5 0 0,0 23,13.5A2.5,2.5 0 0,0 20.5,11Z',
  devices: 'M3 6H21V4H3C1.9 4 1 4.9 1 6V18C1 19.1 1.9 20 3 20H7V18H3V6M13 12H9V13.78C8.39 14.33 8 15.11 8 16C8 16.89 8.39 17.67 9 18.22V20H13V18.22C13.61 17.67 14 16.88 14 16S13.61 14.33 13 13.78V12M11 17.5C10.17 17.5 9.5 16.83 9.5 16S10.17 14.5 11 14.5 12.5 15.17 12.5 16 11.83 17.5 11 17.5M22 8H16C15.5 8 15 8.5 15 9V19C15 19.5 15.5 20 16 20H22C22.5 20 23 19.5 23 19V9C23 8.5 22.5 8 22 8M21 18H17V10H21V18Z',
  entities: 'M11,13.5V21.5H3V13.5H11M12,2L17.5,11H6.5L12,2M17.5,13C20,13 22,15 22,17.5C22,20 20,22 17.5,22C15,22 13,20 13,17.5C13,15 15,13 17.5,13Z',
  helpers: 'M21.71 20.29L20.29 21.71A1 1 0 0 1 18.88 21.71L7 9.85A3.81 3.81 0 0 1 6 10A4 4 0 0 1 2.22 4.7L4.76 7.24L5.29 6.71L6.71 5.29L7.24 4.76L4.7 2.22A4 4 0 0 1 10 6A3.81 3.81 0 0 1 9.85 7L21.71 18.88A1 1 0 0 1 21.71 20.29M2.29 18.88A1 1 0 0 0 2.29 20.29L3.71 21.71A1 1 0 0 0 5.12 21.71L10.59 16.25L7.76 13.42M20 2L16 4V6L13.83 8.17L15.83 10.17L18 8H20L22 4Z',
};

const english = {
  devices: 'Integration devices', navigation: 'Integration settings', openNavigation: 'Open navigation',
  collapseSidebar: 'Collapse sidebar', expandSidebar: 'Expand sidebar', resources: 'Resources', documentation: 'Documentation',
  registrySections: 'Devices and services', sectionDevices: 'Devices', integrations: 'Integrations', entities: 'Entities', helpers: 'Helpers',
  integrationColumn: 'Integration', entityColumn: 'Entity', deviceColumn: 'Device', exampleIntegration: 'Example integration',
  registryManufacturer: 'Manufacturer', registryModel: 'Model', registryBattery: 'Battery', registryUnknown: '<unknown>',
  registryFirmware: 'Firmware', registryCreated: 'Created', registryModified: 'Modified',
  registryFloor: 'Floor', registryParentDevice: 'Parent device', registryGroupingNone: "Don't group",
  registryCollapseAll: 'Collapse all', registryExpandAll: 'Expand all',
  registryNoIntegration: 'No integration', registryPartOf: 'Part of', registryVia: 'Via',
  batteryLow: 'Battery low', batteryNormal: 'Battery normal', batteryCharging: 'Charging',
  emptyHelpers: 'No helpers configured',
  scrollSectionsStart: 'Scroll to first section', scrollSectionsEnd: 'Scroll to last section',
  closeNavigation: 'Close navigation', back: 'Back to devices', search: 'Search devices',
  registrySearchOne: 'Search {count} device', registrySearchMany: 'Search {count} devices',
  registryCloseFilters: 'Close filters',
  registryResultsOne: 'Show {count} result', registryResultsMany: 'Show {count} results', registryAreas: 'Areas',
  registryNoRows: 'No rows matching current filters', registryNoData: 'No data',
  registryState: 'Status', registryDisabledFilter: 'Disabled', registryLabels: 'Labels', registryGroundFloor: 'Ground floor',
  registryBack: 'Back to integrations',
  name: 'Display name', area: 'Area', temperature: 'Temperature', unassigned: 'Unassigned',
  hall: 'Hall', patio: 'Patio', workshop: 'Workshop', unavailable: 'Unavailable',
  reset: 'Reset view', noResults: 'No devices match your search and filters.',
  edit: 'Edit device', addDevice: 'Add device',
  selectBrand: 'Select brand', searchBrand: 'Search for a brand name', clearBrandSearch: 'Clear',
  identity: 'Identification', maintenance: 'Maintenance', notes: 'Maintenance notes',
  review: 'Current reading',
  registryName: 'Name', registryInArea: 'In {area}', deviceInfo: 'Device info', serviceInfo: 'Service info', by: 'by', version: 'Version',
  registryControls: 'Controls', registrySensors: 'Sensors', registryConfiguration: 'Configuration',
  registryNotifyEntities: 'Notifiers', registryEventEntities: 'Events', registryAssistEntities: 'Assist', registryDiagnosticEntities: 'Diagnostic',
  registryAutomations: 'Automations', registryScripts: 'Scripts', registryScenes: 'Scenes', registryNoEntities: 'This device has no entities',
  registryVisit: 'Visit', registryMenu: 'Menu', registryRelated: 'Related', registryAddTo: 'Add to…',
  registryLinkedDevices: 'Linked devices',
  registryLinkedDevicesDescription: 'These devices share hardware with this device and are managed by other integrations.',
  registryChildDevices: 'Child devices', registryConnectedDevices: 'Connected devices',
  registryMoreDevices: '+{count} devices not shown',
  registryEntityCountOne: '{count} entity', registryEntityCountMany: '{count} entities',
  registryActivity: 'Activity', registryMoreActivity: 'Show more activity', registryEmptyActivity: 'No activity found.',
  registryActivityDetails: 'Activity details',
  registryActivityState: 'State', registryActivityEvent: 'Event', registryActivityTime: 'Time', registryActivityCause: 'What happened',
  registryActivityTrace: 'View trace',
  registryActivityNoCause: 'No cause was recorded for this activity.',
  registryShowLess: 'Show less', registryOneDisabled: '+1 disabled entity', registryDisabled: 'disabled entities',
  registryUpdate: 'Update', registryUpToDate: 'Up-to-date', registryUpdateAvailable: 'Update available',
  registryRelatedDevice: 'No automations, scripts or scenes have been added using this device yet.',
  registryRelatedService: 'No automations, scripts or scenes have been added using this service yet.',
  registryRelatedEnabled: 'You can add one by pressing the + button above.',
  registryRelatedDisabled: 'You can re-enable the device then add one by pressing the + button above.',
  addLabel: 'Add label', searchLabels: 'Search labels', noLabels: 'No labels', removeLabel: 'Remove',
  newLabel: 'New label', addNewLabel: 'Add new label…', labelSuggestion: "Add new label '{query}'", editLabel: 'Edit label',
  labelName: 'Name', labelIcon: 'Icon', labelColor: 'Color', labelDescription: 'Description', createLabel: 'Create',
  invalidLabelName: 'Enter a name without control characters.', duplicateLabel: 'A label with this name already exists.',
  priority: 'Priority', guest: 'Guest', enableDevice: 'Enable device', enableService: 'Enable service',
  enableDescription: 'Disabled devices and services will not be shown and entities belonging to them will be disabled, too.',
  disabledDevice: 'Disabled device', disabledService: 'Disabled service', update: 'Update',
  cancel: 'Cancel', close: 'Close', save: 'Save changes', saving: 'Saving changes…', retry: 'Retry save',
  requiredName: 'Enter a display name.', longName: 'Use 80 characters or fewer.',
  failure: 'The changes could not be saved. Check your connection and try again.',
  saved: 'Device changes saved.',
};

export type Copy = typeof english & {
  pickerLabels?: Partial<PickerLabels>;
  filterToolbarLabels?: Partial<SearchFiltersLabels>;
  tableLabels?: Partial<DataTableLabels>;
};

const spanish: Copy = {
  devices: 'Dispositivos de la integración', navigation: 'Ajustes de la integración', openNavigation: 'Abrir navegación',
  collapseSidebar: 'Contraer barra lateral', expandSidebar: 'Expandir barra lateral', resources: 'Recursos', documentation: 'Documentación',
  registrySections: 'Dispositivos y servicios', sectionDevices: 'Dispositivos', integrations: 'Integraciones', entities: 'Entidades', helpers: 'Ayudantes',
  integrationColumn: 'Integración', entityColumn: 'Entidad', deviceColumn: 'Dispositivo', exampleIntegration: 'Integración de ejemplo',
  registryManufacturer: 'Fabricante', registryModel: 'Modelo', registryBattery: 'Batería', registryUnknown: '<desconocido>',
  registryFirmware: 'Firmware', registryCreated: 'Creado', registryModified: 'Modificado',
  registryFloor: 'Planta', registryParentDevice: 'Dispositivo padre', registryGroupingNone: 'No agrupar',
  registryCollapseAll: 'Contraer todo', registryExpandAll: 'Expandir todo',
  registryNoIntegration: 'Sin integración', registryPartOf: 'Parte de', registryVia: 'A través de',
  batteryLow: 'Batería baja', batteryNormal: 'Batería normal', batteryCharging: 'Cargando',
  emptyHelpers: 'No hay ayudantes configurados',
  scrollSectionsStart: 'Desplazar a la primera sección', scrollSectionsEnd: 'Desplazar a la última sección',
  closeNavigation: 'Cerrar navegación', back: 'Volver a los dispositivos', search: 'Buscar dispositivos',
  registrySearchOne: 'Buscar {count} dispositivo', registrySearchMany: 'Buscar {count} dispositivos',
  registryCloseFilters: 'Cerrar filtros',
  registryResultsOne: 'Mostrar {count} resultado', registryResultsMany: 'Mostrar {count} resultados', registryAreas: 'Áreas',
  registryNoRows: 'No hay filas que coincidan con los filtros actuales.', registryNoData: 'Sin datos',
  registryState: 'Estado', registryDisabledFilter: 'Deshabilitado', registryLabels: 'Etiquetas', registryGroundFloor: 'Planta baja',
  registryBack: 'Volver a integraciones',
  name: 'Nombre visible', area: 'Área', temperature: 'Temperatura', unassigned: 'Sin asignar',
  hall: 'Entrada', patio: 'Patio', workshop: 'Taller', unavailable: 'No disponible',
  reset: 'Restablecer vista', noResults: 'Ningún dispositivo coincide con la búsqueda y los filtros.',
  edit: 'Editar dispositivo', addDevice: 'Añadir dispositivo',
  selectBrand: 'Seleccionar marca', searchBrand: 'Buscar un nombre de marca', clearBrandSearch: 'Limpiar',
  identity: 'Identificación', maintenance: 'Mantenimiento', notes: 'Notas de mantenimiento',
  review: 'Lectura actual',
  registryName: 'Nombre', registryInArea: 'En {area}', deviceInfo: 'Información del dispositivo', serviceInfo: 'Información del servicio', by: 'por', version: 'Versión',
  registryControls: 'Controles', registrySensors: 'Sensores', registryConfiguration: 'Configuración',
  registryNotifyEntities: 'Notificadores', registryEventEntities: 'Eventos', registryAssistEntities: 'Assist', registryDiagnosticEntities: 'Diagnóstico',
  registryAutomations: 'Automatizaciones', registryScripts: 'Scripts', registryScenes: 'Escenas', registryNoEntities: 'Este dispositivo no tiene entidades',
  registryVisit: 'Visitar', registryMenu: 'Menú', registryRelated: 'Relacionado', registryAddTo: 'Añadir a...',
  registryLinkedDevices: 'Dispositivos vinculados',
  registryLinkedDevicesDescription: 'Estos dispositivos comparten hardware con este dispositivo y son gestionados por otras integraciones.',
  registryChildDevices: 'Dispositivos secundarios', registryConnectedDevices: 'Dispositivos conectados',
  registryMoreDevices: '+{count} dispositivos no mostrados',
  registryEntityCountOne: '{count} entidad', registryEntityCountMany: '{count} entidades',
  registryActivity: 'Actividad', registryMoreActivity: 'Ver más actividad', registryEmptyActivity: 'No se encontró actividad.',
  registryActivityDetails: 'Detalles de la actividad',
  registryActivityState: 'Estado', registryActivityEvent: 'Evento', registryActivityTime: 'Hora', registryActivityCause: 'Qué ocurrió',
  registryActivityTrace: 'Ver traza',
  registryActivityNoCause: 'No se registró ninguna causa para esta actividad.',
  registryShowLess: 'Mostrar menos', registryOneDisabled: '+1 entidad desactivada', registryDisabled: 'entidades desactivadas',
  registryUpdate: 'Actualización', registryUpToDate: 'Al día', registryUpdateAvailable: 'Actualización disponible',
  registryRelatedDevice: 'Aún no se han añadido automatizaciones, scripts o escenas utilizando este dispositivo.',
  registryRelatedService: 'Aún no se han añadido automatizaciones, scripts o escenas utilizando este servicio.',
  registryRelatedEnabled: 'Puedes añadir uno presionando el botón + arriba.',
  registryRelatedDisabled: 'Puedes volver a habilitar el dispositivo y luego añadir uno presionando el botón + de arriba.',
  addLabel: 'Añadir etiqueta', searchLabels: 'Buscar etiquetas', noLabels: 'No hay etiquetas', removeLabel: 'Quitar',
  newLabel: 'Nueva etiqueta', addNewLabel: 'Añadir nueva etiqueta…', labelSuggestion: 'Añadir etiqueta «{query}»', editLabel: 'Editar etiqueta',
  labelName: 'Nombre', labelIcon: 'Icono', labelColor: 'Color', labelDescription: 'Descripción', createLabel: 'Crear',
  invalidLabelName: 'Introduce un nombre sin caracteres de control.', duplicateLabel: 'Ya existe una etiqueta con este nombre.',
  priority: 'Prioridad', guest: 'Invitados', enableDevice: 'Habilitar dispositivo', enableService: 'Habilitar servicio',
  enableDescription: 'Los dispositivos y servicios deshabilitados no se mostrarán y las entidades que pertenecen a ellos también se deshabilitarán.',
  disabledDevice: 'Dispositivo desactivado', disabledService: 'Servicio desactivado', update: 'Actualizar',
  cancel: 'Cancelar', close: 'Cerrar', save: 'Guardar cambios', saving: 'Guardando cambios…', retry: 'Reintentar guardado',
  requiredName: 'Introduce un nombre visible.', longName: 'Utiliza 80 caracteres como máximo.',
  failure: 'No se pudieron guardar los cambios. Comprueba la conexión e inténtalo de nuevo.',
  saved: 'Se han guardado los cambios del dispositivo.',
};

export function copyFor(locale: string): Copy {
  switch (new Intl.Locale(locale).language) {
    case 'ar': return arabic;
    case 'es': return spanish;
    default: return english;
  }
}

export function areaName(copy: Copy, area: string | null): string {
  const known = areas.find(candidate => candidate === area);
  return known ? copy[known] : area ?? copy.unassigned;
}

export function registryAreas(copy: Copy, catalog?: RegistryFilterCatalog): readonly RegistryArea[] {
  return catalog?.areas ?? areas.map(id => ({id, label: copy[id], floorId: id === 'workshop' ? undefined : 'ground'}));
}

export function registryFloors(copy: Copy, catalog?: RegistryFilterCatalog): RegistryFilterCatalog['floors'] {
  return catalog?.floors ?? [{id: 'ground', label: copy.registryGroundFloor}];
}

export function effectiveDeviceArea(device: Device, devices: ReadonlyMap<string, Device>): string | null {
  return device.area ?? (device.parentDeviceId ? devices.get(device.parentDeviceId)?.area : null) ?? null;
}

export function orderedDeviceIntegrations(device: Device): readonly RegistryIntegration[] {
  if (!device.integrations) {
    const legacy = device.registration?.detail?.integration;
    return legacy ? [{...legacy, id: 'integration', domain: '', icon: device.integrationIcon, logo: device.integrationLogo}] : [];
  }
  const index = device.integrations.findIndex(entry => entry.id === device.primaryIntegrationId);
  if (index <= 0) return device.integrations;
  return [device.integrations[index], ...device.integrations.slice(0, index), ...device.integrations.slice(index + 1)];
}

export function displayedDeviceIntegrations(device: Device, copy: Copy, catalog?: RegistryFilterCatalog): readonly string[] {
  if (device.integrations) return orderedDeviceIntegrations(device).map(entry => entry.label);
  const label = device.integration ?? device.registration?.detail?.integration?.label;
  if (label !== undefined) return [label];
  if (device.integrationIds) return device.integrationIds.map(id => catalog?.integrations.find(item => item.id === id)?.label ?? id);
  return [copy.exampleIntegration];
}

export function localImage(document: Document, source: string | undefined) {
  if (!source) return null;
  try {
    const url = new URL(source, document.baseURI);
    return url.origin === document.location.origin && (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : null;
  } catch {
    return null;
  }
}

export type Route = {kind: 'list'} | {kind: 'section'; section: Exclude<RegistrySection, 'devices'>} | {kind: 'detail' | 'edit'; id: string};

export function sectionRoute(section: RegistrySection): Route {
  return section === 'devices' ? {kind: 'list'} : {kind: 'section', section};
}

export function routeHref(route: Route): string {
  if (route.kind === 'list') return '#/devices';
  if (route.kind === 'section') return `#/${route.section}`;
  return `#/devices/${encodeURIComponent(route.id)}${route.kind === 'edit' ? '/edit' : ''}`;
}

export function parseRoute(hash: string): Route {
  const section = registrySections.find(candidate => hash === `#/${candidate}`);
  if (section) return sectionRoute(section);
  const match = /^#\/devices\/([^/]+)(\/edit)?$/u.exec(hash);
  if (match) {
    try {return {kind: match[2] ? 'edit' : 'detail', id: decodeURIComponent(match[1])};}
    catch {return {kind: 'list'};}
  }
  return {kind: 'list'};
}
