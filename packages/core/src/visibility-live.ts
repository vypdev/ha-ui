import {subscribeHomeAssistantCondition,type HomeAssistantCondition,type HomeAssistantConditionConnection,
  type HomeAssistantConditionResult} from './visibility-contracts.js';

export type HomeAssistantVisibilityCondition = HomeAssistantCondition |
  (Readonly<Record<string,unknown>> & {readonly condition?: undefined; readonly entity: string});

/** Local inputs include the frame, signed-in viewer, time and location. */
export type VisibilityClientEvaluator = (condition: HomeAssistantVisibilityCondition) => boolean | undefined;
export type VisibilityClientCondition = (condition: HomeAssistantVisibilityCondition) => boolean;
export type VisibilityValue = HomeAssistantConditionResult['visibility'];

export interface HomeAssistantVisibilityPlan {
  readonly serverConditions: readonly HomeAssistantCondition[];
  evaluate(client: VisibilityClientEvaluator, server?: readonly (boolean | undefined)[]): VisibilityValue;
}

type Operator = 'and' | 'or' | 'not';
type Evaluator = (client: VisibilityClientEvaluator, server: readonly (boolean | undefined)[]) => boolean | undefined;
type Remote = {readonly mode:'server'; readonly condition:HomeAssistantCondition};
type Node = Remote | {readonly mode:'client'; readonly condition:HomeAssistantVisibilityCondition} |
  {readonly mode:'unknown'} | {readonly mode:'group'; readonly operator:Operator; readonly children:readonly Node[]};

const localTypes = new Set(['screen','user','view_columns','location','time']);
const entityReference = (value:unknown): boolean => typeof value === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/u.test(value) && Number.isNaN(Number(value));
const asArray = (value:unknown): readonly unknown[] => Array.isArray(value) ? value : [value];
const isRemote = (node:Node): node is Remote => node.mode === 'server';

function nativeGroup(operator:Operator, conditions:readonly HomeAssistantCondition[], metadata:Record<string,unknown> = {}): HomeAssistantCondition {
  // Lovelace means NOT(AND). Core means NOT(OR), so keep the AND as one child.
  return {...metadata,condition:operator,conditions:operator === 'not' ? [{condition:'and',conditions}] : conditions};
}

function legacyClientCondition(rule:HomeAssistantVisibilityCondition): boolean {
  if ('entity_id' in rule) return false;
  if (rule.condition === 'numeric_state') return entityReference(rule.above) || entityReference(rule.below);
  return (rule.condition === 'state' || rule.condition === undefined) && (rule.attribute !== undefined ||
    [...asArray(rule.state),...asArray(rule.state_not)].some(entityReference));
}

function metadata(rule:HomeAssistantVisibilityCondition): Record<string,unknown> {
  return Object.fromEntries(['alias','note','enabled'].filter(key=>Object.hasOwn(rule,key)).map(key=>[key,rule[key]]));
}

function legacyBound(value:unknown, side:'above'|'below'): number | undefined {
  const parsed = Number(value ?? NaN);
  return Number.isFinite(parsed) || parsed === (side === 'above' ? Infinity : -Infinity) ? parsed : undefined;
}

function serverLeaf(rule:HomeAssistantVisibilityCondition): HomeAssistantCondition {
  const {condition = 'state',entity_id,entity,state,state_not,above,below,attribute} = rule;
  const legacy = !('entity_id' in rule);
  if (condition === 'state' && (legacy || state_not !== undefined)) {
    const id = legacy ? entity : entity_id;
    if ((!id || (legacy && typeof id !== 'string')) || (state === undefined && state_not === undefined)) return nativeGroup('not',[],metadata(rule));
    const extras = Object.fromEntries(['attribute','for','match'].filter(key=>Object.hasOwn(rule,key)).map(key=>[key,rule[key]]));
    const test = {condition:'state',entity_id:id,...extras,state:state === undefined ? state_not : state};
    return state === undefined ? nativeGroup('not',[test],metadata(rule)) : {...metadata(rule),...test};
  }
  if (condition === 'numeric_state' && legacy) {
    const minimum = legacyBound(above,'above'), maximum = legacyBound(below,'below');
    if (typeof entity !== 'string' || minimum === Infinity || maximum === -Infinity) return nativeGroup('not',[],metadata(rule));
    if (minimum === undefined && maximum === undefined) {
      const id = JSON.stringify(entity);
      const value = attribute === undefined ? `states(${id})` : `state_attr(${id}, ${JSON.stringify(attribute)})`;
      return {...metadata(rule),condition:'template',value_template:`{{ is_number(${value}) }}`};
    }
    return {...metadata(rule),condition,entity_id:entity,...(attribute !== undefined && {attribute}),
      ...(minimum !== undefined && {above:minimum}),...(maximum !== undefined && {below:maximum})};
  }
  return {...rule,condition};
}

function readCondition(input:unknown): HomeAssistantVisibilityCondition {
  if (typeof input === 'object' && input !== null && !Array.isArray(input) &&
      (typeof (input as HomeAssistantCondition).condition === 'string' ||
       (input as HomeAssistantCondition).condition === undefined && typeof (input as HomeAssistantCondition).entity === 'string')) {
    return input as HomeAssistantVisibilityCondition;
  }
  throw new TypeError('Invalid Home Assistant visibility condition');
}

