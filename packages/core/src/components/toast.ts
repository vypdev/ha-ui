import {LitElement, css, html, nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {toastIntent, toastState, type ToastIntent, type ToastState} from '../toast-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type ToastRequestEvent = CustomEvent<ToastIntent>;

/** Controlled notification with stable live regions and an optional recovery action. */
export class HaToast extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static get observedAttributes() {return [...super.observedAttributes, 'hidden'];}
  // Surface metrics follow HA's viewport and stacked toast; see NOTICE.
  static styles = css`
    :host {
      display: block;
      position: relative;
      font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
    }
    :host([hidden]), .toast[hidden] {display: none;}
    .toast {
      position: fixed;
      z-index: 1000;
      inset: auto auto calc(var(--safe-area-inset-bottom, 0px) + var(--ha-space-4, 16px) + var(--_bottom-offset)) 50%;
      box-sizing: border-box;
      margin: 0;
      border: 0;
      inline-size: max-content;
      min-inline-size: min(350px, calc(var(--safe-width, 100vw) - var(--ha-space-4, 16px)));
      max-inline-size: min(650px, var(--safe-width, 100vw));
      min-block-size: 48px;
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      padding: var(--ha-space-3, 12px) var(--ha-space-4, 16px);
      color: var(--ha-color-on-neutral-loud, #fff);
      background: var(--ha-color-neutral-10, #202020);
      border-radius: var(--ha-border-radius-sm, 4px);
      box-shadow: var(--wa-shadow-l, 0 4px 12px rgb(0 0 0 / .24));
      transform: translateX(-50%);
      overflow: visible;
      animation: toast-enter var(--vyp-ha-motion-duration, var(--ha-animation-duration-fast, 150ms)) ease;
    }
    .toast[data-inline] {
      position: relative;
      z-index: auto;
      inset: auto;
      min-inline-size: min(350px, 100%);
      max-inline-size: min(650px, 100%);
      transform: none;
    }
    @keyframes toast-enter {from {opacity: 0; translate: 0 var(--ha-space-2, 8px);} to {opacity: 1; translate: none;}}
    .message {flex: 1 1 auto; min-inline-size: 0; overflow-wrap: anywhere;}
    .text {display: flex; flex-direction: column; flex: 1 1 auto; min-inline-size: 0;}
    .text .message {font-weight: var(--ha-font-weight-medium, 500);}
    .supporting-text {
      color: var(--ha-color-neutral-70, #b1b1b1);
      font-size: var(--ha-font-size-s, 12px);
      overflow-wrap: anywhere;
    }
    .actions {display: flex; flex: 0 0 auto; align-items: center; gap: var(--ha-space-2, 8px);}
    button {
      display: inline-flex; align-items: center; justify-content: center;
      min-inline-size: 44px; min-block-size: 44px; max-inline-size: 40vw;
      box-sizing: border-box; padding: 0 var(--ha-space-2, 8px); border: 0;
      border-radius: var(--ha-border-radius-sm, 4px); font: inherit;
      font-weight: var(--ha-font-weight-medium, 500); overflow-wrap: anywhere;
      background: transparent; color: inherit; cursor: pointer;
    }
    button:focus-visible {outline: var(--wa-focus-ring, 2px solid currentColor); outline-offset: -2px;}
    @media (hover: hover) {button:hover {background: color-mix(in srgb, currentColor 12%, transparent);}}
    svg {inline-size: 24px; block-size: 24px; fill: currentColor;}
    .live {
      position: absolute; inset-block-start: 0; inset-inline-start: 0;
      inline-size: 1px; block-size: 1px; padding: 0; margin: 0;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    }
    @media (max-width: 450px), (max-height: 500px) {
      .toast {border-radius: var(--ha-border-radius-square, 0px);}
      .toast:not([data-inline]) {min-inline-size: var(--safe-width, 100vw); max-inline-size: var(--safe-width, 100vw);}
    }
    @media (prefers-reduced-motion: reduce) {.toast {animation: none;}}
    @media (forced-colors: active) {.toast {border: 1px solid CanvasText;}}
  `;

  #state: ToastState | undefined;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #deadline: number | undefined;
  #expired = false;

  get state(): ToastState | undefined {return this.#state;}
  set state(raw: ToastState) {
    const previous = this.#state;
    const next = toastState(raw);
    this.#state = next;
    if (!previous || previous.open !== next.open || previous.message !== next.message || previous.timeoutMs !== next.timeoutMs) {
      this.#expired = false;
      this.#resetTimer();
    }
    this.requestUpdate('state', previous);
  }

  get #panel(): HTMLElement | null {return this.shadowRoot!.querySelector('.toast');}

  connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#clearTimer();
    super.disconnectedCallback();
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    super.attributeChangedCallback(name, previous, next);
    if (this.hidden) this.#resetTimer();
    this.requestUpdate();
  }

  protected updated(): void {
    const panel = this.#panel;
    if (!panel || !this.isConnected) return;
    const state = this.state!;
    const active = state.open && !this.hidden;
    if (state.placement === 'viewport' && typeof panel.showPopover === 'function') {
      const shown = panel.matches(':popover-open');
      if (active && !shown) panel.showPopover();
      if (!active && shown) panel.hidePopover();
    }
    this.#armTimer();
  }

  #clearTimer(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  #resetTimer(): void {
    this.#clearTimer();
    this.#deadline = undefined;
  }

  #armTimer(): void {
    const state = this.state;
    if (!this.isConnected || this.hidden || !state?.open || state.timeoutMs === 0 || this.#expired || this.#timer !== undefined
      || this.#panel?.matches(':hover, :focus-within')) return;
    const now = Date.now();
    const deadline = this.#deadline ?? now + state.timeoutMs;
    this.#deadline = deadline;
    this.#timer = setTimeout(() => {
      this.#resetTimer();
      this.#expired = true;
      this.#request('timeout');
    }, Math.max(0, deadline - now));
  }

  #request(reason: ToastIntent['reason']): void {
    const state = this.state;
    if (!this.isConnected || this.hidden || !state?.open) return;
    if ((reason === 'action' && !state.actionLabel) || (reason === 'dismiss' && !state.dismissLabel)) return;
    this.dispatchEvent(new CustomEvent('ha-toast-request', {
      detail: toastIntent({reason}), bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.state;
    const active = state?.open && !this.hidden;
    const supportingText = state?.supportingText;
    const announcement = active ? state.announceText || [state.message, supportingText].filter(Boolean).join(' ') : '';
    const viewport = state?.placement === 'viewport' && typeof HTMLElement.prototype.showPopover === 'function';
    const message = html`<span class="message" part="message">${state?.message}</span>`;
    return html`
      ${state ? html`
        <div class="toast" part="toast" ?hidden=${!active} ?data-inline=${state.placement === 'inline'}
          popover=${viewport ? 'manual' : nothing} style=${styleMap({'--_bottom-offset': state.bottomOffset + 'px'})}
          @pointerenter=${this.#resetTimer} @pointerleave=${this.#armTimer} @focusin=${this.#resetTimer}
          @focusout=${() => queueMicrotask(() => this.#armTimer())}>
          ${supportingText ? html`<div class="text">
            ${message}<span class="supporting-text" part="supporting-text">${supportingText}</span>
          </div>` : message}
          ${state.actionLabel || state.dismissLabel ? html`<div class="actions" part="actions">
            ${state.actionLabel ? html`<button part="action" type="button" @click=${() => this.#request('action')}>${state.actionLabel}</button>` : nothing}
            ${state.dismissLabel ? html`<button part="dismiss" type="button" aria-label=${state.dismissLabel} @click=${() => this.#request('dismiss')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.6 12 10.6 18 4.6 19.4 6 13.4 12 19.4 18 18 19.4 12 13.4 6 19.4 4.6 18 10.6 12 4.6 6Z"></path></svg>
            </button>` : nothing}
          </div>` : nothing}
        </div>` : nothing}
      <span class="live" role="status" aria-atomic="true">${state?.tone === 'status' ? announcement : ''}</span>
      <span class="live" role="alert" aria-atomic="true">${state?.tone === 'alert' ? announcement : ''}</span>`;
  }
}

markComponent(HaToast, 'vyp-ha-toast');
export function registerToast(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaToast {
  return registerComponent(registry, 'vyp-ha-toast', HaToast, 'registerToast requires a browser CustomElementRegistry');
}
declare global {
  interface HTMLElementTagNameMap {'vyp-ha-toast': HaToast;}
  interface HTMLElementEventMap {'ha-toast-request': ToastRequestEvent;}
}
