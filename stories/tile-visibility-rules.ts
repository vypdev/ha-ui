import {numberFieldValue} from '@vypdev/ha-ui/number-field-contracts';
import type {VisibilityEditorRequest, VisibilityReorderRequest} from '@vypdev/ha-ui/visibility-contracts';
import {contextKinds, evaluateContextRule, newContextRule, readContextRule, writeContextRule,
  type ContextRule, type ViewerContext} from './tile-visibility-context.js';
import {newServerRule, readServerRule, serverKinds, validServerRule, writeServerRule,
  type ServerRule, type SunRule} from './tile-visibility-server-rules.js';
import type {ServerConditionEvaluator} from './tile-visibility-server-demo.js';

export const ruleKinds = ['location', 'numeric_state', 'state', 'screen', 'time', 'user', ...serverKinds, 'and', 'or', 'not'] as const;
export type RuleKind = typeof ruleKinds[number];
type LogicalRuleKind = 'and' | 'or' | 'not';
export type VisibilityOutcome = 'visible' | 'hidden' | 'unknown' | 'invalid';

interface RuleIdentity {
  readonly id: string;
  readonly expanded: boolean;
}

export type ContextTileRule = RuleIdentity & ContextRule;
export type ServerTileRule = RuleIdentity & ServerRule;
export type NumericBound = 'above' | 'below';
export type NumericVisibilityRule = RuleIdentity & {
  readonly condition: 'numeric_state';
  readonly entity_id: string | null;
  readonly attribute: string | null;
  readonly above: number | string | null;
  readonly below: number | string | null;
  readonly entityLimits?: Readonly<Partial<Record<NumericBound, boolean>>>;
  readonly value_template?: string;
  readonly testing?: boolean;
};
export type TileVisibilityRule = ContextTileRule | ServerTileRule | NumericVisibilityRule | (RuleIdentity & (
  | {readonly condition: 'state'; readonly entity_id: string | null; readonly value: string; readonly compare: 'is' | 'is-not'}
  | {readonly condition: LogicalRuleKind; readonly conditions: readonly TileVisibilityRule[]}
));

export interface VisibilityReading {
  readonly state: string;
  readonly attributes: Readonly<Record<string, number>>;
}
export type VisibilityReadings = Readonly<Record<string, VisibilityReading>>;

export function isLogicalRule(rule: TileVisibilityRule): rule is Extract<TileVisibilityRule, {condition: LogicalRuleKind}> {
  return rule.condition === 'and' || rule.condition === 'or' || rule.condition === 'not';
}

export function isContextRule(rule: TileVisibilityRule): rule is ContextTileRule {
  return contextKinds.some(kind => kind === rule.condition);
}

export function isServerRule(rule: TileVisibilityRule): rule is ServerTileRule {
  return serverKinds.some(kind => kind === rule.condition);
}

export function activeViewerConditions(rules: readonly TileVisibilityRule[]): readonly (ContextRule | SunRule)[] {
  return rules.flatMap(rule => isLogicalRule(rule) ? activeViewerConditions(rule.conditions)
    : isContextRule(rule) || rule.condition === 'sun' ? [rule] : []);
}

function evaluateSet(condition: LogicalRuleKind, results: readonly VisibilityOutcome[]): VisibilityOutcome {
  if (results.includes('invalid')) return 'invalid';
  if (condition === 'or') {
    if (results.includes('visible')) return 'visible';
    return results.includes('unknown') ? 'unknown' : 'hidden';
  }
  if (results.includes('hidden')) return condition === 'not' ? 'visible' : 'hidden';
  if (results.includes('unknown')) return 'unknown';
  return condition === 'not' ? 'hidden' : 'visible';
}

export function evaluateTileRule(rule: TileVisibilityRule, readings: VisibilityReadings, viewer?: ViewerContext,
  evaluateServer?: ServerConditionEvaluator): VisibilityOutcome {
  if (isLogicalRule(rule)) return evaluateSet(rule.condition, rule.conditions.map(child => evaluateTileRule(child, readings, viewer, evaluateServer)));
  if (isContextRule(rule)) return evaluateContextRule(rule, viewer);
  if (isServerRule(rule)) return validServerRule(rule) ? evaluateServer?.(rule) ?? 'unknown' : 'invalid';
  if (rule.entity_id === null || (rule.condition === 'state' ? !rule.value : rule.above === null && rule.below === null)) {
    return 'invalid';
  }
  if (rule.condition === 'numeric_state' && rule.value_template?.trim()) return evaluateServer?.(rule) ?? 'unknown';
  const reading = readings[rule.entity_id];
  if (!reading) return 'unknown';
  if (rule.condition === 'state') {
    const matches = reading.state === rule.value;
    return (matches === (rule.compare === 'is')) ? 'visible' : 'hidden';
  }
  const source = rule.attribute === null ? reading.state : reading.attributes[rule.attribute];
  const value = numericReading(source);
  const minimum = readLimit(rule.above, readings, -Infinity);
  const maximum = readLimit(rule.below, readings, Infinity);
  if (value === undefined || minimum === undefined || maximum === undefined) return 'unknown';
  return value > minimum && value < maximum ? 'visible' : 'hidden';
}

