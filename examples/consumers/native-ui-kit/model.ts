export interface Device {
  readonly id: string;
  readonly entityId: string;
  readonly name: string;
  readonly area: string | null;
  readonly notes: string;
  readonly temperature: number | null;
}

export const initialDevices: readonly Device[] = [
  {id: 'hall-sensor', entityId: 'sensor.hall_temperature', name: 'Hall temperature sensor', area: 'hall', notes: '', temperature: 21.5},
  {id: 'patio-sensor', entityId: 'sensor.patio_temperature', name: 'Patio temperature sensor', area: 'patio', notes: '', temperature: null},
  {id: 'workshop-sensor', entityId: 'sensor.workshop_temperature', name: 'Workshop temperature sensor', area: 'workshop', notes: '', temperature: 19.2},
];

export const areas = ['hall', 'patio', 'workshop'] as const;
export const temperaturePath = 'M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 20A3 3 0 0 1 11 14V5A1 1 0 0 1 13 5V14A3 3 0 0 1 12 20Z';

const english = {
  devices: 'Integration devices', navigation: 'Integration settings', openNavigation: 'Open navigation',
  closeNavigation: 'Close navigation', back: 'Back to devices', search: 'Search devices',
  name: 'Display name', area: 'Area', temperature: 'Temperature', unassigned: 'Unassigned',
  hall: 'Hall', patio: 'Patio', workshop: 'Workshop', unavailable: 'Unavailable',
  reset: 'Reset view', noResults: 'No devices match your search and filters.',
  edit: 'Edit device', actions: 'Device actions',
  identity: 'Identification', identityDescription: 'Choose the name and area people use to find this device.',
  maintenance: 'Maintenance', notes: 'Maintenance notes', notesDescription: 'Record installation details or maintenance instructions for this device.',
  review: 'Current reading',
  editDescription: 'Review how this device is identified and add maintenance notes if needed.',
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
  edit: 'Editar dispositivo', actions: 'Acciones del dispositivo',
  identity: 'Identificación', identityDescription: 'Elige el nombre y el área que se usarán para encontrar este dispositivo.',
  maintenance: 'Mantenimiento', notes: 'Notas de mantenimiento', notesDescription: 'Registra los detalles de instalación o las instrucciones de mantenimiento del dispositivo.',
  review: 'Lectura actual',
  editDescription: 'Revisa cómo se identifica el dispositivo y añade notas de mantenimiento si es necesario.',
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
