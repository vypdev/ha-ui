import {html, nothing} from 'lit';
import {pickerState, type PickerKind} from '@vypdev/ha-ui/picker-contracts';
import type {PickerEvent} from '@vypdev/ha-ui/picker';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface PickerArgs {
  kind: PickerKind;
  value: string | null;
  empty: boolean;
  disabled: boolean;
  rtl: boolean;
}

export const initialArgs: PickerArgs = {kind: 'entity', value: null, empty: false, disabled: false, rtl: false};

const translations = {
  en: {
    entity: 'Entity', area: 'Area', icon: 'Icon', color: 'Color', generic: 'Time zone', lamp: 'Desk lamp', power: 'Power meter', blind: 'Window shade',
    hallway: 'Hallway', upstairs: 'Upstairs', mainFloor: 'Main floor', kitchen: 'Kitchen', office: 'Study',
    lightDomain: 'Light', sensorDomain: 'Sensor', coverDomain: 'Cover',
    selectEntity: 'Select an entity', selectArea: 'Select an area', selectIcon: 'Select an icon', selectColor: 'Select a color', details: 'Reference devices',
    bulb: 'Light bulb', door: 'Door', sun: 'Sun', mexicoCity: 'Mexico City',
  },
  es: {
    entity: 'Entidad', area: 'Área', icon: 'Icono', color: 'Color', generic: 'Zona horaria', lamp: 'Lámpara de escritorio', power: 'Medidor de potencia', blind: 'Persiana',
    hallway: 'Recibidor', upstairs: 'Primera planta', mainFloor: 'Planta principal', kitchen: 'Cocina', office: 'Despacho',
    lightDomain: 'Luz', sensorDomain: 'Sensor', coverDomain: 'Cubierta',
    selectEntity: 'Seleccionar una entidad', selectArea: 'Seleccionar un área', selectIcon: 'Seleccionar un icono', selectColor: 'Seleccionar un color', details: 'Dispositivos de referencia',
    bulb: 'Bombilla', door: 'Puerta', sun: 'Sol', mexicoCity: 'Ciudad de México',
  },
};

const glyphs = {
  bulb: 'M12 2C8 2 5 5 5 9C5 12 7 14 9 16V18H15V16C17 14 19 12 19 9C19 5 16 2 12 2M9 20H15V22H9Z',
  door: 'M4 3H20V21H4ZM6 5V19H18V5ZM13 11H16V13H13Z',
  sun: 'M12 6A6 6 0 1 1 12 18 6 6 0 0 1 12 6M11 1H13V4H11ZM11 20H13V23H11ZM1 11H4V13H1ZM20 11H23V13H20Z',
};

export function renderExample(controls: PickerArgs, context: {globals: Record<string, unknown>}) {
  const {locale, theme} = catalogSettings(context.globals);
  const t = translations[locale];
  const entries = {
    entity: [
      {id: 'light.desk', label: t.lamp, description: t.office, domainLabel: t.lightDomain, iconPath: glyphs.bulb},
      {id: 'sensor.power', label: t.power, description: t.kitchen, domainLabel: t.sensorDomain},
      {id: 'cover.window', label: t.blind, description: t.office, domainLabel: t.coverDomain, unavailable: true},
    ].sort((a, b) => a.label.localeCompare(b.label, locale)),
    area: [
      {id: 'hallway', label: t.hallway, floor: t.upstairs},
      {id: 'kitchen', label: t.kitchen, floor: t.mainFloor, keywords: ['galley']},
      {id: 'office', label: t.office, floor: t.upstairs, disabled: true},
    ].sort((a, b) => a.label.localeCompare(b.label, locale)),
    icon: [
      {id: 'mdi:lightbulb', label: t.bulb, iconPath: glyphs.bulb, keywords: ['lighting']},
      {id: 'mdi:door', label: t.door, iconPath: glyphs.door},
      {id: 'mdi:white-balance-sunny', label: t.sun, iconPath: glyphs.sun, keywords: ['weather']},
    ],
    color: undefined,
    generic: [
      {id: 'Europe/Madrid', label: 'Madrid', description: 'Europe/Madrid'},
      {id: 'America/Mexico_City', label: t.mexicoCity, description: 'America/Mexico_City'},
      {id: 'UTC', label: 'UTC'},
    ],
  };
  const placeholders = {entity: t.selectEntity, area: t.selectArea, icon: t.selectIcon, color: t.selectColor, generic: t.generic};
  return catalogExample(controls, (args, update) => {
    const state = pickerState({
      kind: args.kind, label: t[args.kind], value: args.value, disabled: args.disabled, locale,
      description: t.details, options: args.empty ? [] : entries[args.kind],
      ...(args.kind === 'icon' ? {allowCustomValue: true} : {}),
      ...(args.kind === 'icon' && !args.empty ? {suggestedIcons: ['mdi:lightbulb', 'mdi:white-balance-sunny']} : {}),
      labels: {placeholder: placeholders[args.kind]},
    });
    // The catalog's contrast-safe legacy primary differs from HA's current picker accent.
    return html`<div dir=${args.rtl ? 'rtl' : nothing} style="inline-size:min(100%,400px);--primary-color:var(--ha-color-fill-primary-loud-resting,#009ac7);${args.kind === 'entity' ? `--vyp-ha-picker-domain-color:${theme === 'dark' ? '#9b9b9b' : '#5e5e5e'}` : ''}">
      <vyp-ha-picker .state=${state} @ha-picker-request=${(event: PickerEvent) => {
        update({...args, value: event.detail.value});
      }}></vyp-ha-picker>
    </div>`;
  });
}
