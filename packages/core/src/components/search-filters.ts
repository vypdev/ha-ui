import {LitElement, css, html, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {repeat} from 'lit/directives/repeat.js';
import {checkboxCheckPath} from '../checkbox-mark.js';
import {
  requestFilter, searchFilterIntent, searchFiltersState, searchQuery,
  type FilterGroup, type SearchFilterIntent, type SearchFiltersState,
} from '../search-filters-contracts.js';
import {markComponent, registerComponent} from './registration.js';
import {SelectionSheetSwipe, selectionSheetViewport} from './selection-sheet.js';

export type SearchFilterEvent = CustomEvent<SearchFilterIntent>;

interface QueryEdit {
  value: string;
  start: number | null;
  end: number | null;
  direction: NonNullable<HTMLInputElement['selectionDirection']>;
}

const paths = {
  search: 'M9.5 3A6.5 6.5 0 0 1 14.74 13.35L20 18.59 18.59 20 13.35 14.74A6.5 6.5 0 1 1 9.5 3M9.5 5A4.5 4.5 0 1 0 9.5 14 4.5 4.5 0 0 0 9.5 5Z',
  filter: 'M3 5H21V7H3ZM6 11H18V13H6ZM9 17H15V19H9Z',
  tableSearch: 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z',
  tableFilter: 'M6,13H18V11H6M3,6V8H21V6M10,18H14V16H10V18Z',
  tableClose: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4Z',
  expand: 'M7.41 8.59 12 13.17 16.59 8.59 18 10 12 16 6 10Z',
  clearFilters: 'M21 8H3V6H21V8M13.81 16H10V18H13.09C13.21 17.28 13.46 16.61 13.81 16M18 11H6V13H18V11M21.12 15.46L19 17.59L16.88 15.46L15.47 16.88L17.59 19L15.47 21.12L16.88 22.54L19 20.41L21.12 22.54L22.54 21.12L20.41 19L22.54 16.88L21.12 15.46Z',
};

function icon(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

export class HaSearchFilters extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    :host {
      display: block;
      min-inline-size: 0;
      color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      --_divider: var(--vyp-ha-border, var(--divider-color, #d5d5d5));
      --_surface: var(--vyp-ha-surface-raised, var(--card-background-color, #fff));
      --_secondary: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959));
      --_focus: var(--ha-color-focus, var(--primary-color, #00639c));
      --_hover: var(--ha-color-fill-neutral-quiet-hover, color-mix(in srgb, currentColor 8%, transparent));
      --_pane-width: var(--ha-filter-pane-width, 276px);
    }
    :host([hidden]) {display: none;}
    .toolbar, .commands, .footer {display: flex; flex-wrap: wrap; align-items: center; gap: 8px;}
    .toolbar {padding-block: 4px 8px;}
    .commands {min-inline-size: 0;}
    .search {
      display: flex; align-items: center; flex: 1 1 220px; gap: 4px; min-inline-size: 0;
      box-sizing: border-box; min-block-size: 44px; padding-inline-start: 12px;
      border: 1px solid var(--_divider); border-radius: var(--ha-border-radius-md, 8px);
      color: var(--_secondary); background: var(--_surface);
    }
    [data-compact] .search {flex-basis: 100%;}
    .query {display: contents;}
    .search:focus-within {outline: 2px solid var(--_focus); outline-offset: -2px;}
    .search svg, button svg {flex: none; inline-size: 20px; block-size: 20px; fill: currentColor;}
    input[type=search] {
      flex: 1; min-inline-size: 0; align-self: stretch; padding: 0 8px;
      appearance: none; border: 0; outline: 0; background: transparent; color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: inherit;
    }
    input[type=search]::-webkit-search-cancel-button {appearance: none; display: none;}
    input[type=search]::placeholder {color: var(--_secondary); opacity: 1;}
    button {
      display: inline-flex; gap: 6px; justify-content: center; align-items: center; min-inline-size: 0;
      box-sizing: border-box; min-block-size: 44px; padding: 0 12px; border: 0; border-radius: 22px;
      background: transparent; color: inherit; overflow-wrap: anywhere; font: inherit;
      font-weight: var(--ha-font-weight-medium, 500); cursor: pointer;
    }
    button:hover:not(:disabled), .option:hover {background: var(--_hover);}
    button:focus-visible, .option:has(input:focus-visible) {outline: 2px solid var(--_focus); outline-offset: -2px;}
    button:disabled, .option:has(input:disabled), input:disabled {opacity: .5; cursor: not-allowed;}
    .toggle {
      min-block-size: 44px; border: 1px solid var(--_divider); border-radius: var(--ha-border-radius-lg, 12px);
      line-height: var(--ha-line-height-condensed, 1.2);
    }
    .toggle[aria-expanded=true], .toggle[data-active] {
      color: var(--ha-color-on-primary-quiet, var(--primary-text-color, #141414));
      background: var(--ha-color-fill-primary-quiet-resting, color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent));
    }
    .clear {inline-size: 44px; padding: 0; flex: none;}
    .workspace[data-docked] {display: grid; grid-template-columns: minmax(0, var(--_pane-width)) minmax(0, 1fr); gap: 8px;}
    .results, aside {min-inline-size: 0;}
    aside {background: var(--_surface); border: 1px solid var(--_divider); border-radius: var(--ha-border-radius-md, 8px);}
    .pane {display: flex; flex-direction: column; min-block-size: 0;}
    h2 {margin: 0; padding: 12px 16px; font-size: var(--ha-font-size-xl, 20px); font-weight: var(--ha-font-weight-medium, 500);}
    .groups {overflow: auto; overscroll-behavior: contain; min-block-size: 0;}
    fieldset {border: 0; margin: 0; min-inline-size: 0; padding: 8px;}
    legend {max-inline-size: 100%; padding-inline: 8px; overflow-wrap: anywhere; font-weight: var(--ha-font-weight-medium, 500);}
    .option {
      display: flex; align-items: center; gap: 12px; min-block-size: 44px;
      padding-inline: 8px; overflow-wrap: anywhere; cursor: pointer; border-radius: var(--ha-border-radius-sm, 4px);
    }
    .option input {flex: none; inline-size: 18px; block-size: 18px; margin: 0; accent-color: var(--primary-color, #00639c);}
    .footer {justify-content: flex-end; background: var(--_surface); padding: 8px; border-block-start: 1px solid var(--_divider);}
    .footer .primary {
      background: var(--vyp-ha-primary, var(--primary-color, #00639c));
      color: var(--vyp-ha-on-accent, var(--text-primary-color, #fff));
    }
    .footer .primary:hover {
      background: color-mix(in srgb, var(--vyp-ha-primary, var(--primary-color, #00639c)), currentColor 5%);
    }
    .footer .primary:focus-visible {outline-color: currentColor;}
    dialog {
      box-sizing: border-box; position: fixed; inset: auto 0 0; margin: 0 auto;
      inline-size: min(100%, 600px); max-inline-size: none; max-block-size: calc(100dvh - 40px);
      padding: 0; border: 0; border-radius: 20px 20px 0 0; color: inherit; background: var(--_surface);
    }
    dialog[open] {display: flex; flex-direction: column;}
    dialog::backdrop {background: var(--ha-dialog-scrim-color, rgb(0 0 0 / .32));}
    dialog .footer {padding-block-end: max(8px, env(safe-area-inset-bottom));}
    .status {color: var(--_secondary); margin: 0; overflow-wrap: anywhere;}
    .status.has-text {padding: 4px 8px;}
    .status[data-error] {color: var(--vyp-ha-danger, var(--error-color, #b3261e));}
    :host([data-vyp-ha-table-toolbar]) {container-type: inline-size;}
    .table-search {display: contents;}
    .table-search > slot {display: none;}
    .table-commands {display: contents;}
    .filter-controls {display: contents;}
    .table-commands .toggle, ::slotted([slot=before-search]) {order: -2;}
    ::slotted([slot=before-search]) {flex: none;}
    :host([data-vyp-ha-table-toolbar]) .search {order: -1;}
    :host([data-vyp-ha-table-toolbar]) .toolbar {
      box-sizing: border-box; min-block-size: 56px; padding: 5px 16px;
      background: var(--ha-panel-toolbar-background, var(--primary-background-color, transparent));
      border-block-end: 1px solid var(--_divider);
    }
    :host([data-vyp-ha-table-toolbar]) .toggle {
      position: relative; min-block-size: 32px; gap: var(--ha-space-2, 8px); padding-inline: 7px 15px;
      color: var(--primary-text-color, #141414); background: var(--_surface);
      border-color: transparent; border-radius: var(--ha-assist-chip-container-shape, 10px);
      font-size: var(--ha-chip-label-size, 12.25px); font-weight: var(--ha-font-weight-normal, 400);
      line-height: var(--ha-chip-label-line-height, 17.5px);
    }
    :host([data-vyp-ha-table-toolbar]) .toggle::before {
      content: ''; position: absolute; inset-block: -7px; inset-inline: 0;
    }
    :host([data-vyp-ha-table-toolbar]) .toggle::after {
      content: ''; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none;
      border: 1px solid var(--outline-color, var(--_divider));
    }
    :host([data-vyp-ha-table-toolbar]) .toggle:is([aria-expanded=true],[data-active]) {
      background: color-mix(in srgb, var(--primary-color, #009ac7) 15%, transparent);
    }
    :host([data-vyp-ha-table-toolbar]) .toggle:hover:not(:disabled) {
      box-shadow: inset 0 0 0 120px color-mix(in srgb, currentColor 5%, transparent);
    }
    :host([data-vyp-ha-table-toolbar]) .search {
      gap: 0; padding-inline: var(--ha-space-2, 8px); color: var(--primary-text-color, #141414);
      border-color: var(--vyp-ha-border, var(--ha-color-border-neutral-quiet, var(--_divider)));
    }
    :host([data-vyp-ha-table-toolbar]) .search input {
      padding-inline: var(--ha-space-1, 4px) 0; line-height: var(--ha-line-height-condensed, 1.2);
    }
    @supports (-webkit-touch-callout: none) {
      @media (any-pointer: coarse) {
        /* iOS WebKit magnifies focused inputs below 16px. Preserve the painted size and hit area. */
        :host([data-vyp-ha-table-toolbar]) .query:focus-within {
          --_focused-query-scale: .875;
          display: block; position: relative; align-self: stretch; flex: 1; min-inline-size: 0;
        }
        :host([data-vyp-ha-table-toolbar]) .query input:focus {
          position: absolute; inset-block-start: 0; inset-inline-start: 0; box-sizing: border-box;
          inline-size: calc(100% / var(--_focused-query-scale));
          block-size: calc(100% / var(--_focused-query-scale));
          font-size: max(16px, calc(1em / var(--_focused-query-scale)));
          padding-inline: calc(var(--ha-space-1, 4px) / var(--_focused-query-scale)) 0;
          transform: scale(var(--_focused-query-scale)); transform-origin: left top;
        }
        :host([data-vyp-ha-table-toolbar]) .query input:focus:dir(rtl) {transform-origin: right top;}
      }
    }
    :host([data-vyp-ha-table-toolbar]) .clear {
      /* Include the field's trailing inset in the clear target. */
      inline-size: 32px; padding-inline-end: var(--ha-space-2, 8px);
      margin-inline-end: calc(-1 * var(--ha-space-2, 8px));
      color: var(--vyp-ha-text-secondary, var(--ha-color-text-secondary, var(--_secondary)));
    }
    :host([data-vyp-ha-table-toolbar]) input[type=search]::placeholder {
      color: var(--vyp-ha-field-placeholder, var(--ha-color-neutral-60, #989898));
    }
    :host([data-vyp-ha-table-toolbar]) :is(.search,.toggle) svg {inline-size: 18px; block-size: 18px;}
    .filter-count {
      position: absolute; inset-block-start: -5px; inset-inline-end: -5px;
      display: grid; place-items: center; box-sizing: border-box; min-inline-size: 16px; block-size: 16px;
      padding-inline: 2px; border-radius: 9999px; pointer-events: none;
      color: var(--text-primary-color, #fff); background: var(--primary-color, #009ac7);
      font-size: var(--ha-font-size-xs, 10px); line-height: 1;
    }
    :host([data-vyp-ha-table-toolbar]) {
      --_pane-width: var(--ha-filter-pane-width, 250px);
    }
    :host([data-vyp-ha-table-toolbar]) .workspace[data-docked] {gap: 0;}
    :host([data-vyp-ha-table-toolbar]) aside {
      border: 0; border-inline-end: 1px solid var(--_divider); border-radius: 0;
      background: var(--primary-background-color, #fafafa);
    }
    :host([data-vyp-ha-table-toolbar]) aside .pane {block-size: 100%;}
    .visually-hidden {
      position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .group-bar {display: flex; align-items: center;}
    .group-heading {flex: 1; min-inline-size: 0; margin: 0; font: inherit;}
    :host([data-vyp-ha-table-toolbar]) .groups {display: flex; flex-direction: column; flex: 1;}
    .filter-group {display: flex; flex: none; flex-direction: column; border-block-end: 1px solid var(--_divider);}
    .filter-group[data-expanded] {flex: 1; min-block-size: 96px;}
    .filter-group .group-bar {flex: none;}
    .filter-group .group-options {flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain;}
    .group-bar .pane-clear {margin-inline-end: var(--ha-space-6, 24px);}
    .group-command {
      justify-content: flex-start; gap: var(--ha-space-2, 8px); inline-size: 100%;
      min-block-size: 48px; padding-inline: var(--ha-space-4, 16px);
      border-radius: 0; text-align: start;
    }
    .group-command svg, .pane-icon svg {inline-size: 24px; block-size: 24px;}
    .group-command[aria-expanded=true] svg {transform: rotate(180deg);}
    .filter-group fieldset {padding: 0;}
    .filter-group .option {
      display: grid; grid-template-columns: auto minmax(0, 1fr) auto;
      position: relative; gap: var(--ha-space-4, 16px); min-block-size: 48px;
      padding-inline: var(--ha-space-4, 16px); border-radius: var(--ha-border-radius-sm, 4px);
      isolation: isolate; -webkit-tap-highlight-color: transparent;
    }
    .filter-group .option:hover {background: transparent;}
    .filter-group .option:has(input:focus-visible) {background: var(--_hover);}
    @media (hover: hover) {
      .filter-group .option:hover:has(input:enabled)::before {
        content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
        background: var(--ha-ripple-hover-color, var(--primary-text-color, currentColor));
        opacity: var(--ha-ripple-hover-opacity, .08);
      }
    }
    .filter-group .option-label {grid-row: 1; grid-column: 2;}
    .filter-group .option:not([data-icon]) .option-label {grid-column: 1 / 3;}
    .filter-group .option :is(input, .option-check) {grid-row: 1; grid-column: 3;}
    .filter-group .option input[type=checkbox] {
      inline-size: var(--ha-checkbox-size, 20px); block-size: var(--ha-checkbox-size, 20px); opacity: 0;
    }
    .option-check {
      display: flex; align-items: center; justify-content: center; box-sizing: border-box; pointer-events: none;
      inline-size: var(--ha-checkbox-size, 20px); block-size: var(--ha-checkbox-size, 20px);
      border: var(--ha-checkbox-border-width, var(--ha-border-width-md, 2px)) solid var(--ha-checkbox-border-color, var(--ha-color-border-neutral-normal, #989898));
      border-radius: var(--ha-checkbox-border-radius, var(--ha-border-radius-sm, 4px));
      background: var(--ha-checkbox-background-color, var(--wa-form-control-background-color, transparent));
    }
    .option-check svg {
      flex: none; inline-size: 1.25em; block-size: 1em; scale: var(--ha-checkbox-checked-icon-scale, .9);
      fill: currentColor; visibility: hidden;
    }
    input:checked + .option-check {
      background: var(--ha-checkbox-checked-background-color, var(--ha-color-fill-primary-loud-resting, var(--primary-color, #009ac7)));
      border-color: transparent; color: var(--ha-checkbox-checked-icon-color, var(--ha-color-on-primary-loud, #fff));
    }
    input:checked + .option-check svg {visibility: visible;}
    @media (forced-colors: active) {
      .option-check {forced-color-adjust: none; border-color: ButtonText;}
      input:checked + .option-check {background: Highlight; color: HighlightText;}
    }
    .option-icon {grid-row: 1; grid-column: 1; inline-size: 24px; block-size: 24px; fill: currentColor;}
    .option-icon svg {display: block; inline-size: 100%; block-size: 100%;}
    .filter-group .option[data-child] {padding-inline-start: calc(var(--ha-space-4, 16px) + 32px);}
    .option-branch {
      position: absolute; inset-block-start: 0; inset-inline-start: 0;
      inline-size: 56px; block-size: 100%; pointer-events: none;
      stroke: var(--divider-color, var(--_divider)); stroke-width: 2; stroke-dasharray: 2;
    }
    .option-branch:dir(rtl) {transform: scaleX(-1);}
    .group-count {
      box-sizing: border-box; border-radius: 9999px; min-inline-size: 16px; padding-inline: 2px; text-align: center;
      font-size: var(--ha-font-size-xs, 10px); font-weight: var(--ha-font-weight-normal, 400);
      line-height: var(--ha-line-height-normal, 1.6);
      background: var(--primary-color, #009ac7); color: var(--text-primary-color, #fff);
    }
    .pane-icon {flex: none; inline-size: 48px; min-block-size: 48px; padding: 0;}
    .pane-clear {margin-inline-start: auto;}
    [data-table-dock] .filter-controls {display: flex; align-items: center; grid-column: 1;}
    [data-table-modal] .filter-controls {display: none;}
    [data-table-dock] .toolbar::after {
      content: ''; pointer-events: none; position: absolute;
      inset-block-end: 0; inset-inline-start: calc(var(--_pane-width) - 1px);
      block-size: 56px; inline-size: 1px; background: var(--_divider);
    }
    :host([data-vyp-ha-table-toolbar]) dialog {
      inline-size: min(100%, var(--ha-bottom-sheet-max-width, 100%));
      block-size: min(var(--ha-bottom-sheet-max-height, 90dvh), calc(100dvh - max(48px, var(--safe-area-inset-top, 0px))));
      max-block-size: none; outline: none; overflow: hidden;
      padding: 0 var(--safe-area-inset-right, 0px) var(--safe-area-inset-bottom, 0px) var(--safe-area-inset-left, 0px);
      border-radius: var(--ha-bottom-sheet-border-radius, var(--ha-border-radius-2xl, 20px))
        var(--ha-bottom-sheet-border-radius, var(--ha-border-radius-2xl, 20px)) 0 0;
      background: var(--ha-bottom-sheet-surface-background, var(--vyp-ha-surface-raised, var(--ha-dialog-surface-background, var(--_surface))));
      box-shadow: var(--wa-shadow-l, 0 6px 12px -3px #0000001f, 0 16px 32px -6px #0003);
      transform: translateY(var(--_sheet-offset, 0px));
    }
    :host([data-vyp-ha-table-toolbar]) dialog::backdrop {
      background: var(--mdc-dialog-scrim-color, transparent);
      backdrop-filter: var(--ha-bottom-sheet-scrim-backdrop-filter, var(--ha-dialog-scrim-backdrop-filter, var(--dialog-backdrop-filter, brightness(68%))));
    }
    .pane-handle {
      pointer-events: none; position: absolute; inset-block-start: 6px; inset-inline: 0;
      inline-size: 40px; block-size: 4px; margin-inline: auto; border-radius: 4px;
      background: var(--ha-bottom-sheet-handle-color, var(--divider-color, #d5d5d5));
    }
    .pane-header {
      display: flex; flex: none; align-items: center; gap: var(--ha-space-1, 4px);
      min-block-size: 68px; padding-inline: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
    }
    .pane-header h2 {padding: 0; line-height: var(--ha-dialog-header-title-line-height, 1.2);}
    .pane-header [data-panel-control=close] {border-radius: 50%;}
    .pane-table-modal {flex: 1; min-block-size: 0;}
    .pane-table-modal .groups {flex: 1;}
    .pane-table-modal .footer {flex: none; border: 0; background: transparent; padding: 12px 16px 16px;}
    .pane-table-modal .footer button {min-block-size: 40px; padding-inline: 16px;}
    @media (min-width: 450px) and (min-height: 500px) {
      .pane-header {padding-inline: var(--ha-space-2, 8px) var(--ha-space-4, 16px);}
    }
    @media (width > 870px) and (height > 500px) {
      :host([data-vyp-ha-table-toolbar]) dialog {
        inset: 0; margin: auto;
        inline-size: var(--ha-dialog-width-full, min(95vw, var(--safe-width, 100vw)));
        block-size: var(--ha-dialog-max-height, calc(var(--safe-height, 100dvh) - var(--ha-space-20, 80px)));
        padding: 0; border-radius: var(--ha-dialog-border-radius, var(--ha-border-radius-3xl, 24px));
        background: var(--vyp-ha-surface-raised, var(--ha-dialog-surface-background, var(--_surface)));
        transform: translate(calc(var(--safe-area-offset-left, 0px) - var(--safe-area-offset-right, 0px)),
          calc(var(--safe-area-offset-top, 0px) - var(--safe-area-offset-bottom, 0px)));
      }
      .pane-handle {display: none;}
    }
    :host([data-vyp-ha-table-toolbar]) .status:is([data-ready], [data-empty]) {
      position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden;
      clip-path: inset(50%); padding: 0; white-space: nowrap;
    }
    @container ((width > 870px) or style(--ha-integrated-table-layout: wide)) {
      :host([data-vyp-ha-table-toolbar]) :is(.toolbar, .commands) {gap: var(--ha-space-4, 16px);}
      :host([data-vyp-ha-table-toolbar]) .toolbar {
        flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none;
        border-start-start-radius: var(--_registry-toolbar-radius, 0);
        border-start-end-radius: var(--_registry-toolbar-radius, 0);
      }
      :host([data-vyp-ha-table-toolbar]) .commands {flex: none; flex-wrap: nowrap;}
      :host([data-vyp-ha-table-toolbar]) .toggle {flex: none; white-space: nowrap;}
      :host([data-vyp-ha-table-toolbar]) .search {
        flex-basis: 160px; min-inline-size: min-content; block-size: 32px; min-block-size: 32px;
        border-radius: 10px;
      }
      :host([data-vyp-ha-table-toolbar]) .search input {block-size: 100%;}
      :host([data-vyp-ha-table-toolbar]) .clear {position: relative; min-block-size: 30px;}
      :host([data-vyp-ha-table-toolbar]) .clear::after {
        content: ''; position: absolute; inset-block: -7px; inset-inline: 0;
      }
      @media (any-pointer: coarse) {
        :host([data-vyp-ha-table-toolbar]) .clear {
          /* Leave room for touch adjustment while keeping the glyph centered at its usual position. */
          --_clear-touch-gap: 6px;
          margin-inline-start: var(--_clear-touch-gap);
          inline-size: calc(32px - var(--_clear-touch-gap));
          padding-inline-end: calc(var(--ha-space-2, 8px) + var(--_clear-touch-gap));
        }
        :host([data-vyp-ha-table-toolbar]) .clear svg {pointer-events: none;}
      }
      [data-table-dock] .toolbar {
        position: relative; display: grid;
        grid-template-columns: calc(var(--_pane-width) - 16px) auto minmax(160px, 1fr) max-content;
        block-size: 56px; padding-block: 0;
      }
      [data-table-dock] .toolbar :is(.filter-controls, .search, .commands) {grid-row: 1;}
      [data-table-dock] ::slotted([slot=before-search]) {grid-column: 2; grid-row: 1;}
      [data-table-dock] .table-search .search {grid-column: 3;}
      [data-table-dock] .table-commands .commands {grid-column: 4;}
    }
    @container ((width <= 870px) and (not style(--ha-integrated-table-layout: wide))) {
      :host([data-vyp-ha-table-toolbar]) .toolbar {
        position: var(--ha-compact-toolbar-position, static); inset-block-start: 0; z-index: 3;
        display: grid; grid-template-columns: minmax(0, 1fr); gap: 0;
        min-block-size: 0; padding: 0; border: 0; background: var(--ha-compact-toolbar-background, var(--_surface));
      }
      .table-search {
        display: flex; align-items: center; min-inline-size: 0; box-sizing: border-box;
        block-size: 56px; padding-block-end: 1px;
        margin-inline: var(--ha-compact-toolbar-leading-space, 16px) 4px;
      }
      .table-search > slot {
        display: contents;
        color: var(--ha-compact-toolbar-search-action-color, inherit);
      }
      .table-search .search {
        flex: 1 1 0;
        block-size: 40px;
        min-block-size: 40px;
      }
      .table-search .search input {block-size: 100%;}
      .table-commands {
        box-sizing: border-box; display: flex; flex-wrap: nowrap; align-items: center;
        gap: var(--ha-space-4, 16px); min-block-size: 57px; padding: 6px 16px;
        overflow-x: auto; scrollbar-width: none;
        border-block-end: 1px solid var(--_divider);
        box-shadow: 0 -1px 0 var(--_divider);
      }
      .table-commands > * {flex: none; order: 0;}
      .table-commands .toggle {flex: none; order: 0;}
      ::slotted([slot=before-search]) {order: 0;}
      .table-commands .commands {flex-wrap: nowrap; gap: var(--ha-space-4, 16px); margin-inline-start: auto;}
      .table-commands button {white-space: nowrap;}
      [data-table-dock] .table-commands {
        display: grid; grid-template-columns: calc(var(--_pane-width) - 16px) auto minmax(max-content, 1fr);
        min-block-size: 56px; block-size: 56px; padding-block: 0;
      }
      [data-table-dock] .toolbar {position: var(--ha-compact-toolbar-position, relative);}
      [data-table-dock] ::slotted([slot=before-search]) {grid-column: 2;}
      [data-table-dock] .table-commands .commands {grid-column: 3;}
    }
    @container ((width <= 870px) and (not style(--ha-integrated-table-layout: wide)) and style(--ha-compact-table-toolbar-radius)) {
      :host([data-vyp-ha-table-toolbar]) :not([data-table-dock]) > .toolbar {
        background: var(--ha-data-table-frame-backdrop, var(--primary-background-color, transparent));
        &::before, &::after {
          content: ''; pointer-events: none; align-self: stretch;
          background: var(--ha-compact-toolbar-background, var(--_surface));
        }
        &::before, & > .table-search {grid-area: 1 / 1;}
        &::after, & > .table-commands {grid-area: 2 / 1;}
        &::after {
          /* Paint the rounded surface below the square separator on the commands. */
          order: -1;
          border-start-start-radius: var(--ha-compact-table-toolbar-radius);
          border-start-end-radius: var(--ha-compact-table-toolbar-radius);
        }
      }
    }
    @media (forced-colors: active) {
      button:focus-visible, .search:focus-within, .option:has(input:focus-visible) {outline-color: Highlight;}
    }
  `;

  #state?: SearchFiltersState;
  #resize?: ResizeObserver;
  #measurement = 0;
  #compact = false;
  #available = false;
  #composing = false;
  #queryEdit?: QueryEdit;
  #panelFocus?: HTMLElement;
  #expandedGroup: string | null = null;
  #sheetSwipe = new SelectionSheetSwipe(() => this.#closePane());
  #resultsFocused = false;

  get state(): SearchFiltersState | undefined {return this.#state;}

  focus(options?: FocusOptions): void {
    this.shadowRoot?.querySelector<HTMLInputElement>('input[type=search]')?.focus(options);
  }

  set state(raw: SearchFiltersState) {
    const state = searchFiltersState(raw);
    const previous = this.#state;
    this.#rememberFocus();
    if (previous?.query !== state.query && this.#queryEdit?.value !== state.query) this.#queryEdit = undefined;
    this.#state = state;
    this.requestUpdate('state', previous);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#measure(this.clientWidth);
    this.#resize = new ResizeObserver(entries => {
      cancelAnimationFrame(this.#measurement);
      const {width} = entries[0].contentRect;
      this.#measurement = requestAnimationFrame(() => this.#measure(width));
    });
    this.#resize.observe(this);
  }

  disconnectedCallback(): void {
    this.#resize?.disconnect();
    cancelAnimationFrame(this.#measurement);
    this.#sheetSwipe.reset();
    this.shadowRoot?.querySelector('dialog')?.close();
    this.#composing = false;
    this.#queryEdit = undefined;
    this.#panelFocus = undefined;
    this.#resultsFocused = false;
    super.disconnectedCallback();
  }

  #measure(width: number): void {
    const compact = width <= (this.hasAttribute('data-vyp-ha-table-toolbar') ? 750 : 600), available = width > 0;
    if (this.#compact === compact && this.#available === available) return;
    this.#rememberFocus();
    this.#compact = compact;
    this.#available = available;
    this.requestUpdate();
  }

  #rememberFocus(): void {
    const focused = this.shadowRoot?.activeElement;
    if (focused instanceof HTMLElement && focused.closest('.pane, .pane-clear')) this.#panelFocus = focused;
    if (focused?.closest('.results')) this.#resultsFocused = true;
  }

  #restorePanelFocus(root: ShadowRoot, previous: HTMLElement): void {
    const controlKey = previous.dataset.panelControl;
    const control = previous instanceof HTMLInputElement
      ? [...root.querySelectorAll<HTMLInputElement>('.pane input:not(:disabled)')].find(input =>
        input.name === previous.name && input.value === previous.value && !input.closest('[hidden]'))
      : [...root.querySelectorAll<HTMLButtonElement>('[data-panel-control]')].find(button =>
        button.dataset.panelControl === controlKey);
    const group = controlKey?.startsWith('clear:')
      ? [...root.querySelectorAll<HTMLButtonElement>('.group-command')].find(button =>
        button.dataset.panelControl === `group:${controlKey.slice(6)}`)
      : undefined;
    const dismiss = root.querySelector<HTMLButtonElement>('.pane [data-dismiss]');
    const toggle = root.querySelector<HTMLButtonElement>('.toggle:not(:disabled)');
    (control ?? group ?? dismiss ?? toggle ?? this.#input).focus({preventScroll: true});
  }

  get #input(): HTMLInputElement {
    return this.shadowRoot!.querySelector('input[type=search]')!;
  }

  get #paneOpen(): boolean {
    const state = this.#state!;
    return state.filtersOpen && state.groups.length > 0 && !state.disabled;
  }

  protected updated(): void {
    if (!this.#state || !this.isConnected) return;
    if (!this.#composing) this.#restoreQuery();

    const root = this.shadowRoot!;
    const dialog = root.querySelector('dialog');
    if (dialog && this.#available && this.#paneOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog?.open) {
      dialog.close();
    }
    if (!dialog?.open) this.#sheetSwipe.reset();
    const previous = this.#panelFocus;
    if (this.#available && previous && (!previous.isConnected || !root.activeElement)) {
      this.#restorePanelFocus(root, previous);
    } else if (this.#resultsFocused && !root.activeElement && !dialog?.open) {
      this.#input.focus({preventScroll: true});
    }
    this.#panelFocus = undefined;
    this.#resultsFocused = false;
  }

  #request(intent: SearchFilterIntent): boolean {
    if (this.#state!.disabled) return false;
    const event: SearchFilterEvent = new CustomEvent('ha-search-filters-request', {
      detail: searchFilterIntent(intent), bubbles: true, composed: true, cancelable: true,
    });
    return this.dispatchEvent(event);
  }

  #restoreQuery(): void {
    const query = this.#state!.query;
    const input = this.#input;
    if (input.value !== query) input.value = query;
    const edit = this.#queryEdit;
    if (edit?.value === query) {
      input.setSelectionRange(edit.start, edit.end, edit.direction);
      this.#queryEdit = undefined;
    }
  }

  #commitQuery(event: InputEvent): void {
    if (event.isComposing || this.#composing) return;
    this.#sendQuery();
  }

  #sendQuery(): void {
    let value: string;
    try {value = searchQuery(this.#input.value);} catch {
      this.#restoreQuery();
      return;
    }
    if (value !== this.#state!.query) {
      const {selectionStart, selectionEnd, selectionDirection} = this.#input;
      this.#queryEdit = {value, start: selectionStart, end: selectionEnd, direction: selectionDirection!};
      if (!this.#request({kind: 'query', value, reason: 'input'})) this.#queryEdit = undefined;
    }
    this.#restoreQuery();
  }

  #clearQuery(): void {
    this.#queryEdit = undefined;
    this.#request({kind: 'query', value: '', reason: 'clear'});
    this.#input.focus();
  }

  #searchKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.isComposing || this.#composing || !this.#state!.query) return;
    event.preventDefault();
    this.#clearQuery();
  }

  #closePane(): void {
    this.#request({kind: 'filter-pane', open: false});
  }

  #closeFromButton(event: MouseEvent): void {
    (event.currentTarget as HTMLButtonElement).focus({preventScroll: true});
    this.#closePane();
  }

  #cancel(event: Event): void {
    event.preventDefault();
    this.#closePane();
  }

  #escapeDock(event: KeyboardEvent): void {
    if (!this.#compact && this.#paneOpen && event.key === 'Escape') this.#cancel(event);
  }

  #revealTableCommand(event: FocusEvent): void {
    const rail = event.currentTarget as HTMLElement;
    if (rail.scrollWidth <= rail.clientWidth) return;
    const command = (event.composedPath()[0] as Element).getBoundingClientRect();
    const bounds = rail.getBoundingClientRect();
    const before = Math.min(0, command.left - bounds.left);
    const after = Math.max(0, command.right - bounds.right);
    rail.scrollLeft += Math.floor(before) + Math.ceil(after);
  }

  #backdrop(event: MouseEvent): void {
    const dialog = event.currentTarget as HTMLDialogElement;
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientY < bounds.top || event.clientY > bounds.bottom || event.clientX < bounds.left || event.clientX > bounds.right) this.#closePane();
  }

  #startSheetSwipe(event: TouchEvent): void {
    if (this.ownerDocument.defaultView!.matchMedia(selectionSheetViewport).matches) {
      this.#sheetSwipe.start(event, this.shadowRoot!.querySelector('.group-options:not([hidden])'));
    }
  }

  #optionChange(event: Event, groupId: string): void {
    const input = event.target as HTMLInputElement;
    const group = this.#state!.groups.find(group => group.id === groupId);
    if (!group) return;
    const intent = requestFilter(group, input.value, input.checked);
    if (intent) this.#request(intent);
    // A native radio changes its peers immediately. Reset the whole group after a veto.
    const accepted = this.#state!.groups.find(group => group.id === groupId);
    for (const option of (event.currentTarget as HTMLFieldSetElement).querySelectorAll('input')) {
      option.checked = accepted?.selected.includes(option.value) ?? false;
    }
  }

  #group(group: FilterGroup, collapsible: boolean) {
    const nameId = (id: string) => `filter-option-${group.id}:${id}`;
    const fields = html`<fieldset @change=${(event: Event) => this.#optionChange(event, group.id)}>
      <legend class=${collapsible ? 'visually-hidden' : ''}>${group.label}</legend>
      ${repeat(group.options, option => option.id, (option, index) => html`<label class="option"
        ?data-icon=${option.iconPath !== undefined} ?data-child=${option.parentId !== undefined}>
        <input type=${group.mode === 'single' ? 'radio' : 'checkbox'} name=${group.id} .value=${option.id}
          aria-describedby=${option.parentId === undefined ? nothing : nameId(option.parentId)}
          .checked=${live(group.selected.includes(option.id))} ?disabled=${option.disabled}>
        ${collapsible && group.mode === 'multiple' ? html`<span class="option-check" aria-hidden="true">
          <svg viewBox="0 0 448 512" focusable="false"><path d=${checkboxCheckPath}></path></svg></span>` : nothing}
        ${collapsible && option.parentId !== undefined ? html`
          <svg class="option-branch" viewBox="0 0 48 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <line x1="24" y1="0" x2="24" y2=${group.options[index + 1]?.parentId === option.parentId ? 48 : 24} vector-effect="non-scaling-stroke"></line>
            <line x1="24" y1="24" x2="36" y2="24" vector-effect="non-scaling-stroke"></line>
          </svg>` : nothing}
        ${option.iconPath ? html`<span class="option-icon" aria-hidden="true">${icon(option.iconPath)}</span>` : nothing}
        <span class="option-label" id=${nameId(option.id)}>${option.label}</span>
      </label>`)}
    </fieldset>`;
    if (!collapsible) return fields;
    const expanded = group.id === this.#expandedGroup;
    const selected = group.selected.length;
    const clearLabel = this.#state!.labels.clearFilters;
    return html`<section class="filter-group" ?data-expanded=${expanded}>
      <div class="group-bar">
      <h3 class="group-heading"><button type="button" class="group-command" data-panel-control=${`group:${group.id}`}
        aria-expanded=${expanded} aria-controls=${`filter-group-${group.id}`} @click=${() => {
          this.#expandedGroup = expanded ? null : group.id;
          this.requestUpdate();
        }}>${icon(paths.expand)}${group.label}
        ${selected ? html`<span class="group-count" aria-hidden="true">${new Intl.NumberFormat(this.#state!.locale).format(selected)}</span>` : nothing}
        </button></h3>
        ${selected ? this.#clearFiltersButton(`${clearLabel}: ${group.label}`, group.id) : nothing}
      </div>
      <div class="group-options" id=${`filter-group-${group.id}`} ?hidden=${!expanded}>${fields}</div>
    </section>`;
  }

  #clearFiltersButton(label: string, groupId?: string) {
    return html`<button type="button" class="pane-icon pane-clear" data-panel-control=${groupId === undefined ? 'clear' : `clear:${groupId}`}
      aria-label=${label} title=${label} @click=${(event: MouseEvent) => {
        (event.currentTarget as HTMLButtonElement).focus({preventScroll: true});
        this.#request(groupId === undefined ? {kind: 'clear-filters'} : {kind: 'filter', groupId, selected: []});
      }}>${icon(paths.clearFilters)}</button>`;
  }

  #panel(active: number, count: string, tableToolbar: boolean) {
    const {groups, labels} = this.#state!;
    const modal = tableToolbar && this.#compact;
    const title = html`<h2 id="filter-title" class=${tableToolbar && !modal ? 'visually-hidden' : ''}>${labels.filters}</h2>`;
    const resultsLabel = labels.showResults.includes('{count}')
      ? (count ? labels.showResults.replaceAll('{count}', count) : labels.showResults.replaceAll(/\s*\{count\}/g, ''))
      : (count ? `${labels.showResults} (${count})` : labels.showResults);
    return html`<div class=${modal ? 'pane pane-table-modal' : 'pane'} part="filter-pane" @keydown=${this.#escapeDock}>
      ${modal ? html`<span class="pane-handle" aria-hidden="true"></span>
        <header class="pane-header">
          <button type="button" class="pane-icon" data-panel-control="close" aria-label=${labels.close}
            @click=${this.#closeFromButton}>${icon(paths.close)}</button>
          ${title}${active ? this.#clearFiltersButton(labels.clearFilters) : nothing}
        </header>` : title}
      <div class="groups">${repeat(groups, group => group.id, group => this.#group(group, tableToolbar))}</div>
      ${!tableToolbar || modal ? html`<div class="footer">
        ${!tableToolbar && active ? html`<button type="button" @click=${() => this.#request({kind: 'clear-filters'})}>${labels.clearFilters}</button>` : nothing}
        <button type="button" class=${modal || (this.#compact && active) ? 'primary' : ''} data-dismiss
          ?autofocus=${this.#compact} @click=${this.#closeFromButton}>
          ${modal || (this.#compact && active) ? resultsLabel : labels.close}
        </button>
      </div>` : nothing}
    </div>`;
  }

  protected render() {
    const state = this.#state;
    if (!state) return nothing;
    const {label, searchLabel, placeholder = searchLabel, query, locale, labels, groups, results, actions, disabled} = state;
    const tableToolbar = this.hasAttribute('data-vyp-ha-table-toolbar');
    const compact = this.#compact, docked = !compact && this.#paneOpen;
    const active = groups.reduce((count, group) => count + group.selected.length, 0);
    const numbers = new Intl.NumberFormat(locale);
    const filterCount = tableToolbar ? groups.filter(group => group.selected.length > 0).length : active;
    const filterLabel = filterCount ? `${labels.filters} (${numbers.format(filterCount)})` : labels.filters;
    const count = results.phase === 'ready' && results.count !== null ? numbers.format(results.count) : '';
    const filterResultCount = state.filterResultCount;
    const paneResults = filterResultCount === undefined
      ? (tableToolbar && results.phase === 'empty' ? numbers.format(0) : count) : numbers.format(filterResultCount);
    const resultText = results.phase === 'ready'
      ? count && `${count} ${results.count === 1 ? labels.oneResult : labels.results}`
      : results.message;
    const search = html`<div class="search" part="search" role="search" aria-label=${searchLabel}>
      ${icon(tableToolbar ? paths.tableSearch : paths.search)}
      <span class="query">
        <input type="search" part="query" aria-label=${searchLabel} placeholder=${placeholder} ?disabled=${disabled}
          @input=${this.#commitQuery} @keydown=${this.#searchKey}
          @compositionstart=${() => {this.#composing = true;}}
          @compositionend=${() => {this.#composing = false; this.#sendQuery();}}>
      </span>
      ${query ? html`<button class="clear" part="clear-query" type="button" ?disabled=${disabled} aria-label=${labels.clearQuery}
        @click=${this.#clearQuery}>${icon(tableToolbar ? paths.tableClose : paths.close)}</button>` : nothing}
    </div>`;
    const filter = groups.length ? html`<div class="filter-controls" @keydown=${this.#escapeDock}><button type="button" class="toggle" aria-expanded=${this.#paneOpen}
      aria-controls=${this.#paneOpen ? 'filter-panel' : nothing} ?data-active=${active > 0} ?disabled=${disabled} aria-label=${filterLabel}
      @click=${() => this.#request({kind: 'filter-pane', open: !state.filtersOpen})}>
      ${icon(tableToolbar ? paths.tableFilter : paths.filter)} ${tableToolbar ? labels.filters : filterLabel}
      ${tableToolbar && filterCount ? html`<span class="filter-count" aria-hidden="true">${numbers.format(filterCount)}</span>` : nothing}
    </button>${tableToolbar && docked && active ? this.#clearFiltersButton(labels.clearFilters) : nothing}</div>` : nothing;
    const commands = html`<div class="commands">
          ${tableToolbar ? html`<slot name="table-tools"></slot>` : nothing}
          ${repeat(actions, action => action.id, action => html`<button type="button" ?disabled=${disabled || action.disabled}
            @click=${() => this.#request({kind: 'action', actionId: action.id})}>${action.label}</button>`)}
          <slot name="actions"></slot>
        </div>`;
    // Keep the focus stops on the controls when a browser makes the rail scrollable.
    return html`<div role="group" aria-label=${label} lang=${locale} ?data-compact=${compact}
      ?data-table-dock=${tableToolbar && docked} ?data-table-modal=${tableToolbar && compact && this.#paneOpen}>
      <div class="toolbar" part="toolbar">
        ${tableToolbar ? html`<div class="table-search">${search}<slot name="search-action"></slot></div>` : search}
        ${tableToolbar ? html`<div class="table-commands" part="table-commands" tabindex="-1" @focusin=${this.#revealTableCommand}>
          ${filter}<slot name="before-search"></slot>${commands}
        </div>` : [filter, commands]}
      </div>
      <p class=${resultText ? 'status has-text' : 'status'} part="result-status" role="status" aria-atomic="true"
        ?data-ready=${results.phase === 'ready'} ?data-empty=${results.phase === 'empty'} ?data-error=${results.phase === 'error'}>${resultText}</p>
      <div class="workspace" ?data-docked=${docked}>
        ${docked ? html`<aside id="filter-panel" aria-labelledby="filter-title">${this.#panel(active, count, tableToolbar)}</aside>` : nothing}
        <div class="results" part="results" aria-busy=${results.phase === 'loading'}>
          <div class="projected" ?hidden=${results.phase !== 'ready' && !(tableToolbar && results.phase === 'empty')}><slot></slot></div>
          ${results.phase === 'error' && results.retryLabel ? html`<button type="button" ?disabled=${disabled}
            @click=${() => this.#request({kind: 'retry'})}>${results.retryLabel}</button>` : nothing}
        </div>
      </div>
      ${compact && this.#paneOpen ? html`<dialog id="filter-panel" aria-labelledby="filter-title"
        @cancel=${this.#cancel} @click=${this.#backdrop} @touchstart=${tableToolbar ? this.#startSheetSwipe : nothing}
        @touchmove=${this.#sheetSwipe.move} @touchend=${this.#sheetSwipe.finish} @touchcancel=${this.#sheetSwipe.reset}>
        ${this.#panel(active, paneResults, tableToolbar)}</dialog>` : nothing}
    </div>`;
  }
}

markComponent(HaSearchFilters, 'vyp-ha-search-filters');
export function registerSearchFilters(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSearchFilters {
  return registerComponent(registry, 'vyp-ha-search-filters', HaSearchFilters, 'registerSearchFilters requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-search-filters': HaSearchFilters;}
  interface HTMLElementEventMap {'ha-search-filters-request': SearchFilterEvent;}
}
