import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {coverControlsState, type CoverAction, type CoverControlsState, type CoverIntent} from '../dashboard-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type CoverEvent = CustomEvent<CoverIntent>;

const up = 'M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z';
const down = 'M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z';
const stop = 'M18,18H6V6H18V18Z';
const directions = {
  awning: {open: down, close: up},
  curtain: {
    open: 'M9,11H15V8L19,12L15,16V13H9V16L5,12L9,8V11M2,20V4H4V20H2M20,20V4H22V20H20Z',
    close: 'M13,20V4H15.03V20H13M10,20V4H12.03V20H10M5,8L9.03,12L5,16V13H2V11H5V8M20,16L16,12L20,8V11H23V13H20V16Z',
  },
  door: {
    open: 'M12,3C10.89,3 10,3.89 10,5H3V19H2V21H22V19H21V5C21,3.89 20.11,3 19,3H12M12,5H19V19H12V5M5,11H7V13H5V11Z',
    close: 'M16,11H18V13H16V11M12,3H19C20.11,3 21,3.89 21,5V19H22V21H2V19H10V5C10,3.89 10.89,3 12,3M12,5V19H19V5H12Z',
  },
  gate: {
    open: 'M7 21V7H5V11H3V9H1V21H3V19H5V21H7M3 17V13H5V17H3M21 9V11H19V7H17V21H19V19H21V21H23V9H21M21 17H19V13H21V17Z',
    close: 'M9 6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3 13H5V17H3V13M7 13H9V17H7V13M11 13H13V17H11V13M15 13H17V17H15V13M19 13H21V17H19V13Z',
  },
  other: {open: up, close: down},
} as const;
const order = ['open', 'stop', 'close'] as const;

function isDisabled({phase, assumed, position}: CoverControlsState, action: CoverAction): boolean {
  if (phase === 'unavailable') return true;
  if (action === 'stop' || assumed) return false;
  if (action === 'open') return phase === 'opening' || position === 100;
  return phase === 'closing' || (position === null ? phase === 'closed' : position === 0);
}

export class HaCoverControls extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host {
      display: block; min-inline-size: 0;
      --_feature-focus: var(--feature-color, var(--tile-color, var(--state-icon-color, var(--primary-color, #00639c))));
      --_feature-duration: var(--vyp-ha-motion-duration, 180ms);
    }
    :host([hidden]) {display: none;}
    .controls {
      display: flex; gap: var(--feature-button-spacing, 12px);
      block-size: var(--feature-height, 42px);
    }
    button {
      display: grid; place-items: center; flex: 1 1 20px; min-inline-size: 0;
      position: relative; z-index: 0; overflow: hidden;
      border: 0; border-radius: var(--feature-border-radius, var(--ha-card-features-border-radius, var(--ha-border-radius-lg, 12px)));
      padding: 0; margin: 0; background: none;
      color: var(--vyp-ha-text, var(--primary-text-color, #141414)); cursor: pointer;
      outline: none; -webkit-tap-highlight-color: transparent; touch-action: manipulation;
      transition: box-shadow var(--_feature-duration) ease-in-out, color var(--_feature-duration) ease-in-out;
    }
    button:disabled {color: var(--disabled-text-color, #6f6f6f); cursor: not-allowed;}
    button:focus-visible {box-shadow: 0 0 0 2px var(--_feature-focus);}
    button::before, button::after {
      content: ''; position: absolute; inset: 0; pointer-events: none;
    }
    button::before {background: var(--disabled-color, #bdbdbd); opacity: .2;}
    button::after {
      background: var(--secondary-text-color, #595959); opacity: 0;
      transition: opacity var(--_feature-duration) ease-in-out;
    }
    @media (hover: hover) {button:hover:enabled::after {opacity: .08;}}
    button:active:enabled::after {opacity: .12;}
    svg {display: block; position: relative; inline-size: 20px; block-size: 20px; fill: currentColor; opacity: .95; pointer-events: none;}
    @media (prefers-reduced-motion: reduce) {button, button::after {transition: none;}}
    @media (forced-colors: active) {
      button {border: 1px solid ButtonText;}
      button:disabled {border-color: GrayText;}
      button:focus-visible {outline: 2px solid Highlight; outline-offset: -2px;}
    }
  `;
  #state?: CoverControlsState;

  get state(): CoverControlsState | undefined {return this.#state;}
  set state(raw: CoverControlsState) {
    const previous = this.#state;
    this.#state = coverControlsState(raw);
    this.requestUpdate('state', previous);
  }

  #request(event: MouseEvent, action: CoverAction): void {
    event.stopPropagation();
    const state = this.#state;
    if (!state?.actions[action] || isDisabled(state, action)) return;
    this.dispatchEvent(new CustomEvent<CoverIntent>('ha-cover-request', {
      detail: Object.freeze({id: state.id, action}), bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.#state;
    if (!state || (!state.actions.open && !state.actions.close)) return nothing;
    const icons = directions[state.deviceClass];
    return html`<div class="controls" part="controls" role="group" aria-label=${state.labels.group}>
      ${repeat(order.filter(action => state.actions[action]), action => action, action => html`
        <button type="button" part="button ${action}" aria-label=${state.labels[action]} title=${state.labels[action]}
          ?disabled=${isDisabled(state, action)} @click=${(event: MouseEvent) => this.#request(event, action)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${action === 'stop' ? stop : icons[action]}></path></svg>
        </button>`)}
    </div>`;
  }
}

markComponent(HaCoverControls, 'vyp-ha-cover-controls');
export function registerCoverControls(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaCoverControls {
  return registerComponent(registry, 'vyp-ha-cover-controls', HaCoverControls, 'Cover control registration requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-cover-controls': HaCoverControls;}
}