function numericReading(value: string | number | undefined): number | undefined {
  if (value === undefined || typeof value === 'string' && !value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function readLimit(value: number | string | null, readings: VisibilityReadings, unbounded: number) {
  if (value === null) return unbounded;
  return typeof value === 'string' ? numericReading(readings[value]?.state) : value;
}

export function evaluateTileVisibility(rules: readonly TileVisibilityRule[], readings: VisibilityReadings, viewer?: ViewerContext,
  evaluateServer?: ServerConditionEvaluator): VisibilityOutcome {
  return evaluateSet('and', rules.map(rule => evaluateTileRule(rule, readings, viewer, evaluateServer)));
}

function newRule(kind: RuleKind, id: string): TileVisibilityRule {
  const identity = {id, expanded:true};
  if (kind === 'state') return {...identity, condition:kind, entity_id:null, value:'', compare:'is'};
  if (kind === 'numeric_state') return {...identity, condition:kind, entity_id:null, attribute:null, above:null, below:null};
  if (kind === 'and' || kind === 'or' || kind === 'not') return {...identity, condition:kind, conditions:[]};
  if (kind === 'template' || kind === 'sun' || kind === 'zone' || kind === 'device') return {...identity,...newServerRule(kind)};
  return {...identity, ...newContextRule(kind)};
}

function rulesAt(rules: readonly TileVisibilityRule[], path: readonly string[]): readonly TileVisibilityRule[] | undefined {
  if (!path.length) return rules;
  const [id,...rest] = path;
  const group = rules.find(rule=>rule.id === id);
  return group && isLogicalRule(group) ? rulesAt(group.conditions,rest) : undefined;
}

function replaceRules(rules: readonly TileVisibilityRule[], path: readonly string[], replacement: readonly TileVisibilityRule[]): readonly TileVisibilityRule[] {
  if (!path.length) return replacement;
  const [id,...rest] = path;
  return rules.map(rule=>rule.id === id && isLogicalRule(rule) ? {...rule,conditions:replaceRules(rule.conditions,rest,replacement)} : rule);
}

function reorderRules(rules: readonly TileVisibilityRule[], {source,destination,index}: VisibilityReorderRequest): readonly TileVisibilityRule[] {
  if (source.every((id,i)=>destination[i] === id)) return rules;
  const parent = source.slice(0,-1);
  const origin = rulesAt(rules,parent);
  const target = rulesAt(rules,destination);
  const rule = origin?.find(item=>item.id === source.at(-1));
  if (!origin || !target || !rule) return rules;
  const same = parent.length === destination.length && parent.every((id,i)=>destination[i] === id);
  if (same && origin[index] === rule) return rules;
  if (!same && target.some(item=>item.id === rule.id)) return rules;
  const remaining = origin.filter(item=>item !== rule);
  const removed = replaceRules(rules,parent,remaining);
  const next = [...rulesAt(removed,destination)!];
  if (!Number.isInteger(index) || index < 0 || index > next.length || next.length === 128) return rules;
  next.splice(index,0,rule);
  return replaceRules(removed,destination,next);
}

function copyRule(rule: TileVisibilityRule, id: string): TileVisibilityRule {
  return isLogicalRule(rule) ? {...rule,id,conditions:rule.conditions.map((child,index)=>copyRule(child,id + '.' + index))} : {...rule,id};
}

export function updateTileRules(rules: readonly TileVisibilityRule[], request: VisibilityEditorRequest, fresh: string): readonly TileVisibilityRule[] {
  if (request.type === 'reorder') return reorderRules(rules,request);
  if (request.type === 'add') {
    const kind = ruleKinds.find(kind => kind === request.option);
    return kind === undefined ? rules : [...rules, newRule(kind, fresh)];
  }
  const from = rules.findIndex(rule => rule.id === request.id);
  if (from < 0) return rules;
  const rule = rules[from];
  switch (request.type) {
    case 'expand':
      return rules.map(item => item === rule ? {...rule, expanded:request.expanded} : item);
    case 'remove':
      return rules.filter(item => item !== rule);
    case 'duplicate':
      return [...rules, {...copyRule(rule,fresh),expanded:false}];
    case 'move': {
      const to = from + (request.direction === 'earlier' ? -1 : 1);
      if (to < 0 || to === rules.length) return rules;
      const reordered = [...rules];
      reordered.splice(from, 1);
      reordered.splice(to, 0, rule);
      return reordered;
    }
  }
}

export function serializeTileRules(rules: readonly TileVisibilityRule[]): unknown[] {
  return rules.map(rule => {
    if (isLogicalRule(rule)) return {condition:rule.condition, conditions:serializeTileRules(rule.conditions)};
    if (isContextRule(rule)) return writeContextRule(rule);
    if (isServerRule(rule)) return writeServerRule(rule);
    if (rule.condition === 'state') return {
      condition:rule.condition, entity_id:rule.entity_id,
      [rule.compare === 'is' ? 'state' : 'state_not']:rule.value,
    };
    return {
      condition:rule.condition, entity_id:rule.entity_id,
      ...(rule.attribute === null ? {} : {attribute:rule.attribute}),
      ...(rule.above === null ? {} : {above:rule.above}),
      ...(rule.below === null ? {} : {below:rule.below}),
      ...(rule.value_template?.trim() ? {value_template:rule.value_template} : {}),
    };
  });
}

function object(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error('Invalid visibility data');
  return raw as Record<string, unknown>;
}

function isEntityId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 255 && /^[a-z0-9_]+\.[a-z0-9_]+$/u.test(value);
}

function numericBound(value: unknown): number | string | null {
  if (typeof value === 'string' && value.length <= 255) {
    const parsed = numericReading(value);
    if (parsed !== undefined) return numberFieldValue(parsed);
    if (isEntityId(value)) return value;
  }
  return numberFieldValue(value ?? null);
}

function entryList(raw: unknown, parent = 'code', depth = 0): TileVisibilityRule[] {
  if (!Array.isArray(raw) || raw.length > 128 || depth > 12) throw new Error('Invalid visibility list');
  return raw.map((rawRule, index) => {
    const raw = object(rawRule);
    const {condition, entity_id, entity, attribute, above, below, state, state_not, conditions} = raw;
    const identity = {id:parent + '-' + index, expanded:false};
    if (condition === 'and' || condition === 'or' || condition === 'not') {
      const children = Array.isArray(conditions) ? conditions : conditions == null ? [] : [conditions];
      return {...identity, condition, conditions:entryList(children, identity.id, depth+1)};
    }
    const context = contextKinds.find(kind => kind === condition);
    if (context) return {...identity, ...readContextRule(context, raw)};
    const server = serverKinds.find(kind => kind === condition);
    if (server) return {...identity, ...readServerRule(server, raw)};
    const target = entity_id ?? entity ?? null;
    if (target !== null && !isEntityId(target)) {
      throw new Error('Invalid visibility entity');
    }
    if (condition === 'state') {
      const value = state ?? state_not;
      if (typeof value !== 'string' || value.length > 100 || !value.isWellFormed() || (state != null && state_not != null)) {
        throw new Error('Invalid visibility state');
      }
      return {...identity, condition, entity_id:target, value, compare:state_not == null ? 'is' : 'is-not'};
    }
    if (condition === 'numeric_state') {
      const field = attribute ?? null;
      if (field !== null && (typeof field !== 'string' || !/^[a-z0-9_]{1,80}$/u.test(field))) {
        throw new Error('Invalid visibility attribute');
      }
      const {value_template} = raw;
      if (value_template != null && (typeof value_template !== 'string' || value_template.length > 8192 || !value_template.isWellFormed())) {
        throw new Error('Invalid numeric visibility template');
      }
      return {...identity, condition, entity_id:target, attribute:field, above:numericBound(above), below:numericBound(below),
        ...(value_template?.trim() ? {value_template} : {})};
    }
    throw new Error('Unsupported visibility condition');
  });
}

export function readTileRules(raw: unknown): readonly TileVisibilityRule[] {
  const value = object(raw);
  return entryList(value.visibility ?? []);
}
