import {presentationText} from './presentation-text.js';
import {interactiveRowState} from './interactive-row-contracts.js';

export type StateDisplayValue =
  | Readonly<{kind: 'number'; value: number; unit: string; precision: number | null}>
  | Readonly<{kind: 'text'; value: string}>
  | Readonly<{kind: 'binary'; value: boolean}>
  | Readonly<{kind: 'unknown' | 'unavailable'}>;

export interface StateDisplayState {
  readonly locale: string;
  readonly state: StateDisplayValue;
  readonly labels: Readonly<{on: string; off: string; unknown: string; unavailable: string}>;
}

export class DashboardInputError extends Error {
  readonly code = 'invalid_dashboard_presentation';
  constructor() {
    super('invalid_dashboard_presentation');
    this.name = 'DashboardInputError';
  }
}

const english = {on: 'On', off: 'Off', unknown: 'Unknown', unavailable: 'Unavailable'};
const spanish = {on: 'Encendido', off: 'Apagado', unknown: 'Desconocido', unavailable: 'No disponible'};
const percentWithBlank = new Set(['cs', 'de', 'fi', 'fr', 'sk', 'sv']);

function record(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new DashboardInputError();
  const result: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new DashboardInputError();
    result[key] = descriptor.value;
  }
  return result;
}

function contents(raw: unknown, max: number, empty = false): string {
  if (!presentationText(raw, max, empty)) throw new DashboardInputError();
  return raw;
}

function readValue(raw: unknown): StateDisplayValue {
  if (typeof raw !== 'object' || raw === null) throw new DashboardInputError();
  const kind = Object.getOwnPropertyDescriptor(raw, 'kind')?.value;
  switch (kind) {
    case 'number': {
      const {value, unit = '', precision = null} = record(raw, ['kind', 'value', 'unit', 'precision']);
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new DashboardInputError();
      if (precision !== null && (typeof precision !== 'number' || !Number.isInteger(precision) || precision < 0 || precision > 20)) {
        throw new DashboardInputError();
      }
      return Object.freeze({kind, value, unit: contents(unit, 24, true), precision});
    }
    case 'text': {
      const {value} = record(raw, ['kind', 'value']);
      return Object.freeze({kind, value: contents(value, 256)});
    }
    case 'binary': {
      const {value} = record(raw, ['kind', 'value']);
      if (typeof value !== 'boolean') throw new DashboardInputError();
      return Object.freeze({kind, value});
    }
    case 'unknown':
    case 'unavailable':
      record(raw, ['kind']);
      return Object.freeze({kind});
    default:
      throw new DashboardInputError();
  }
}

export function stateDisplayState(raw: unknown): StateDisplayState {
  const {locale = 'en', state, labels = {}} = record(raw, ['locale', 'state', 'labels']);
  let language: Intl.Locale;
  try {
    language = new Intl.Locale(contents(locale, 48));
  } catch {
    throw new DashboardInputError();
  }
  const defaults = language.language === 'es' ? spanish : english;
  const copy = record(labels, Object.keys(defaults));
  return Object.freeze({
    locale: language.toString(), state: readValue(state),
    labels: Object.freeze({
      on: contents(copy.on ?? defaults.on, 96), off: contents(copy.off ?? defaults.off, 96),
      unknown: contents(copy.unknown ?? defaults.unknown, 96), unavailable: contents(copy.unavailable ?? defaults.unavailable, 96),
    }),
  });
}

export interface TileState {
  readonly id: string;
  readonly label: string;
  readonly display: StateDisplayState | null;
  readonly iconPath: string | null;
  readonly iconLabel: string;
  readonly layout: 'horizontal' | 'vertical';
  readonly active: boolean;
  readonly selected: boolean | null;
  readonly actionable: boolean;
  readonly disabled: boolean;
  readonly gestures?: TileGestures;
  readonly iconGestures?: TileGestures;
  readonly iconTap?: boolean;
}

export interface TileGestures {
  readonly hold?: boolean;
  readonly doubleTap?: boolean;
}

export interface HeadingState {
  readonly id: string;
  readonly label: string;
  readonly level: 2 | 3 | 4 | 5 | 6;
  readonly size: 'title' | 'subtitle';
  readonly iconPath: string | null;
  readonly actionable: boolean;
  readonly disabled: boolean;
}

export type TileGesture = 'hold' | 'double-tap';
export type TileIntent = Readonly<{kind: 'tile' | 'tile-icon'; id: string; gesture?: TileGesture}>;
export type HeadingIntent = Readonly<{kind: 'heading'; id: string}>;
export type DashboardIntent = TileIntent | HeadingIntent;

function commandId(raw: unknown): string {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/u.test(raw)) throw new DashboardInputError();
  return raw;
}

function boolean(raw: unknown): boolean {
  if (typeof raw !== 'boolean') throw new DashboardInputError();
  return raw;
}

