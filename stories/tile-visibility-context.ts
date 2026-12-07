export const contextKinds = ['location', 'screen', 'time', 'user'] as const;
export const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Weekday = typeof weekdays[number];
const screenBreakpoints = [0,768,1024,1280];

export function queryForScreens(selection: readonly number[]): string {
  const ranges: Array<[number,number]> = [];
  for (const index of screenBreakpoints.keys()) {
    if (!selection.includes(index)) continue;
    const previous = ranges.at(-1);
    if (previous?.[1] === index - 1) previous[1] = index;
    else ranges.push([index,index]);
  }
  return ranges.map(([first,last]) => {
    const min = `(min-width: ${screenBreakpoints[first]}px)`;
    const upper = screenBreakpoints[last+1];
    return upper === undefined ? min : min + ` and (max-width: ${upper-1}px)`;
  }).join(', ');
}

export const screenQueries = screenBreakpoints.map((_,index) => queryForScreens([index]));
const screenSelections = new Map(Array.from({length:16}, (_,mask) => {
  const selection = [...screenBreakpoints.keys()].filter(index => mask & (1 << index));
  return [queryForScreens(selection),selection] as const;
}));

export function screensForQuery(query: string): readonly number[] | undefined {return screenSelections.get(query);}
export const targetKeys = ['entity_id', 'area_id', 'floor_id', 'label_id', 'device_id'] as const;
export type TargetKey = typeof targetKeys[number];
type TargetFields = Partial<Record<TargetKey, readonly string[]>>;
export interface LocationTarget extends TargetFields {readonly exclude?: TargetFields;}
export type LocationMatch = 'any_zone' | 'active_zone';

export type ContextRule =
  | {readonly condition: 'screen'; readonly media_query: string}
  | {readonly condition: 'time'; readonly after: string | null; readonly before: string | null; readonly weekdays: readonly Weekday[]}
  | {readonly condition: 'user'; readonly users: readonly string[]}
  | {readonly condition: 'location'; readonly target: LocationTarget | null; readonly locations: readonly string[] | null;
      readonly match_mode: LocationMatch; readonly away: boolean; readonly migratedFromLocations?: true};

type Location = {readonly state: string; readonly activeZone: string | null; readonly zones: readonly string[]};
export interface ViewerContext {
  readonly matchesMedia: (query: string) => boolean;
  readonly now: Date;
  readonly user: string | null;
  readonly location: Location | null;
  readonly registry: Readonly<Record<TargetKey, Readonly<Record<string, readonly string[]>>>>;
}

export const demoZones = {
  'zone.home':{name:'Home', passive:false},
  'zone.office':{name:'Office', passive:false},
  'zone.neighborhood':{name:'Neighborhood', passive:true},
};
export const demoZoneNames = Object.fromEntries(Object.entries(demoZones).map(([id, zone]) => [id, zone.name]));
export const demoLocationRegistry: ViewerContext['registry'] = {
  entity_id:Object.fromEntries(Object.keys(demoZones).map(id => [id, [id]])),
  area_id:{study:['zone.office']}, floor_id:{ground:['zone.home']}, label_id:{nearby:['zone.neighborhood']}, device_id:{},
};

export function newContextRule(condition: ContextRule['condition']): ContextRule {
  switch (condition) {
    case 'screen': return {condition, media_query:''};
    case 'time': return {condition, after:'08:00', before:'17:00', weekdays:[]};
    case 'user': return {condition, users:[]};
    case 'location': return {condition, target:{}, locations:null, match_mode:'any_zone', away:false};
  }
}

function invalid(): never {throw new Error('Invalid viewer condition');}

function ids(value: unknown): readonly string[] {
  const entries = typeof value === 'string' ? [value] : value;
  if (!Array.isArray(entries) || entries.length > 128 || entries.some(id => typeof id !== 'string' || !id || id.length > 255 || !id.isWellFormed())) invalid();
  return [...new Set(entries)];
}

function targetFields(value: unknown, allowExclusion: boolean): LocationTarget {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) invalid();
  const result: LocationTarget = {};
  for (const [key, items] of Object.entries(value)) {
    if (key === 'exclude' && allowExclusion) Object.assign(result, {exclude:targetFields(items, false)});
    else {
      const field = targetKeys.find(candidate => candidate === key);
      if (!field) invalid();
      result[field] = ids(items);
    }
  }
  return result;
}

function civilTime(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw !== 'string' || !/^\d{1,2}:\d{1,2}(:\d{1,2})?$/u.test(raw)) invalid();
  const [hours, minutes, seconds = '0'] = raw.split(':');
  if (Number(hours) > 23 || Number(minutes) > 59 || Number(seconds) > 59) invalid();
  return raw.split(':').map(value => value.padStart(2, '0')).join(':');
}

