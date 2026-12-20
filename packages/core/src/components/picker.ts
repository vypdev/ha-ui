import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {areaPickerAddRequest, isIconPickerIdentifier, pickerColorCss, pickerIntent, pickerState, type AreaPickerAddRequest, type PickerIntent, type PickerOption, type PickerState} from '../picker-contracts.js';
import {opaqueCssColor as opaquePickerColor} from '../opaque-css-color.js';
import {colorPickerOption, customIconOption, defaultIconSectionHeights, minIconSectionHeight, pickerIndex, pickerView, pickerWindow, type PickerIndex, type PickerOptionRow, type PickerRow, type PickerSelectableRow, type PickerView} from '../picker-view.js';
import {markComponent, registerComponent} from './registration.js';
import {scrollFadeStyles, scrollFadeThreshold, updateScrollFades} from './scroll-fades.js';
import {SelectionPopup} from './selection-popup.js';
import {SelectionSheetSwipe, selectionSheetViewport} from './selection-sheet.js';

export type PickerEvent = CustomEvent<PickerIntent>;
export type AreaPickerAddEvent = CustomEvent<AreaPickerAddRequest>;

const paths = {
  add: 'M19 13H13V19H11V13H5V11H11V5H13V11H19V13Z',
  entity: 'M4 5H20V19H4ZM6 7V17H18V7ZM8 10H16V12H8ZM8 14H13V16H8Z',
  missingEntity: 'M11,13.5V21.5H3V13.5H11M12,2L17.5,11H6.5L12,2M17.5,13C20,13 22,15 22,17.5C22,20 20,22 17.5,22C15,22 13,20 13,17.5C13,15 15,13 17.5,13Z',
  area: 'M20 2H4C2.9 2 2 2.9 2 4V20C2 21.11 2.9 22 4 22H20C21.11 22 22 21.11 22 20V4C22 2.9 21.11 2 20 2M4 6L6 4H10.9L4 10.9V6M4 13.7L13.7 4H18.6L4 18.6V13.7M20 18L18 20H13.1L20 13.1V18M20 10.3L10.3 20H5.4L20 5.4V10.3Z',
  icon: 'M12 3 21 12 12 21 3 12ZM12 6 6 12 12 18 18 12Z',
  color: 'M12 3C7 3 3 6.7 3 11.5S7 20 12 20H13.5A1.5 1.5 0 0 0 15 18.5V17A1.5 1.5 0 0 1 16.5 15.5H18A3 3 0 0 0 21 12.5C21 7 17 3 12 3M7 12A1.5 1.5 0 1 1 7 9A1.5 1.5 0 0 1 7 12M10 8A1.5 1.5 0 1 1 10 5A1.5 1.5 0 0 1 10 8M15 8A1.5 1.5 0 1 1 15 5A1.5 1.5 0 0 1 15 8M18 12A1.5 1.5 0 1 1 18 9A1.5 1.5 0 0 1 18 12Z',
  search: 'M9.5 3A6.5 6.5 0 0 1 16 9.5C16 11.11 15.41 12.59 14.44 13.73L14.71 14H15.5L20.5 19L19 20.5L14 15.5V14.71L13.73 14.44C12.59 15.41 11.11 16 9.5 16A6.5 6.5 0 0 1 3 9.5A6.5 6.5 0 0 1 9.5 3M9.5 5C7 5 5 7 5 9.5C5 12 7 14 9.5 14C12 14 14 12 14 9.5C14 7 12 5 9.5 5Z',
  empty: 'M19 19V5H5V19H19M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5C3 3.89 3.9 3 5 3H19M17 11V13H7V11H17Z',
  close: 'M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12L19 6.41Z',
  expand: 'M7 10L12 15L17 10H7Z',
  check: 'M4 12 9 17 20 6 21.4 7.4 9 19.8 2.6 13.4Z',
};
const defaultViewportHeight = 336;
const scrollDividerWidth = 1;
const maxPlainListItems = 12;
const plainPageSize = 10;
const virtualPageBuffer = 1000;

