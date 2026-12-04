import {LitElement, css, html, nothing} from 'lit';
import {markComponent, registerComponent} from './registration.js';
import {shellIntent, shellState, type ShellIntent, type ShellState} from '../shell-contracts.js';

export type ShellRequestEvent = CustomEvent<ShellIntent>;

const NARROW_SHELL_WIDTH = 870;
const DRAWER_SWIPE_AXIS_TOLERANCE = 32;
const DRAWER_SWIPE_SPEED = 0.35;
const DRAWER_SWIPE_RECENCY = 100;

interface DrawerTouch {
  readonly x: number;
  readonly y: number;
  readonly time: number;
}

function outsideDrawer(drawer: HTMLDialogElement, point: Pick<Touch, 'clientX' | 'clientY'>): boolean {
  const {x, y, width, height} = drawer.getBoundingClientRect();
  const outsideInline = Math.abs(point.clientX - x - width / 2) > width / 2;
  const outsideBlock = Math.abs(point.clientY - y - height / 2) > height / 2;
  return outsideInline || outsideBlock;
}

/** A responsive application shell with projected sidebar and section navigation. */
export class HaAppShell extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static get observedAttributes() {return [...super.observedAttributes, 'hidden'];}
  static styles = css`
    :host {
      display: block;
      min-inline-size: 0;
      color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      --_sidebar-expanded-width: var(--ha-sidebar-expanded-width, 256px);
      --_sidebar-safe-left: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
    }
    :host([hidden]) {display: none;}
    .shell[data-docked] {
      display: grid;
      --_sidebar: var(--ha-sidebar-width, calc(var(--_sidebar-expanded-width) + var(--_sidebar-safe-left)));
      grid-template-columns: minmax(0, var(--_sidebar)) minmax(0, 1fr);
    }
    .shell[data-sidebar-collapsed] {
      --_sidebar: calc(var(--ha-sidebar-collapsed-width, 56px) + var(--_sidebar-safe-left));
    }
    .shell[data-sidebar-collapsed] > .sidebar {
      --vyp-ha-sidebar-label-clip: inset(50%);
      --vyp-ha-sidebar-count-inline: none;
      --vyp-ha-sidebar-count-rail: inline-flex;
    }
    .main {position: relative; min-inline-size: 0; min-block-size: var(--ha-shell-min-block-size, 0px);}
    header, .drawer-title {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      min-block-size: var(--header-height, 56px);
      gap: var(--ha-space-2, 8px);
      padding-inline: var(--ha-space-4, 16px);
    }
    header {
      color: var(--app-header-text-color, var(--primary-text-color, #141414));
      background: var(--app-header-background-color, var(--card-background-color, #fff));
      border-block-end: var(--app-header-border-bottom, 1px solid var(--divider-color, #e0e0e0));
    }
    .shell[data-standalone] header {position: sticky; inset-block-start: 0; z-index: 4;}
    h1 {flex: 1; min-inline-size: 0; margin: 0; overflow-wrap: anywhere;
      font: inherit; font-size: var(--ha-font-size-xl, 20px); font-weight: var(--ha-font-weight-medium, 500);}
    .actions {display: flex; flex: 0 1 auto; min-inline-size: 0; flex-wrap: wrap; justify-content: flex-end;}
    .content {min-inline-size: 0; --ha-integrated-table-layout: auto;}
    .main:is([data-wide-toolbar], [data-detail-header]) > header {
      block-size: var(--header-height, 56px);
      padding-inline: var(--ha-space-3, 12px);
    }
    .main[data-wide-toolbar] > header {
      background: var(--sidebar-background-color, var(--app-header-background-color, var(--card-background-color, #fff)));
      border-block-end: 1px solid var(--divider-color, #e0e0e0);
    }
    .main:is([data-wide-toolbar], [data-detail-header]) h1 {
      font-weight: var(--ha-font-weight-normal, 400);
      overflow: hidden;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }
    .main[data-wide-toolbar] h1 {
      color: var(--sidebar-text-color, var(--app-header-text-color, var(--primary-text-color, #141414)));
      max-block-size: var(--header-height, 56px);
    }
    .main[data-detail-header] > header {gap: 0;}
    .main[data-detail-header] h1 {
      margin-inline-start: var(--ha-space-6, 24px);
      overflow-wrap: break-word;
      text-overflow: ellipsis;
    }
    .main[data-detail-header][data-narrow] h1 {margin-inline-start: var(--ha-space-2, 8px);}
    .main:is([data-wide-toolbar], [data-detail-header]) .actions,
    .main[data-detail-header] > header > slot[name=leading] {
      color: var(--sidebar-icon-color, var(--secondary-text-color, #595959));
    }
    .main[data-wide-toolbar] > .content {
      --ha-integrated-table-layout: wide;
    }
    header:has(> .wide-navigation) {gap: 0;}
    header:has(> .wide-navigation) > slot[name=leading], header:has(> .wide-navigation) .actions {
      display: flex; min-inline-size: 48px; color: var(--sidebar-icon-color, var(--secondary-text-color, #595959));
    }
    .wide-navigation {flex: 1; min-inline-size: 0; --ha-subpage-navigation-layout: wide;}
    .main[data-compact-toolbar] {display: grid; grid-template: "page" auto / minmax(0, 1fr);}
    .main[data-compact-toolbar] > :is(header, .content) {grid-area: page;}
    .main[data-compact-toolbar] > header {
      align-self: start;
      padding-inline: var(--ha-space-1, 4px);
      padding-block-end: 1px;
      border: 0;
      background: transparent;
      pointer-events: none;
    }
    .main[data-compact-toolbar] > header > :is(slot, .actions) {display: none;}
    .main[data-compact-leading] > header > slot[name=leading] {
      display: flex;
      pointer-events: auto;
      color: var(--sidebar-icon-color, var(--secondary-text-color, #595959));
    }
    .main[data-compact-toolbar] h1, header:has(> .wide-navigation) h1 {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .main[data-compact-toolbar] .toggle {
      inline-size: 48px;
      block-size: 48px;
      color: var(--secondary-text-color, #595959);
      pointer-events: auto;
    }
    .main[data-compact-toolbar] > .content {
      --ha-compact-toolbar-position: sticky;
      --ha-compact-toolbar-background: var(--sidebar-background-color, var(--app-header-background-color, var(--card-background-color, #fff)));
      --ha-compact-toolbar-search-action-color: var(--sidebar-icon-color, var(--secondary-text-color, #595959));
    }
    .shell[data-standalone] .main[data-compact-toolbar] > .content,
    .main[data-compact-leading] > .content {
      --ha-compact-toolbar-leading-space: 52px;
    }
    .main:has(> .bottom-navigation) {
      display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;
      min-block-size: var(--ha-shell-min-block-size, 0px);
    }
    .shell[data-standalone] .main:has(> .bottom-navigation) {min-block-size: var(--ha-shell-min-block-size, 100dvh);}
    .main[data-compact-toolbar]:has(> .bottom-navigation) {
      grid-template: "page" minmax(0, 1fr) "navigation" auto / minmax(0, 1fr);
    }
    .main[data-compact-toolbar] > .bottom-navigation {grid-area: navigation;}
    .bottom-navigation {
      position: sticky; inset-block-end: 0; z-index: 4; min-inline-size: 0;
      background: var(--sidebar-background-color, var(--card-background-color, #fff));
      border-block-start: 1px solid var(--divider-color, #e0e0e0);
      padding-block-end: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
      padding-left: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
      padding-right: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
      --ha-subpage-navigation-layout: compact;
    }
    .floating-actions {
      position: absolute;
      inset-inline-end: calc(16px + var(--_floating-safe-end));
      inset-block-end: calc(16px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
      max-inline-size: calc(100% - 32px - var(--_floating-safe-start) - var(--_floating-safe-end));
      display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--ha-space-2, 8px);
      z-index: 3;
      pointer-events: none;
      /* Composite the shadow with the action-sized layer. */
      will-change: opacity;
      --_floating-safe-start: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
      --_floating-safe-end: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
      --ha-button-box-shadow: var(--ha-box-shadow-l, 0 6px 12px -3px rgb(0 0 0 / .12), 0 16px 32px -6px rgb(0 0 0 / .2));
    }
    /* Keep floating actions below the sticky search toolbar in the compact layout. */
    .main[data-compact-toolbar] > .floating-actions {z-index: 2;}
    :host(:dir(rtl)) .floating-actions {
      --_floating-safe-start: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
      --_floating-safe-end: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
    }
    .main:has(> .bottom-navigation) > .floating-actions {
      inset-block-end: calc(84px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
    }
    slot[name=floating-actions]::slotted(*) {max-inline-size: 100%; pointer-events: auto;}
    .sidebar {
      box-sizing: border-box;
      border: 0;
      border-inline-end: 1px solid var(--divider-color, #e0e0e0);
      color: var(--sidebar-text-color, var(--primary-text-color, #141414));
      background: var(--sidebar-background-color, var(--card-background-color, #fff));
      overflow: auto;
      overscroll-behavior: contain;
      padding: 0;
      margin: 0;
      max-block-size: 100dvh;
      max-inline-size: 100vw;
    }
    .sidebar {block-size: 100dvh;}
    aside.sidebar {
      position: sticky; inset-block-start: 0; min-inline-size: 0; background-clip: padding-box;
      /* Composite the translucent divider over the page, like HA's docked drawer. */
      will-change: opacity;
    }
    /* Home Assistant's dock uses the physical left inset in either reading direction. */
    aside.sidebar :is(nav, .sidebar-footer) {margin-left: var(--_sidebar-safe-left);}
    dialog[open] {inline-size: min(var(--ha-sidebar-width, var(--_sidebar-expanded-width)), 90vw);}
    dialog:modal {
      position: fixed; inset-block: 0; inset-inline: 0 auto; touch-action: pan-y pinch-zoom;
      border-inline-end-color: transparent;
      box-shadow: var(--ha-box-shadow-l, var(--wa-shadow-l, 0 6px 12px -3px rgb(0 0 0 / .12), 0 16px 32px -6px rgb(0 0 0 / .2)));
    }
    dialog::backdrop {background: var(--ha-dialog-scrim-color, var(--wa-color-overlay-modal, #00000040));}
    .drawer-title {border-block-end: 1px solid var(--divider-color, #e0e0e0); font-size: var(--ha-font-size-xl, 20px);}
    aside.sidebar .drawer-title {padding-inline-start: calc(var(--ha-space-4, 16px) + var(--_sidebar-safe-left));}
    .drawer-title span {min-inline-size: 0; flex: 1; overflow-wrap: anywhere;}
    .sidebar-layout {
      display: flex; flex-direction: column; block-size: 100%; min-block-size: 0;
      padding-block-end: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)); box-sizing: border-box;
      --vyp-ha-sidebar-list-end-inset: max(0px, calc(var(--ha-space-1, 4px) - 1px));
    }
    .sidebar-layout .drawer-title {
      flex: none; min-block-size: calc(var(--header-height, 56px) + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));
      padding-block-start: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
      padding-inline: var(--ha-space-1, 4px) 0; gap: 3px; margin-inline-end: -1px;
      color: var(--sidebar-menu-button-text-color, var(--primary-text-color, #141414));
      background: var(--sidebar-menu-button-background-color, transparent);
    }
    .sidebar-layout .drawer-title span {
      clip-path: var(--vyp-ha-sidebar-label-clip, none);
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
      font-weight: var(--ha-font-weight-normal, 400);
      line-height: var(--ha-line-height-condensed, 1.2);
    }
    aside.sidebar .sidebar-layout .drawer-title {padding-inline-start: calc(var(--ha-space-1, 4px) + var(--_sidebar-safe-left));}
    .sidebar-layout nav {min-block-size: 0; flex: 1; overflow: auto; overscroll-behavior: contain;}
    .sidebar-footer {flex: none; max-block-size: 50%; overflow: auto; overscroll-behavior: contain;}
    .sidebar-layout .dismiss {color: var(--sidebar-icon-color, var(--secondary-text-color, #595959));}
    /* The navigation and footer scroll independently, leaving the divider free to reach the edge. */
    dialog[data-focus-close]:has(> .sidebar-layout) {overflow: visible;}
    dialog[data-focus-close] #drawer-heading:focus {outline: none;}
    dialog[data-focus-close] .dismiss:not(:focus-visible) {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
    dialog .sidebar-layout {
      --_drawer-safe-start: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
      --vyp-ha-sidebar-list-end-inset: max(0px, calc(var(--ha-space-3, 12px) - 1px));
      padding-inline-start: var(--_drawer-safe-start);
    }
    dialog:dir(rtl) .sidebar-layout {
      --_drawer-safe-start: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
    }
    dialog .sidebar-layout .drawer-title {
      margin-inline-start: calc(-1 * var(--_drawer-safe-start));
      padding-inline: calc(var(--ha-space-1, 4px) + var(--ha-space-4, 16px) + var(--_drawer-safe-start)) var(--ha-space-1, 4px);
    }
    button {
      flex: none; inline-size: 44px; block-size: 44px; border: 0; border-radius: 50%;
      color: inherit; background: transparent; cursor: pointer; display: grid; place-items: center;
    }
    @media (hover: hover) {button:hover {background: color-mix(in srgb, currentColor 8%, transparent);}}
    button:focus-visible {outline: var(--wa-focus-ring, 2px solid currentColor); outline-offset: -2px;}
    svg {inline-size: 24px; block-size: 24px; fill: currentColor;}
  `;

  #state: ShellState | undefined;
  #resize: ResizeObserver | undefined;
  #viewport: Window | null = null;
  #measurement = 0;
  #compact = false;
  #drawerSwipe?: {start: DrawerTouch; last?: DrawerTouch};
  #backdropPressed = false;

  get state(): ShellState | undefined {return this.#state;}

  set state(raw: ShellState) {
    const previous = this.#state;
    this.#state = shellState(raw);
    this.requestUpdate('state', previous);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#viewport = this.ownerDocument.defaultView;
    this.#compact = this.#measureCompact();
    // Safari Page Zoom can change the CSS viewport without delivering a new host observation.
    this.#viewport?.addEventListener('resize', this.#scheduleMeasurement);
    this.#resize = new ResizeObserver(this.#scheduleMeasurement);
    this.#resize.observe(this);
    this.requestUpdate();
  }

  #measureCompact(): boolean {
    const style = getComputedStyle(this);
    const width = Number.parseFloat(style.width);
    if (!Number.isFinite(width)) return this.clientWidth <= NARROW_SHELL_WIDTH;
    const horizontalInsets = style.boxSizing === 'border-box'
      ? Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight)
        + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.borderRightWidth)
      : 0;
    return width - horizontalInsets <= NARROW_SHELL_WIDTH;
  }

  #scheduleMeasurement = (): void => {
    cancelAnimationFrame(this.#measurement);
    this.#measurement = requestAnimationFrame(() => {
      const compact = this.#measureCompact();
      if (compact === this.#compact) return;
      this.#compact = compact;
      this.requestUpdate();
    });
  };

  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    super.attributeChangedCallback(name, previous, next);
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#resize?.disconnect();
    this.#viewport?.removeEventListener('resize', this.#scheduleMeasurement);
    this.#viewport = null;
    cancelAnimationFrame(this.#measurement);
    this.#cancelDrawerSwipe();
    this.#clearBackdropPress();
    this.#drawer?.close();
    super.disconnectedCallback();
  }

  get #drawer(): HTMLDialogElement | null {
    return this.shadowRoot?.querySelector('dialog') ?? null;
  }

  #showsDrawer(state: ShellState): boolean {
    return state.context === 'standalone' && this.#compact && state.headerLayout !== 'detail'
      && !(state.compactToolbar && state.compactToolbarLeading);
  }

  protected updated(): void {
    const drawer = this.#drawer;
    if (!drawer || !this.isConnected) {
      this.#cancelDrawerSwipe();
      this.#clearBackdropPress();
      return;
    }
    if (this.state!.drawerOpen && !this.hidden) {
      if (!drawer.open) drawer.showModal();
      return;
    }
    this.#cancelDrawerSwipe();
    this.#clearBackdropPress();
    if (!drawer.open) return;
    const restore = drawer.matches(':focus-within');
    drawer.close();
    if (restore) this.shadowRoot!.querySelector<HTMLButtonElement>('.toggle')?.focus({preventScroll: true});
  }

  #request(reason: ShellIntent['reason']) {
    const state = this.#state!;
    if (!this.#showsDrawer(state) || !this.isConnected) return;
    const open = reason === 'toggle' && !state.drawerOpen;
    if (open === state.drawerOpen) return;
    const detail = shellIntent({open, reason});
    const event: ShellRequestEvent = new CustomEvent('ha-shell-request', {detail, bubbles: true, composed: true, cancelable: true});
    this.dispatchEvent(event);
  }

  #cancel(event: Event) {
    event.preventDefault();
    this.#request('escape');
  }

  #pressBackdrop(event: PointerEvent) {
    const drawer = event.currentTarget as HTMLDialogElement;
    this.#backdropPressed = event.isPrimary && event.button === 0 && event.target === drawer
      && drawer.matches(':modal') && outsideDrawer(drawer, event);
  }

  #clearBackdropPress() {
    this.#backdropPressed = false;
  }

  #backdrop(event: MouseEvent) {
    const pressed = this.#backdropPressed;
    this.#clearBackdropPress();
    const drawer = event.currentTarget as HTMLDialogElement;
    if (pressed && event.target === drawer && drawer.matches(':modal') && outsideDrawer(drawer, event)) {
      this.#request('backdrop');
    }
  }

  #startDrawerSwipe(event: TouchEvent) {
    this.#cancelDrawerSwipe();
    const drawer = event.currentTarget as HTMLDialogElement;
    if (event.touches.length !== 1 || !drawer.matches(':modal')) return;
    const touch = event.touches[0];
    if (outsideDrawer(drawer, touch)) return;
    this.#drawerSwipe = {start: {x: touch.clientX, y: touch.clientY, time: event.timeStamp}};
  }

  #moveDrawerSwipe(event: TouchEvent) {
    if (event.touches.length !== 1) {
      this.#cancelDrawerSwipe();
      return;
    }
    if (!this.#drawerSwipe) return;
    const {clientX, clientY} = event.touches[0];
    this.#drawerSwipe.last = {x: clientX, y: clientY, time: event.timeStamp};
  }

  #finishDrawerSwipe(event: TouchEvent) {
    const swipe = this.#drawerSwipe;
    this.#cancelDrawerSwipe();
    if (!swipe?.last) return;
    const drawer = event.currentTarget as HTMLDialogElement;
    const {start, last} = swipe;
    const distance = (last.x - start.x) * (drawer.matches(':dir(rtl)') ? 1 : -1);
    if (distance <= Math.abs(last.y - start.y) + DRAWER_SWIPE_AXIS_TOLERANCE) return;
    const elapsed = last.time - start.time;
    const recent = event.timeStamp - last.time < DRAWER_SWIPE_RECENCY;
    const fast = recent && elapsed > 0 && distance / elapsed > DRAWER_SWIPE_SPEED;
    if (fast || distance > drawer.getBoundingClientRect().width / 2) this.#request('dismiss');
  }

  #cancelDrawerSwipe() {
    this.#drawerSwipe = undefined;
  }

  protected render() {
    const state = this.state;
    if (!state) return nothing;
    const standalone = state.context === 'standalone';
    const compactToolbar = this.#compact && state.compactToolbar;
    const compactLeading = compactToolbar && state.compactToolbarLeading;
    const showDrawer = this.#showsDrawer(state);
    const detailHeader = state.headerLayout === 'detail';
    const collapsed = standalone && !this.#compact && state.sidebarCollapsed === true;
    const focusClose = showDrawer && state.drawerCloseButton === 'focus-visible';
    const title = html`<span id="drawer-heading" part="sidebar-title" tabindex=${focusClose ? -1 : nothing}
      ?autofocus=${focusClose}>${state.sidebarTitle ?? state.navigationLabel}</span>`;
    const dismiss = this.#compact ? html`
      <button type="button" class="dismiss" part="sidebar-dismiss" tabindex=${focusClose ? 0 : nothing} ?autofocus=${!focusClose}
        aria-label=${state.closeLabel} @click=${() => this.#request('dismiss')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.6 12 10.6 18 4.6 19.4 6 13.4 12 19.4 18 18 19.4 12 13.4 6 19.4 4.6 18 10.6 12 4.6 6Z"></path></svg>
      </button>` : nothing;
    const navigation = state.sidebarTitle === undefined ? html`
      <div class="drawer-title" part="sidebar-heading">
        ${title}${dismiss}
      </div>
      <nav aria-label=${state.navigationLabel}><slot name="sidebar"></slot></nav>
    ` : html`
      <div class="sidebar-layout">
        <div class="drawer-title" part="sidebar-heading">
          ${this.#compact ? nothing : html`<slot name="sidebar-control"></slot>`}
          ${title}${dismiss}
        </div>
        <nav part="sidebar-navigation" aria-label=${state.navigationLabel}><slot name="sidebar"></slot></nav>
        <div class="sidebar-footer" part="sidebar-footer"><slot name="sidebar-footer"></slot></div>
      </div>
    `;
    return html`
      <div class="shell" ?data-standalone=${standalone} ?data-docked=${standalone && !this.#compact} ?data-sidebar-collapsed=${collapsed}>
        ${showDrawer ? html`
          <dialog id="drawer" class="sidebar" part="sidebar" aria-labelledby="drawer-heading" ?data-focus-close=${focusClose}
            @cancel=${this.#cancel} @pointerdown=${this.#pressBackdrop} @pointercancel=${this.#clearBackdropPress}
            @click=${this.#backdrop} @touchstart=${this.#startDrawerSwipe}
            @touchmove=${this.#moveDrawerSwipe} @touchend=${this.#finishDrawerSwipe} @touchcancel=${this.#cancelDrawerSwipe}>${navigation}</dialog>
          ` : nothing}
        ${standalone && !this.#compact ? html`<aside class="sidebar" part="sidebar">${navigation}</aside>` : nothing}
        <div class="main" part="main" ?data-compact-toolbar=${compactToolbar} ?data-compact-leading=${compactLeading}
          ?data-wide-toolbar=${!this.#compact && (state.compactToolbar || state.subpageNavigation)}
          ?data-detail-header=${detailHeader} ?data-narrow=${detailHeader && this.#compact}>
          <header part="header">
            ${showDrawer ? html`
              <button type="button" class="toggle" part="drawer-trigger" aria-label=${state.openLabel}
                aria-controls="drawer" aria-expanded=${String(state.drawerOpen)} @click=${() => this.#request('toggle')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6H21V8H3ZM3 11H21V13H3ZM3 16H21V18H3Z"></path></svg>
              </button>` : nothing}
            <slot name="leading"></slot>
            <h1 part="title">${state.title}</h1>
            ${state.subpageNavigation && !this.#compact ? html`
              <div class="wide-navigation" part="section-navigation"><slot name="section-navigation"></slot></div>` : nothing}
            <div class="actions" part="toolbar"><slot name="actions"></slot></div>
          </header>
          <div class="content" part="content" role=${standalone ? 'main' : nothing}><slot></slot></div>
          ${state.subpageNavigation && this.#compact ? html`
            <div class="bottom-navigation" part="section-navigation"><slot name="section-navigation"></slot></div>` : nothing}
          <div class="floating-actions" part="floating-actions"><slot name="floating-actions"></slot></div>
        </div>
      </div>
    `;
  }
}
markComponent(HaAppShell, 'vyp-ha-app-shell');

export function registerAppShell(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaAppShell {
  return registerComponent(registry, 'vyp-ha-app-shell', HaAppShell, 'AppShell registration requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-app-shell': HaAppShell;}
  interface HTMLElementEventMap {'ha-shell-request': ShellRequestEvent;}
}
