import type {HomeAssistantCondition} from '@vypdev/ha-ui/visibility-contracts';

export const serverKinds = ['template', 'sun', 'zone', 'device'] as const;
export type SunEvent = 'sunrise' | 'sunset';
export type SunBoundary = 'before' | 'after';
export type SunMode = SunBoundary | 'between';
export type SunRule = {
  readonly condition: 'sun';
  readonly before: SunEvent | null;
  readonly after: SunEvent | null;
  readonly before_offset: number | null;
  readonly after_offset: number | null;
};
export type DeviceRule = {
  readonly condition: 'device';
  readonly device_id: string;
  readonly capability: Readonly<Record<string, unknown>> & {
    readonly domain: string;
    readonly type: string;
  };
};
export type ServerRule = SunRule | DeviceRule
  | {readonly condition: 'zone'; readonly entity_id: string; readonly zone: string}
  | {readonly condition: 'template'; readonly value_template: string; readonly testing: boolean};

export function newServerRule(condition: ServerRule['condition']): ServerRule {
  switch (condition) {
    case 'template': return {condition, value_template:'', testing:false};
    case 'sun': return {condition, before:'sunrise', after:null, before_offset:null, after_offset:null};
    case 'zone': return {condition, entity_id:'', zone:''};
    case 'device': return {condition, device_id:'', capability:{domain:'', type:''}};
  }
}

export function sunMode(rule: SunRule): SunMode {
  return rule.after ? rule.before ? 'between' : 'after' : 'before';
}

export function withSunMode(rule: SunRule, mode: SunMode): SunRule {
  return {...rule,
    before:mode === 'after' ? null : rule.before ?? 'sunrise',
    before_offset:mode === 'after' ? null : rule.before_offset,
    after:mode === 'before' ? null : rule.after ?? 'sunset',
    after_offset:mode === 'before' ? null : rule.after_offset,
  };
}

function invalid(): never {throw new Error('Invalid server condition');}

function text(value: unknown, maximum: number): string {
  const raw = value ?? '';
  if (typeof raw !== 'string' || raw.length > maximum || !raw.isWellFormed()) invalid();
  return raw;
}

function entity(value: unknown): string {
  const id = text(value, 255);
  if (id && !/^[a-z0-9_]+\.[a-z0-9_]+$/u.test(id)) invalid();
  return id;
}

function readSunEvent(value: unknown): SunEvent | null {
  if (value == null) return null;
  if (value === 'sunrise' || value === 'sunset') return value;
  return invalid();
}

function seconds(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER) return value;
  if (typeof value !== 'string') invalid();
  const match = /^([+-]?)(\d{1,9}):([0-5]\d):([0-5]\d(?:\.\d{1,3})?)$/u.exec(value);
  if (!match) invalid();
  const [,sign,hours,minutes,sec] = match;
  return (sign === '-' ? -1 : 1) * (Number(hours)*3600 + Number(minutes)*60 + Number(sec));
}

export function readServerRule(condition: ServerRule['condition'], raw: Readonly<Record<string, unknown>>): ServerRule {
  switch (condition) {
    case 'template': return {condition,value_template:text(raw.value_template,8192),testing:false};
    case 'sun': return {condition,before:readSunEvent(raw.before),after:readSunEvent(raw.after),
      before_offset:seconds(raw.before_offset),after_offset:seconds(raw.after_offset)};
    case 'zone': {
      const zone = entity(raw.zone);
      if (zone && !zone.startsWith('zone.')) invalid();
      return {condition,entity_id:entity(raw.entity_id),zone};
    }
    case 'device': {
      const {condition:_,device_id,domain,type,...options} = raw;
      return {condition,device_id:text(device_id,255),capability:{...options,domain:text(domain,100),type:text(type,100)}};
    }
  }
}

export function writeServerRule(rule: ServerRule): HomeAssistantCondition {
  switch (rule.condition) {
    case 'template': return {condition:'template',value_template:rule.value_template};
    case 'sun': {
      const {before,after,before_offset,after_offset} = rule;
      return {condition:'sun', ...(before && {before}), ...(after && {after}),
        ...(before && before_offset !== null && {before_offset}), ...(after && after_offset !== null && {after_offset})};
    }
    case 'zone': return {condition:'zone',entity_id:rule.entity_id,zone:rule.zone};
    case 'device': return {...rule.capability,condition:'device',device_id:rule.device_id};
  }
}

export function validServerRule(rule: ServerRule): boolean {
  switch (rule.condition) {
    case 'template': return !!rule.value_template.trim();
    case 'sun': return !!(rule.before || rule.after);
    case 'zone': return !!(rule.entity_id && rule.zone);
    case 'device': return !!(rule.device_id && rule.capability.domain && rule.capability.type);
  }
}