function glyph(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

function lockPickerPageScroll(document: Document): () => void {
  const view = document.defaultView!;
  const root = document.documentElement;
  const currentGutter = view.getComputedStyle(root).scrollbarGutter;
  const gutter = currentGutter === 'auto' && view.innerWidth > root.clientWidth ? 'stable' : currentGutter;
  const sheet = new view.CSSStyleSheet();
  sheet.replaceSync(`
    :root body {overflow: hidden !important;}
    :root {scrollbar-gutter: ${gutter} !important;}
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  // Each sheet owns its lock, so another open picker can keep the document locked.
  return () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(active => active !== sheet);
  };
}

export {opaquePickerColor};

export class HaPicker extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host {
      display: block; min-inline-size: 0;
      color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-condensed, 1.2)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      --_surface: var(--vyp-ha-surface-raised, var(--card-background-color, #fff));
      --_divider: var(--vyp-ha-border, var(--divider-color, #d5d5d5));
      --_context: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959));
      --_focus: var(--mdc-theme-primary, var(--primary-color, #00639c));
      --_hover: var(--ha-color-fill-neutral-quiet-hover, color-mix(in srgb, currentColor 8%, transparent));
      --_row-highlight: light-dark(var(--_hover), var(--ha-color-fill-neutral-normal-hover, var(--_hover)));
      --_active: var(--ha-color-fill-primary-quiet-resting, color-mix(in srgb, var(--primary-color, #0377af) 13%, transparent));
    }
    :host([hidden]) {display: none;}
    :is([data-kind=entity], [data-kind=area], [data-kind=icon]) {
      font-family: var(--vyp-ha-font-family, var(--ha-picker-font-family, inherit));
    }
    .field {
      box-sizing: border-box; display: flex; align-items: center; position: relative; isolation: isolate; min-block-size: 56px;
      gap: var(--ha-space-2, 8px); padding-inline-end: var(--ha-space-2, 8px);
      border-radius: var(--ha-border-radius-sm, 4px) var(--ha-border-radius-sm, 4px) 0 0;
      --_field-fill: var(--ha-color-form-background, var(--_surface));
      background: var(--_field-fill); cursor: pointer;
    }
    .field[data-missing] {--_field-fill: var(--ha-color-fill-warning-quiet-resting, var(--_surface));}
    .field[data-disabled] {background: var(--ha-color-form-background-disabled, var(--_surface)); opacity: .5; cursor: not-allowed;}
    :is([data-kind=entity], [data-kind=area]) .field[data-disabled][data-missing] {background: var(--_field-fill);}
    .field::after {
      content: ""; pointer-events: none; position: absolute; inset: auto 0 0;
      block-size: 1px; background: var(--ha-color-border-neutral-loud, var(--_divider));
    }
    .field:focus-within::after {block-size: 2px; background: var(--_focus);}
    .label {
      display: block; margin: 0 0 var(--ha-space-2, 8px);
      line-height: normal; overflow-wrap: anywhere;
    }
    .label[data-disabled] {color: var(--mdc-text-field-disabled-ink-color, rgb(0 0 0 / .6));}
    .overline {
      font-size: .75em; line-height: calc(1.15 * var(--ha-font-size-m, 14px));
      color: var(--mdc-select-label-ink-color, var(--_context));
    }
    .helper {color: var(--_context); margin: var(--ha-space-2, 8px) 0 0; overflow-wrap: anywhere;}
    button {
      border: 0; color: inherit; background: transparent; padding: 0; font: inherit; cursor: pointer;
    }
    button:disabled {opacity: .52; cursor: not-allowed;}
    button:focus-visible, input:focus-visible {outline: 2px solid var(--_focus); outline-offset: -2px;}
    .trigger {
      display: flex; gap: var(--ha-space-2, 8px); align-items: center; align-self: stretch; flex: 1 1 auto;
      min-inline-size: 0; padding-inline-start: var(--ha-space-4, 16px); text-align: start;
    }
    [data-kind=icon] .trigger[data-custom-no-icon] {padding-inline-start: 24px;}
    .trigger:focus-visible {outline: none;}
    .trigger:disabled {opacity: 1;}
    :is([data-kind=entity], [data-kind=area], [data-kind=icon]) .trigger:disabled {opacity: .5;}
    [data-kind=generic] .field[data-disabled] .trigger > :is(.copy, svg) {opacity: .5;}
    .field:not([data-disabled]):hover::before {
      content: ""; position: absolute; inset: 0; z-index: -1;
      border-radius: inherit; pointer-events: none;
      background: var(--ha-ripple-hover-color, var(--ha-ripple-color, currentColor));
      opacity: var(--ha-ripple-hover-opacity, .08);
    }
    .icon-button:hover:not(:disabled), .option:hover:not([aria-disabled=true]) {background: var(--_hover);}
    svg {display: block; inline-size: 24px; block-size: 24px; flex: none; fill: currentColor;}
    .icon-placeholder {display: block; inline-size: 24px; block-size: 24px; flex: none;}
    .trigger > svg, .option > svg, .arrow, .icon-button {color: var(--_context);}
    [data-kind=entity] .trigger > svg {color: var(--vyp-ha-picker-selected-icon-color, var(--_context));}
    .arrow {display: grid; place-items: center; inline-size: 32px; flex: none; pointer-events: none;}
    .arrow svg {inline-size: 20px; block-size: 20px;}
    .icon-button {display: grid; place-items: center; inline-size: 32px; block-size: 44px; flex: none; border-radius: 50%; align-self: center;}
    .field > .icon-button {margin-inline: calc(-1 * var(--ha-space-2, 8px));}
    .copy {display: grid; flex: 1; min-inline-size: 0; line-height: var(--ha-line-height-normal, 1.6);}
    .copy > * {overflow: hidden; white-space: nowrap; text-overflow: ellipsis;}
    .detail, .placeholder {color: var(--_context);}
    .detail {font-size: var(--ha-font-size-s, 12px);}
    :is([data-kind=entity], [data-kind=area]) .field[data-missing] .detail {
      color: var(--ha-color-on-warning-normal, var(--_context));
    }
    [data-kind=entity] .trigger > svg {margin-inline: 4px;}
    .required {color: var(--vyp-ha-danger, var(--error-color, #b3261e));}
    :is([data-kind=entity], [data-kind=area], [data-kind=icon]) .required {color: inherit;}
    .panel {
      --_picker-search-gap: 12px;
      box-sizing: border-box; padding: 0; border: 0; color: inherit; background: var(--_surface);
    }
    .panel:is(:popover-open,[open]) {display: flex; flex-direction: column;}
    .popup {
      --_picker-popup-height: 500px;
      position: absolute; inset: auto; margin: 0; width: min(250px, calc(100vw - 16px));
      min-height: min(var(--_picker-open-height, 0px), var(--_selection-popup-available-height, 100dvh));
      border: 1px solid var(--ha-color-border-neutral-quiet,
        var(--vyp-ha-border, var(--wa-color-surface-border,
          var(--divider-color, light-dark(#e6e6e6, #5e5e5e)))));
      border-radius: var(--ha-border-radius-md, 8px);
      box-shadow: var(--ha-box-shadow-m,
        0 3px 6px -1px light-dark(#0000001a, #00000059),
        0 8px 16px -2px light-dark(#00000026, #00000073));
      overflow: hidden;
    }
    dialog.panel {
      position: fixed; inset: auto 0 0; margin: 0 auto; max-inline-size: none;
      --_sheet-top: max(var(--ha-space-12, 48px), var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));
      --_sheet-safe-bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
      --_sheet-padding: 0 var(--safe-area-inset-right, env(safe-area-inset-right, 0px)) var(--_sheet-safe-bottom)
        var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
      --_sheet-radius: var(--ha-border-radius-2xl, 20px) var(--ha-border-radius-2xl, 20px) 0 0;
      --_sheet-shadow: var(--ha-box-shadow-l, var(--wa-shadow-l, 0 6px 12px -3px rgb(0 0 0 / .12), 0 16px 32px -6px rgb(0 0 0 / .2)));
      padding: var(--_sheet-padding);
      inline-size: min(100%, 600px); block-size: calc(100dvh - var(--_sheet-top));
      max-block-size: calc(100dvh - var(--_sheet-top));
      border-radius: var(--_sheet-radius);
      overflow: visible;
      translate: 0 var(--_sheet-offset, 0px);
      transition: translate var(--vyp-ha-motion-duration, 300ms) ease-out;
    }
    /* Clip the sheet contents independently from the dialog and its drag handle. */
    .sheet-content {
      display: flex; flex-direction: column; flex: 1; min-block-size: 0;
      border-radius: inherit; overflow: clip;
    }
    dialog.panel[data-dragging] {transition: none;}
    @media (prefers-reduced-motion: reduce) {dialog.panel {transition: none;}}
    /* Paint the viewport-wide shadow before the search border and sheet contents. */
    dialog.panel::before {
      content: ""; position: absolute; inset-block: 0; left: 50%; width: 100vw; translate: -50% 0; z-index: -1;
      box-shadow: var(--_sheet-shadow);
      pointer-events: none;
    }
    @media (max-width: 600px) and (forced-colors: none) {
      /* Clip the lateral edge while keeping the handle's touch area above the sheet. */
      :is([data-kind=entity], [data-kind=area], [data-kind=icon]) dialog.panel {
        background: transparent; padding: 0; border-radius: 0;
        overflow: clip visible; box-shadow: var(--_sheet-shadow);
      }
      :is([data-kind=entity], [data-kind=area], [data-kind=icon]) dialog.panel::before {content: none;}
      :is([data-kind=entity], [data-kind=area], [data-kind=icon]) dialog.panel .sheet-content {
        box-sizing: border-box; background: var(--_surface);
        border-radius: var(--_sheet-radius); padding: var(--_sheet-padding);
      }
    }
    dialog::backdrop {
      background: var(--ha-bottom-sheet-scrim-color, var(--mdc-dialog-scrim-color, transparent));
      backdrop-filter: var(--ha-bottom-sheet-scrim-backdrop-filter, var(--ha-dialog-scrim-backdrop-filter, var(--dialog-backdrop-filter, brightness(68%))));
    }
    .search {
      box-sizing: border-box; align-items: center; display: flex; block-size: 40px;
      margin: 16px 12px var(--_picker-search-gap); padding-inline: var(--ha-space-2, 8px);
      border: 1px solid var(--ha-color-border-neutral-quiet, var(--_divider));
      border-radius: var(--ha-border-radius-md, 8px); background: var(--_surface); flex: none;
    }
    .popup .search {position: relative;}
    dialog .search {margin-inline: 16px;}
    .search svg {inline-size: 18px; block-size: 18px;}
    .search-clear {
      display: grid; place-items: center; inline-size: 24px; align-self: stretch; flex: none;
      color: var(--ha-color-text-secondary, var(--_context)); border-radius: 50%;
    }
    .search:hover:not(:focus-within) {
      border-color: var(--ha-color-border-neutral-normal, var(--_divider));
      background: var(--ha-color-form-background-hover, var(--_surface));
    }
    .search:focus-within {border-color: var(--_focus);}
    .search input {
      appearance: none; box-sizing: border-box; block-size: 100%;
      background: transparent; color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      border: 0; outline: 0; padding: 0; padding-inline-start: var(--ha-space-1, 4px);
      min-inline-size: 0; flex: 1; align-self: auto; font: inherit;
    }
    .search input::placeholder {
      color: var(--vyp-ha-field-placeholder, var(--ha-color-neutral-60, var(--_context)));
      opacity: 1;
    }
    .list-wrapper {position: relative; display: flex; flex-direction: column; min-block-size: 0;}
    .list {flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain; overflow-anchor: none;}
    /* The native list clips its rows at the content edge inside the scroller. */
    .list-content {overflow: clip;}
    .list-wrapper[data-top] > .list {
      border-block-start: ${scrollDividerWidth}px solid var(--ha-color-border-neutral-quiet, var(--_divider));
    }
    .popup .list-wrapper {
      max-block-size: calc(min(70vh, var(--_picker-popup-height), var(--_selection-popup-visible-height, 100dvh)) - 70px);
    }
    [data-kind=icon] .popup .list-wrapper {flex: 1;}
    @media (max-height: 1000px) {.popup {--_picker-popup-height: 400px;}}
    dialog .list-wrapper {flex: 1;}
    dialog .search + .list-wrapper {overflow: hidden; overscroll-behavior: contain;}
    dialog .search + .list-wrapper > .list {overscroll-behavior: auto;}
    /* Clip icon sections below the search margin so their heading text aligns at fractional densities. */
    dialog .search:has(+ .list-wrapper:not([data-icon-sections])) {margin-block-end: 0;}
    dialog .search + .list-wrapper:not([data-icon-sections]) {padding-block-start: var(--_picker-search-gap);}
    dialog .search + .list-wrapper:not([data-icon-sections]) > .fade-top {inset-block-start: var(--_picker-search-gap);}
    dialog .list:not([data-filtered]) {padding-block-end: max(var(--ha-space-8, 32px), var(--_sheet-safe-bottom));}
    ${scrollFadeStyles}
    /* Keep both heading sizes measurable when their rows leave the scroll window. */
    .icon-section-metrics {block-size: 0; overflow: clip; visibility: hidden;}
    :is(.group-title, .icon-section-metrics > div) {
      box-sizing: border-box; display: flex; align-items: center; padding-inline: 16px; height: 32px;
      color: var(--_context); font-weight: var(--ha-font-weight-medium, 500);
      overflow: hidden;
    }
    :is(.group-title[data-icon-section], .icon-section-metrics > div) {
      height: auto; min-block-size: ${minIconSectionHeight}px; padding-block: 4px; line-height: normal;
      background: var(--ha-color-fill-neutral-quiet-resting, var(--_surface));
      color: var(--secondary-text-color, var(--_context)); font-weight: var(--ha-font-weight-bold, 700);
    }
    .option {
      box-sizing: border-box; padding-inline: var(--ha-space-4, 16px);
      display: flex; align-items: center; gap: var(--ha-space-4, 16px);
      cursor: pointer;
    }
    [data-kind=icon] .option[data-custom-no-icon] {padding-inline-start: 32px;}
    /* Match the native virtual icon rows when the popup starts on a fractional pixel. */
    [data-kind=icon] .popup .option {transform: translateY(0);}
    [data-kind=entity] .option > svg:first-child {margin-inline: 4px;}
    [data-kind=entity] .option + .option {box-shadow: inset 0 1px var(--_divider);}
    [data-kind=entity] .detail[data-identifier] {
      font: var(--ha-font-size-xs, 10px)/var(--ha-line-height-normal, 1.6) var(--ha-font-family-code, monospace);
    }
    [data-kind=entity] .domain-label {
      flex: 0 1 auto; align-self: flex-end; max-inline-size: 30%; margin-block-end: var(--ha-space-3, 12px);
      color: var(--vyp-ha-picker-domain-color, var(--secondary-text-color, var(--_context)));
      font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-normal, 400);
      line-height: var(--ha-line-height-normal, 1.6);
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    }
    .option[aria-disabled=true] {opacity: .55; cursor: not-allowed;}
    .option[aria-selected=true] {background: var(--_active);}
    :is([data-kind=entity], [data-kind=area]) .option[aria-selected=true][data-active] {
      background: var(--_row-highlight); border-radius: var(--ha-border-radius-sm, 4px);
    }
    .option[data-active]:not([aria-selected=true]) {
      background: var(--_row-highlight); border-radius: var(--ha-border-radius-sm, 4px);
    }
    [data-kind=generic] .option[aria-disabled=true] {background: transparent;}
    [data-kind=generic] .option[data-active]:not([aria-disabled=true]) {background: var(--_row-highlight); border-radius: 0;}
    .swatch {
      display: block; flex: none; box-sizing: border-box; inline-size: 20px; block-size: 20px;
      border: 1px solid var(--outline-color, var(--_divider)); border-radius: 50%;
      background: var(--_picker-swatch, var(--_divider));
    }
    [data-kind=color] dialog.panel {
      background: var(--ha-bottom-sheet-surface-background, var(--_surface));
    }
    .empty {
      box-sizing: border-box; display: flex; align-items: center; flex: none; min-block-size: 48px;
      margin: 0; padding-inline: var(--ha-space-4, 16px); gap: var(--ha-space-4, 16px);
      line-height: var(--ha-line-height-normal, 1.6); overflow-wrap: anywhere;
    }
    .empty > svg {color: var(--_context);}
    .empty > [data-search-term] {
      flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .sheet-close {
      position: absolute; inset-block-start: -28px; left: 50%; translate: -50% 0;
      inline-size: 56px; block-size: 44px; display: grid; place-items: end center; padding-block-end: 6px;
      touch-action: none;
    }
    .sheet-close::before {content: ""; inline-size: 40px; block-size: 4px; border-radius: 2px; background: var(--_divider);}
    @media (forced-colors: active) {
      dialog.panel {border: 1px solid CanvasText;}
      .search:not(:focus-within) {outline: 2px solid transparent; outline-offset: 2px;}
      .search-clear {position: relative;}
      .search-clear::before {
        content: ""; position: absolute; inset: 50% 0 auto; translate: 0 -50%; box-sizing: border-box;
        block-size: 24px; border: 1px solid transparent; border-radius: 50%; pointer-events: none;
      }
      :is([data-kind=entity], [data-kind=area], [data-kind=icon]) .option {
        outline: 2px solid CanvasText; outline-offset: -2px;
        border-radius: var(--ha-border-radius-sm, 4px);
      }
      .option[data-active], button:focus-visible {outline: 2px solid Highlight; outline-offset: -2px;}
      :is([data-kind=entity], [data-kind=area], [data-kind=icon]) .option[data-active] {
        outline-color: CanvasText;
      }
      @supports (forced-color-adjust: auto) {
        .search-clear::before {border-color: ButtonBorder;}
        :is([data-kind=entity], [data-kind=area], [data-kind=icon]) .option > svg {color: CanvasText;}
        [data-kind=entity] .trigger > svg {color: CanvasText;}
      }
    }
  `;

  #state?: PickerState;
  #index?: PickerIndex;
  #view?: PickerView;
  #popup = new SelectionPopup(this, () => this.#close(), {preserveSurfaceHeight: true});
  #layout?: AbortController;
  #visibility?: ResizeObserver;
  #observedList: HTMLElement | null = null;
  #observedIconMetrics: Element | null = null;
  #open = false;
  #compact = false;
  #iconBottomFade = false;
  #query = '';
  #active = -1;
  #scroll = 0;
  #height = defaultViewportHeight;
  #iconSectionHeights = defaultIconSectionHeights;
  #pinIcon = false;
  #pendingScroll?: 'restore' | 'reveal' | 'pin';
  #pageRange?: {start: number; end: number; count: number};
  #sheetSwipe = new SelectionSheetSwipe(() => this.#close());
  #releaseSheetScroll?: () => void;

  get state(): PickerState | undefined {return this.#state;}

  set state(raw: PickerState) {
    const state = pickerState(raw);
    const previous = this.#state;
    this.#state = state;
    const rebuildIndex = !previous || previous.options !== state.options || previous.suggestedIcons !== state.suggestedIcons
      || previous.locale !== state.locale || previous.kind !== state.kind || (state.kind === 'color' && previous.value !== state.value);
    if (rebuildIndex) this.#index = pickerIndex(state);
    if (this.#open && (rebuildIndex || previous!.allowCustomValue !== state.allowCustomValue || previous!.allowAddArea !== state.allowAddArea)) {
      this.#filter(this.#query);
    }
    if (state.disabled && this.#open) this.#close();
    this.requestUpdate('state', previous);
  }

  get #trigger(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector('.trigger') ?? null;
  }

  get #input(): HTMLInputElement {
    return this.shadowRoot!.querySelector('.search input')!;
  }

  get #panel(): HTMLElement | null {
    return this.shadowRoot!.querySelector('.panel');
  }

  get #list(): HTMLElement | null {
    return this.shadowRoot!.querySelector('.list');
  }

  get #usesNativeSelection(): boolean {
    const {kind} = this.#state!;
    return kind === 'entity' || kind === 'area' || kind === 'icon';
  }

  get #usesVirtualPages(): boolean {
    // The full catalog sets the list mode, even when the query matches a few rows.
    const count = this.#index!.unfilteredRowCount + Number(this.#state!.allowAddArea === true) + Number(this.#compact);
    return count > maxPlainListItems;
  }

  #selectedRow(): PickerOptionRow | undefined {
    const {value} = this.#state!;
    if (value === null) return;
    return this.#view!.rows.find((row): row is PickerOptionRow => 'option' in row && row.option.id === value);
  }

  #initialActiveIndex(): number {
    if (!this.#usesNativeSelection || this.#query.trim()) return -1;
    const row = this.#selectedRow();
    return row && this.#view!.rows[0] !== row ? this.#view!.selectable.indexOf(row) : -1;
  }

  focus(options?: FocusOptions): void {this.#trigger?.focus(options);}

  disconnectedCallback(): void {
    this.#close(false);
    super.disconnectedCallback();
  }

  #start(): void {
    if (this.#state!.disabled || !this.getClientRects().length) return;
    if (this.#open) {
      this.#close();
      return;
    }
    this.#open = true;
    this.#height = defaultViewportHeight;
    this.#iconBottomFade = false;
    // Home Assistant keeps the chosen surface for the lifetime of an open picker.
    this.#compact = window.matchMedia(selectionSheetViewport).matches;
    this.#layout = new AbortController();
    window.addEventListener('resize', this.#sheetSwipe.reset, {signal: this.#layout.signal});
    this.#visibility = new ResizeObserver(entries => {
      if (entries.some(({target, contentRect}) => target === this && contentRect.width === 0)) this.#close(false);
      else {
        this.#measureIconSections();
        this.#syncViewport();
      }
    });
    this.#visibility.observe(this);
    this.#filter('', true);
  }

  #closeSurface(): void {
    this.#sheetSwipe.reset();
    this.#popup.close();
    const panel = this.#panel;
    if (panel instanceof HTMLDialogElement && panel.open) panel.close();
    this.#releaseSheetScroll?.();
    this.#releaseSheetScroll = undefined;
  }

  #close(restore = true): void {
    if (!this.#open) return;
    const focus = this.shadowRoot?.activeElement;
    const inside = focus !== null && focus !== undefined && this.#panel?.contains(focus);
    this.#open = false;
    this.#layout?.abort();
    this.#visibility?.disconnect();
    this.#observedList = null;
    this.#observedIconMetrics = null;
    this.#closeSurface();
    if (restore && inside) this.focus({preventScroll: true});
    this.requestUpdate();
  }

  protected updated(): void {
    if (!this.#open || !this.isConnected) return;
    const panel = this.#panel!;
    const list = this.#list;
    if (panel instanceof HTMLDialogElement) {
      if (!panel.open) {
        panel.showModal();
        this.#releaseSheetScroll = lockPickerPageScroll(this.ownerDocument);
        this.#input.focus({preventScroll: true});
      }
    } else if (!this.#popup.opened) {
      this.#popup.show(this.shadowRoot!.querySelector<HTMLElement>('.field')!, panel);
      panel.style.setProperty('--_picker-open-height', `${panel.getBoundingClientRect().height}px`);
      this.#input.focus({preventScroll: true});
    } else {
      // Measuring the unconstrained popup can temporarily clamp the list's scroll offset.
      const scroll = list?.scrollTop ?? 0;
      this.#popup.position();
      if (list) list.scrollTop = scroll;
    }
    if (list !== this.#observedList) {
      if (this.#observedList) this.#visibility!.unobserve(this.#observedList);
      this.#observedList = list;
      if (list) this.#visibility!.observe(list);
    }
    const iconMetrics = list?.querySelector('.icon-section-metrics') ?? null;
    if (iconMetrics !== this.#observedIconMetrics) {
      for (const heading of this.#observedIconMetrics?.children ?? []) this.#visibility!.unobserve(heading);
      this.#observedIconMetrics = iconMetrics;
      for (const heading of iconMetrics?.children ?? []) this.#visibility!.observe(heading, {box: 'border-box'});
      // Render the new spacer sizes before applying a scroll calculated with them.
      if (this.#measureIconSections()) return;
    }
    if (list && this.#pendingScroll) this.#applyScroll(list);
    this.#pendingScroll = undefined;
    this.#syncViewport();
  }

  #measureIconSections(): boolean {
    const metrics = this.#observedIconMetrics;
    if (!metrics) return false;
    const [suggested, catalog] = metrics.children;
    const suggestedIcons = Math.max(minIconSectionHeight, suggested.getBoundingClientRect().height);
    const allIcons = Math.max(minIconSectionHeight, catalog.getBoundingClientRect().height);
    if (suggestedIcons === this.#iconSectionHeights.suggestedIcons && allIcons === this.#iconSectionHeights.allIcons) return false;

    this.#iconSectionHeights = {suggestedIcons, allIcons};
    this.#view = pickerView(this.#index!, '', undefined, false, this.#iconSectionHeights);
    this.#pageRange = undefined;
    if (this.#pinIcon) this.#pendingScroll = 'pin';
    this.requestUpdate();
    return true;
  }

  #applyScroll(list: HTMLElement): void {
    let scroll = this.#scroll;
    if (this.#pendingScroll === 'reveal') {
      const {offset, height} = this.#view!.selectable[this.#active];
      const unscrolledHeight = list.clientHeight + list.clientTop;
      const bottom = offset + height - unscrolledHeight;
      // Include the divider if bringing the option into view will show it.
      const revealBottom = bottom + (bottom > scrollFadeThreshold ? scrollDividerWidth : 0);
      scroll = Math.min(offset, Math.max(scroll, revealBottom));
    } else if (this.#pendingScroll === 'pin') {
      const row = this.#selectedRow();
      if (row) {
        const alignment = row.iconSection === 'suggestedIcons' ? 1 : 0.5;
        scroll = row.offset + (row.height - list.clientHeight - list.clientTop) * alignment;
        if (scroll > scrollFadeThreshold) scroll += scrollDividerWidth * alignment;
        scroll = Math.max(0, scroll);
      }
    }
    list.scrollTop = scroll;
    if (list.scrollTop < scroll) {
      // The new divider can increase how far the list can scroll.
      updateScrollFades(list);
      list.scrollTop = scroll;
    }
    if (list.scrollTop !== this.#scroll) {
      this.#scroll = list.scrollTop;
      this.requestUpdate();
    }
  }

  #syncViewport(): void {
    const list = this.#observedList;
    if (!list) return;
    updateScrollFades(list);
    if (this.#state!.kind === 'icon') {
      const wrapper = list.parentElement!;
      const bottomFade = wrapper.querySelector<HTMLElement>(':scope > .fade-bottom')!;
      // The native virtual icon list retains its lower fade during filtering.
      if (!this.#query.trim()) this.#iconBottomFade = wrapper.hasAttribute('data-bottom');
      bottomFade.style.opacity = this.#query.trim() && this.#iconBottomFade ? '1' : '';
    }
    this.#syncPageRange(list);
    const height = list.clientHeight;
    if (height > 0 && height !== this.#height) {
      this.#height = height;
      this.requestUpdate();
    }
  }

  #filter(query: string, opening = false): void {
    this.#query = query;
    const custom = this.#state!.allowCustomValue ? customIconOption(this.#index!, query) : this.#customColor(query);
    this.#view = pickerView(this.#index!, query, custom, this.#state!.allowAddArea, this.#iconSectionHeights);
    this.#pageRange = undefined;
    this.#active = -1;
    this.#scroll = 0;
    this.#pendingScroll = 'restore';
    this.#pinIcon = false;
    if (query.trim()) this.#move(0);
    else if (this.#usesNativeSelection) {
      if (opening || this.#usesVirtualPages) {
        this.#pendingScroll = 'pin';
        this.#pinIcon = this.#index!.iconSections !== undefined && this.#state!.value !== null;
      }
    } else if (opening) {
      const selected = this.#selectedRow();
      const index = selected ? this.#view.selectable.indexOf(selected) : -1;
      if (index >= 0) this.#move(index);
    }
    this.requestUpdate();
  }

  #customColor(query: string): PickerOption | undefined {
    const state = this.#state!;
    if (state.kind !== 'color') return undefined;
    const candidate = query.trim().toLocaleLowerCase(state.locale);
    if (this.#index!.entries.some(({id, name}) => id === candidate || name === candidate)) return undefined;
    const color = opaquePickerColor(this.ownerDocument, query);
    if (color === undefined) return undefined;
    const existing = this.#index!.entries.find(({id}) => id === color);
    return existing?.option ?? colorPickerOption(color, state.labels.customColor!, query.trim());
  }

  #search(event: Event): void {
    if (event instanceof InputEvent && event.isComposing) return;
    const value = (event.currentTarget as HTMLInputElement).value;
    if (value !== this.#query) this.#filter(value);
  }

  #resetSearch(): void {
    this.#input.value = '';
    this.#filter('');
    this.#input.focus({preventScroll: true});
  }

  #clearSearchKey(event: KeyboardEvent): void {
    if (!this.#usesNativeSelection || event.key !== 'Enter') return;
    // HA closes the registry picker when its clear control is activated from the keyboard.
    // A pointer activation clears the query and leaves the search field ready for input.
    event.preventDefault();
    this.#close();
  }

  #move(index: number): void {
    const rows = this.#view!.selectable;
    if (!rows.length) return;
    this.#active = Math.max(0, Math.min(index, rows.length - 1));
    if (this.#pinIcon && rows[this.#active] !== this.#selectedRow()) this.#pinIcon = false;
    this.#pendingScroll = 'reveal';
    this.requestUpdate();
  }

  #syncPageRange(list: HTMLElement): void {
    if (!this.#usesVirtualPages) return;

    const view = this.#view!;
    const {scrollTop, clientHeight} = list;
    const hasPadding = this.#compact && !this.#query.trim();
    const contentEnd = hasPadding ? list.scrollHeight : view.height;
    const start = Math.max(0, scrollTop - virtualPageBuffer);
    const end = Math.min(contentEnd, scrollTop + clientHeight + virtualPageBuffer);
    const range = this.#pageRange;
    // A scroll within the current virtual range keeps its page size, like the source list.
    if (range && range.start <= start && range.end >= end) return;

    const rows = pickerWindow(view, scrollTop, clientHeight, virtualPageBuffer);
    const last = rows.at(-1);
    if (!last) {
      this.#pageRange = {start: view.height, end: contentEnd, count: 1};
      return;
    }
    const includesPadding = hasPadding && end > view.height;
    this.#pageRange = {
      start: rows[0].offset,
      end: includesPadding ? contentEnd : last.offset + last.height,
      count: rows.length + Number(includesPadding),
    };
  }

  #movePage(direction: 1 | -1): void {
    const list = this.#list;
    if (!list || (this.#active < 0 && direction < 0)) return;
    this.#syncPageRange(list);
    this.#move(this.#active + direction * (this.#pageRange?.count ?? plainPageSize));
  }

  #onScroll(event: Event): void {
    const scroll = (event.currentTarget as HTMLElement).scrollTop;
    if (this.#pendingScroll || scroll === this.#scroll) return;
    this.#pinIcon = false;
    this.#scroll = scroll;
    this.requestUpdate();
  }

  #key(event: KeyboardEvent): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const {key} = event;
    if (key === 'Escape') {
      event.preventDefault();
      this.#close();
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (this.#active < 0) {
        if (key === 'ArrowDown') this.#move(Math.max(0, this.#initialActiveIndex()));
        else if (!this.#usesNativeSelection) this.#move(this.#view!.selectable.length - 1);
      } else {
        this.#move(this.#active + (key === 'ArrowDown' ? 1 : -1));
      }
    } else if (key === 'PageDown' || key === 'PageUp') {
      event.stopPropagation();
      event.preventDefault();
      this.#movePage(key === 'PageDown' ? 1 : -1);
    } else if (key === 'Home' || key === 'End') {
      this.#move(key === 'Home' ? 0 : this.#view!.selectable.length - 1);
    } else if (key === 'Enter') {
      const {count, selectable} = this.#view!;
      const option = selectable[this.#active] ?? (count === 1 ? selectable[0] : selectable[this.#initialActiveIndex()]);
      if (!option) return;
      event.preventDefault();
      this.#activate(option);
    }
  }

  #request(intent: PickerIntent): boolean {
    return this.dispatchEvent(new CustomEvent('ha-picker-request', {
      detail: pickerIntent(intent), bubbles: true, composed: true, cancelable: true,
    }));
  }

  #activate(row: PickerSelectableRow): void {
    const state = this.#state!;
    if (!this.#open || state.disabled || !this.#view!.selectable.includes(row)) return;
    if ('option' in row) {
      const value = row.option.id;
      const intent: PickerIntent = row.customIcon && !isIconPickerIdentifier(value)
        ? {kind: 'icon', reason: 'select', value, custom: true}
        : {kind: state.kind, reason: 'select', value};
      if (state.value === value || this.#request(intent)) this.#close();
      return;
    }
    const detail = areaPickerAddRequest({suggestedName: row.suggestedName});
    if (this.dispatchEvent(new CustomEvent('ha-area-picker-add-request', {detail, bubbles: true, composed: true, cancelable: true}))) this.#close();
  }

  #clear(event: Event): void {
    event.stopPropagation();
    const state = this.#state!;
    if (state.disabled || state.required || state.clearable === false || state.value === null) return;
    if (this.#request({kind: state.kind, value: null, reason: 'clear'})) {
      this.#close(false);
      this.focus({preventScroll: true});
    }
  }

  #cancel(event: Event): void {
    event.preventDefault();
    this.#close();
  }

  #leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && next !== this.#trigger && !(event.currentTarget as HTMLElement).contains(next)) this.#close(false);
  }

  #outside(event: MouseEvent): void {
    const panel = event.currentTarget as HTMLDialogElement;
    if (event.target !== panel) return;
    const {left, right, top, bottom} = panel.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) this.#close();
  }

  #detail(option: PickerOption, inField = false): string {
    const {kind, labels} = this.#state!;
    const showDescription = !inField || (kind !== 'generic' && (kind !== 'entity' || option.description !== option.id));
    const supportingText = showDescription ? option.floor ?? option.description : '';
    return [supportingText, option.unavailable ? labels.unavailable : ''].filter(Boolean).join(' · ');
  }

  #leading(option: PickerOption | undefined, id: string) {
    const kind = this.#state!.kind;
    if (kind === 'generic') return option?.iconPath ? glyph(option.iconPath) : nothing;
    if (kind === 'icon' && this.#state!.allowCustomValue && !option?.iconPath) {
      return html`<span class="icon-placeholder" aria-hidden="true"></span>`;
    }
    if (kind === 'color' && !option?.iconPath) {
      const color = pickerColorCss(option?.color ?? id);
      if (color !== undefined) return html`<span class="swatch" part="color-swatch" aria-hidden="true"
        style=${styleMap({'--_picker-swatch': color})}></span>`;
    }
    return glyph(option?.iconPath ?? paths[kind]);
  }

  #customIconHasSlot(id: string) {
    return !id.includes(':') || ['mdi', 'hass', 'hassio', 'hademo'].includes(id.split(':', 1)[0]!);
  }

  #paint(row: PickerRow, selected: string | null, active: PickerSelectableRow | undefined, count: number) {
    const {labels, kind} = this.#state!;
    if ('group' in row) return html`<div class="group-title" aria-hidden="true" ?data-icon-section=${row.iconSection !== undefined}>${row.iconSection
      ? labels[row.iconSection] : row.group}</div>`;
    const addArea = 'suggestedName' in row;
    const customIcon = !addArea && !!row.customIcon;
    const option = addArea ? undefined : row.option;
    const customPath = customIcon ? this.#state!.options.find(entry => entry.id.toLowerCase() === option!.id.toLowerCase())?.iconPath : undefined;
    const customNoIcon = customIcon && !customPath && !this.#customIconHasSlot(option!.id);
    const groupLabel = !addArea && row.iconSection ? labels[row.iconSection] : option?.group;
    const title = addArea ? (row.suggestedName === null ? labels.addArea :
      labels.addAreaSuggestion!.replace('{name}', () => row.suggestedName!)) : row.option.label;
    const detail = option ? this.#detail(option) : '';
    const selectedOption = !addArea && option?.id === selected;
    const {position} = row;
    return html`<div class="option" part="option" role="option" id=${`option-${position}`} aria-posinset=${position} aria-setsize=${count}
      aria-selected=${selectedOption} aria-disabled=${option?.disabled ?? false} aria-description=${groupLabel || nothing}
      ?data-active=${row === active} ?data-custom-no-icon=${customNoIcon} style=${styleMap({blockSize: `${row.height}px`})}
      @mousedown=${(event: MouseEvent) => event.preventDefault()} @click=${() => this.#activate(row)}>
      ${customNoIcon ? nothing : customPath ? glyph(customPath) : option ? this.#leading(option, option.id) : glyph(paths.add)}
      <span class="copy"><span>${title}</span>${detail ? html`<span class="detail" ?data-identifier=${detail === option?.id}>${detail}</span>` : nothing}</span>
      ${kind === 'entity' && option?.domainLabel ? html`<span class="domain-label">${option.domainLabel}</span>` : nothing}
      ${selectedOption && kind === 'color' ? glyph(paths.check) : nothing}
    </div>`;
  }

  #emptyMessage(state: PickerState, term: string) {
    const {empty, noMatches} = state.labels;
    if (!term) return html`<span>${empty}</span>`;
    if (state.kind !== 'entity' && state.kind !== 'area') return html`<span>${noMatches}</span>`;
    const parts = noMatches.split('{term}');
    return html`<span ?data-search-term=${parts.length > 1}>${parts.map((text, index) =>
      index ? html`<b>‘${term}’</b>${text}` : text)}</span>`;
  }

  #body(state: PickerState) {
    const view = this.#view!;
    const shown = pickerWindow(view, this.#scroll, this.#height);
    const active = view.selectable[this.#active];
    const first = shown[0], last = shown[shown.length - 1];
    const term = this.#query.trim();
    const searching = term !== '';
    const iconSections = !searching && this.#index!.iconSections !== undefined;
    const listContent = first && last ? html`
      <div aria-hidden="true" style=${styleMap({blockSize: `${first.offset}px`})}></div>
      ${repeat(shown, row => 'group' in row ? (row.iconSection ?? `group/${row.group}`)
        : 'option' in row ? (row.customIcon ? 'custom-icon' : `option/${row.option.id}`) : 'add-area',
        row => this.#paint(row, state.value, active, view.count))}
      ${iconSections ? html`<div class="icon-section-metrics" aria-hidden="true">
        <div>${state.labels.suggestedIcons}</div><div>${state.labels.allIcons}</div>
      </div>` : nothing}
      <div aria-hidden="true" style=${styleMap({blockSize: `${Math.max(0, view.height - last.offset - last.height)}px`})}></div>
    ` : nothing;
    return html`
      <div class="search" part="search">
        ${glyph(paths.search)}
        <input type="text" role="combobox" autocomplete="off" spellcheck=${this.#usesNativeSelection ? 'true' : 'false'}
          maxlength=${state.allowCustomValue ? 255 : 192} aria-expanded=${view.count > 0}
          aria-autocomplete="list" aria-controls=${view.count ? 'picker-options' : nothing}
          aria-activedescendant=${active && shown.includes(active) ? `option-${active.position}` : nothing}
          aria-label=${state.labels.search} placeholder=${state.labels.search} @input=${this.#search}
          @compositionend=${this.#search} @keydown=${this.#key}>
        ${this.#query ? html`<button class="search-clear" type="button" tabindex="0" aria-label=${state.labels.clearSearch}
          @mousedown=${(event: MouseEvent) => event.preventDefault()} @keydown=${this.#clearSearchKey}
          @click=${this.#resetSearch}>${glyph(paths.close)}</button>` : nothing}
      </div>
      ${view.emptyBeforeActions || !first ? html`<p class="empty" role="status">
        ${glyph(searching ? paths.search : paths.empty)}
        ${this.#emptyMessage(state, term)}
      </p>` : nothing}
      ${first ? html`<div class="list-wrapper scroll-fades" ?data-icon-sections=${iconSections}>
        <div class="list" part="list" id="picker-options" role="listbox" aria-label=${state.label} ?data-filtered=${searching} @scroll=${this.#onScroll}>
          ${this.#compact && this.#usesNativeSelection ? html`<div class="list-content">${listContent}</div>` : listContent}
        </div>
        <div class="fade-top" aria-hidden="true"></div><div class="fade-bottom" aria-hidden="true"></div>
      </div>` : nothing}
    `;
  }

  protected render() {
    const state = this.#state;
    if (!state) return nothing;
    const {label, description, value, options, kind, labels, disabled, required, clearable, allowCustomValue, suggestedIcons, locale} = state;
    const selection = value === null ? undefined : options.find(option => option.id === value);
    const hasColor = kind === 'color' && value !== null && pickerColorCss(value) !== undefined;
    const missing = value !== null && !selection && !hasColor && !allowCustomValue && !suggestedIcons?.includes(value);
    const customIconValue = kind === 'icon' && allowCustomValue && value !== null && !selection;
    const customIconNoSlot = customIconValue && !this.#customIconHasSlot(value!);
    const detail = selection ? this.#detail(selection, true) : missing ? labels.missing : '';
    const missingArea = kind === 'area' && missing;
    const topLabel = kind === 'entity';
    const requiredMark = required ? html` <span aria-hidden="true" class="required">*</span>` : nothing;
    const fieldLabel = html`${label}${requiredMark}`;
    const nameRefs = value === null && labels.placeholder === label ? 'picker-label' : 'picker-label picker-value';
    const descriptionRefs = [description ? 'picker-description' : '', missingArea ? 'picker-missing-id' : ''].filter(Boolean).join(' ');
    return html`<div lang=${locale} data-kind=${kind}>
      ${topLabel ? html`<span id="picker-label" class="label" ?data-disabled=${disabled}>${label}</span>` : nothing}
      <div class="field" part="field" ?data-missing=${missing} ?data-disabled=${disabled} @click=${this.#start}>
        <button type="button" class="trigger" part="trigger" ?data-custom-no-icon=${customIconNoSlot} aria-haspopup="dialog" aria-expanded=${this.#open}
          aria-controls=${this.#open ? 'picker-panel' : nothing} aria-labelledby=${nameRefs}
          aria-describedby=${descriptionRefs || nothing}
          ?disabled=${disabled}>
          ${value === null || customIconNoSlot ? nothing : missing && topLabel ? glyph(paths.missingEntity) : this.#leading(selection, value)}
          <span class="copy">
            ${topLabel ? nothing : html`<span id="picker-label" class="overline" ?hidden=${value === null || !!selection?.floor}>${fieldLabel}</span>`}
            <span class="copy" id="picker-value" title=${missingArea ? value : nothing}>
              <span id=${missingArea ? 'picker-missing-id' : nothing} ?hidden=${missingArea}
                class=${value === null ? 'placeholder' : ''}>${selection?.label ?? value ?? labels.placeholder}${value === null ? requiredMark : nothing}</span>
              ${detail ? html`<span class="detail">${detail}</span>` : nothing}
            </span>
          </span>
        </button>
        ${value !== null && !required && !disabled && clearable !== false ? html`<button type="button" class="icon-button" aria-label=${labels.clear}
          @click=${this.#clear}>${glyph(paths.close)}</button>` : nothing}
        <span class="arrow">${glyph(paths.expand)}</span>
      </div>
      ${description ? html`<p class="helper" part="helper" id="picker-description">${description}</p>` : nothing}
      ${this.#open ? (this.#compact
        ? html`<dialog class="panel" part="panel" id="picker-panel" aria-labelledby="picker-label"
          @cancel=${this.#cancel} @click=${this.#outside}
          @touchstart=${(event: TouchEvent) => this.#sheetSwipe.start(event, this.#list)} @touchmove=${this.#sheetSwipe.move}
          @touchend=${this.#sheetSwipe.finish} @touchcancel=${this.#sheetSwipe.reset}>
          <button class="sheet-close" type="button" aria-label=${labels.close} @click=${() => this.#close()}></button>
          <div class="sheet-content">${this.#body(state)}</div>
        </dialog>`
        : html`<div popover="manual" class="panel popup" part="panel" id="picker-panel" role="dialog"
          aria-labelledby="picker-label" @focusout=${this.#leave}>${this.#body(state)}</div>`) : nothing}
    </div>`;
  }
}

markComponent(HaPicker, 'vyp-ha-picker');
export function registerPicker(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaPicker {
  return registerComponent(registry, 'vyp-ha-picker', HaPicker, 'registerPicker requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-picker': HaPicker;}
  interface HTMLElementEventMap {
    'ha-picker-request': PickerEvent;
    'ha-area-picker-add-request': AreaPickerAddEvent;
  }
}
