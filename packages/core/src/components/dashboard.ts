import {LitElement, css, html, nothing, type ReactiveController} from 'lit';
import {html as staticHtml, literal} from 'lit/static-html.js';
import {
  formatStateDisplay, headingIntent, headingState, stateDisplayState, tileIntent, tileState,
  type HeadingIntent, type HeadingState, type StateDisplayState, type TileGesture, type TileIntent, type TileState,
} from '../dashboard-contracts.js';
import {isRunningTimestamp} from '../dashboard-timestamps.js';
import {markComponent, registerComponent} from './registration.js';
import {TilePointerActions} from './tile-actions.js';

export type TileEvent = CustomEvent<TileIntent>;
export type HeadingEvent = CustomEvent<HeadingIntent>;
export type TileFeaturePosition = 'bottom' | 'inline';

const foundation = css`
  :host {
    display: block; min-inline-size: 0;
    color: var(--vyp-ha-text, var(--primary-text-color, #141414));
    font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
      var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
    --_secondary: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959));
    --_focus: var(--ha-color-focus, var(--primary-color, #00639c));
  }
  :host([hidden]) {display: none;}
  button {
    appearance: none; box-sizing: border-box; border: 0; padding: 0;
    color: inherit; background: transparent; font: inherit; cursor: pointer;
  }
  button:disabled {opacity: .55; cursor: not-allowed;}
  button:focus-visible {outline: 2px solid var(--_focus); outline-offset: -2px;}
  svg {display: block; flex: none; inline-size: 24px; block-size: 24px; fill: currentColor;}
`;
const levels = {2: literal`h2`, 3: literal`h3`, 4: literal`h4`, 5: literal`h5`, 6: literal`h6`};
const nextPath = 'M8.59 16.59 13.17 12 8.59 7.41 10 6 16 12 10 18Z';
const unavailablePath = 'M10 3H14V14H10V3M10 21V17H14V21H10Z';