function classify(rule:HomeAssistantVisibilityCondition, isLocal:VisibilityClientCondition | undefined,
  parents:Set<HomeAssistantVisibilityCondition>): Node | undefined {
  if (rule.enabled === false) return undefined;
  const {condition} = rule;
  const dynamic = rule.enabled !== undefined && typeof rule.enabled !== 'boolean';
  if (condition === 'and' || condition === 'or' || condition === 'not') {
    if (parents.has(rule)) throw new TypeError('Cyclic Home Assistant visibility conditions');
    if (rule.conditions === undefined) return {mode:'server',condition:nativeGroup('and',[],metadata(rule))};
    parents.add(rule);
    const children = classifyList(asArray(rule.conditions),isLocal,parents);
    parents.delete(rule);
    if (children.every(isRemote)) return {mode:'server',condition:nativeGroup(condition,children.map(child=>child.condition),metadata(rule))};
    return dynamic ? {mode:'unknown'} : {mode:'group',operator:condition,children};
  }
  if (localTypes.has(condition ?? '') || legacyClientCondition(rule) || isLocal?.(rule)) {
    return dynamic ? {mode:'unknown'} : {mode:'client',condition:rule};
  }
  return {mode:'server',condition:serverLeaf(rule)};
}

function classifyList(rules:readonly unknown[], isLocal:VisibilityClientCondition | undefined, parents:Set<HomeAssistantVisibilityCondition>): Node[] {
  const children:Node[] = [];
  for (const raw of rules) {
    const child = classify(readCondition(raw),isLocal,parents);
    if (child) children.push(child);
  }
  return children;
}

function compileNodes(nodes:readonly Node[], operator:Operator, serverConditions:HomeAssistantCondition[]): Evaluator {
  const remote = nodes.filter(isRemote).map(node=>node.condition);
  const tests:Evaluator[] = [];
  if (remote.length) {
    const slot = serverConditions.length;
    serverConditions.push(remote.length === 1 ? remote[0] : nativeGroup(operator === 'or' ? 'or' : 'and',remote));
    tests.push((_client,server)=>server[slot]);
  }
  for (const node of nodes) {
    if (node.mode === 'client') tests.push(client=>client(node.condition));
    if (node.mode === 'unknown') tests.push(()=>undefined);
    if (node.mode === 'group') tests.push(compileNodes(node.children,node.operator,serverConditions));
  }
  return (client,server) => {
    const decisive = operator === 'or';
    let pending = false;
    for (const test of tests) {
      const result = test(client,server);
      if (result === decisive) return operator === 'not' ? true : result;
      pending ||= result === undefined;
    }
    return pending ? undefined : operator === 'and';
  };
}

/** Partition a Lovelace visibility tree into native subscriptions and local checks. */
export function compileHomeAssistantVisibility(conditions:readonly HomeAssistantVisibilityCondition[],
  isLocal?:VisibilityClientCondition): HomeAssistantVisibilityPlan {
  const serverConditions:HomeAssistantCondition[] = [];
  const evaluate = compileNodes(classifyList(structuredClone(conditions),isLocal,new Set()),'and',serverConditions);
  return Object.freeze({serverConditions:Object.freeze(serverConditions),evaluate(client:VisibilityClientEvaluator,server:readonly (boolean|undefined)[] = []) {
    const answer = evaluate(client,server);
    return answer === undefined ? 'unknown' : answer ? 'visible' : 'hidden';
  }});
}

export interface HomeAssistantVisibilitySnapshot {
  readonly visibility: VisibilityValue;
  readonly diagnostics: readonly HomeAssistantConditionResult[];
}

export interface HomeAssistantVisibilitySubscription {
  refresh(): void;
  dispose(): Promise<void>;
}

export interface HomeAssistantVisibilitySubscriptionOptions {
  readonly plan: HomeAssistantVisibilityPlan;
  readonly connection?: HomeAssistantConditionConnection;
  readonly evaluateClient: VisibilityClientEvaluator;
  readonly onResult: (snapshot:HomeAssistantVisibilitySnapshot) => void;
}

function connectionError(error:unknown): string {
  return typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
    ? error.message : String(error);
}

/** Own the subscriptions for one plan. Refresh on viewer changes and dispose before replacing it. */
export function watchHomeAssistantVisibility({plan,connection,evaluateClient,onResult}:HomeAssistantVisibilitySubscriptionOptions):
  HomeAssistantVisibilitySubscription {
  const lifetime = new AbortController();
  const results: (HomeAssistantConditionResult|undefined)[] = [];
  let published: string | undefined;
  function refresh(): void {
    if (lifetime.signal.aborted) return;
    const diagnostics = results.filter((result):result is HomeAssistantConditionResult=>Boolean(result && (result.error || result.templateErrors.length)));
    const server = results.map(result=>result?.visibility === 'visible' ? true : result?.visibility === 'hidden' ? false : undefined);
    const snapshot = Object.freeze({visibility:plan.evaluate(evaluateClient,server),diagnostics:Object.freeze(diagnostics)});
    const signature = JSON.stringify(snapshot);
    if (signature === published) return;
    published = signature;
    onResult(snapshot);
  }
  function receive(index:number, result:HomeAssistantConditionResult): void {
    results[index] = result;
    refresh();
  }
  refresh();
  const subscriptions = connection ? plan.serverConditions.map((condition,index)=>
    subscribeHomeAssistantCondition(connection,condition,result=>receive(index,result),lifetime.signal).catch((error:unknown)=>{
      if (!lifetime.signal.aborted) receive(index,Object.freeze({visibility:'unknown',
        error: connectionError(error), templateErrors:Object.freeze([])}));
    })) : [];
  let disposed:Promise<void> | undefined;
  return {refresh,dispose() {
    lifetime.abort();
    return disposed ??= Promise.all(subscriptions.map(async pending=>(await pending)?.())).then(()=>undefined);
  }};
}