function decorativePath(raw: unknown): string | null {
  try {
    return interactiveRowState({id: 'dashboard-icon', label: 'Icon', iconPath: raw}).iconPath;
  } catch {
    throw new DashboardInputError();
  }
}

function tileGestures(raw: unknown): TileGestures | undefined {
  if (raw === undefined) return undefined;
  const {hold = false, doubleTap = false} = record(raw, ['hold', 'doubleTap']);
  const checked = {hold: boolean(hold), doubleTap: boolean(doubleTap)};
  return checked.hold || checked.doubleTap ? Object.freeze(checked) : undefined;
}

export function tileState(raw: unknown): TileState {
  const {id, label, display = null, iconPath = null, iconLabel = '', layout = 'horizontal',
    active = false, selected = null, actionable = false, disabled = false, gestures, iconGestures, iconTap} =
    record(raw, ['id', 'label', 'display', 'iconPath', 'iconLabel', 'layout', 'active', 'selected', 'actionable', 'disabled',
      'gestures', 'iconGestures', 'iconTap']);
  if (layout !== 'horizontal' && layout !== 'vertical') throw new DashboardInputError();
  const path = decorativePath(iconPath);
  const actionLabel = contents(iconLabel, 192, true);
  const bodyGestures = tileGestures(gestures);
  const checkedIconGestures = tileGestures(iconGestures);
  if (actionLabel && path === null) throw new DashboardInputError();
  if (checkedIconGestures && !actionLabel) throw new DashboardInputError();
  return Object.freeze({
    id: commandId(id), label: contents(label, 192), display: display === null ? null : stateDisplayState(display),
    iconPath: path, iconLabel: actionLabel, layout, active: boolean(active), selected: selected === null ? null : boolean(selected),
    actionable: boolean(actionable), disabled: boolean(disabled),
    ...(bodyGestures && {gestures: bodyGestures}), ...(checkedIconGestures && {iconGestures: checkedIconGestures}),
    ...(iconTap === undefined ? undefined : {iconTap: boolean(iconTap)}),
  });
}

export function headingState(raw: unknown): HeadingState {
  const {id, label, size = 'title', level = size === 'subtitle' ? 3 : 2, iconPath = null, actionable = false, disabled = false} =
    record(raw, ['id', 'label', 'size', 'level', 'iconPath', 'actionable', 'disabled']);
  if (size !== 'title' && size !== 'subtitle') throw new DashboardInputError();
  if (level !== 2 && level !== 3 && level !== 4 && level !== 5 && level !== 6) throw new DashboardInputError();
  return Object.freeze({
    id: commandId(id), label: contents(label, 192), level, size, iconPath: decorativePath(iconPath),
    actionable: boolean(actionable), disabled: boolean(disabled),
  });
}

export function dashboardIntent(raw: unknown): DashboardIntent {
  const candidate = record(raw, ['kind', 'id', 'gesture']);
  const {kind, id, gesture} = candidate;
  const gestured = Object.hasOwn(candidate, 'gesture');
  if (kind === 'heading' && !gestured) return Object.freeze({kind, id: commandId(id)});
  if (kind === 'tile' || kind === 'tile-icon') {
    if (!gestured) return Object.freeze({kind, id: commandId(id)});
    if (gesture === 'hold' || gesture === 'double-tap') return Object.freeze({kind, id: commandId(id), gesture});
  }
  throw new DashboardInputError();
}

export function tileIntent(raw: unknown): TileIntent {
  const event = dashboardIntent(raw);
  if (event.kind === 'heading') throw new DashboardInputError();
  return event;
}

export function headingIntent(raw: unknown): HeadingIntent {
  const event = dashboardIntent(raw);
  if (event.kind !== 'heading') throw new DashboardInputError();
  return event;
}

export function formatNumberWithUnit(value: number, locale: string, unit: string, precision: number | null): string {
  const digits = precision === null
    // A JavaScript number needs at most 17 significant decimal digits to retain its value.
    ? {maximumSignificantDigits: 17}
    : {minimumFractionDigits: precision, maximumFractionDigits: precision};
  const amount = new Intl.NumberFormat(locale, digits).format(value);
  if (!unit) return amount;
  const blank = unit === '°' || (unit === '%' && !percentWithBlank.has(new Intl.Locale(locale).language)) ? '' : '\u00a0';
  return amount + blank + unit;
}

export function formatStateDisplay(raw: StateDisplayState): string {
  const {locale, state, labels} = raw;
  switch (state.kind) {
    case 'text': return state.value;
    case 'binary': return state.value ? labels.on : labels.off;
    case 'unknown':
    case 'unavailable': return labels[state.kind];
    case 'number': return formatNumberWithUnit(state.value, locale, state.unit, state.precision);
  }
}