function icon(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

function display(state: StateDisplayState) {
  return html`<bdi part="state" class="state" lang=${state.locale} data-state-kind=${state.state.kind}>${formatStateDisplay(state)}</bdi>`;
}

class StateClock implements ReactiveController {
  #timer?: ReturnType<typeof setInterval>;

  constructor(private readonly host: LitElement, private readonly current: () => StateDisplayState | null | undefined) {
    host.addController(this);
  }

  hostConnected(): void {this.host.requestUpdate();}

  hostUpdated(): void {
    const state = this.current();
    const ticking = state && state.now === undefined && (state.content ?? [state.state])
      .some(value => value.kind === 'timestamp' && isRunningTimestamp(value.format));
    if (!ticking || !this.host.isConnected) this.hostDisconnected();
    else if (this.#timer === undefined) this.#timer = setInterval(() => this.host.requestUpdate(), 1_000);
  }

  hostDisconnected(): void {
    clearInterval(this.#timer);
    this.#timer = undefined;
  }
}

export class HaStateDisplay extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [foundation, css`
    :host {display: inline; overflow-wrap: anywhere;}
    :host([hidden]) {display: none;}
    .state[data-state-kind=unavailable], .state[data-state-kind=unknown] {color: var(--_secondary);}
  `];
  #state?: StateDisplayState;
  constructor() {
    super();
    new StateClock(this, () => this.#state);
  }

  get state(): StateDisplayState | undefined {return this.#state;}
  set state(raw: StateDisplayState) {
    const previous = this.#state;
    this.#state = stateDisplayState(raw);
    this.requestUpdate('state', previous);
  }
  protected render() {return this.state ? display(this.state) : nothing;}
}

export class HaTile extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [foundation, css`
    :host {height: 100%;}
    .surface {
      box-sizing: border-box; display: flex; flex-direction: column; min-inline-size: 0; block-size: 100%; position: relative;
      --_border: var(--ha-card-border-width, 1px);
      --_radius: var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px));
      --_tile-accent: var(--tile-color, var(--state-icon-color, var(--vyp-ha-primary, var(--primary-color, #00639c))));
      border: var(--_border) solid var(--vyp-ha-border, var(--ha-card-border-color, var(--divider-color, #d5d5d5)));
      border-radius: var(--_radius);
      background: var(--vyp-ha-surface-raised, var(--ha-card-background, var(--card-background-color, #fff)));
      box-shadow: var(--ha-card-box-shadow, none);
    }
    .surface[data-selected]::after {
      content: ""; pointer-events: none; position: absolute; inset: 0; border-radius: inherit;
      box-shadow: inset 0 0 0 1px var(--_tile-accent);
    }
    .row {display: flex; align-items: center; flex: 1 1 auto; min-inline-size: 0;}
    .surface[data-features] .row {margin-block-start: calc(-1 * var(--_border));}
    .surface[data-features] .main {min-block-size: var(--row-height, 56px);}
    .main {
      position: relative; display: flex; align-items: center; flex: 1 1 auto; min-inline-size: 0;
      box-sizing: border-box; align-self: stretch; gap: 10px; padding-inline: max(0px, calc(10px - var(--_border)));
      min-block-size: calc(var(--row-height, 56px) - 2 * var(--_border));
      border-radius: var(--_radius);
    }
    [data-vertical] .main {
      flex-direction: column; justify-content: center; text-align: center;
      gap: var(--_tile-fixed-info-gap, 10px);
      padding: max(0px, calc(10px - var(--_border))) max(0px, calc(var(--ha-space-2, 8px) - var(--_border)));
    }
    .body {display: flex; flex: 1; flex-direction: column; justify-content: center; gap: 0; min-inline-size: 0; text-align: inherit; border-radius: inherit;}
    [data-vertical] .body {
      box-sizing: border-box; flex: initial; align-items: center; inline-size: 100%;
      gap: var(--_tile-fixed-info-gap, 0px);
      min-block-size: var(--_tile-fixed-info-min-height, auto);
    }
    [data-vertical] .body:not(:has(.state)) {padding-block-end: var(--_tile-fixed-info-gap, 0px);}
    [data-vertical] .label {
      display: grid; align-content: center;
      inline-size: 100%;
      min-block-size: var(--_tile-fixed-info-primary-min-height, auto);
    }
    .label {
      font-size: var(--ha-tile-info-primary-font-size, inherit);
      font-weight: var(--ha-tile-info-primary-font-weight, var(--ha-font-weight-medium, 500));
      line-height: var(--ha-tile-info-primary-line-height, inherit);
      letter-spacing: var(--ha-tile-info-primary-letter-spacing, .1px);
      color: var(--ha-tile-info-primary-color, inherit);
      overflow: hidden; overflow-wrap: anywhere; max-inline-size: 100%;
    }
    .state {
      font-size: var(--ha-tile-info-secondary-font-size, var(--ha-font-size-s, 12px));
      font-weight: var(--ha-tile-info-secondary-font-weight, var(--ha-font-weight-normal, 400));
      line-height: var(--ha-tile-info-secondary-line-height, var(--ha-line-height-condensed, 1.2));
      letter-spacing: var(--ha-tile-info-secondary-letter-spacing, .4px);
      color: var(--ha-tile-info-secondary-color, inherit);
      direction: inherit;
      inline-size: 100%; min-inline-size: 0;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    button.body::before {content: ""; position: absolute; inset: 0; border-radius: inherit;}
    button.body:focus-visible {outline: none;}
    button.body:focus-visible::before {outline: 2px solid var(--_focus); outline-offset: -2px;}
    button.body:hover:not(:disabled)::before {background: color-mix(in srgb, currentColor 4%, transparent);}
    button.body:active:not(:disabled)::before {background: color-mix(in srgb, currentColor 12%, transparent);}
    button.body:disabled::before {pointer-events: none;}
    button[data-gestures] {touch-action: manipulation; -webkit-touch-callout: none;}
    .icon-wrapper {display: grid; place-items: center; flex: none; position: relative; z-index: 1;}
    span.icon-wrapper {pointer-events: none;}
    button.icon-wrapper {inline-size: 44px; block-size: 44px; margin: -4px; border-radius: 50%;}
    .icon-shape {
      display: grid; place-items: center; inline-size: var(--tile-icon-size, 36px); block-size: var(--tile-icon-size, 36px);
      border-radius: var(--ha-tile-icon-border-radius, var(--ha-border-radius-pill, 99px));
      position: relative;
      color: var(--tile-inactive-color, var(--state-inactive-color, var(--_secondary)));
    }
    [data-active] .icon-shape {color: var(--_tile-accent);}
    [data-unavailable] .icon-shape {color: var(--state-unavailable-color, var(--_secondary));}
    .icon-paint {
      display: grid; place-items: center; inline-size: 100%; block-size: 100%;
      position: relative; border-radius: inherit; overflow: hidden;
    }
    button.icon-wrapper .icon-paint::before {
      content: ""; position: absolute; inset: 0; border-radius: inherit; background: currentColor;
      opacity: var(--tile-icon-opacity, .20);
    }
    @media (hover: hover) {
      button.icon-wrapper:hover:not(:disabled) .icon-paint::before {opacity: var(--tile-icon-hover-opacity, .35);}
    }
    .icon-shape svg {position: relative;}
    .glyph {display: block;}
    .glyph svg {display: inline-block; vertical-align: middle;}
    .glyph slot::slotted(img) {
      position: relative; display: block; inline-size: var(--tile-icon-size, 36px);
      block-size: var(--tile-icon-size, 36px); object-fit: cover;
    }
    .availability-badge {
      position: absolute; inset-block-start: -3px; inset-inline-end: -3px;
      display: grid; place-items: center; inline-size: 16px; block-size: 16px;
      border-radius: var(--ha-border-radius-md, 8px);
      color: var(--tile-badge-icon-color, var(--white-color, #fff));
      background: var(--tile-badge-background-color, var(--orange-color, #ff9800));
      pointer-events: none;
    }
    .availability-badge svg {inline-size: 12px; block-size: 12px;}
    .inline-features::slotted(*) {
      box-sizing: border-box; flex: none; min-inline-size: 0;
      inline-size: calc(50% - var(--column-gap, 8px) / 2 - var(--ha-space-3, 12px));
      padding: 0 calc(var(--ha-space-3, 12px) - var(--_border)); padding-inline-start: 0;
      --feature-height: var(--ha-space-9, 36px);
    }
    .features {display: block;}
    .surface[data-features] .features {margin-block-end: calc(-1 * var(--_border));}
    .features::slotted(*) {margin: 0 12px 12px;}
    .features::slotted(vyp-ha-tile-features) {margin: 0;}
    @media (forced-colors: active) {.surface[data-selected] {border-color: Highlight;}}
  `];
  #state?: TileState;
  readonly #bodyActions = new TilePointerActions(gesture => this.#request('tile', gesture));
  readonly #iconActions = new TilePointerActions(gesture => this.#request('tile-icon', gesture));

  constructor() {
    super();
    new StateClock(this, () => this.#state?.display);
  }

  get state(): TileState | undefined {return this.#state;}
  set state(raw: TileState) {
    const previous = this.#state;
    const next = tileState(raw);
    const targetChanged = previous?.id !== next.id || previous.disabled !== next.disabled;
    const bodyTapChanged = previous?.actionable !== next.actionable;
    this.#bodyActions.configure(next.gestures, targetChanged || bodyTapChanged);
    this.#iconActions.configure(next.iconGestures, targetChanged || previous?.iconTap !== next.iconTap
      || previous?.iconLabel !== next.iconLabel || (next.iconTap === false && bodyTapChanged));
    this.#state = next;
    this.requestUpdate('state', previous);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#bodyActions.reset();
    this.#iconActions.reset();
  }

  #cancelMultitouch = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && !event.isPrimary) {
      this.#bodyActions.cancelPress();
      this.#iconActions.cancelPress();
    }
  };

  #updateFeatures = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    slot.parentElement?.toggleAttribute('data-features', slot.assignedElements().length > 0);
  };

  #request(kind: TileIntent['kind'], gesture?: TileGesture): void {
    const state = this.#state!;
    const target = kind === 'tile-icon' && !gesture && state.iconTap === false ? 'tile' : kind;
    const tap = target === 'tile' ? state.actionable : Boolean(state.iconLabel);
    if (state.disabled || (!gesture && !tap)) return;
    this.dispatchEvent(new CustomEvent<TileIntent>('ha-tile-request', {
      detail: tileIntent(gesture ? {kind: target, id: state.id, gesture} : {kind: target, id: state.id}),
      bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.state;
    if (!state) return nothing;
    const {label, display: value, iconPath, iconLabel, layout, active, selected, actionable, disabled,
      gestures, iconGestures, iconTap} = state;
    const body = this.#bodyActions;
    const iconActions = this.#iconActions;
    const unavailable = value?.state.kind === 'unavailable';
    const glyph = iconPath ? html`<span class="icon-shape" part="icon">
      <span class="icon-paint"><span class="glyph" aria-hidden="true"><slot name="icon">${icon(iconPath)}</slot></span></span>
      ${unavailable ? html`<span class="availability-badge" part="availability-badge" aria-hidden="true">${icon(unavailablePath)}</span>` : nothing}
    </span>` : nothing;
    const copy = html`<span class="label" id="tile-label" part="label">${label}</span>${value ? display(value) : nothing}`;
    return html`<article class="surface" part="surface" aria-labelledby="tile-label" @pointerdown=${this.#cancelMultitouch}
      ?data-vertical=${layout === 'vertical'} ?data-active=${active && !unavailable} ?data-selected=${selected === true} ?data-unavailable=${unavailable}>
      <div class="row">
        <div class="main">
          ${iconLabel && (iconTap !== false || iconGestures) ? html`<button class="icon-wrapper" type="button" aria-label=${iconLabel}
            ?disabled=${disabled} ?data-gestures=${Boolean(iconGestures)} @click=${iconActions.click} @contextmenu=${iconActions.contextMenu}
            @pointerdown=${iconActions.start} @pointermove=${iconActions.move} @pointerup=${iconActions.end}
            @pointercancel=${iconActions.cancel} @pointerleave=${iconActions.cancel}>${glyph}</button>`
            : iconPath ? html`<span class="icon-wrapper">${glyph}</span>` : nothing}
          ${actionable || gestures ? html`<button type="button" class="body" part="primary" ?disabled=${disabled}
            ?data-gestures=${Boolean(gestures)} aria-pressed=${selected === null ? nothing : String(selected)}
            @click=${body.click} @contextmenu=${body.contextMenu} @pointerdown=${body.start} @pointermove=${body.move}
            @pointerup=${body.end} @pointercancel=${body.cancel} @pointerleave=${body.cancel}>${copy}</button>`
            : html`<div class="body" part="primary">${copy}</div>`}
        </div>
        <slot class="inline-features" name="inline-features"></slot>
      </div>
      <slot class="features" @slotchange=${this.#updateFeatures}></slot>
    </article>`;
  }
}

/** Layout for the feature controls projected below a Tile's primary row. */
export class HaTileFeatures extends LitElement {
  static properties = {position: {reflect: true, noAccessor: true}};
  static styles = css`
    :host {
      display: block; box-sizing: border-box; min-inline-size: 0;
      padding: 0 calc(var(--ha-space-3, 12px) - var(--ha-card-border-width, 1px)) var(--ha-space-3, 12px);
    }
    :host([hidden]) {display: none;}
    .grid {display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-card-feature-gap, 12px);}
    .grid[data-two] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: calc(var(--column-gap, 8px) + 2 * var(--ha-space-3, 12px));
    }
    .grid::slotted(*) {box-sizing: border-box; min-inline-size: 0; margin: 0;}
    .grid::slotted(vyp-ha-slider) {--control-slider-thickness: var(--feature-height, 42px);}
    .grid[data-two]::slotted(:nth-child(even)) {
      margin-inline-start: calc(-1 * (var(--ha-space-3, 12px) + var(--column-gap, 8px) / 2));
      padding-inline-start: calc(var(--ha-space-3, 12px) + var(--column-gap, 8px) / 2);
      border-inline-start: 1px solid var(--ha-color-border-neutral-quiet, var(--divider-color, #d5d5d5));
    }
    .grid[data-two]::slotted(:last-child:nth-child(odd)) {grid-column: 1 / -1;}
  `;

  #position: TileFeaturePosition = 'bottom';
  #count = 0;

  get position(): TileFeaturePosition {return this.#position;}
  set position(value: TileFeaturePosition) {
    const previous = this.#position;
    this.#position = value === 'inline' ? 'inline' : 'bottom';
    this.requestUpdate('position', previous);
  }

  #sync = (event: Event): void => {
    const count = (event.target as HTMLSlotElement).assignedElements().length;
    if (count !== this.#count) {
      this.#count = count;
      this.requestUpdate();
    }
  };

  protected render() {
    return html`<slot class="grid" ?data-two=${this.position === 'inline' && this.#count > 1}
      @slotchange=${this.#sync}></slot>`;
  }
}

export class HaHeading extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [foundation, css`
    :host {display: flex; flex-direction: column; justify-content: flex-end; min-block-size: 24px;}
    .row {
      display: flex; align-items: center; justify-content: space-between;
      gap: var(--ha-space-2, 8px); padding-inline: var(--ha-space-1, 4px);
    }
    .heading {
      margin: 0; min-inline-size: 0; flex: 0 1 max-content;
      color: var(--ha-heading-card-title-color, var(--primary-text-color, #141414));
      font-size: var(--ha-heading-card-title-font-size, var(--ha-font-size-l, 16px));
      font-weight: var(--ha-heading-card-title-font-weight, var(--ha-font-weight-normal, 400));
      line-height: var(--ha-heading-card-title-line-height, var(--ha-line-height-normal, 1.6));
      letter-spacing: .1px;
    }
    .row:has(.badges:not([hidden])) .heading {
      flex: 1 0 min(var(--ha-heading-card-title-min-width, 150px), calc(100% - var(--ha-space-2, 8px)));
      max-inline-size: max-content;
      --_badge-access-basis: min(
        var(--ha-heading-card-title-min-width, 150px),
        max(60%, calc(100% - var(--ha-space-2, 8px) - var(--ha-space-11, 44px) - var(--ha-space-4, 16px)))
      );
    }
    /* Reveal clipped badge actions for keyboard focus and the primary touch pointer. */
    .row:has(.badges:focus-within) .heading {flex-basis: var(--_badge-access-basis);}
    @media (pointer: coarse) {
      .row:has(.badges:not([hidden])) .heading {flex-basis: var(--_badge-access-basis);}
    }
    [data-subtitle] .heading {
      color: var(--ha-heading-card-subtitle-color, var(--_secondary));
      font-size: var(--ha-heading-card-subtitle-font-size, var(--ha-font-size-m, 14px));
      font-weight: var(--ha-heading-card-subtitle-font-weight, var(--ha-font-weight-medium, 500));
      line-height: var(--ha-heading-card-subtitle-line-height, var(--ha-line-height-condensed, 1.2));
    }
    .label, .action {
      display: flex; gap: var(--ha-space-2, 8px); align-items: center;
      text-align: start; min-inline-size: 0; max-inline-size: 100%; letter-spacing: inherit;
    }
    .text {min-inline-size: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
    .action {border-radius: var(--ha-border-radius-md, 8px);}
    .heading svg {inline-size: 18px; block-size: 18px;}
    .chevron {flex: none; transition: translate var(--vyp-ha-motion-duration, 180ms) ease-in-out;}
    :host(:dir(rtl)) .chevron svg {transform: scaleX(-1);}
    @media (hover: hover) {
      .action:hover:not(:disabled) .chevron {translate: 4px;}
      :host(:dir(rtl)) .action:hover:not(:disabled) .chevron {translate: -4px;}
    }
    @media (prefers-reduced-motion: reduce) {.chevron {transition: none;}}
    .badges {
      display: flex; flex: 0 1 auto; min-inline-size: 0; max-inline-size: 100%;
      overflow: auto; scrollbar-width: none; line-height: normal;
      --_fade-direction: to right; --_fade-start: 0px; --_fade-end: 0px;
    }
    .badges[hidden] {display: none;}
    .badges:focus-visible {outline: 2px solid var(--_focus); outline-offset: -2px;}
    .badges:dir(rtl) {--_fade-direction: to left;}
    .badges[data-fade-start] {--_fade-start: var(--ha-space-4, 16px);}
    .badges[data-fade-end] {--_fade-end: var(--ha-space-4, 16px);}
    .badges:is([data-fade-start],[data-fade-end]) {
      cursor: grab; mask-image: linear-gradient(var(--_fade-direction), transparent, black var(--_fade-start),
        black calc(100% - var(--_fade-end)), transparent);
    }
    .badges[data-dragging] {cursor: grabbing; user-select: none;}
    .badge-list {display: flex; flex: none; align-items: center; gap: var(--ha-space-2, 8px);}
    slot::slotted(*) {flex: none; min-inline-size: fit-content;}
  `];
  #state?: HeadingState;
  #drag?: {track: HTMLElement; pointer: number; x: number; offset: number; listeners: AbortController};
  #draggedBadge = false;
  readonly #badgeResize = new ResizeObserver(() => this.#updateFades(this.#badgeTrack));
  readonly #badgeClicks = {
    capture: true,
    handleEvent: (event: MouseEvent): void => {
      if (!this.#draggedBadge || event.detail === 0) return;
      this.#draggedBadge = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  get #badgeTrack(): HTMLDivElement {
    return this.renderRoot.querySelector<HTMLDivElement>('.badges')!;
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#badgeResize.disconnect();
    this.#stopBadgeDrag();
    this.#draggedBadge = false;
    super.disconnectedCallback();
  }

  protected updated(): void {
    if (!this.state) return;
    const track = this.#badgeTrack;
    this.#badgeResize.observe(track);
    this.#badgeResize.observe(track.firstElementChild!);
    this.#updateFades(track);
  }

  #syncBadges(event: Event): void {
    const slot = event.currentTarget as HTMLSlotElement;
    this.#badgeTrack.hidden = slot.assignedElements().length === 0;
  }

  #scroll(event: Event): void {
    this.#updateFades(event.currentTarget as HTMLElement);
  }

  #scrollBadgesWithKeyboard(event: KeyboardEvent): void {
    if (event.target !== event.currentTarget || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const track = event.currentTarget as HTMLElement;
    const previous = track.scrollLeft;
    const distance = event.key === 'ArrowLeft' ? -40 : 40;
    track.scrollLeft = previous + distance;
    if (track.scrollLeft !== previous) event.preventDefault();
  }

  #updateFades(track: HTMLElement): void {
    const offset = Math.abs(track.scrollLeft);
    const available = track.scrollWidth - track.clientWidth;
    track.toggleAttribute('data-fade-start', offset > 1);
    track.toggleAttribute('data-fade-end', available - offset > 1);
    track.tabIndex = available > 1 ? 0 : -1;
  }

  #startBadgeDrag(event: PointerEvent): void {
    this.#draggedBadge = false;
    const track = event.currentTarget as HTMLElement;
    if (event.pointerType !== 'mouse' || event.button !== 0 || track.scrollWidth <= track.clientWidth) return;
    this.#stopBadgeDrag();
    const listeners = new AbortController();
    this.#drag = {track,pointer:event.pointerId,x:event.clientX,offset:track.scrollLeft,listeners};
    const view = track.ownerDocument.defaultView!;
    const options = {capture:true,signal:listeners.signal};
    // Keep tracking the press before capture so a move can start beyond the rail.
    view.addEventListener('pointermove',this.#moveBadges,options);
    view.addEventListener('pointerup',this.#finishBadgeDrag,options);
    view.addEventListener('pointercancel',this.#finishBadgeDrag,options);
    view.addEventListener('blur',this.#stopBadgeDrag,{signal:listeners.signal});
  }

  #moveBadges = (event: PointerEvent): void => {
    const drag = this.#drag!;
    if (drag.pointer !== event.pointerId) return;
    const {track} = drag;
    const delta = event.clientX - drag.x;
    if (!track.hasPointerCapture(event.pointerId)) {
      if (Math.abs(delta) < 4) return;
      track.setPointerCapture(event.pointerId);
      track.toggleAttribute('data-dragging', true);
      this.#draggedBadge = true;
    }
    event.preventDefault();
    track.scrollLeft = drag.offset - delta;
  };

  #finishBadgeDrag = (event: PointerEvent): void => {
    if (this.#drag?.pointer === event.pointerId) this.#stopBadgeDrag();
  };

  #stopBadgeDrag = (): void => {
    const drag = this.#drag;
    if (!drag) return;
    this.#drag = undefined;
    drag.listeners.abort();
    drag.track.removeAttribute('data-dragging');
  };
  get state(): HeadingState | undefined {return this.#state;}
  set state(raw: HeadingState) {
    const previous = this.#state;
    this.#state = headingState(raw);
    this.requestUpdate('state', previous);
  }

  #request(): void {
    const {actionable, disabled, id} = this.#state!;
    if (!actionable || disabled) return;
    this.dispatchEvent(new CustomEvent<HeadingIntent>('ha-heading-request', {
      detail: headingIntent({kind: 'heading', id}), bubbles: true, composed: true, cancelable: true,
    }));
  }

  protected render() {
    const state = this.state;
    if (!state) return nothing;
    const {label, level, size, iconPath, actionable, disabled} = state;
    const tag = levels[level];
    const content = html`${iconPath ? icon(iconPath) : nothing}<span class="text">${label}</span>`;
    const title = staticHtml`<${tag} id="heading" class="heading" part="heading">${actionable
        ? html`<button type="button" class="action" part="action" ?disabled=${disabled} @click=${this.#request}>
          ${content}<span class="chevron">${icon(nextPath)}</span></button>`
        : html`<span class="label">${content}</span>`}</${tag}>`;
    return html`<div class="row" part="row" ?data-subtitle=${size === 'subtitle'}>
      ${title}
      <div class="badges" part="badges" role="group" aria-labelledby="heading" hidden @scroll=${this.#scroll} @click=${this.#badgeClicks}
          @keydown=${this.#scrollBadgesWithKeyboard} @pointerdown=${this.#startBadgeDrag} @lostpointercapture=${this.#finishBadgeDrag}>
        <div class="badge-list"><slot @slotchange=${this.#syncBadges}></slot></div>
      </div>
    </div>`;
  }
}

markComponent(HaTile, 'vyp-ha-tile');
markComponent(HaTileFeatures, 'vyp-ha-tile-features');
markComponent(HaHeading, 'vyp-ha-heading');
markComponent(HaStateDisplay, 'vyp-ha-state-display');

export function registerTile(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaTile {
  return registerComponent(registry, 'vyp-ha-tile', HaTile, 'registerTile requires a browser CustomElementRegistry');
}
export function registerTileFeatures(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaTileFeatures {
  return registerComponent(registry, 'vyp-ha-tile-features', HaTileFeatures, 'registerTileFeatures requires a browser CustomElementRegistry');
}
export function registerHeading(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaHeading {
  return registerComponent(registry, 'vyp-ha-heading', HaHeading, 'registerHeading requires a browser CustomElementRegistry');
}
export function registerStateDisplay(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaStateDisplay {
  return registerComponent(registry, 'vyp-ha-state-display', HaStateDisplay, 'registerStateDisplay requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {
    'vyp-ha-tile': HaTile;
    'vyp-ha-tile-features': HaTileFeatures;
    'vyp-ha-heading': HaHeading;
    'vyp-ha-state-display': HaStateDisplay;
  }
  interface HTMLElementEventMap {
    'ha-tile-request': TileEvent;
    'ha-heading-request': HeadingEvent;
  }
}
