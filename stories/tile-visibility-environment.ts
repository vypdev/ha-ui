import type {ContextRule, ViewerContext} from './tile-visibility-context.js';
import type {SunRule} from './tile-visibility-server-rules.js';

const registry: ViewerContext['registry'] = {
  entity_id:{'zone.home':['zone.home'], 'zone.office':['zone.office'], 'zone.neighborhood':['zone.neighborhood']},
  area_id:{study:['zone.office']}, floor_id:{ground:['zone.home']}, label_id:{nearby:['zone.neighborhood']}, device_id:{},
};

const resident = {state:'home', activeZone:'zone.home', zones:['zone.home', 'zone.neighborhood']};

class CatalogVisibilityEnvironment extends HTMLElement {
  #cleanup?: () => void;
  #refresh!: () => void;
  #queries: readonly string[] = [];
  #clock = false;
  #signature = '';

  context(): ViewerContext {
    return {user:'resident', location:resident, registry, now:new Date(), matchesMedia:query => window.matchMedia(query).matches};
  }

  observe(rules: readonly (ContextRule | SunRule)[], refresh: () => void): void {
    this.#refresh = refresh;
    const queries = [...new Set(rules.flatMap(rule => rule.condition === 'screen' && rule.media_query ? [rule.media_query] : []))].sort();
    const clock = rules.some(rule => rule.condition === 'time' || rule.condition === 'sun');
    const signature = JSON.stringify([clock, queries]);
    if (signature === this.#signature) return;
    this.#signature = signature;
    this.#queries = queries;
    this.#clock = clock;
    if (this.isConnected) this.#listen();
  }

  connectedCallback(): void {this.#listen();}
  disconnectedCallback(): void {this.#cleanup?.();}

  #listen(): void {
    this.#cleanup?.();
    const subscriptions = new AbortController();
    const refresh = () => this.#refresh();
    for (const query of this.#queries) window.matchMedia(query).addEventListener('change', refresh, {signal:subscriptions.signal});
    const clock = this.#clock ? window.setInterval(refresh, 1000) : undefined;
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
