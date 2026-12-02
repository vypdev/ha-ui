export interface RegistryDestination {
  readonly label: string;
  readonly href: string;
}

export interface RegistryDetail {
  readonly brand: string;
  readonly integration: RegistryDestination & {readonly iconPath?: string};
  readonly visitHref: string;
  readonly menu: readonly RegistryDestination[];
  readonly related: readonly RegistryDestination[];
  readonly disabledControls: readonly RegistryDestination[];
  readonly disabledSensors: readonly RegistryDestination[];
  readonly update: {readonly href: string; readonly available: boolean};
  readonly activityHref: string;
}

export interface DeviceRegistration {
  readonly kind: 'device' | 'service';
  readonly originalName: string;
  readonly model: string;
  readonly manufacturer: string;
  readonly version: string;
  readonly enabled: boolean;
  readonly labels: readonly string[];
  readonly detail?: RegistryDetail;
}

export interface Device {
  readonly id: string;
  readonly entityId: string;
  readonly name: string;
  readonly area: string | null;
  readonly notes?: string;
  readonly temperature: number | null;
  readonly registration?: DeviceRegistration;
}

export const initialDevices: readonly Device[] = [
  {id: 'hall-sensor', entityId: 'sensor.hall_temperature', name: 'Hall temperature sensor', area: 'hall', notes: '', temperature: 21.5},
  {id: 'patio-sensor', entityId: 'sensor.patio_temperature', name: 'Patio temperature sensor', area: 'patio', notes: '', temperature: null},
  {id: 'workshop-sensor', entityId: 'sensor.workshop_temperature', name: 'Workshop temperature sensor', area: 'workshop', temperature: 19.2,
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
        disabledControls: [{label: 'Reporting controls', href: 'https://www.home-assistant.io/integrations/sensor/'}],
        disabledSensors: [{label: 'Diagnostic temperature', href: 'https://www.home-assistant.io/integrations/sensor/'}],
        update: {href: 'https://www.home-assistant.io/integrations/update/', available: false},
        activityHref: 'https://www.home-assistant.io/integrations/logbook/',
      }}},
];

export const areas = ['hall', 'patio', 'workshop'] as const;
export const deviceLabels = ['priority', 'guest'] as const;
export const temperaturePath = 'M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 20A3 3 0 0 1 11 14V5A1 1 0 0 1 13 5V14A3 3 0 0 1 12 20Z';

const english = {
  devices: 'Integration devices', navigation: 'Integration settings', openNavigation: 'Open navigation',
  closeNavigation: 'Close navigation', back: 'Back to devices', search: 'Search devices',
  name: 'Display name', area: 'Area', temperature: 'Temperature', unassigned: 'Unassigned',
  hall: 'Hall', patio: 'Patio', workshop: 'Workshop', unavailable: 'Unavailable',
  reset: 'Reset view', noResults: 'No devices match your search and filters.',
  edit: 'Edit device',
  identity: 'Identification', maintenance: 'Maintenance', notes: 'Maintenance notes',
  review: 'Current reading',
  registryName: 'Name', deviceInfo: 'Device info', serviceInfo: 'Service info', by: 'by', version: 'Version',
  registryControls: 'Controls', registrySensors: 'Sensors', registryConfiguration: 'Configuration',
  registryVisit: 'Visit', registryMenu: 'Menu', registryRelated: 'Related', registryAddTo: 'Add to…',
  registryActivity: 'Activity', registryMoreActivity: 'Show more activity', registryEmptyActivity: 'No activity found.',
  registryShowLess: 'Show less', registryOneDisabled: '+1 disabled entity', registryDisabled: 'disabled entities',
  registryUpdate: 'Update', registryUpToDate: 'Up-to-date', registryUpdateAvailable: 'Update available',
  registryRelatedDevice: 'No automations, scripts or scenes have been added using this device yet. You can add one by pressing the + button above.',
  registryRelatedService: 'No automations, scripts or scenes have been added using this service yet. You can add one by pressing the + button above.',
  registryRelatedDisabled: 'Enable this entry before adding it to an automation, script or scene.',
  addLabel: 'Add label', searchLabels: 'Search labels', noLabels: 'No labels', removeLabel: 'Remove',
  priority: 'Priority', guest: 'Guest', enableDevice: 'Enable device', enableService: 'Enable service',
  enableDescription: 'Disabled devices and services will not be shown and entities belonging to them will be disabled, too.',
  disabledDevice: 'Disabled device', disabledService: 'Disabled service', update: 'Update',
  cancel: 'Cancel', close: 'Close', save: 'Save changes', saving: 'Saving changes…', retry: 'Retry save',
  requiredName: 'Enter a display name.', longName: 'Use 80 characters or fewer.',
  failure: 'The changes could not be saved. Check your connection and try again.',
  saved: 'Device changes saved.',
};

