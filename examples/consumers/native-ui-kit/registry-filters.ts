import {areaName, effectiveDeviceArea, registryAreaPath, registryAreas, registryLabelIcons, type Copy, type Device, type RegistryFilterCatalog, type RegistryLabel} from './model.js';

// Material Design Icons from Pictogrammers. See packages/core/NOTICE.
const paths = {
  floor: 'M11,10H13V16H11V10M22,12H19V20H5V12H2L12,3L22,12M15,10A2,2 0 0,0 13,8H11A2,2 0 0,0 9,10V16A2,2 0 0,0 11,18H13A2,2 0 0,0 15,16V10Z',
  integration: 'M20.5,11H19V7C19,5.89 18.1,5 17,5H13V3.5A2.5,2.5 0 0,0 10.5,1A2.5,2.5 0 0,0 8,3.5V5H4A2,2 0 0,0 2,7V10.8H3.5C5,10.8 6.2,12 6.2,13.5C6.2,15 5,16.2 3.5,16.2H2V20A2,2 0 0,0 4,22H7.8V20.5C7.8,19 9,17.8 10.5,17.8C12,17.8 13.2,19 13.2,20.5V22H17A2,2 0 0,0 19,20V16H20.5A2.5,2.5 0 0,0 23,13.5A2.5,2.5 0 0,0 20.5,11Z',
  label: 'M17.63,5.84C17.27,5.33 16.67,5 16,5H5A2,2 0 0,0 3,7V17A2,2 0 0,0 5,19H16C16.67,19 17.27,18.66 17.63,18.15L22,12L17.63,5.84Z',
};

interface LocationOption {
  id: string;
  label: string;
  iconPath: string;
  parentId?: string;
}

