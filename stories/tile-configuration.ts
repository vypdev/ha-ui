import {html, nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {buttonToggleGroupState} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent} from '@vypdev/ha-ui/button-toggle-group';
import {coverControlsState, stateDisplayState, stateTimestampFormat, stateTimestampFormats, tileState,
  type CoverPhase, type StateDisplayValue, type StateTimestampFormat} from '@vypdev/ha-ui/dashboard-contracts';
import type {CoverEvent} from '@vypdev/ha-ui/cover-controls';
import type {TileEvent} from '@vypdev/ha-ui/dashboard';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
import type {ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import type {MenuRequestEvent, MenuSelectEvent} from '@vypdev/ha-ui/menu';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {colorPickerState, entityPickerState, iconPickerState} from '@vypdev/ha-ui/picker-contracts';
import {radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import type {PickerEvent} from '@vypdev/ha-ui/picker';
import {selectState, type SelectOption} from '@vypdev/ha-ui/select-contracts';
import type {SelectValueEvent} from '@vypdev/ha-ui/select';
import {sliderState} from '@vypdev/ha-ui/slider-contracts';
import type {SliderEvent} from '@vypdev/ha-ui/slider';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {colorTemperatureGradient, DEFAULT_MAX_KELVIN, DEFAULT_MIN_KELVIN} from '@vypdev/ha-ui/light-color';
import {favoriteColorsState} from '@vypdev/ha-ui/favorite-colors-contracts';
import type {FavoriteColorEvent} from '@vypdev/ha-ui/favorite-colors';

const labels = {
  en: {
    entity: 'Entity', selectEntity: 'Select an entity', content: 'Content', interactions: 'Interactions', features: 'Features',
    name: 'Name', composed: 'Composed', custom: 'Custom', nameParts: 'Name components',
    floor: 'Floor', area: 'Area', device: 'Device', move: 'Move', searchName: 'Search name',
    restoreName: 'Restore default name',
    icon: 'Icon', selectIcon: 'Select an icon', bulb: 'Light bulb', flash: 'Lightning bolt', color: 'Color',
    stateColor: 'State color', colorHelp: 'The inactive state (for example, off or closed) will not be colored.',
    image: 'Show entity picture', hideState: 'Hide state', add: 'Add',
    contentLayout: 'Content layout', horizontal: 'Horizontal', vertical: 'Vertical',
    stateContent: 'State content', timeFormat: 'Time format', timeStyle: 'Time format style', auto: 'Auto', short: 'Short', long: 'Long',
    state: 'State', last_changed: 'Last changed', last_updated: 'Last updated', timestampFormats: {
      relative: 'Relative', total: 'Total', date: 'Date', time: 'Time', datetime: 'Date and time',
    },
    tap: 'Tap behavior', iconTap: 'Icon tap behavior', default: 'Default', more: 'More info', toggle: 'Toggle', none: 'None',
    hold: 'Hold behavior', iconHold: 'Icon hold behavior', doubleTap: 'Double tap behavior', iconDoubleTap: 'Icon double tap behavior',
    addAction: 'Add interaction', removeAction: 'Remove', addFeature: 'Add feature', moveFeature: 'Move',
    light: 'Reading light', study: 'Study', power: 'Power meter', kitchen: 'Kitchen',
    brightness: 'Light brightness', lightColor: 'Light color', lightColorTemp: 'Light color temperature',
    lightColorFavorites: 'Light favorite colors', colorTemperature: 'Color temperature', hue: 'Hue', saturation: 'Saturation',
    hueSaturation: 'Hue and saturation', controls: 'Controls', featureEditor: 'Feature editor', editFeature: 'Edit feature', back: 'Back',
    favoritesHelp: 'Edit favorite colors in the light details dialog.', favoriteAction: 'Set favorite color',
    current_position: 'Current position', position: 'Feature position', bottom: 'Bottom', inline: 'Inline',
    bottomDescription: 'Features below the card', inlineDescription: 'Features beside the card content',
    shutter: 'Shutter', coverControls: 'Cover open and close', coverLabels: {group: 'Shutter controls', open: 'Open', stop: 'Stop', close: 'Close'},
    coverPosition: 'Cover position',
    coverStates: {closed: 'Closed', open: 'Open', opening: 'Opening', closing: 'Closing'},
    unavailableFeatures: 'No features available for this entity.', previewInfo: 'Showing entity information',
  },
  es: {
    entity: 'Entidad', selectEntity: 'Selecciona una entidad', content: 'Contenido', interactions: 'Interacciones', features: 'Funcionalidades',
    name: 'Nombre', composed: 'Compuesto', custom: 'Personalizado', nameParts: 'Componentes del nombre',
    floor: 'Planta', area: 'Área', device: 'Dispositivo', move: 'Mover', searchName: 'Buscar nombre',
    restoreName: 'Restaurar el nombre predeterminado',
    icon: 'Icono', selectIcon: 'Selecciona un icono', bulb: 'Bombilla', flash: 'Rayo', color: 'Color',
    stateColor: 'Color del estado', colorHelp: 'El estado inactivo (por ejemplo, apagado o cerrado) no se coloreará.',
    image: 'Mostrar imagen de entidad', hideState: 'Ocultar estado', add: 'Añadir',
    contentLayout: 'Diseño del contenido', horizontal: 'Horizontal', vertical: 'Vertical',
    stateContent: 'Contenido del estado', timeFormat: 'Formato de hora', timeStyle: 'Estilo del formato de hora',
    auto: 'Automático', short: 'Corto', long: 'Largo', state: 'Estado', last_changed: 'Último cambio',
    last_updated: 'Última actualización', timestampFormats: {
      relative: 'Relativo', total: 'Total', date: 'Fecha', time: 'Hora', datetime: 'Fecha y hora',
    },
    tap: 'Comportamiento del toque', iconTap: 'Comportamiento del toque del icono', default: 'Predeterminado',
    more: 'Más información', toggle: 'Alternar', none: 'Nada',
    hold: 'Comportamiento de mantener pulsado', iconHold: 'Comportamiento del icono al mantener pulsado',
    doubleTap: 'Comportamiento de doble toque', iconDoubleTap: 'Comportamiento del icono al tocar dos veces',
    addAction: 'Añadir interacción', removeAction: 'Quitar', addFeature: 'Añadir función', moveFeature: 'Mover',
    light: 'Luz de lectura', study: 'Despacho', power: 'Medidor de potencia', kitchen: 'Cocina',
    brightness: 'Brillo de la luz', lightColor: 'Color de la luz', lightColorTemp: 'Temperatura de color de la luz',
    lightColorFavorites: 'Colores favoritos de la luz', colorTemperature: 'Temperatura del color', hue: 'Tono',
    saturation: 'Saturación', hueSaturation: 'Tono y saturación', controls: 'Controles',
    featureEditor: 'Editor de funcionalidades', editFeature: 'Editar función', back: 'Volver',
    favoritesHelp: 'Edita los colores favoritos en el diálogo de información de la luz.', favoriteAction: 'Establecer color favorito',
    current_position: 'Posición actual', position: 'Posición de las características', bottom: 'Abajo', inline: 'En línea',
    bottomDescription: 'Muestra todas las características apiladas', inlineDescription: 'Muestra las funciones en dos columnas, empezando junto al nombre',
    shutter: 'Persiana', coverControls: 'Abrir y cerrar persiana', coverLabels: {group: 'Controles de persiana', open: 'Abrir', stop: 'Detener', close: 'Cerrar'},
    coverPosition: 'Posición de la persiana',
    coverStates: {closed: 'Cerrado', open: 'Abierto', opening: 'Abriendo', closing: 'Cerrando'},
    unavailableFeatures: 'No hay funcionalidades disponibles para esta entidad.', previewInfo: 'Mostrando información de la entidad',
  },
} as const;

const bulb = 'M9 21C9 21.55 9.45 22 10 22H14C14.55 22 15 21.55 15 21V20H9M12 2A7 7 0 0 0 5 9C5 11.38 6.19 13.47 8 14.74V17A1 1 0 0 0 9 18H15A1 1 0 0 0 16 17V14.74C17.81 13.47 19 11.38 19 9A7 7 0 0 0 12 2Z';
const flash = 'M7 2V13H10V22L17 10H13L17 2H7Z';
const shutter = 'M3 4H21V8H19V20H17V8H7V20H5V8H3V4M8 9H16V11H8V9M8 12H16V14H8V12M8 15H16V17H8V15M8 18H16V20H8V18Z';
const featureArtwork = {
  bottom: {src: new URL('./assets/tile_features_position_bottom.svg', import.meta.url).href,
    src_dark: new URL('./assets/tile_features_position_bottom_dark.svg', import.meta.url).href, flip_rtl: true},
  inline: {src: new URL('./assets/tile_features_position_inline.svg', import.meta.url).href,
    src_dark: new URL('./assets/tile_features_position_inline_dark.svg', import.meta.url).href, flip_rtl: true},
};
const contentLayoutArtwork = {
  horizontal: {src: new URL('./assets/tile_content_layout_horizontal.svg', import.meta.url).href,
    src_dark: new URL('./assets/tile_content_layout_horizontal_dark.svg', import.meta.url).href},
  vertical: {src: new URL('./assets/tile_content_layout_vertical.svg', import.meta.url).href,
    src_dark: new URL('./assets/tile_content_layout_vertical_dark.svg', import.meta.url).href},
};
const glyphs = {
  content: 'M4,9H20V11H4V9M4,13H14V15H4V13Z',
  interactions: 'M10,9A1,1 0 0,1 11,8A1,1 0 0,1 12,9V13.47L13.21,13.6L18.15,15.79C18.68,16.03 19,16.56 19,17.14V21.5C18.97,22.32 18.32,22.97 17.5,23H11C10.62,23 10.26,22.85 10,22.57L5.1,18.37L5.84,17.6C6.03,17.39 6.3,17.28 6.58,17.28H6.8L10,19V9M11,5A4,4 0 0,1 15,9C15,10.5 14.2,11.77 13,12.46V11.24C13.61,10.69 14,9.89 14,9A3,3 0 0,0 11,6A3,3 0 0,0 8,9C8,9.89 8.39,10.69 9,11.24V12.46C7.8,11.77 7,10.5 7,9A4,4 0 0,1 11,5Z',
  features: 'M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M7 7H9V9H7V7M7 11H9V13H7V11M7 15H9V17H7V15M17 17H11V15H17V17M17 13H11V11H17V13M17 9H11V7H17V9Z',
};
export const examplePowerReading = 21.5;
const fixturePicture = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 36 36%22%3E%3Cpath fill=%22%23314257%22 d=%22M0 0h36v36H0z%22/%3E%3Cpath fill=%22%23eac182%22 d=%22M12 7h12l4 14H8zM17 21h2v8h6v2H11v-2h6z%22/%3E%3C/svg%3E';

const actions = ['default', 'more', 'toggle', 'none'] as const;
type Action = typeof actions[number];
const extraActions = ['hold', 'iconHold', 'doubleTap', 'iconDoubleTap'] as const;
type ExtraAction = typeof extraActions[number];
type ExtraActions = Partial<Record<ExtraAction, Action | undefined>>;
const nameParts = ['floor', 'area', 'device', 'entity'] as const;
type NamePart = typeof nameParts[number];
const contentKeys = ['state', 'last_changed', 'last_updated', 'brightness', 'current_position'] as const;
type ContentKey = typeof contentKeys[number];
export type TileFeatureType = 'light-brightness' | 'light-color' | 'light-color-temp' | 'light-color-favorites'
  | 'toggle' | 'cover-open-close' | 'cover-position';
export interface TileFeature {
  readonly type: TileFeatureType;
  readonly controls?: 'hue' | 'saturation' | 'hue_saturation';
}
type TimeType = typeof stateTimestampFormats[number];
type Group = keyof typeof glyphs;
type Locale = keyof typeof labels;

export interface TileConfiguration extends Readonly<ExtraActions> {
  readonly entity: string | null;
  readonly name: string | readonly NamePart[];
  readonly icon: string | null;
  readonly color: string | null;
  readonly showEntityPicture: boolean;
  readonly hideState: boolean;
  readonly state_content?: ContentKey | readonly ContentKey[] | undefined;
  readonly time_format?: StateTimestampFormat | undefined;
  readonly vertical: boolean;
  readonly tap: Action;
  readonly iconTap: Action;
  readonly features: readonly TileFeature[];
  readonly featurePosition: 'bottom' | 'inline';
}

export interface TilePreview {
  readonly level: number;
  readonly availability?: 'unavailable' | 'unknown';
  readonly showInfo: boolean;
  readonly lastChanged: number;
  readonly lastUpdated: number;
  readonly cover: CoverPhase;
  readonly coverPosition: number | null;
  readonly hue?: number;
  readonly saturation?: number;
  readonly activeColorControl?: Readonly<Record<number, 'hue' | 'saturation'>>;
  readonly temperature?: number | null;
  readonly temperatureMinKelvin?: number;
  readonly temperatureMaxKelvin?: number;
  readonly favorite?: number;
  readonly favoriteColors?: readonly string[];
}

export const initialConfiguration: TileConfiguration = {
  entity: 'light.reading', name: ['device'], icon: null, color: null, showEntityPicture: false,
  hideState: false, vertical: false, tap: 'default', iconTap: 'default', features: [], featurePosition: 'bottom',
};

export const closedTileGroups: Readonly<Record<Group, boolean>> = {content: false, interactions: false, features: false};

export function tileExampleEntities(locale: Locale) {
  const copy = labels[locale];
  return [
    {id: 'light.reading', label: copy.light, description: copy.study, floor: locale === 'es' ? 'Planta alta' : 'Upper floor',
      iconPath: bulb, picture: fixturePicture, dimmable: true},
    {id: 'sensor.power', label: copy.power, description: copy.kitchen, floor: locale === 'es' ? 'Planta baja' : 'Ground floor',
      iconPath: flash, picture: null, dimmable: false},
    {id: 'cover.study', label: copy.shutter, description: copy.study, floor: locale === 'es' ? 'Planta alta' : 'Upper floor',
      iconPath: shutter, picture: null, dimmable: false, setPosition: true},
  ];
}

function icons(locale: Locale) {
  const copy = labels[locale];
  return [
    {id: 'mdi:lightbulb', label: copy.bulb, iconPath: bulb},
    {id: 'mdi:flash', label: copy.flash, iconPath: flash},
  ];
}

function configurationName(raw: unknown): raw is TileConfiguration['name'] {
  if (typeof raw === 'string') return raw.isWellFormed() && Array.from(raw).length <= 100 && !/[\u0000-\u001f\u007f-\u009f]/u.test(raw);
  return Array.isArray(raw) && raw.every(part => nameParts.includes(part)) && new Set(raw).size === raw.length;
}

function allowedAction(raw: unknown, dimmable: boolean): raw is Action {
  return actions.some(action => raw === action) && (dimmable || raw !== 'toggle');
}

function parseContent(raw: unknown): NonNullable<TileConfiguration['state_content']> {
  const allowed = (key: unknown): key is ContentKey => contentKeys.some(value => value === key);
  if (allowed(raw)) return raw;
  if (!Array.isArray(raw) || !Array.from(raw).every(allowed) || new Set(raw).size !== raw.length) throw new Error('Invalid tile content');
  return raw;
}

function selectedContent(config: TileConfiguration): readonly ContentKey[] {
  const content = config.state_content;
  return typeof content === 'string' ? [content] : content ?? [];
}

const lightFeatureTypes: readonly TileFeatureType[] =
  ['light-brightness', 'light-color', 'light-color-temp', 'light-color-favorites', 'toggle'];
const coverFeatureTypes: readonly TileFeatureType[] = ['cover-open-close', 'cover-position'];
const sampleFavoriteColors = ['#ff890e', '#ffc18d', '#ffe4cf', '#fffffb',
  '#d79aff', '#80b9ff', '#7fe0d1', '#b9db81'] as const;

function parseFeatures(raw: unknown, entity: string | null): readonly TileFeature[] {
  if (!Array.isArray(raw) || raw.length > 16) throw new Error('Invalid tile features');
  const allowed = entity === 'cover.study' ? coverFeatureTypes : entity === 'light.reading' ? lightFeatureTypes : [];
  return Array.from({length: raw.length}, (_, index) => {
    if (!Object.hasOwn(raw, index) || typeof raw[index] !== 'object' || raw[index] === null || Array.isArray(raw[index])) {
      throw new Error('Invalid tile features');
    }
    const feature = raw[index] as Record<string, unknown>;
    const keys = Object.keys(feature);
    if (!allowed.includes(feature.type as TileFeatureType) || keys.some(key => key !== 'type' && key !== 'controls')) {
      throw new Error('Invalid tile features');
    }
    if (feature.controls !== undefined && (feature.type !== 'light-color'
      || !['hue', 'saturation', 'hue_saturation'].includes(feature.controls as string))) {
      throw new Error('Invalid tile features');
    }
    return feature.controls === undefined ? {type: feature.type as TileFeatureType}
      : {type: feature.type as TileFeatureType, controls: feature.controls as TileFeature['controls']};
  });
}

function parseLegacyFeatures(fields: Record<keyof TileConfiguration, unknown>, entity: string | null): readonly TileFeature[] {
  const legacy = fields as Record<string, unknown>;
  const {brightness = false, coverOpenClose = false, coverPosition = false, firstCoverFeature} = legacy;
  if (typeof brightness !== 'boolean' || typeof coverOpenClose !== 'boolean' || typeof coverPosition !== 'boolean'
    || brightness && entity !== 'light.reading' || (coverOpenClose || coverPosition) && entity !== 'cover.study'
    || firstCoverFeature !== undefined && (!(coverOpenClose && coverPosition)
      || firstCoverFeature !== 'cover-open-close' && firstCoverFeature !== 'cover-position')) {
    throw new Error('Invalid tile features');
  }
  const cover: TileFeature[] = [
    ...(coverOpenClose ? [{type: 'cover-open-close' as const}] : []),
    ...(coverPosition ? [{type: 'cover-position' as const}] : []),
  ];
  if (firstCoverFeature === 'cover-position') cover.reverse();
  return brightness ? [{type: 'light-brightness'}, ...cover] : cover;
}

export function readTileConfiguration(raw: unknown, locale: Locale): TileConfiguration {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error('Invalid tile configuration');
  const options = tileExampleEntities(locale);
  const fields = raw as Record<keyof TileConfiguration, unknown>;
  const {entity, name, icon, color, showEntityPicture, hideState, vertical, tap, iconTap, features,
    featurePosition, state_content, time_format} = fields;
  const matched = options.find(option => option.id === entity);
  const dimmable = matched?.dimmable ?? false;
  const legacyKeys = ['brightness', 'coverOpenClose', 'coverPosition', 'firstCoverFeature'];
  if (features !== undefined && legacyKeys.some(key => Object.hasOwn(fields, key))) throw new Error('Invalid tile features');
  const parsedFeatures = features === undefined ? parseLegacyFeatures(fields, matched?.id ?? null)
    : parseFeatures(features, matched?.id ?? null);
  if ((entity !== null && !matched) || !configurationName(name)
    || (icon !== null && !icons(locale).some(option => option.id === icon))
    || typeof showEntityPicture !== 'boolean' || typeof hideState !== 'boolean' || typeof vertical !== 'boolean'
    || !allowedAction(tap, dimmable) || !allowedAction(iconTap, dimmable)
    || (featurePosition !== 'bottom' && (featurePosition !== 'inline' || vertical || !parsedFeatures.length))) {
    throw new Error('Invalid tile configuration');
  }
  const pickedColor = colorPickerState({label: labels[locale].color, locale, value: color});
  if (color !== null && (pickedColor.value === null || !pickedColor.options.some(option => option.id === color)
    && !/^#[0-9a-f]{6}$/iu.test(pickedColor.value))) throw new Error('Invalid tile color');
  const configured: ExtraActions = {};
  for (const key of extraActions) {
    const action = fields[key];
    if (action === undefined) continue;
    if (!allowedAction(action, dimmable)) throw new Error('Invalid tile configuration');
    configured[key] = action;
  }
  return {
    entity: matched?.id ?? null, name, icon: typeof icon === 'string' ? icon : null, color: pickedColor.value,
    showEntityPicture, hideState, vertical, tap, iconTap, features: parsedFeatures, featurePosition, ...configured,
    ...(state_content !== undefined && {state_content: parseContent(state_content)}),
    ...(time_format !== undefined && {time_format: stateTimestampFormat(time_format)}),
  };
}

function select<T>(label: string, options: readonly Pick<SelectOption, 'value' | 'label' | 'disabled'>[],
  value: T, apply: (next: T) => void, multiple = false, actionLabel?: string) {
  return html`<vyp-ha-select .state=${selectState({label, options, mode: 'dropdown', clearable: multiple, multiple, chipLayout: 'inline',
    ...(actionLabel === undefined ? {} : {actionLabel})})}
    .value=${value} @ha-select-request=${(event: SelectValueEvent) => apply(event.detail.value as T)}></vyp-ha-select>`;
}

function toggle(label: string, checked: boolean, apply: (next: boolean) => void) {
  return html`<vyp-ha-switch .state=${switchState({label})} .checked=${checked}
    @ha-switch-request=${(event: SwitchChangeEvent) => apply(event.detail.checked)}></vyp-ha-switch>`;
}

interface ConfigurationForm {
  readonly config: TileConfiguration;
  readonly groups: typeof closedTileGroups;
  readonly locale: Locale;
  readonly actionMenuOpen: boolean;
  readonly setActionMenuOpen: (open: boolean) => void;
  readonly featureMenuOpen: boolean;
  readonly setFeatureMenuOpen: (open: boolean) => void;
  readonly editingFeature: number | null;
  readonly setEditingFeature: (index: number | null) => void;
  readonly theme: 'light' | 'dark';
  readonly update: (patch: Partial<TileConfiguration>) => void;
  readonly expand: (group: Group, open: boolean) => void;
}

export function renderTileConfiguration({config, groups, locale, actionMenuOpen, setActionMenuOpen,
  featureMenuOpen, setFeatureMenuOpen, editingFeature, setEditingFeature, theme, update, expand}: ConfigurationForm) {
  const copy = labels[locale];
  const options = tileExampleEntities(locale);
  const selected = options.find(option => option.id === config.entity);
  const dimmable = selected?.dimmable ?? false;
  const isCover = selected?.id === 'cover.study';
  const featureLabels: Readonly<Record<TileFeatureType, string>> = {
    'light-brightness': copy.brightness, 'light-color': copy.lightColor,
    'light-color-temp': copy.lightColorTemp, 'light-color-favorites': copy.lightColorFavorites,
    toggle: copy.toggle, 'cover-open-close': copy.coverControls, 'cover-position': copy.coverPosition,
  };
  const featureChoices = (dimmable ? lightFeatureTypes : isCover ? coverFeatureTypes : [])
    .map(type => ({type, label: featureLabels[type]}));
  const reorderFeature = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= config.features.length || to >= config.features.length) return;
    const features = [...config.features];
    features.splice(to, 0, ...features.splice(from, 1));
    update({features});
  };
  const featureEditButton = (feature: TileFeature, index: number) =>
    feature.type === 'light-color' || feature.type === 'light-color-favorites' ? html`
      <vyp-ha-icon-button .state=${iconButtonState({label: `${copy.editFeature}: ${featureLabels[feature.type]}`})}
        @ha-press-request=${() => setEditingFeature(index)}><svg slot="leading" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25M20.71 7.04A1 1 0 0 0 20.71 5.63L18.37 3.29A1 1 0 0 0 16.96 3.29L15.13 5.12L18.88 8.87L20.71 7.04Z"></path>
      </svg></vyp-ha-icon-button>` : nothing;
  const featureRow = (feature: TileFeature, index: number) => html`<div class="tile-feature-row"
    @dragover=${(event: DragEvent) => event.preventDefault()}
    @drop=${(event: DragEvent) => {
      event.preventDefault();
      const source = event.dataTransfer?.getData('application/x-vyp-ha-tile-feature') ?? '';
      if (/^(0|[1-9]\d*)$/u.test(source)) reorderFeature(Number(source), index);
    }}>
    <button class="tile-feature-grip" type="button" draggable="true"
      aria-label=${`${copy.moveFeature} ${featureLabels[feature.type]}`}
      @dragstart=${(event: DragEvent) => {
        event.dataTransfer?.setData('application/x-vyp-ha-tile-feature', String(index));
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      }}
      @keydown=${(event: KeyboardEvent) => {
        const to = index + (event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0);
        if (to === index || to < 0 || to >= config.features.length) return;
        event.preventDefault();
        reorderFeature(index, to);
        const container = (event.currentTarget as HTMLElement).parentElement?.parentElement;
        requestAnimationFrame(() => container?.querySelectorAll<HTMLButtonElement>('.tile-feature-grip')[to]?.focus());
      }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8H21V10H3V8M3 14H21V16H3V14Z"></path></svg></button>
    <span>${featureLabels[feature.type]}</span>
    ${featureEditButton(feature, index)}
    <vyp-ha-icon-button .state=${iconButtonState({label: `${copy.removeAction} ${featureLabels[feature.type]}`})}
      @ha-press-request=${() => {
        const features = config.features.filter((_, position) => position !== index);
        update({features, featurePosition: features.length ? config.featurePosition : 'bottom'});
      }}><svg slot="leading" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M6 19C6 20.1 6.9 21 8 21H16C17.1 21 18 20.1 18 19V7H6V19M19 4H15.5L14.5 3H9.5L8.5 4H5V6H19V4Z"></path>
      </svg></vyp-ha-icon-button>
  </div>`;
  const defaultIconAction = dimmable ? 'toggle' : 'none';
  const availableActions = extraActions.filter(key => config[key] === undefined);
  const customName = typeof config.name === 'string';
  const restoreDefaultName = () => html`<button class="tile-name-reset" type="button" aria-label=${copy.restoreName}
    @click=${() => update({name: ['device']})}><svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5a7 7 0 1 1-6.65 9.18l1.9-.63A5 5 0 1 0 12 7c-1.42 0-2.7.59-3.61 1.53L11 11H4V4l2.97 2.97A6.96 6.96 0 0 1 12 5Z"></path>
    </svg></button>`;
  const selection = selectedContent(config);
  const showTimeFormat = !config.hideState && (selection.includes('last_changed') || selection.includes('last_updated'));
  const format = config.time_format;
  const type = typeof format === 'object' ? format.type : format;
  const style = typeof format === 'object' ? format.style : undefined;
  const resetEntity = (event: PickerEvent) => {
    const entity = event.detail.value;
    const supportsLight = options.some(option => option.id === entity && option.dimmable);
    const compatible: Partial<TileConfiguration> = Object.fromEntries(extraActions.filter(key => config[key] === 'toggle')
      .map(key => [key, 'default']));
    const featureTypes = supportsLight ? lightFeatureTypes : entity === 'cover.study' ? coverFeatureTypes : [];
    const features = config.features.filter(feature => featureTypes.includes(feature.type));
    update(supportsLight ? {entity, features, featurePosition: features.length ? config.featurePosition : 'bottom'} : {
      entity, features, featurePosition: 'bottom',
      tap: config.tap === 'toggle' ? 'default' : config.tap, iconTap: config.iconTap === 'toggle' ? 'default' : config.iconTap,
      ...compatible,
    });
  };
  const actionOptions = (fallback: 'more' | 'none' | 'toggle') => actions.map(value => ({
    value, label: value === 'default' ? `${copy.default} (${copy[fallback]})` : copy[value], disabled: value === 'toggle' && !dimmable,
  }));
  const timeControls = showTimeFormat ? html`<div class="tile-time-format">
    ${select(copy.timeFormat, [{value: 'auto', label: copy.auto, disabled: false},
      ...stateTimestampFormats.map(value => ({value, label: copy.timestampFormats[value], disabled: false}))],
      type ?? 'auto', (next: TimeType | 'auto') => {
        update({time_format: next === 'auto' ? undefined : style ? {type: next, style} : next});
      })}
    ${type ? select(copy.timeStyle, (['auto', 'short', 'long'] as const)
      .map(value => ({value, label: copy[value], disabled: false})), style ?? 'auto',
      (next: 'auto' | 'short' | 'long') => update({time_format: next === 'auto' ? type : {type, style: next}})) : nothing}
  </div>` : nothing;
  const disclosure = (group: Group, content: unknown) => html`
    <vyp-ha-expansion .state=${expansionState({label: copy[group], outlined: true, expanded: groups[group]})}
      @ha-expansion-request=${(event: ExpansionRequestEvent) => expand(group, event.detail.expanded)}>
      <svg slot="leading-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"
        style="color:var(--secondary-text-color,var(--ha-color-text-secondary,#5e5e5e))">
        <path d=${glyphs[group]}></path>
      </svg>
      <div class="tile-configuration-fields ${group === 'features' ? 'tile-feature-fields' : group === 'content' ? 'tile-content-fields' : ''}">${content}</div>
    </vyp-ha-expansion>`;
  const activeFeature = editingFeature === null ? undefined : config.features[editingFeature];
  if (activeFeature?.type === 'light-color' || activeFeature?.type === 'light-color-favorites') {
    const changeControls = (controls: TileFeature['controls']) => update({features: config.features.map((feature, index) =>
      index === editingFeature ? {type: 'light-color', controls} : feature)});
    return html`<div slot="configuration" class="tile-feature-editor">
      <style>
        .tile-feature-editor {display:grid;gap:20px;padding:4px 12px;}
        .tile-feature-editor-header {display:flex;align-items:center;gap:12px;min-height:44px;}
        .tile-feature-editor-header strong {font-size:16px;font-weight:500;}
        .tile-feature-editor p {margin:0;line-height:1.5;color:var(--secondary-text-color,#5e5e5e);}
      </style>
      <div class="tile-feature-editor-header">
        <vyp-ha-icon-button .state=${iconButtonState({label: copy.back})}
          @ha-press-request=${() => setEditingFeature(null)}><svg slot="leading" width="24" height="24" viewBox="0 0 24 24"
            aria-hidden="true" fill="currentColor"><path d="M20 11H7.83L13.42 5.41L12 4L4 12L12 20L13.41 18.59L7.83 13H20V11Z"></path>
          </svg></vyp-ha-icon-button><strong>${copy.featureEditor}</strong>
      </div>
      ${activeFeature.type === 'light-color' ? html`<vyp-ha-radio-group
        .state=${radioGroupState({label: copy.controls, options: [
          {value: 'hue', label: copy.hue}, {value: 'saturation', label: copy.saturation},
          {value: 'hue_saturation', label: copy.hueSaturation}]})}
        .value=${activeFeature.controls ?? 'hue'}
        @ha-radio-group-request=${(event: RadioValueEvent) => changeControls(event.detail.value as TileFeature['controls'])}>
      </vyp-ha-radio-group>` : html`<p>${copy.favoritesHelp}</p>`}
    </div>`;
  }
  return html`
    <div slot="configuration" class="tile-configuration">
      <style>
        .tile-configuration {display:grid; gap:24px;container-type:inline-size;}
        .tile-configuration vyp-ha-expansion {
          --ha-card-border-radius: var(--ha-border-radius-md,8px);
        }
        .tile-configuration-fields {display:grid; gap:16px; padding-block:8px 16px;}
        .tile-content-fields {padding-block-start:12.5px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));column-gap:0;}
        .tile-content-fields > :is(.tile-name,.tile-state-content,.tile-content-layout,.tile-time-format,vyp-ha-select,vyp-ha-field) {grid-column:1/-1;}
        @container (min-width:440px) {
          .tile-content-fields {padding-block-start:24px;}
          .tile-configuration .tile-content-fields > .tile-color {margin-block-start:0;}
        }
        .tile-feature-fields {padding-block:20px 12px;}
        .tile-feature-fields:has(>.tile-feature-row) {padding-block-start:12px;}
        .tile-configuration > vyp-ha-picker,
        .tile-configuration .tile-configuration-fields vyp-ha-picker,
        .tile-configuration .tile-configuration-fields vyp-ha-select {
          --vyp-ha-text-secondary: light-dark(var(--secondary-text-color,#5e5e5e),
            color-mix(in srgb, var(--secondary-text-color,#9b9b9b) 90%, white));
        }
        .tile-name {display:grid;gap:8px;margin-inline:4px;margin-block-end:8px;}
        .tile-name-mode {display:flex;align-items:center;justify-content:space-between;gap:8px;block-size:32px;}
        .tile-name-mode > span {font-size:14px;line-height:normal;}
        .tile-name vyp-ha-select {--ha-select-multiple-padding-bottom:0px;}
        .tile-name-custom {position:relative;block-size:56px;}
        .tile-name-custom > vyp-ha-field {block-size:56px;padding-block-end:0;}
        .tile-name-custom:has(.tile-name-reset) vyp-ha-field::part(input) {padding-inline-end:40px;}
        .tile-name vyp-ha-select::part(field) {box-sizing:border-box;min-block-size:56px;padding:12px;border-radius:4px;background:color-mix(in srgb,var(--primary-text-color,#212121) 5%,transparent);}
        .tile-name-composed {position:relative;}
        .tile-name-composed:has(.tile-name-reset) vyp-ha-select::part(field) {padding-inline-end:40px;}
        .tile-name-reset {position:absolute;inset-block-start:50%;inset-inline-end:12px;transform:translateY(-50%);display:grid;place-items:center;inline-size:24px;block-size:24px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--primary-text-color,#fff);cursor:pointer;}
        .tile-name-reset svg {inline-size:20px;block-size:20px;fill:currentColor;}
        .tile-name-reset:focus-visible {outline:2px solid var(--ha-color-focus,#989898);outline-offset:2px;}
        .tile-time-format {display:flex; gap:12px;}
        .tile-time-format > vyp-ha-select {flex:1; --vyp-ha-select-min-inline-size:0px;}
        .tile-optional-action {display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:8px;}
        .tile-configuration-fields > vyp-ha-menu {justify-self:start; max-inline-size:100%;}
        .tile-feature-row {box-sizing:border-box;display:flex;align-items:center;gap:8px;min-block-size:60px;margin-inline:4px;margin-block-start:4px;padding:7px 0;--ha-icon-button-size:36px;}
        .tile-feature-row > span {flex:1;min-inline-size:0;font-size:16px;font-weight:400;line-height:19px;}
        .tile-feature-grip {display:grid;place-items:center;flex:none;inline-size:24px;block-size:24px;padding:0;border:0;background:transparent;color:var(--secondary-text-color,#5e5e5e);cursor:grab;}
        .tile-feature-grip:focus-visible {outline:2px solid var(--ha-color-focus,#989898);outline-offset:0;}
        .tile-feature-grip svg {inline-size:24px;block-size:24px;fill:currentColor;}
        .tile-feature-row > vyp-ha-icon-button {color:var(--secondary-text-color,#5e5e5e);}
        .tile-feature-menu {margin-inline:4px;--vyp-ha-button-height:32px;--vyp-ha-button-padding:14px;--vyp-ha-button-icon-size:20px;--ha-font-size-m:14px;--ha-dropdown-font-size:14px;--vyp-ha-surface:var(--ha-color-fill-primary-normal-resting,#dff3fc);--vyp-ha-text:var(--ha-color-on-primary-normal,#006fae);--vyp-ha-border:transparent;}
        @media (max-height:600px) {.tile-feature-menu {--safe-area-inset-bottom:64px;}}
        .tile-feature-menu::part(trigger-button) {min-height:32px;min-width:0;--ha-color-fill-neutral-normal-resting:var(--ha-color-fill-primary-normal-hover,#c2e9fa);}
        .tile-feature-menu::part(trigger-surface) {padding-inline-start:10px;}
        .tile-configuration-fields:has(>.tile-feature-row) {row-gap:0;padding-block-start:12px;}
        .tile-configuration-fields:has(>.tile-feature-row) > .tile-feature-row {margin-block-start:0;}
        .tile-configuration-fields:has(>.tile-feature-row) > .tile-feature-menu {margin-block-start:8px;}
        .tile-configuration-fields:has(>.tile-feature-row) > vyp-ha-radio-group {margin-inline:4px;margin-block-start:24px;--vyp-ha-primary:var(--ha-color-primary-40,#009ac7);}
        .tile-content-layout {margin-inline:4px;margin-block-start:8px;--vyp-ha-primary:var(--ha-color-primary-40,#009ac7);}
        .tile-configuration-fields > vyp-ha-picker,
        .tile-configuration-fields > vyp-ha-switch,
        .tile-state-content {margin-inline:4px;}
        .tile-color::part(helper) {box-sizing:border-box;inline-size:100%;padding-inline:16px;font-size:12px;line-height:normal;letter-spacing:.4px;}
        .tile-content-fields > .tile-color {margin-block-start:8px;}
        .tile-configuration-fields > vyp-ha-switch {min-block-size:56px;}
        .tile-configuration-fields > vyp-ha-switch::part(row) {
          min-block-size:24px;block-size:24px;flex-direction:row-reverse;justify-content:space-between;
        }
        .tile-configuration-fields > vyp-ha-switch::part(input) {inset-inline-start:auto;inset-inline-end:0;}
        .tile-configuration-fields > vyp-ha-switch::part(label) {margin-inline-start:0;line-height:24px;}
        .tile-color + vyp-ha-switch,
        .tile-configuration-fields > vyp-ha-switch + vyp-ha-switch,
        .tile-state-content {margin-block-start:8px;}
        .tile-state-content {display:grid;gap:8px;font-size:14px;line-height:normal;}
        .tile-state-content > vyp-ha-select {padding:8px;--ha-select-multiple-padding-bottom:0px;}
        .tile-state-content vyp-ha-select::part(action) {gap:3px;padding-inline:8px;}
        .tile-feature-menu svg {inline-size:20px;block-size:20px;fill:currentColor;}
      </style>
      <vyp-ha-picker .state=${entityPickerState({label: copy.entity, locale, options: options.map(({id, label, description, iconPath}) =>
        ({id, label, description, iconPath})), labels: {placeholder: copy.selectEntity}, value: config.entity})}
        @ha-picker-request=${resetEntity}></vyp-ha-picker>
      ${disclosure('content', html`
        <div class="tile-name">
          <div class="tile-name-mode"><span id="tile-name-label">${copy.name}</span>
            <vyp-ha-button-toggle-group .state=${buttonToggleGroupState({label: copy.name, size: 'small', nowrap: true,
              options: [{value: 'composed', label: copy.composed}, {value: 'custom', label: copy.custom}]})}
              .value=${customName ? 'custom' : 'composed'}
              @ha-button-toggle-request=${(event: ButtonToggleGroupEvent) => {
                if (event.detail.value === 'composed' && customName) update({name: ['device']});
                if (event.detail.value === 'custom' && !customName) update({name: ''});
              }}></vyp-ha-button-toggle-group>
          </div>
          ${customName ? html`<div class="tile-name-custom"><vyp-ha-field .state=${textFieldState({label: copy.name,
              placeholder: selected?.label ?? ''})} .value=${config.name}
            @ha-value-request=${(event: FieldValueEvent) => {
              const name = Array.from(event.detail.value.toWellFormed()).slice(0, 100).join('').replace(/[\u0000-\u001f\u007f-\u009f]/gu, '');
              update({name});
            }}></vyp-ha-field>${config.name.length ? restoreDefaultName() : nothing}</div>`
            : html`<div class="tile-name-composed"><vyp-ha-select role="toolbar" aria-labelledby="tile-name-label"
              .state=${selectState({label: copy.nameParts, options: nameParts.map(value =>
                ({value, label: copy[value], disabled: false})), mode: 'dropdown', clearable: true,
              multiple: true, chipLayout: 'inline', actionLabel: copy.add, reorderable: true, moveLabel: copy.move,
              searchLabel: copy.searchName, searchPlaceholder: copy.searchName})}
              .value=${config.name}
              @ha-select-request=${(event: SelectValueEvent) => update({name: event.detail.value as readonly NamePart[]})}>
            </vyp-ha-select>${config.name.length === 1 && config.name[0] === 'device' ? nothing : restoreDefaultName()}</div>`}
        </div>
        <vyp-ha-picker .state=${iconPickerState({label: copy.icon, locale, value: config.icon, options: icons(locale),
          labels: {placeholder: copy.selectIcon}})}
          @ha-picker-request=${(event: PickerEvent) => update({icon: event.detail.value})}></vyp-ha-picker>
        <vyp-ha-picker class="tile-color" .state=${colorPickerState({label: copy.color, description: copy.colorHelp,
          locale, value: config.color, labels: {placeholder: copy.stateColor}})}
          @ha-picker-request=${(event: PickerEvent) => update({color: event.detail.value})}></vyp-ha-picker>
        ${toggle(copy.image, config.showEntityPicture, showEntityPicture => update({showEntityPicture}))}
        ${toggle(copy.hideState, config.hideState, hideState => update(hideState ? {hideState, state_content: undefined} : {hideState}))}
        ${config.hideState ? nothing : html`<div class="tile-state-content"><span>${copy.stateContent}</span>${select<readonly ContentKey[]>(copy.stateContent,
          contentKeys.map(value => ({value, label: copy[value],
            disabled: (value === 'brightness' && !dimmable) || (value === 'current_position' && !isCover)})), selection,
          values => update({state_content: values.length > 1 ? values : values[0]}), true, copy.add)}</div>`}
        ${timeControls}
        <vyp-ha-radio-group class="tile-content-layout"
          .state=${radioGroupState({label: copy.contentLayout, appearance: 'illustrated', columns: 2, theme,
            options: [{value: 'horizontal', label: copy.horizontal, image: contentLayoutArtwork.horizontal},
              {value: 'vertical', label: copy.vertical, image: contentLayoutArtwork.vertical}]})}
          .value=${config.vertical ? 'vertical' : 'horizontal'}
          @ha-radio-group-request=${(event: RadioValueEvent) => {
            const vertical = event.detail.value === 'vertical';
            update(vertical ? {vertical, featurePosition: 'bottom'} : {vertical});
          }}></vyp-ha-radio-group>
      `)}
      ${disclosure('interactions', html`
        ${select(copy.tap, actionOptions('more'), config.tap, tap => update({tap}))}
        ${select(copy.iconTap, actionOptions(defaultIconAction), config.iconTap, iconTap => update({iconTap}))}
        ${extraActions.map(key => config[key] === undefined ? nothing : html`
          <div class="tile-optional-action">
            ${select(copy[key], actionOptions('none'), config[key]!, action => update({[key]: action}))}
            <vyp-ha-button .state=${buttonState({label: `${copy.removeAction} ${copy[key]}`, variant: 'plain', iconOnly: true})}
              @ha-press-request=${() => update({[key]: undefined})}>
              <svg slot="leading" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                <path d="M6 19C6 20.1 6.9 21 8 21H16C17.1 21 18 20.1 18 19V7H6V19M19 4H15.5L14.5 3H9.5L8.5 4H5V6H19V4Z"></path>
              </svg>
            </vyp-ha-button>
          </div>`)}
        ${availableActions.length ? html`<vyp-ha-menu .state=${menuState({label: copy.addAction, trigger: 'button',
          open: actionMenuOpen, items: availableActions.map(id => ({id, label: copy[id]}))})}
          @ha-menu-request=${(event: MenuRequestEvent) => setActionMenuOpen(event.detail.open)}
          @ha-menu-select=${(event: MenuSelectEvent) => {
            const key = availableActions.find(action => action === event.detail.id);
            if (key) {
              event.preventDefault();
              update({[key]: 'default'});
            }
          }}></vyp-ha-menu>` : nothing}
      `)}
      ${disclosure('features', dimmable || isCover ? html`
        ${config.features.map(featureRow)}
        <vyp-ha-menu class="tile-feature-menu" .state=${menuState({label: copy.addFeature, trigger: 'button',
          open: featureMenuOpen, disabled: config.features.length >= 16,
          items: featureChoices.map(feature => ({id: feature.type, label: feature.label}))})}
          @ha-menu-request=${(event: MenuRequestEvent) => setFeatureMenuOpen(event.detail.open)}
          @ha-menu-select=${(event: MenuSelectEvent) => {
            const feature = featureChoices.find(option => option.type === event.detail.id);
            if (feature && config.features.length < 16) {
              event.preventDefault();
              update({features: [...config.features, {type: feature.type}]});
            }
          }}><svg slot="trigger-leading" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H13V19H11V13H5V11H11V5H13V11H19V13Z"></path></svg></vyp-ha-menu>
        ${config.features.length ? html`<vyp-ha-radio-group class="tile-feature-position"
          .state=${radioGroupState({label: copy.position, appearance: 'illustrated', columns: 2, theme,
            options: [{value: 'bottom', label: copy.bottom, description: copy.bottomDescription, image: featureArtwork.bottom},
              {value: 'inline', label: copy.inline, description: copy.inlineDescription, image: featureArtwork.inline,
                disabled: config.vertical}]})}
          .value=${config.featurePosition} @ha-radio-group-request=${(event: RadioValueEvent) =>
            update({featurePosition: event.detail.value as TileConfiguration['featurePosition']})}></vyp-ha-radio-group>` : nothing}
      ` : html`<p>${copy.unavailableFeatures}</p>`)}
    </div>`;
}

export function renderConfiguredTile(config: TileConfiguration, locale: Locale, preview: TilePreview,
  update: (next: TilePreview) => void) {
  const item = tileExampleEntities(locale).find(option => option.id === config.entity);
  if (!item) return nothing;
  const copy = labels[locale];
  const isCover = item.id === 'cover.study';
  const label = typeof config.name === 'string' ? config.name.trim() : config.name.map(part => {
    switch (part) {
      case 'floor': return item.floor;
      case 'area': return item.description;
      case 'device':
      case 'entity': return item.label;
    }
  }).join(' ');
  const fallback = config.icon === null ? item.iconPath : icons(locale).find(option => option.id === config.icon)!.iconPath;
  const coverPhase = preview.availability ?? preview.cover;
  const position = preview.coverPosition;
  const coverPosition = position !== null && Number.isFinite(position)
    ? Math.max(0, Math.min(100, Math.round(position))) : null;
  const active = !preview.availability && (isCover ? !['closed', 'unknown', 'unavailable'].includes(coverPhase)
    : item.dimmable && preview.level !== 0);
  const picture = config.showEntityPicture ? item.picture : null;
  const tap = config.tap === 'default' ? 'more' : config.tap;
  const iconTap = config.iconTap === 'default' ? (item.dimmable ? 'toggle' : 'none') : config.iconTap;
  const enabled = (action: Action | undefined) => action === 'more' || action === 'toggle';
  const gestures = {hold: enabled(config.hold), doubleTap: enabled(config.doubleTap)};
  const iconGestures = {hold: enabled(config.iconHold), doubleTap: enabled(config.iconDoubleTap)};
  const bodyActions = {tap, hold: config.hold, 'double-tap': config.doubleTap};
  const iconActions = {tap: iconTap, hold: config.iconHold, 'double-tap': config.iconDoubleTap};
  const state: StateDisplayValue = preview.availability ? {kind: preview.availability}
    : item.dimmable ? {kind: 'binary', value: active}
      : isCover ? coverPhase === 'unknown' || coverPhase === 'unavailable' ? {kind: coverPhase}
        : {kind: 'text', value: copy.coverStates[coverPhase]}
        : {kind: 'number', value: examplePowerReading, unit: 'W', precision: 1};
  const format = config.time_format ?? 'relative';
  const automaticContent: readonly ContentKey[] = item.dimmable ? ['brightness'] : isCover ? ['state', 'current_position'] : ['state'];
  const selection = config.state_content === undefined ? automaticContent : selectedContent(config);
  const content = selection.flatMap<StateDisplayValue>(key => {
    if (key === 'state') return [state];
    if (key === 'brightness') return item.dimmable && active
      ? [{kind: 'number', value: preview.level, unit: '%', precision: 0}] : [];
    if (key === 'current_position') return isCover && active && coverPosition !== null
      ? [{kind: 'number', value: coverPosition, unit: '%', precision: 0}] : [];
    const value = key === 'last_changed' ? preview.lastChanged : preview.lastUpdated;
    return [{kind: 'timestamp', value, format}];
  });
  const changeLevel = (level: number) => {
    const lastUpdated = Date.now();
    const lastChanged = active === (level !== 0) ? preview.lastChanged : lastUpdated;
    update({...preview, level, lastUpdated, lastChanged});
  };
  const changeCover = (cover: CoverPhase, coverPosition: number | null) => {
    const lastUpdated = Date.now();
    const lastChanged = cover === preview.cover ? preview.lastChanged : lastUpdated;
    update({...preview, cover, coverPosition, lastChanged, lastUpdated});
  };
  const color = config.color && (config.color.startsWith('#') ? config.color : `var(--${config.color}-color)`);
  const favoriteColors = (preview.favoriteColors ?? sampleFavoriteColors).filter(value => /^#[0-9a-f]{6}$/iu.test(value));
  const tileFeature = (feature: TileFeature, index: number) => {
    const inline = index === 0 && config.featurePosition === 'inline';
    const slot = inline ? 'inline-features' : nothing;
    if (feature.type === 'light-brightness') return html`<vyp-ha-slider slot=${slot}
      style=${styleMap({'--control-slider-color': 'var(--tile-color)', '--control-slider-background': 'var(--tile-color)',
        '--control-slider-thickness': inline ? '42px' : null})}
      .state=${sliderState({label: copy.brightness, min: 0, max: 100, locale, unit: '%', appearance: 'control'})}
      .value=${preview.level} @ha-slider-request=${(event: SliderEvent) => changeLevel(event.detail.value)}></vyp-ha-slider>`;
    if (feature.type === 'cover-open-close') return html`<vyp-ha-cover-controls slot=${slot}
      .state=${coverControlsState({id: item.id, phase: coverPhase, position: coverPhase === 'closed' ? 0 : coverPosition, labels: copy.coverLabels})}
      @ha-cover-request=${({detail: {action}}: CoverEvent) => {
        const cover = action === 'open' ? 'opening' : action === 'close' ? 'closing'
          : preview.cover === 'closed' ? 'closed' : 'open';
        changeCover(cover, action === 'open' ? (coverPosition || 45) : coverPosition);
      }}></vyp-ha-cover-controls>`;
    if (feature.type === 'cover-position') {
      const featureColor = 'var(--tile-color, var(--state-cover-open-color, var(--state-cover-active-color, var(--state-active-color, var(--primary-color, #00639c)))))';
      return html`<vyp-ha-slider slot=${slot} style=${styleMap({
        '--control-slider-color': featureColor, '--control-slider-background': featureColor,
        '--control-slider-thickness': inline ? 'var(--ha-space-9, 36px)' : 'var(--feature-height, 42px)',
        '--control-slider-border-radius': 'var(--feature-border-radius, var(--ha-border-radius-lg, 12px))',
      })}
        .state=${sliderState({label: copy.coverPosition, locale, unit: '%', appearance: 'control', inverted: true, showHandle: true})}
        .value=${active ? coverPosition ?? 0 : 0} .disabled=${coverPhase === 'unavailable'}
        @ha-slider-commit=${({detail: {value}}: SliderEvent) => changeCover(value === 0 ? 'closed' : 'open', value)}></vyp-ha-slider>`;
    }
    if (feature.type === 'light-color') {
      const controls = feature.controls ?? 'hue';
      const hue = typeof preview.hue === 'number' && Number.isFinite(preview.hue)
        ? Math.max(0, Math.min(360, preview.hue)) : 180;
      const saturation = typeof preview.saturation === 'number' && Number.isFinite(preview.saturation)
        ? Math.max(0, Math.min(100, preview.saturation)) : 70;
      const activeColorControl = controls === 'saturation' ? 'saturation'
        : controls === 'hue_saturation' ? preview.activeColorControl?.[index] ?? 'hue' : 'hue';
      const saturationGradient = `linear-gradient(to right,hsl(${hue} 0% 100%),hsl(${hue} 100% 50%))`;
      const hueGradient = `linear-gradient(to right,hsl(${hue - 60} 100% 50%),hsl(${hue} 100% 50%),hsl(${hue + 60} 100% 50%))`;
      const hueSlider = html`<vyp-ha-slider style="flex:1;--control-slider-thickness:42px;--control-slider-border-radius:12px"
        .state=${sliderState({label: copy.hue, min: 0, max: 360, locale, unit: '°', appearance: 'scrubber', withTooltip: false})}
        .value=${hue} @ha-slider-request=${(event: SliderEvent) => update({...preview, hue: event.detail.value})}></vyp-ha-slider>`;
      const saturationSlider = html`<vyp-ha-slider style=${styleMap({'flex': '1', '--control-slider-background': saturationGradient,
        '--control-slider-thickness': '42px', '--control-slider-border-radius': '12px'})}
        .state=${sliderState({label: copy.saturation, min: 0, max: 100, locale, unit: '%', appearance: 'cursor'})}
        .value=${saturation} @ha-slider-request=${(event: SliderEvent) => update({...preview, saturation: event.detail.value})}></vyp-ha-slider>`;
      const modeButton = (mode: 'hue' | 'saturation') => html`<vyp-ha-button class="tile-color-mode-button"
        style=${styleMap({'--tile-color-mode-fill': mode === 'hue' ? hueGradient : saturationGradient})}
        .state=${buttonState({label: mode === 'hue' ? copy.hue : copy.saturation, variant: 'plain', iconOnly: true})}
        @ha-press-request=${() => update({...preview, activeColorControl: {...preview.activeColorControl, [index]: mode}})}></vyp-ha-button>`;
      return html`<div slot=${slot} class="tile-color-feature" ?data-combined=${controls === 'hue_saturation'}>
        ${controls === 'hue_saturation' ? activeColorControl === 'hue'
          ? html`${hueSlider}${modeButton('saturation')}` : html`${modeButton('hue')}${saturationSlider}`
          : activeColorControl === 'hue' ? hueSlider : saturationSlider}
      </div>`;
    }
    if (feature.type === 'light-color-temp') {
      const requestedMin = preview.temperatureMinKelvin ?? DEFAULT_MIN_KELVIN;
      const requestedMax = preview.temperatureMaxKelvin ?? DEFAULT_MAX_KELVIN;
      const validRange = Number.isFinite(requestedMin) && Number.isFinite(requestedMax)
        && requestedMin > 0 && requestedMin < requestedMax && Number.isFinite(requestedMax - requestedMin);
      const min = validRange ? requestedMin : DEFAULT_MIN_KELVIN;
      const max = validRange ? requestedMax : DEFAULT_MAX_KELVIN;
      const requestedTemperature = preview.temperature === null ? min : preview.temperature ?? 3049;
      const temperatureKnown = preview.temperature !== null && Number.isFinite(requestedTemperature);
      const temperature = temperatureKnown
        ? Math.max(min, Math.min(max, requestedTemperature)) : min;
      return html`<div slot=${slot} class="tile-temperature-feature">
        <vyp-ha-slider style=${styleMap({'flex': '1',
          '--control-slider-background': colorTemperatureGradient(min, max),
          '--control-slider-thickness': '42px', '--control-slider-border-radius': '12px',
          '--control-slider-inset-shadow': 'inset 0 1px 3px rgba(0,0,0,.08)'})}
          .state=${sliderState({label: copy.colorTemperature, min, max, locale, unit: 'K', appearance: 'cursor',
            valueKnown: temperatureKnown})}
          .value=${temperature}
          @ha-slider-request=${(event: SliderEvent) => update({...preview, temperature: event.detail.value})}></vyp-ha-slider>
        <span class="tile-temperature-value">${temperatureKnown ? `${temperature} K` : '—'}</span></div>`;
    }
    if (feature.type === 'light-color-favorites') return html`<vyp-ha-favorite-colors slot=${slot}
      class="tile-favorite-feature"
      .state=${favoriteColorsState({colors: favoriteColors, label: copy.lightColorFavorites,
        actionLabel: copy.favoriteAction, disabled: preview.availability === 'unavailable'})}
      @ha-favorite-color-request=${({detail}: FavoriteColorEvent) => update({...preview, favorite: detail.index})}
    ></vyp-ha-favorite-colors>`;
    return html`<div slot=${slot} class="tile-toggle-feature"><vyp-ha-switch class="tile-control-toggle" ?data-on=${active}
      .state=${switchState({label: copy.toggle, labelHidden: true})}
      .checked=${active} @ha-switch-request=${(event: SwitchChangeEvent) => changeLevel(event.detail.checked ? 55 : 0)}></vyp-ha-switch>
      <svg class="tile-control-toggle-icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d=${item.iconPath}></path></svg>
    </div>`;
  };
  const defaultActiveColor = item.dimmable && active
    ? 'var(--state-light-active-color, var(--state-active-color, #ffc107))' : undefined;
  const inlineCount = config.featurePosition === 'inline' ? 1 : 0;
  const inlineFeature = inlineCount ? config.features.slice(0, 1).map(tileFeature) : nothing;
  const belowFeatures = config.features.slice(inlineCount).map((feature, index) => tileFeature(feature, index + inlineCount));
  const below = belowFeatures.length
    ? html`<vyp-ha-tile-features position=${config.featurePosition}>${belowFeatures}</vyp-ha-tile-features>` : nothing;
  return html`<vyp-ha-tile slot="tile" style=${styleMap({'--tile-color': color ?? defaultActiveColor})}
    .state=${tileState({id: item.id, label: label || item.label, iconPath: fallback, layout: config.vertical ? 'vertical' : 'horizontal',
      actionable: tap !== 'none', gestures, iconGestures, active, iconTap: iconTap !== 'none',
      iconLabel: iconTap !== 'none' ? copy[iconTap] : (iconGestures.hold || iconGestures.doubleTap ? copy.icon : ''),
      display: config.hideState ? null : stateDisplayState({locale, state, content: content.length ? content : [state], timeZone: 'Europe/Madrid'})})}
    @ha-tile-request=${(event: TileEvent) => {
      const actions = event.detail.kind === 'tile' ? bodyActions : iconActions;
      const action = actions[event.detail.gesture ?? 'tap'];
      if (action === 'more') update({...preview, showInfo: !preview.showInfo});
      else if (action === 'toggle') changeLevel(active ? 0 : 55);
    }}>
      ${picture ? html`<img slot="icon" alt="" src=${picture}>` : nothing}
      ${inlineFeature}
      ${below}
      ${preview.showInfo ? html`<div role="status">${copy.previewInfo}</div>` : nothing}
    </vyp-ha-tile>`;
}