export type Copy = typeof english;

const spanish: Copy = {
  devices: 'Dispositivos de la integración', navigation: 'Ajustes de la integración', openNavigation: 'Abrir navegación',
  closeNavigation: 'Cerrar navegación', back: 'Volver a los dispositivos', search: 'Buscar dispositivos',
  name: 'Nombre visible', area: 'Área', temperature: 'Temperatura', unassigned: 'Sin asignar',
  hall: 'Entrada', patio: 'Patio', workshop: 'Taller', unavailable: 'No disponible',
  reset: 'Restablecer vista', noResults: 'Ningún dispositivo coincide con la búsqueda y los filtros.',
  edit: 'Editar dispositivo',
  identity: 'Identificación', maintenance: 'Mantenimiento', notes: 'Notas de mantenimiento',
  review: 'Lectura actual',
  registryName: 'Nombre', deviceInfo: 'Información del dispositivo', serviceInfo: 'Información del servicio', by: 'por', version: 'Versión',
  registryControls: 'Controles', registrySensors: 'Sensores', registryConfiguration: 'Configuración',
  registryVisit: 'Visitar', registryMenu: 'Menú', registryRelated: 'Relacionado', registryAddTo: 'Añadir a…',
  registryActivity: 'Actividad', registryMoreActivity: 'Ver más actividad', registryEmptyActivity: 'No se encontró actividad.',
  registryShowLess: 'Mostrar menos', registryOneDisabled: '+1 entidad desactivada', registryDisabled: 'entidades desactivadas',
  registryUpdate: 'Actualización', registryUpToDate: 'Al día', registryUpdateAvailable: 'Actualización disponible',
  registryRelatedDevice: 'Todavía no se han añadido automatizaciones, scripts ni escenas para este dispositivo. Puedes añadir una con el botón +.',
  registryRelatedService: 'Todavía no se han añadido automatizaciones, scripts ni escenas para este servicio. Puedes añadir una con el botón +.',
  registryRelatedDisabled: 'Activa esta entrada antes de añadirla a una automatización, un script o una escena.',
  addLabel: 'Añadir etiqueta', searchLabels: 'Buscar etiquetas', noLabels: 'No hay etiquetas', removeLabel: 'Quitar',
  priority: 'Prioridad', guest: 'Invitados', enableDevice: 'Activar dispositivo', enableService: 'Activar servicio',
  enableDescription: 'Los dispositivos y servicios desactivados no se mostrarán y las entidades asociadas también se desactivarán.',
  disabledDevice: 'Dispositivo desactivado', disabledService: 'Servicio desactivado', update: 'Actualizar',
  cancel: 'Cancelar', close: 'Cerrar', save: 'Guardar cambios', saving: 'Guardando cambios…', retry: 'Reintentar guardado',
  requiredName: 'Introduce un nombre visible.', longName: 'Utiliza 80 caracteres como máximo.',
  failure: 'No se pudieron guardar los cambios. Comprueba la conexión e inténtalo de nuevo.',
  saved: 'Se han guardado los cambios del dispositivo.',
};

export function copyFor(locale: string): Copy {
  return new Intl.Locale(locale).language === 'es' ? spanish : english;
}

export function areaName(copy: Copy, area: string | null): string {
  const known = areas.find(candidate => candidate === area);
  return known ? copy[known] : area ?? copy.unassigned;
}

export type Route = {kind: 'list'} | {kind: 'detail' | 'edit'; id: string};

export function routeHref(route: Route): string {
  return route.kind === 'list' ? '#/devices' : `#/devices/${encodeURIComponent(route.id)}${route.kind === 'edit' ? '/edit' : ''}`;
}

export function parseRoute(hash: string): Route {
  const match = /^#\/devices\/([^/]+)(\/edit)?$/u.exec(hash);
  if (match) {
    try {return {kind: match[2] ? 'edit' : 'detail', id: decodeURIComponent(match[1])};}
    catch {return {kind: 'list'};}
  }
  return {kind: 'list'};
}
