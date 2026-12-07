import {evaluateContextRule,type ContextRule,type ViewerContext} from './tile-visibility-context.js';
import type {SunRule} from './tile-visibility-server-rules.js';
import {evaluateDemoServerRule} from './tile-visibility-server-demo.js';

const registry: ViewerContext['registry'] = {
  entity_id:{'zone.home':['zone.home'], 'zone.office':['zone.office'], 'zone.neighborhood':['zone.neighborhood']},
  area_id:{study:['zone.office']}, floor_id:{ground:['zone.home']}, label_id:{nearby:['zone.neighborhood']}, device_id:{},
};

const resident = {state:'home', activeZone:'zone.home', zones:['zone.home', 'zone.neighborhood']};
type TimedRule = Extract<ContextRule,{condition:'time'}> | SunRule;

class CatalogVisibilityEnvironment extends HTMLElement {
  #cleanup?: () => void;
  #refresh!: () => void;
  #queries: readonly string[] = [];
  #timed: readonly TimedRule[] = [];
  #timeResult = '';
  #signature = '';

  context(): ViewerContext {
    return {user:'resident', location:resident, registry, now:new Date(), matchesMedia:query => window.matchMedia(query).matches};
  }

  observe(rules: readonly (ContextRule | SunRule)[], refresh: () => void): void {
    this.#refresh = refresh;
    const queries = [...new Set(rules.flatMap(rule => rule.condition === 'screen' && rule.media_query ? [rule.media_query] : []))].sort();
    this.#timed = rules.filter(rule => rule.condition === 'time' || rule.condition === 'sun');
    this.#timeResult = this.#evaluateTime();
    const signature = JSON.stringify([this.#timed.length > 0, queries]);
    if (signature === this.#signature) return;
    this.#signature = signature;
    this.#queries = queries;
    if (this.isConnected) this.#listen();
  }

  connectedCallback(): void {this.#listen();}
  disconnectedCallback(): void {this.#cleanup?.();}

  #evaluateTime(): string {
    const viewer = this.context();
    return this.#timed.map(rule=>rule.condition === 'sun'
      ? evaluateDemoServerRule(rule,viewer.now,true) : evaluateContextRule(rule,viewer)).join(',');
  }

  #listen(): void {
    this.#cleanup?.();
    const subscriptions = new AbortController();
    const refresh = () => this.#refresh();
    for (const query of this.#queries) window.matchMedia(query).addEventListener('change', refresh, {signal:subscriptions.signal});
    const clock = this.#timed.length ? window.setInterval(()=>{
      const next = this.#evaluateTime();
      if (next === this.#timeResult) return;
      this.#timeResult = next;
      refresh();
    },1000) : undefined;
    this.#cleanup = () => {
      subscriptions.abort();
      window.clearInterval(clock);
    };
  }
}

export function tileVisibilityEnvironment(): CatalogVisibilityEnvironment {
  const tag = 'vyp-catalog-visibility-environment';
  if (!customElements.get(tag)) customElements.define(tag, CatalogVisibilityEnvironment);
  const wrapper = document.createElement(tag) as CatalogVisibilityEnvironment;
  wrapper.style.display = 'block';
  return wrapper;
}
