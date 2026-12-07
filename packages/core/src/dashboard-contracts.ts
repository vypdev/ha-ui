import {presentationText} from './presentation-text.js';
import {interactiveRowState} from './interactive-row-contracts.js';
import {formatDashboardTimestamp, stateTimestampFormats, type StateTimestamp, type StateTimestampFormat} from './dashboard-timestamps.js';

export {stateTimestampFormats};
export type {StateTimestamp, StateTimestampFormat};

export type StateDisplayValue =
  | Readonly<{kind: 'number'; value: number; unit: string; precision: number | null}>
  | Readonly<{kind: 'text'; value: string}>
  | Readonly<{kind: 'binary'; value: boolean}>
  | StateTimestamp
  | Readonly<{kind: 'unknown' | 'unavailable'}>;

export interface StateDisplayState {
  readonly locale: string;
  readonly state: StateDisplayValue;
  readonly content?: readonly StateDisplayValue[];
  readonly timeZone?: string;
  readonly clock?: '12' | '24';
  readonly firstWeekday?: number;
  readonly now?: number;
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

function isTimestampFormat(raw: unknown): raw is typeof stateTimestampFormats[number] {
  return stateTimestampFormats.some(format => format === raw);
}

export function stateTimestampFormat(raw: unknown): StateTimestampFormat {
  if (isTimestampFormat(raw)) return raw;
  const {type, style} = record(raw, ['type', 'style']);
  if (!isTimestampFormat(type) || (style !== undefined && style !== 'short' && style !== 'long')) throw new DashboardInputError();
  return Object.freeze(style === undefined ? {type} : {type, style});
}

function epochMillis(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || Math.abs(raw) > 8_640_000_000_000_000) throw new DashboardInputError();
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
    case 'timestamp': {
      const {value, format = 'relative'} = record(raw, ['kind', 'value', 'format']);
      return Object.freeze({kind, value: epochMillis(value), format: stateTimestampFormat(format)});
    }
    case 'unknown':
    case 'unavailable':
      record(raw, ['kind']);
      return Object.freeze({kind});
    default:
      throw new DashboardInputError();
  }
}

function readContent(raw: unknown): readonly StateDisplayValue[] {
  if (!Array.isArray(raw) || raw.length > 16 || Reflect.ownKeys(raw).length !== raw.length + 1) throw new DashboardInputError();
  return Object.freeze(Array.from({length: raw.length}, (_, index) => {
    const entry = Object.getOwnPropertyDescriptor(raw, index);
    if (!entry || !('value' in entry)) throw new DashboardInputError();
    return readValue(entry.value);
  }));
}

export function stateDisplayState(raw: unknown): StateDisplayState {
  const {locale = 'en', state, labels = {}, content, timeZone, clock, firstWeekday, now} =
    record(raw, ['locale', 'state', 'labels', 'content', 'timeZone', 'clock', 'firstWeekday', 'now']);
  let language: Intl.Locale;
  let zone: string | undefined;
  try {
    language = new Intl.Locale(contents(locale, 48));
    if (timeZone !== undefined) {
      zone = contents(timeZone, 64);
      new Intl.DateTimeFormat(language.toString(), {timeZone: zone});
    }
  } catch {
    throw new DashboardInputError();
  }
  if (clock !== undefined && clock !== '12' && clock !== '24') throw new DashboardInputError();
  if (firstWeekday !== undefined && (typeof firstWeekday !== 'number' || !Number.isInteger(firstWeekday)
    || firstWeekday < 0 || firstWeekday > 6)) throw new DashboardInputError();
  const defaults = language.language === 'es' ? spanish : english;
  const copy = record(labels, Object.keys(defaults));
  return Object.freeze({
    locale: language.toString(), state: readValue(state),
    ...(content !== undefined && {content: readContent(content)}),
    ...(zone !== undefined && {timeZone: zone}), ...(clock !== undefined && {clock}),
    ...(firstWeekday !== undefined && {firstWeekday}), ...(now !== undefined && {now: epochMillis(now)}),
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

export type CoverAction = 'open' | 'stop' | 'close';
export type CoverPhase = 'open' | 'opening' | 'closed' | 'closing' | 'unknown' | 'unavailable';
export type CoverDeviceClass = 'awning' | 'curtain' | 'door' | 'gate' | 'other';
export type CoverIntent = Readonly<{id: string; action: CoverAction}>;

export interface CoverControlsState {
  readonly id: string;
  readonly phase: CoverPhase;
  readonly position: number | null;
  readonly assumed: boolean;
  readonly deviceClass: CoverDeviceClass;
  readonly actions: Readonly<Record<CoverAction, boolean>>;
  readonly labels: Readonly<Record<CoverAction | 'group', string>>;
}

export function coverControlsState(raw: unknown): CoverControlsState {
  const {id, phase, position = null, assumed = false, deviceClass = 'other', actions = {}, labels = {}} =
    record(raw, ['id', 'phase', 'position', 'assumed', 'deviceClass', 'actions', 'labels']);
  if (phase !== 'open' && phase !== 'opening' && phase !== 'closed' && phase !== 'closing' &&
      phase !== 'unknown' && phase !== 'unavailable') throw new DashboardInputError();
  if (deviceClass !== 'awning' && deviceClass !== 'curtain' && deviceClass !== 'door' && deviceClass !== 'gate' &&
      deviceClass !== 'other') throw new DashboardInputError();
  if (position !== null && (typeof position !== 'number' || !Number.isInteger(position) || position < 0 || position > 100)) {
    throw new DashboardInputError();
  }
  const {open = true, stop = true, close = true} = record(actions, ['open', 'stop', 'close']);
  const copy = record(labels, ['group', 'open', 'stop', 'close']);
  return Object.freeze({
    id: commandId(id), phase, position, assumed: boolean(assumed), deviceClass,
    actions: Object.freeze({open: boolean(open), stop: boolean(stop), close: boolean(close)}),
    labels: Object.freeze({
      group: contents(copy.group ?? 'Cover controls', 96), open: contents(copy.open ?? 'Open', 96),
      stop: contents(copy.stop ?? 'Stop', 96), close: contents(copy.close ?? 'Close', 96),
    }),
  });
}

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
  const {locale, labels, state, content = [state], now = Date.now()} = raw;
  return content.map(value => {
    switch (value.kind) {
      case 'text': return value.value;
      case 'binary': return value.value ? labels.on : labels.off;
      case 'unknown':
      case 'unavailable': return labels[value.kind];
      case 'number': return formatNumberWithUnit(value.value, locale, value.unit, value.precision);
      case 'timestamp': return formatDashboardTimestamp(value, raw, now);
    }
  }).join(' · ');
}