function isWeekday(value: string): value is Weekday {return weekdays.some(day => day === value);}

export function readContextRule(condition: ContextRule['condition'], raw: Record<string, unknown>): ContextRule {
  switch (condition) {
    case 'screen': {
      const query = raw.media_query ?? '';
      if (typeof query !== 'string' || query.length > 512 || !query.isWellFormed()) invalid();
      return {condition, media_query:query};
    }
    case 'time': {
      const days = ids(raw.weekdays ?? []);
      if (!Array.isArray(raw.weekdays ?? []) || !days.every(isWeekday)) invalid();
      return {condition, after:civilTime(raw.after), before:civilTime(raw.before), weekdays:days};
    }
    case 'user': {
      const users = raw.users ?? [];
      if (!Array.isArray(users)) invalid();
      return {condition, users:ids(users)};
    }
    case 'location': {
      const {target, locations, match_mode = 'any_zone', away = false} = raw;
      if ((match_mode !== 'any_zone' && match_mode !== 'active_zone') || typeof away !== 'boolean') invalid();
      if (locations != null && (!Array.isArray(locations) || target != null || raw.match_mode !== undefined)) invalid();
      return {condition, target:target == null ? null : targetFields(target, true), locations:locations == null ? null : ids(locations), match_mode, away};
    }
  }
}

export function writeContextRule(rule: ContextRule): object {
  switch (rule.condition) {
    case 'screen': return {condition:'screen', media_query:rule.media_query};
    case 'user': return {condition:'user', users:rule.users};
    case 'time': {
      const {after, before, weekdays:days} = rule;
      return {condition:'time', ...(after ? {after} : {}), ...(before ? {before} : {}), ...(days.length ? {weekdays:days} : {})};
    }
    case 'location': {
      const {target, locations, away, match_mode} = rule;
      return {condition:'location', ...(target ? {target} : {}), ...(target && match_mode === 'active_zone' ? {match_mode} : {}),
        ...(locations ? {locations} : {}), ...(away ? {away} : {})};
    }
  }
}

function seconds(time: string): number {
  const [hours, minutes, sec = 0] = time.split(':').map(Number);
  return hours * 3600 + minutes * 60 + sec;
}

function zonesFor(target: TargetFields, registry: ViewerContext['registry']): Set<string> {
  return new Set(targetKeys.flatMap(key => (target[key] ?? []).flatMap(id =>
    Object.hasOwn(registry[key], id) ? registry[key][id] : [])));
}

export function resolveContextZones(target: LocationTarget, registry: ViewerContext['registry']): ReadonlySet<string> {
  const selected = zonesFor(target, registry);
  for (const zone of zonesFor(target.exclude ?? {}, registry)) selected.delete(zone);
  return selected;
}

export function evaluateContextRule(rule: ContextRule, viewer?: ViewerContext): 'visible' | 'hidden' | 'unknown' | 'invalid' {
  switch (rule.condition) {
    case 'screen': return !rule.media_query ? 'hidden' : viewer ? outcome(viewer.matchesMedia(rule.media_query)) : 'unknown';
    case 'user': return viewer ? outcome(viewer.user !== null && rule.users.includes(viewer.user)) : 'unknown';
    case 'time': {
      const {after, before, weekdays:days} = rule;
      const start = after === null ? 0 : seconds(after);
      const end = before === null ? 86400 : seconds(before);
      if ((!after && !before && !days.length) || (after !== null && before !== null && start === end)) return 'invalid';
      if (!viewer) return 'unknown';
      const {now} = viewer;
      const day = weekdays[(now.getDay() + 6) % 7];
      const moment = now.getHours()*3600 + now.getMinutes()*60 + now.getSeconds() + now.getMilliseconds()/1000;
      return outcome((!days.length || days.includes(day)) && (start > end ? moment >= start || moment <= end : moment >= start && moment <= end));
    }
    case 'location': {
      if (!rule.target && !rule.locations && !rule.away) return 'invalid';
      if (!viewer) return 'unknown';
      const {location, registry} = viewer;
      if (!location) return 'hidden';
      if (rule.locations?.includes(location.state) || (rule.away && location.state === 'not_home')) return 'visible';
      if (!rule.target) return 'hidden';
      const selected = resolveContextZones(rule.target, registry);
      const candidates = rule.match_mode === 'active_zone' || !location.zones.length
        ? location.activeZone === null ? [] : [location.activeZone] : location.zones;
      return outcome(candidates.some(zone => selected.has(zone)));
    }
  }
}

function outcome(matches: boolean): 'visible' | 'hidden' {return matches ? 'visible' : 'hidden';}
