import {LitElement, css, html, nothing} from 'lit';
import {chipState, chipIntent, type ChipState, type ChipIntent} from '../chip-badge-contracts.js';
import {markComponent, registerComponent} from './registration.js';

export type ChipRequestEvent = CustomEvent<ChipIntent>;
export interface ChipFocusOptions extends FocusOptions {trailing?: boolean;}
/** Compact HA paint with native sibling commands; accepted selection/removal belong to the application. */
export class HaChip extends LitElement {
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host,*,*::before,*::after{box-sizing:border-box;}
    :host{border-radius:var(--ha-button-border-radius,16px);font-size:var(--wa-font-size-s,var(--ha-font-size-s,12px));--ha-button-height:32px;--ha-button-border-radius:var(--ha-border-radius-pill,16px);display:inline-flex;max-width:100%;vertical-align:middle;--wa-color-fill-quiet:color-mix(in srgb,var(--ha-chip-label-color,var(--primary-text-color,#141414)) 8%,transparent);color:var(--ha-chip-label-color,var(--primary-text-color,#141414));}
    :host([data-vyp-ha-chip-kind="assist"]),:host([data-vyp-ha-chip-kind="status"]){--ha-chip-label-color:var(--ha-assist-chip-label-text-color,var(--primary-text-color,#141414));--ha-button-border-radius:var(--ha-assist-chip-container-shape,16px);--ha-chip-container-color:var(--ha-assist-chip-container-color,transparent);--ha-chip-container-opacity:var(--ha-assist-chip-container-opacity,1);--ha-chip-outline-color:var(--ha-assist-chip-outline-color,var(--outline-color,#d5d5d5));--ha-chip-icon-label-space:var(--ha-assist-chip-icon-label-space,var(--ha-space-2,8px));}
    :host([data-vyp-ha-chip-kind="filter"]){--ha-button-border-radius:var(--ha-border-radius-md,8px);--ha-chip-label-weight:var(--ha-font-weight-medium,500);}
    :host([data-vyp-ha-chip-kind="filter"][data-vyp-ha-chip-selected]){--ha-chip-container-color:var(--ha-filter-chip-selected-container-color,rgba(var(--rgb-primary-text-color,20,20,20),.15));--ha-chip-outline-width:var(--ha-filter-chip-selected-outline-width,0px);}
    :host([data-vyp-ha-chip-kind="input"]){--ha-button-border-radius:16px;--ha-chip-icon-size:var(--ha-input-chip-icon-size,18px);}
    :host([data-vyp-ha-chip-kind="input"][data-vyp-ha-chip-selected]){--ha-chip-container-color:var(--ha-input-chip-selected-container-color,rgba(var(--rgb-primary-text-color,20,20,20),.15));--ha-chip-container-opacity:var(--ha-input-chip-selected-container-opacity,1);--ha-chip-outline-width:var(--ha-input-chip-selected-outline-width,0px);}
    :host([hidden]){display:none;}
    .container{display:flex;flex:1;align-items:center;min-width:0;max-width:100%;height:var(--ha-button-height,32px);position:relative;border-radius:var(--ha-button-border-radius,16px);}
    .container::before,.container::after{content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;}
    .container::before{background:var(--ha-chip-container-color,transparent);opacity:var(--ha-chip-container-opacity,1);}
    .container::after{border:var(--ha-chip-outline-width,1px) solid var(--ha-chip-outline-color,var(--outline-color,#d5d5d5));}
    .container.selected.disabled::before{background:var(--primary-text-color,#141414);opacity:.12;}
    .button,.content{box-sizing:border-box;appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:var(--ha-chip-icon-label-space,var(--ha-space-2,8px));min-width:0;margin:0;border:0;border-radius:inherit;background:transparent;color:inherit;font-family:var(--vyp-ha-font-family,var(--ha-font-family-body,Roboto,Noto,sans-serif));font-size:var(--ha-font-size-m,14px);font-weight:var(--ha-font-weight-normal,400);padding-block:0;padding-inline:var(--ha-space-4,16px);position:relative;box-shadow:none;text-decoration:none;outline:none;}
    .button{appearance:auto;line-height:1;vertical-align:middle;user-select:none;-webkit-tap-highlight-color:transparent;border-color:var(--wa-color-border-loud,var(--wa-color-neutral-border-loud,var(--secondary-text-color,#5e5e5e)));cursor:pointer;transition:background-color var(--vyp-ha-motion-duration,var(--ha-animation-duration-fast,150ms)) ease-out;}
    .primary,.content{flex:1;height:var(--ha-button-height,32px);min-height:var(--ha-button-height,32px);}
    .label{padding:var(--ha-space-1,4px) 0;min-width:0;overflow:var(--ha-button-label-overflow,hidden);text-overflow:ellipsis;white-space:nowrap;font-size:var(--ha-chip-label-size,12.25px);line-height:var(--ha-chip-label-line-height,17.5px);font-weight:var(--ha-chip-label-weight,var(--ha-font-weight-normal,400));}
    .icon{display:flex;flex:none;width:var(--ha-chip-icon-size,18px);height:var(--ha-chip-icon-size,18px);color:inherit;}
    .icon svg{display:block;width:100%;height:100%;fill:currentColor;}
    .assist .primary,.assist .content,.status .content{padding-inline-start:var(--ha-assist-chip-leading-space,var(--ha-space-4,16px));padding-inline-end:var(--ha-assist-chip-trailing-space,var(--ha-space-4,16px));}
    .has-icon .primary,.has-icon .content{padding-inline-start:var(--ha-space-2,8px);}
    .remove{flex:none;padding:0;width:calc(var(--ha-chip-icon-size,18px) + 2 * var(--ha-space-2,8px));height:var(--ha-button-height,32px);min-height:var(--ha-button-height,32px);border-start-start-radius:0;border-end-start-radius:0;}
    .input .primary,.input .content{padding-inline-end:0;border-start-end-radius:0;border-end-end-radius:0;}
    .button::after{content:'';position:absolute;inset:-8px 0;}
    /* Chromium's partial raster can quantize the first Assist focus outline
       differently after an empty paint. Keep a paint item in its interior
       before focus, below the precision of the rendered color channels. */
    .assist .primary:not(:disabled,:focus-visible,[data-has-focused])::before{
      content:'';position:absolute;left:2px;top:calc(50% - 1px);width:1px;height:1px;
      pointer-events:none;background-color:rgb(0 0 0 / .00001);
      transition:background-color 1ms step-end;
      @starting-style{background-color:transparent;}
    }
    .button:focus-visible{outline:var(--ha-focus-ring-width,2px) solid var(--ha-focus-ring-color,var(--ha-color-focus,#989898));outline-offset:var(--ha-focus-ring-offset,2px);}
    .disabled .label,.disabled .icon{opacity:.38;}
    .button:disabled{cursor:not-allowed;}
    @media(hover:hover){.button:hover:not(:disabled){background-color:var(--wa-color-fill-quiet);}}
    .button:active:not(:disabled){background-color:color-mix(in oklab,var(--wa-color-fill-quiet),var(--wa-color-mix-active));}
    @media(forced-colors:active){.container::before{background:none;}.container::after{border:1px solid ButtonText;}.selected::after{border-width:2px;}.disabled{color:GrayText;}.button:focus-visible{outline-color:Highlight;}.assist .primary:not(:disabled,:focus-visible,[data-has-focused])::before{content:none;}}
  `;
  #state: ChipState | undefined;
  #rendered: ChipState | undefined;
  get state(): ChipState | undefined {return this.#state;}
  set state(raw: ChipState) {
    const next = chipState(raw), previous = this.#state;
    this.#state = next;
    this.setAttribute('data-vyp-ha-chip-kind', next.kind);
    this.toggleAttribute('data-vyp-ha-chip-selected', next.selected);
    this.toggleAttribute('data-vyp-ha-chip-disabled', next.disabled);
    for (const control of this.shadowRoot?.querySelectorAll<HTMLButtonElement>('button') ?? []) control.disabled = next.disabled;
    this.requestUpdate('state', previous);
  }
  get focusTarget(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector<HTMLButtonElement>('.primary') ?? this.shadowRoot?.querySelector<HTMLButtonElement>('.remove') ?? null;
  }
  focus(options?: ChipFocusOptions): void {
    const target = options?.trailing ? this.shadowRoot?.querySelector<HTMLButtonElement>('.remove') ?? this.focusTarget : this.focusTarget;
    target?.focus(options);
  }
  blur(): void {(this.shadowRoot?.activeElement as HTMLElement | null)?.blur();}
  click(): void {this.focusTarget?.click();}
  connectedCallback(): void {super.connectedCallback(); this.requestUpdate();}
  disconnectedCallback(): void {this.#rendered = undefined; super.disconnectedCallback();}
  protected updated(): void {this.#rendered = this.#state;}
  #request(event: MouseEvent, state: ChipState, kind: 'press' | 'select' | 'remove'): void {
    if (event.defaultPrevented) return;
    if (!this.isConnected || state !== this.#state || state !== this.#rendered || state.disabled) {event.preventDefault(); return;}
    if (event.button !== 0) return;
    const detail = chipIntent(kind === 'select' ? {id: state.id, kind, selected: !state.selected} : {id: state.id, kind});
    if (!this.dispatchEvent(new CustomEvent('ha-chip-request', {detail, bubbles: true, composed: true, cancelable: true}))) event.preventDefault();
  }
  #trailingFocusChanged = (): void => {this.requestUpdate();};
  #rememberInitialFocus(event: FocusEvent): void {
    (event.currentTarget as HTMLButtonElement).setAttribute('data-has-focused', '');
  }
  #key = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey
      || this.#state?.disabled || event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const primary = this.shadowRoot?.querySelector<HTMLButtonElement>('.primary'), remove = this.shadowRoot?.querySelector<HTMLButtonElement>('.remove');
    if (!primary || !remove) return;
    const forward = (event.key === 'ArrowRight') !== (getComputedStyle(this).direction === 'rtl');
    if (event.composedPath()[0] !== (forward ? primary : remove)) return;
    event.preventDefault(); event.stopPropagation(); (forward ? remove : primary).focus();
  };
  #icon(path: string) {return html`<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d=${path}></path></svg></span>`;}
  protected render() {
    const state = this.#state; if (!state) return nothing;
    // Browsers can omit blur when a state change removes the focused button.
    const trailingFocused = state.kind === 'input' && !state.disabled
      && this.shadowRoot?.activeElement?.classList.contains('remove');
    const path = state.kind === 'filter' && state.selected ? 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z' : state.iconPath;
    const content = html`${path === null ? nothing : this.#icon(path)}<span class="label" part="label">${state.label}</span>`;
    return html`<div class="container ${state.kind} ${state.selected ? 'selected' : ''} ${state.disabled ? 'disabled' : ''} ${path === null ? '' : 'has-icon'}" part="surface" @keydown=${this.#key}>
      ${state.kind === 'status' || state.removeOnly ? html`<span class="content">${content}</span>` : html`<button class="button primary" part="primary" type="button" ?disabled=${state.disabled} aria-pressed=${state.kind === 'filter' ? String(state.selected) : nothing} tabindex=${trailingFocused ? -1 : 0}
        @focus=${state.kind === 'assist' ? this.#rememberInitialFocus : nothing} @click=${(event: MouseEvent) => this.#request(event, state, state.kind === 'filter' ? 'select' : 'press')}>${content}</button>`}
      ${state.kind === 'input' ? html`<button class="button remove" part="remove-button" type="button" ?disabled=${state.disabled} aria-label=${state.removeLabel} tabindex=${state.removeOnly ? 0 : -1} @focus=${this.#trailingFocusChanged} @blur=${this.#trailingFocusChanged} @click=${(event: MouseEvent) => this.#request(event, state, 'remove')}>${this.#icon('M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z')}</button>` : nothing}
    </div>`;
  }
}
markComponent(HaChip, 'vyp-ha-chip');
export function registerChip(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaChip {
  return registerComponent(registry, 'vyp-ha-chip', HaChip, 'registerChip requires a browser CustomElementRegistry');
}
declare global {
  interface HTMLElementTagNameMap {'vyp-ha-chip': HaChip;}
  interface HTMLElementEventMap {'ha-chip-request': ChipRequestEvent;}
}