export function createRegistryFilters(catalog: RegistryFilterCatalog | undefined, getLabels: (copy: Copy) => readonly RegistryLabel[]) {
  const keys = new Map<string, string>();
  const selected = new Map<string, readonly string[]>();

  function optionId(kind: string, value: string) {
    const key = `${kind}:${value}`;
    const existing = keys.get(key);
    if (existing) return existing;
    const id = `${kind}-${keys.size}`;
    keys.set(key, id);
    return id;
  }

  function locationOptions(devices: ReadonlyMap<string, Device>, copy: Copy) {
    const floors: RegistryFilterCatalog['floors'] = catalog?.floors ?? [{id: 'ground', label: copy.registryGroundFloor}];
    const knownAreas = registryAreas(copy, catalog);
    const locations = new Map(knownAreas.map(area => [area.id, area]));
    for (const device of devices.values()) {
      for (const id of deviceAreas(device, devices)) {
        if (!locations.has(id)) locations.set(id, {id, label: areaName(copy, id)});
      }
    }
    const items: LocationOption[] = [];
    const floorNames = new Map(floors.map(floor => [floor.id, floor.label]));
    const areaOption = (area: (typeof knownAreas)[number]): LocationOption => ({
      id: optionId('area', area.id), label: area.label, iconPath: area.iconPath ?? registryAreaPath,
      ...(area.floorId && floorNames.has(area.floorId) ? {parentId: optionId('floor', area.floorId)} : {}),
    });
    for (const floor of floors) {
      items.push({id: optionId('floor', floor.id), label: floor.label, iconPath: floor.iconPath ?? paths.floor});
      for (const area of locations.values()) if (area.floorId === floor.id) items.push(areaOption(area));
    }
    for (const area of locations.values()) if (!area.floorId || !floorNames.has(area.floorId)) items.push(areaOption(area));
    return {locations, items, floorNames};
  }

  function resolve(devices: readonly Device[], copy: Copy, locale: string, direction: 'ltr' | 'rtl') {
    const lookup = new Map(devices.map(device => [device.id, device]));
    const {locations, items, floorNames} = locationOptions(lookup, copy);
    const parents = new Set(devices.map(device => device.parentDeviceId));
    const integrations = new Map(catalog?.integrations.map(item => [optionId('integration', item.id),
      {label: item.label, iconPath: item.iconPath ?? paths.integration}]));
    const labels = new Map(getLabels(copy).map(item => [optionId('label', item.id),
      {label: item.name, iconPath: registryLabelIcons.find(icon => icon.id === item.icon)?.iconPath ?? paths.label}]));
    const memberships = devices.map(device => {
      const location = deviceAreas(device, lookup).flatMap(areaId => {
        const floorId = locations.get(areaId)?.floorId;
        return floorId ? [optionId('area', areaId), optionId('floor', floorId)] : [optionId('area', areaId)];
      });
      const integrationName = device.integration ?? device.registration?.detail?.integration?.label;
      const domains = device.integrations?.map(entry => entry.domain) ?? device.integrationIds;
      const integration = domains?.map(key => {
        const id = optionId('integration', key);
        if (!integrations.has(id)) {
          const entry = device.integrations?.find(item => item.domain === key);
          integrations.set(id, {label: entry?.label ?? key, iconPath: entry?.iconPath ?? paths.integration});
        }
        return id;
      }) ?? [optionId('integration-name', integrationName ?? '')];
      if (!domains) integrations.set(integration[0], {label: integrationName || copy.exampleIntegration, iconPath: paths.integration});
      const label = (device.registration?.labels ?? []).map(key => {
        const id = optionId('label', key);
        if (!labels.has(id)) labels.set(id, {label: key, iconPath: paths.label});
        return id;
      });
      return {device, area: location, integration, label};
    });
    const sorted = new Intl.Collator(locale);
    const options = (values: ReadonlyMap<string, {label: string; iconPath: string}>) => [...values]
      .sort((a, b) => sorted.compare(a[1].label, b[1].label)).map(([id, option]) => ({id, ...option}));
    const groups = [
      {id: 'area', label: copy.registryAreas, options: items},
      {id: 'integration', label: copy.integrations, options: options(integrations)},
      {id: 'status', label: copy.registryState, options: [{id: 'disabled', label: copy.registryDisabledFilter}]},
      {id: 'label', label: copy.registryLabels, options: options(labels)},
    ].map(group => {
      const accepted = (selected.get(group.id) ?? []).filter(id => group.options.some(option => option.id === id));
      selected.set(group.id, accepted);
      return {...group, selected: accepted};
    });

    const showDisabled = selected.get('status')!.includes('disabled');
    const matches = (group: string, membership: readonly string[]) => {
      const required = selected.get(group)!;
      return required.length === 0 || required.some(id => membership.includes(id));
    };
    const available = memberships.filter(({device, area, integration, label}) =>
      (showDisabled || device.registration?.enabled !== false) &&
      matches('area', area) && matches('integration', integration) && matches('label', label)).map(({device}) => device);
    function location(device: Device) {
      const parent = device.parentDeviceId ? lookup.get(device.parentDeviceId) : undefined;
      const via = device.viaDeviceId ? lookup.get(device.viaDeviceId) : undefined;
      const effectiveArea = effectiveDeviceArea(device, lookup);
      const viaArea = via && effectiveDeviceArea(via, lookup);
      const floorId = locations.get(effectiveArea ?? viaArea ?? '')?.floorId;
      const separator = direction === 'rtl' ? ' ◂ ' : ' ▸ ';
      const viaLabel = via && viaArea ? `${locations.get(viaArea)?.label ?? viaArea}${separator}${via.name}` : via?.name;
      const label = effectiveArea === null ? viaLabel : locations.get(effectiveArea)?.label ?? effectiveArea;
      return {
        label: label ?? null,
        areaKey: effectiveArea !== null ? `area:${effectiveArea}` : via ? `via:${via.id}` : null,
        floorKey: floorId && floorNames.has(floorId) ? floorId : null,
        floorName: floorId ? floorNames.get(floorId) ?? null : null,
        parentName: parent?.name,
        familyName: parent?.name ?? (parents.has(device.id) ? device.name : null),
      };
    }
    return {groups, available, location};
  }

  return {resolve, set(group: string, ids: readonly string[]) {selected.set(group, ids);}, clear() {selected.clear();}};
}

function deviceAreas(device: Device, devices: ReadonlyMap<string, Device>): readonly string[] {
  const area = effectiveDeviceArea(device, devices);
  return area === null ? device.relatedAreas ?? [] : [area, ...(device.relatedAreas ?? [])];
}
