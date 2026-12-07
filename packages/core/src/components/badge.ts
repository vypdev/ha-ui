import {LitElement, css, html, nothing} from 'lit';
import {badgeState, badgeIntent, type BadgeState, type BadgeIntent} from '../chip-badge-contracts.js';
import {markComponent, registerComponent} from './registration.js';
import {RippleController, rippleStyles, rippleTemplate} from './ripple.js';

export type BadgeRequestEvent = CustomEvent<Readonly<BadgeIntent>>;
/** Literal compact status or a native command. No entity lookup, live announcements or HA operations. */
export class HaBadge extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [css`
    :host{display:inline-flex;max-width:100%;vertical-align:middle;font-family:var(--vyp-ha-font-family,var(--ha-font-family-body,Roboto,Noto,sans-serif));-webkit-tap-highlight-color:transparent;}
    :host([hidden]){display:none;}
    .badge{--ha-ripple-color:var(--badge-color,var(--secondary-text-color,#727272));--ha-ripple-hover-opacity:.04;--ha-ripple-pressed-opacity:.12;appearance:none;position:relative;display:flex;align-items:center;justify-content:center;gap:var(--ha-space-2,8px);height:var(--ha-badge-size,36px);min-width:var(--ha-badge-size,36px);max-width:100%;box-sizing:border-box;margin:0;padding:0 12px;border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--divider-color,#e0e0e0));border-radius:var(--ha-badge-border-radius,calc(var(--ha-badge-size,36px) / 2));background:var(--ha-card-background,var(--card-background-color,#fff));backdrop-filter:var(--ha-card-backdrop-filter,none);box-shadow:var(--ha-card-box-shadow,none);color:var(--primary-text-color,#141414);font:inherit;text-decoration:none;transition:box-shadow var(--vyp-ha-motion-duration,180ms) ease-in-out,border-color var(--vyp-ha-motion-duration,180ms) ease-in-out;}
    button.badge{cursor:pointer;outline:none;}
    button.badge:focus-visible{border-color:var(--badge-color,var(--secondary-text-color,#727272));box-shadow:var(--ha-card-box-shadow,0 0 0 0 transparent),0 0 0 1px var(--badge-color,var(--secondary-text-color,#727272));}
    .info{display:flex;flex-direction:column;align-items:flex-start;min-width:0;text-align:center;}
    .label{font-size:var(--ha-font-size-xs,10px);font-style:normal;font-weight:var(--ha-font-weight-medium,500);line-height:10px;letter-spacing:.1px;color:var(--secondary-text-color,#727272);}
    .value{font-size:var(--ha-badge-font-size,var(--ha-font-size-s,12px));font-style:normal;font-weight:var(--ha-font-weight-medium,500);line-height:var(--ha-line-height-condensed,1.2);letter-spacing:.1px;color:var(--primary-text-color,#141414);}
    .label,.value{max-width:100%;overflow:visible;text-overflow:ellipsis;white-space:nowrap;}
    .icon{display:flex;flex:none;width:var(--ha-badge-icon-size,18px);height:var(--ha-badge-icon-size,18px);color:var(--badge-color,var(--secondary-text-color,#727272));line-height:0;margin-inline-start:-4px;}
    .icon svg{display:block;width:100%;height:100%;fill:currentColor;}
    .icon-only{padding:0;}.icon-only .icon{margin-inline:0;}
    .disabled{cursor:not-allowed;}.disabled .info,.disabled .icon{opacity:.38;}
    .badge:is([data-appearance=heading],[data-appearance=heading-button]) {
      border: 0; background: none; box-shadow: none; backdrop-filter: none;
    }
    .badge[data-appearance=heading] {
      height: auto; min-width: 0; padding: 0; gap: 3px; border-radius: 0;
      color: var(--ha-heading-badge-text-color, var(--secondary-text-color, #595959));
      font-size: var(--ha-heading-badge-font-size, var(--ha-font-size-m, 14px));
      font-weight: var(--ha-heading-badge-font-weight, 400);
      line-height: var(--ha-heading-badge-line-height, 20px);
      letter-spacing: .1px;
    }
    .badge[data-appearance=heading] .icon {color: var(--badge-color, inherit);}
    .badge:is([data-appearance=heading],[data-appearance=heading-button]) .icon {
      width: var(--ha-heading-badge-icon-size, 16px);
      height: var(--ha-heading-badge-icon-size, 16px);
      margin-inline: 0;
    }
    .badge:is([data-appearance=heading],[data-appearance=heading-button]) .info {flex-direction: row; gap: 3px;}
    .badge:is([data-appearance=heading],[data-appearance=heading-button]) :is(.label,.value) {
      color: inherit; font: inherit; letter-spacing: inherit;
    }
    .badge[data-appearance=heading-button] {
      isolation: isolate; overflow: hidden; gap: 0;
      --ha-ripple-hover-opacity: .08;
      height: var(--ha-heading-badge-size, 26px); min-width: var(--ha-heading-badge-size, 26px);
      padding: 0 var(--ha-space-2, 8px); border-radius: var(--ha-heading-badge-border-radius, var(--ha-border-radius-pill, 99px));
      color: var(--badge-color, var(--primary-text-color, #141414)); font-size: var(--ha-heading-badge-font-size, var(--ha-font-size-s, 12px));
      font-weight: var(--ha-font-weight-medium, 500); line-height: 1;
    }
    .badge[data-appearance=heading-button].icon-only {padding: 0;}
    .badge[data-appearance=heading-button]::before {
      content: ""; position: absolute; inset: 0; z-index: -1;
      background: var(--badge-color, var(--disabled-color, #bdbdbd)); opacity: .2;
    }
    .badge[data-appearance=heading-button] .icon {color: inherit;}
    .badge[data-appearance=heading-button] .info {padding-inline: var(--ha-space-1, 4px);}
    .badge[data-appearance=heading-button]:not(:disabled) :is(.icon,.info) {opacity: .95;}
    button.badge:is([data-appearance=heading],[data-appearance=heading-button]):focus-visible {
      outline: 2px solid var(--badge-color, var(--ha-color-focus, #989898)); outline-offset: -2px;
    }
    @media(forced-colors:active){.badge{border-color:ButtonText;}.badge:focus-visible{outline:2px solid Highlight;outline-offset:2px;}.disabled{color:GrayText;}}
  `, rippleStyles];
  #state: BadgeState | undefined;
  #rendered: BadgeState | undefined;
  readonly #ripple = new RippleController(this, {
    control: () => this.#state?.appearance === 'heading' ? null : this.focusTarget,
    disabled: () => this.#state?.kind !== 'action' || this.#state.disabled,
  });
  get state(): BadgeState | undefined {return this.#state;}
  set state(raw: BadgeState) {
    const next = badgeState(raw), previous = this.#state; this.#state = next;
    if (this.focusTarget) this.focusTarget.disabled = next.disabled || next.kind !== 'action';
    this.requestUpdate('state', previous);
  }
  get focusTarget(): HTMLButtonElement | null {return this.shadowRoot?.querySelector('button.badge') ?? null;}
  focus(options?: FocusOptions): void {this.focusTarget?.focus(options);}
  blur(): void {this.focusTarget?.blur();}
  click(): void {this.focusTarget?.click();}
  connectedCallback(): void {super.connectedCallback(); this.requestUpdate();}
  disconnectedCallback(): void {this.#rendered = undefined; super.disconnectedCallback();}
  protected updated(): void {this.#rendered = this.#state;}
  #request(event: MouseEvent, state: BadgeState): void {
    if (event.defaultPrevented) return;
    if (!this.isConnected || state !== this.#state || state !== this.#rendered || state.disabled || state.kind !== 'action') {event.preventDefault(); return;}
    if (event.button !== 0) return;
    if (!this.dispatchEvent(new CustomEvent('ha-badge-request', {detail: badgeIntent({id: state.id}), bubbles: true, composed: true, cancelable: true}))) event.preventDefault();
  }
  protected render() {
    const state = this.#state; if (!state) return nothing;
    const classes = 'badge ' + (state.iconOnly ? 'icon-only ' : '') + (state.disabled ? 'disabled' : '');
    const content = html`${state.kind === 'action' && state.appearance !== 'heading' ? rippleTemplate() : nothing}${state.iconPath === null ? nothing : html`<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d=${state.iconPath}></path></svg></span>`}${state.iconOnly ? nothing : html`<span class="info">${state.label ? html`<span class="label" part="label">${state.label}</span>` : nothing}<span class="value" part="value">${state.value}</span></span>`}`;
    return state.kind === 'action'
      ? html`<button class=${classes} part="surface" data-appearance=${state.appearance} type="button" ?disabled=${state.disabled} aria-label=${state.iconOnly ? state.accessibleLabel : nothing} @click=${(event: MouseEvent) => this.#request(event, state)}>${content}</button>`
      : html`<span class=${classes} part="surface" data-appearance=${state.appearance} role=${state.iconOnly ? 'img' : nothing} aria-label=${state.iconOnly ? state.accessibleLabel : nothing}>${content}</span>`;
  }
}
markComponent(HaBadge, 'vyp-ha-badge');
export function registerBadge(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaBadge {
  return registerComponent(registry, 'vyp-ha-badge', HaBadge, 'registerBadge requires a browser CustomElementRegistry');
}
declare global {
  interface HTMLElementTagNameMap {'vyp-ha-badge': HaBadge;}
  interface HTMLElementEventMap {'ha-badge-request': BadgeRequestEvent;}
}
