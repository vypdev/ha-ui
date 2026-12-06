import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {buttonState} from '../button-contracts.js';
import {checkboxState} from '../checkbox-contracts.js';
import {dataTableColumnLayout, dataTableIntent, dataTableState, type DataTableCell, type DataTableColumn, type DataTableColumnLayout, type DataTableIntent,
  type DataTableRow, type DataTableState} from '../data-table-contracts.js';
import {dataTableGroupKey, dataTableView, type DataTableGroup} from '../data-table-view.js';
import {dialogState} from '../dialog-contracts.js';
import {menuState, type MenuItem} from '../menu-contracts.js';
import {registerCheckbox, type CheckboxChangeEvent} from './checkbox.js';
import {registerDialog} from './dialog.js';
import {registerMenu, type MenuRequestEvent, type MenuSelectEvent} from './menu.js';
import {registerSearchFilters, type SearchFilterEvent} from './search-filters.js';
import {markComponent, registerComponent} from './registration.js';

export type DataTableEvent = CustomEvent<DataTableIntent>;

interface ColumnTouchDrag {
  pointer: number;
  column: string;
  handle: HTMLButtonElement;
  row: HTMLElement;
  list: HTMLUListElement;
  scroller: HTMLElement;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  target: HTMLElement | null;
  displaced: HTMLElement[];
  frame: number;
}

const paths = {
  up: 'M12 4 5 11H10V20H14V11H19Z',
  down: 'M12 20 19 13H14V4H10V13H5Z',
  registryUp: 'M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z',
  registryDown: 'M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z',
  previous: 'M15.41 7.41 14 6 8 12 14 18 15.41 16.59 10.83 12Z',
  next: 'M8.59 7.41 10 6 16 12 10 18 8.59 16.59 13.17 12Z',
  expand: 'M7.41 8.59 12 13.17 16.59 8.59 18 10 12 16 6 10Z',
  collapse: 'M7.41 15.41 12 10.83 16.59 15.41 18 14 12 8 6 14Z',
  collapseAll: 'M16.59,5.41L15.17,4L12,7.17L8.83,4L7.41,5.41L12,10M7.41,18.59L8.83,20L12,16.83L15.17,20L16.58,18.59L12,14L7.41,18.59Z',
  expandAll: 'M12,18.17L8.83,15L7.42,16.41L12,21L16.59,16.41L15.17,15M12,5.83L15.17,9L16.58,7.59L12,3L7.41,7.59L8.83,9L12,5.83Z',
  check: 'M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M10 17 5 12 6.41 10.59 10 14.17 17.59 6.58 19 8Z',
  listChecks: 'M3,5H9V11H3V5M5,7V9H7V7H5M11,7H21V9H11V7M11,15H21V17H11V15M5,20L1.5,16.5L2.91,15.09L5,17.17L9.59,12.59L11,14L5,20Z',
  menuDown: 'M7,10L12,15L17,10H7Z',
  tableCog: 'M3 3H17C18.11 3 19 3.9 19 5V12.08C17.45 11.82 15.92 12.18 14.68 13H11V17H12.08C11.97 17.68 11.97 18.35 12.08 19H3C1.9 19 1 18.11 1 17V5C1 3.9 1.9 3 3 3M3 7V11H9V7H3M11 7V11H17V7H11M3 13V17H9V13H3M22.78 19.32L21.71 18.5C21.73 18.33 21.75 18.17 21.75 18S21.74 17.67 21.71 17.5L22.77 16.68C22.86 16.6 22.89 16.47 22.83 16.36L21.83 14.63C21.77 14.5 21.64 14.5 21.5 14.5L20.28 15C20 14.82 19.74 14.65 19.43 14.53L19.24 13.21C19.23 13.09 19.12 13 19 13H17C16.88 13 16.77 13.09 16.75 13.21L16.56 14.53C16.26 14.66 15.97 14.82 15.71 15L14.47 14.5C14.36 14.5 14.23 14.5 14.16 14.63L13.16 16.36C13.1 16.47 13.12 16.6 13.22 16.68L14.28 17.5C14.26 17.67 14.25 17.83 14.25 18S14.26 18.33 14.28 18.5L13.22 19.32C13.13 19.4 13.1 19.53 13.16 19.64L14.16 21.37C14.22 21.5 14.35 21.5 14.47 21.5L15.71 21C15.97 21.18 16.25 21.35 16.56 21.47L16.75 22.79C16.77 22.91 16.87 23 17 23H19C19.12 23 19.23 22.91 19.25 22.79L19.44 21.47C19.74 21.34 20 21.18 20.28 21L21.5 21.5C21.64 21.5 21.77 21.5 21.84 21.37L22.84 19.64C22.9 19.53 22.87 19.4 22.78 19.32M18 19.5C17.17 19.5 16.5 18.83 16.5 18S17.18 16.5 18 16.5 19.5 17.17 19.5 18 18.84 19.5 18 19.5Z',
  drag: 'M21 11H3V9H21V11M21 13H3V15H21V13Z',
  eye: 'M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z',
  eyeOff: 'M11.83,9L15,12.16C15,12.11 15,12.05 15,12A3,3 0 0,0 12,9C11.94,9 11.89,9 11.83,9M7.53,9.8L9.08,11.35C9.03,11.56 9,11.77 9,12A3,3 0 0,0 12,15C12.22,15 12.44,14.97 12.65,14.92L14.2,16.47C13.53,16.8 12.79,17 12,17A5,5 0 0,1 7,12C7,11.21 7.2,10.47 7.53,9.8M2,4.27L4.28,6.55L4.73,7C3.08,8.3 1.78,10 1,12C2.73,16.39 7,19.5 12,19.5C13.55,19.5 15.03,19.2 16.38,18.66L16.81,19.08L19.73,22L21,20.73L3.27,3M12,7A5,5 0 0,1 17,12C17,12.64 16.87,13.26 16.64,13.82L19.57,16.75C21.07,15.5 22.27,13.86 23,12C21.27,7.61 17,4.5 12,4.5C10.6,4.5 9.26,4.75 8,5.2L10.17,7.35C10.74,7.13 11.35,7 12,7Z',
};

const columnSettingsCopy = {
  en: {open: 'Customize table', title: 'Customize', restore: 'Restore defaults', done: 'Done', close: 'Close',
    hide: 'Hide column', show: 'Show column', move: 'Move column', shortcut: 'Use Up or Down to move this column.'},
  es: {open: 'Personalizar tabla', title: 'Personalizar', restore: 'Restaurar valores predeterminados', done: 'Hecho', close: 'Cerrar',
    hide: 'Ocultar columna', show: 'Mostrar columna', move: 'Mover columna', shortcut: 'Usa Arriba o Abajo para mover esta columna.'},
};

function icon(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

/** Grouped table with controlled commands, responsive cells and native focusable controls. */
export class HaDataTable extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
    .search-edge {display: block; flex: none; inline-size: 12px;}
    :host {
      display: block; min-inline-size: 0; container-type: inline-size;
      font: var(--ha-font-weight-normal, 400) var(--ha-font-size-m, 14px)/var(--ha-line-height-condensed, 1.2) var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      --_table-surface: var(--ha-data-table-background, var(--data-table-background-color, var(--vyp-ha-surface-raised, var(--card-background-color, #fff))));
      --_table-border: var(--vyp-ha-border, var(--divider-color, #d5d5d5));
      --_table-secondary: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959));
    }
    .toolbar, .pagination { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-2, 8px); }
    .toolbar { padding: 6px 8px; border-block-end: 1px solid var(--_table-border); }
    .toolbar:empty { display: none; }
    .table-tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-2, 8px); }
    .table-tools:not(:has(vyp-ha-menu, .column-settings-trigger)) { display: none; }
    .table-tools vyp-ha-menu {
      --vyp-ha-button-height: 32px; --vyp-ha-button-radius: var(--ha-assist-chip-container-shape, 10px);
      --vyp-ha-button-padding: 15px; --vyp-ha-button-trailing-padding: 7px;
      --vyp-ha-button-trailing-gap: var(--ha-space-2, 8px); --vyp-ha-button-icon-size: 18px;
      --_trigger-text: var(--vyp-ha-text, var(--primary-text-color, #141414));
      --_trigger-surface: var(--vyp-ha-surface, var(--card-background-color, #fff));
      --_trigger-border: var(--vyp-ha-border, var(--outline-color, #d5d5d5));
    }
    .table-tools vyp-ha-menu::part(trigger) {
      --vyp-ha-text: var(--_trigger-text); --vyp-ha-surface: var(--_trigger-surface); --vyp-ha-border: var(--_trigger-border);
      --vyp-ha-button-label-line-height: var(--ha-chip-label-line-height, 17.5px);
      font-size: var(--ha-chip-label-size, 12.25px); font-weight: var(--ha-font-weight-normal, 400);
    }
    .table-tools svg { inline-size: 18px; block-size: 18px; }
    .icon-control.table-toolbar-icon {
      position: relative; box-sizing: border-box; border: 1px solid var(--outline-color, #d5d5d5);
      border-radius: var(--ha-border-radius-lg, 10px); background: var(--card-background-color, #fff);
    }
    vyp-ha-search-filters .icon-control.table-toolbar-icon {
      inline-size: 34px; block-size: 32px;
      border-color: transparent; border-radius: var(--ha-assist-chip-container-shape, 10px);
    }
    vyp-ha-search-filters::part(results) { background-color: var(--ha-data-table-frame-backdrop, transparent); }
    vyp-ha-search-filters .table-toolbar-icon::after { content: ''; position: absolute; inset: -7px -6px; }
    .table-tools vyp-ha-menu::part(trigger-surface) { border-color: transparent; }
    .table-tools vyp-ha-menu::part(trigger-surface)::after,
    vyp-ha-search-filters .table-toolbar-icon::before {
      content: ''; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none;
      border: 1px solid var(--outline-color, #d5d5d5);
    }
    .table-tools vyp-ha-menu::part(trigger-surface)::after { border-color: var(--_border); }
    .table-toolbar-icon svg { inline-size: 18px; block-size: 18px; }
    @media (pointer: fine) {
      .icon-control.table-toolbar-icon { inline-size: 34px; block-size: 32px; }
      .table-toolbar-icon::after { content: ''; position: absolute; inset: -7px -6px; }
    }
    @container ((width > 600px) or style(--ha-integrated-table-layout: wide)) {
      .table-tools { gap: var(--ha-space-4, 16px); }
    }
    .column-settings { --dialog-content-padding: var(--ha-space-2, 8px); }
    .column-options { position: relative; list-style: none; margin: 0; padding: 0; }
    .column-option {
      display: grid; grid-template-columns: 48px minmax(0, 1fr) 48px; align-items: center;
      min-block-size: 48px; column-gap: var(--ha-space-2, 8px); overflow-wrap: anywhere;
    }
    .column-option[data-hidden] > span { color: var(--disabled-text-color, #b3b3b3); }
    .column-option > span { grid-column: 2; }
    .column-option .icon-control { grid-column: 3; inline-size: 48px; block-size: 48px; color: var(--_table-secondary); }
    .column-option .column-handle {
      grid-column: 1; cursor: grab; touch-action: none; user-select: none; -webkit-touch-callout: none;
    }
    .column-handle svg { pointer-events: none; }
    .column-option:has(.column-handle[data-dragging]) {
      box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), .25);
      border-radius: var(--ha-border-radius-sm, 4px);
      opacity: .4;
    }
    @media (prefers-reduced-motion: no-preference) {
      .column-options[data-touch-preview] .column-option { transition: translate var(--vyp-ha-motion-duration, 150ms); }
    }
    .column-handle[data-dragging] { cursor: grabbing; }
    .frame {
      display: flex; flex-direction: column; box-sizing: border-box;
      block-size: var(--ha-data-table-frame-height, auto);
      max-block-size: var(--ha-data-table-frame-max-height, none);
      background: var(--_table-surface); border: 1px solid var(--_table-border); border-radius: var(--ha-border-radius-sm, 4px);
    }
    .frame[data-integrated] { border-radius: 0; border-inline: 0; border-block-start: 0; container-type: inline-size; }
    .frame[data-integrated] :is(.data-row, .empty-row) {
      font-size: var(--ha-data-table-compact-font-size, .875em);
      line-height: var(--ha-line-height-condensed, 1.2);
      /* Retain Home Assistant's rendered spacing when Chromium positions RTL text runs. */
      letter-spacing: var(--ha-data-table-row-letter-spacing, .0178571em);
    }
    .frame > :is(.toolbar, .pagination) { flex: none; }
    .scroller {
      flex-grow: 1; min-block-size: 0; max-block-size: var(--ha-data-table-max-height, 640px); overflow: auto; overscroll-behavior: contain;
      --_table-header-position: sticky; --_table-header-size: auto; --_table-header-overflow: visible;
      --_table-header-clip: none; --_table-sort-display: inline-flex;
    }
    .row {
      position: relative; box-sizing: border-box; display: grid; grid-template-columns: var(--_table-wide); min-inline-size: var(--_table-min);
      align-items: center; min-block-size: var(--data-table-row-height, 60px);
    }
    .row::after { content: ''; position: absolute; inset: auto 0 0; border-block-end: 1px solid var(--_table-border); pointer-events: none; }
    .frame:not([data-integrated]) .data-row:has(+ .data-row)::after { border-block-end-width: var(--data-table-row-border-width, 1px); }
    .frame[data-integrated] .data-row + .data-row { border-block-start: var(--data-table-row-border-width, 1px) solid var(--_table-border); }
    .frame[data-integrated] .data-row:not(:last-child)::after { content: none; }
    .frame[data-integrated] .data-row:last-child::after { inset-block-end: -1px; }
    .header-group {
      position: var(--_table-header-position); inset-block-start: 0; z-index: 2;
      inline-size: var(--_table-header-size); block-size: var(--_table-header-size);
      overflow: var(--_table-header-overflow); clip-path: var(--_table-header-clip);
    }
    .header { min-block-size: var(--ha-data-table-header-height, 57px); background: var(--_table-surface); }
    .cell { min-inline-size: 0; padding: 8px var(--ha-space-4, 16px); overflow-wrap: anywhere; }
    .cell[data-numeric] { text-align: end; font-variant-numeric: tabular-nums; }
    .frame[data-flex-columns] :is(.header, .data-row) { display: flex; }
    .frame[data-flex-columns] [data-column] {
      box-sizing: border-box; flex: var(--_column-flex); min-inline-size: var(--_column-min);
    }
    .frame[data-flex-columns] :is([data-column], .row-command, .sort) {
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    }
    .frame[data-flex-columns] .header { padding-block-end: 1px; }
    .frame[data-flex-columns] .header [data-column] {
      position: relative; padding-block: 0;
      font: var(--ha-font-weight-medium, 500) var(--ha-font-size-s, 12px)/var(--ha-line-height-normal, 1.6)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      letter-spacing: .0071428571em;
    }
    .frame[data-flex-columns] .sort {
      display: block; box-sizing: border-box;
      inline-size: calc(100% + 16px); min-block-size: 0; margin-inline: -8px; padding: 4px 8px;
      font: inherit; text-align: inherit;
    }
    .frame[data-flex-columns] .sort span { position: relative; }
    .frame[data-flex-columns] .sort svg {
      position: absolute; inset-block-start: 1px; inset-inline-start: -24px;
      inline-size: 24px; block-size: 24px;
    }
    .frame[data-flex-columns] .header [data-numeric] .sort svg { inset-inline: auto -24px; }
    .frame[data-flex-columns] .header [data-column]:is([aria-sort], :focus-within) .sort span { inset-inline-start: 24px; }
    .frame[data-flex-columns] .header [data-column]:is([aria-sort], :focus-within) .sort svg { inset-inline-start: 12px; }
    .frame[data-flex-columns] .header [data-numeric]:is([aria-sort], :focus-within) .sort span { inset-inline-start: -24px; }
    .frame[data-flex-columns] .header [data-numeric]:is([aria-sort], :focus-within) .sort svg { inset-inline: auto 12px; }
    @media (hover: hover) {
      .frame[data-flex-columns] .header [data-column]:hover .sort span { inset-inline-start: 24px; }
      .frame[data-flex-columns] .header [data-column]:hover .sort svg { inset-inline-start: 12px; }
      .frame[data-flex-columns] .header [data-numeric]:hover .sort span { inset-inline-start: -24px; }
      .frame[data-flex-columns] .header [data-numeric]:hover .sort svg { inset-inline: auto 12px; }
    }
    .frame[data-flex-columns] .selection { flex: 0 0 60px; }
    .frame[data-flex-columns] .icon-cell { flex: 0 0 64px; }
    .frame[data-flex-columns] .action-cell { flex: 0 0 48px; }
    .selection { display: grid; place-items: center; padding: 0; }
    .selection vyp-ha-checkbox::part(label), .sr-only {
      position: absolute; inline-size: 1px; block-size: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .icon-cell, .action-cell { display: grid; place-items: center; padding: 0; color: var(--_table-secondary); }
    svg { display: block; inline-size: 24px; block-size: 24px; fill: currentColor; }
    .row-icon { line-height: var(--ha-line-height-condensed, 1.2); }
    .row-icon ::slotted(img) { inline-size: 24px; block-size: 24px; object-fit: contain; }
    .frame[data-flex-columns] .row-icon svg { display: inline; }
    .frame[data-flex-columns] .icon-cell:first-child .row-icon { margin-inline-start: 8px; }
    button { appearance: none; border: 0; outline: 0; padding: 0; background: transparent; color: inherit; font: inherit; letter-spacing: inherit; text-align: start; cursor: pointer; }
    button:disabled { opacity: .5; cursor: not-allowed; }
    button:focus-visible, .scroller:focus-visible { outline: 2px solid var(--ha-color-focus, var(--primary-color, #00639c)); outline-offset: -2px; }
    .sort { display: var(--_table-sort-display); gap: 4px; align-items: center; min-block-size: 40px; font-weight: var(--ha-font-weight-medium, 500); }
    .sort svg { inline-size: 18px; block-size: 18px; flex: none; }
    .summary { display: none; color: var(--_table-secondary); margin-block-start: 4px; }
    .row-command { display: block; inline-size: 100%; min-block-size: 32px; }
    /* Clip the label at its natural width while keeping the full button target. */
    .row-command-label { display: inline-block; max-inline-size: 100%; vertical-align: top; overflow: hidden; text-overflow: ellipsis; }
    .row:has(.row-command:focus-visible) { outline: 2px solid var(--ha-color-focus, var(--primary-color, #00639c)); outline-offset: -2px; }
    .frame:not([data-integrated]) .data-row:hover {
      background: var(--ha-color-fill-neutral-quiet-hover, rgba(var(--rgb-primary-text-color, 20, 20, 20), .04));
    }
    .frame:not([data-integrated]) .data-row[data-selected] {
      background: var(--ha-color-fill-primary-quiet-resting, rgba(var(--rgb-primary-color, 3, 169, 244), .08));
    }
    .frame[data-integrated] .data-row[data-actionable] { cursor: pointer; }
    .frame[data-integrated] .data-row[data-actionable]:not([data-selected]):hover {
      background: color-mix(in srgb, var(--vyp-ha-text, var(--primary-text-color, #141414)) 4%, transparent);
    }
    .frame[data-integrated] .data-row[data-selected] {
      background: color-mix(in srgb, var(--primary-color, #03a9f4) 4%, transparent);
    }
    .group { display: grid; grid-template-columns: 1fr; }
    .group > .cell { grid-column: 1 / -1; padding-block: 4px; }
    .group-control { display: flex; align-items: center; inline-size: 100%; min-block-size: 44px; gap: 8px; font-weight: var(--ha-font-weight-medium, 500); }
    .group-control svg { flex: none; }
    .count { color: var(--_table-secondary); }
    .empty { color: var(--_table-secondary); padding: 24px 16px; }
    .empty-row {
      display: flex; align-items: center; justify-content: center; box-sizing: border-box;
      min-block-size: var(--data-table-row-height, 60px); padding-inline: var(--ha-space-4, 16px);
      text-align: center; overflow-wrap: anywhere;
    }
    .pagination { justify-content: flex-end; padding: 6px 12px; color: var(--_table-secondary); }
    .icon-control { display: grid; place-items: center; inline-size: 44px; block-size: 44px; border-radius: 50%; }
    .icon-control:hover:not(:disabled) { background: var(--ha-color-fill-neutral-quiet-hover, rgba(var(--rgb-primary-text-color, 20, 20, 20), .04)); }
    .icon-control[aria-pressed=true] { color: var(--primary-color, #00639c); }
    :host(:dir(rtl)) .directional svg { transform: scaleX(-1); }
    @container ((width <= 600px) and (not style(--ha-integrated-table-layout: wide))) {
      .row { grid-template-columns: var(--_table-narrow); min-inline-size: var(--_table-narrow-min); min-block-size: var(--ha-data-table-narrow-row-height, 72px); }
      .frame[data-flex-columns] :is(.header, .data-row) { display: grid; }
      .frame[data-flex-columns] [data-column] { min-inline-size: 0; }
      .header { min-block-size: var(--ha-data-table-header-height, 57px); }
      .group { grid-template-columns: 1fr; }
      .cell { padding: 4px var(--ha-space-2, 8px); }
      .cell[data-fold] { display: none; }
      .summary { display: block; }
      .row-command { min-block-size: 24px; }
      .selection, .icon-cell, .action-cell { padding: 0; }
    }
    @container ((width <= 870px) and (not style(--ha-integrated-table-layout: wide))) {
      .table-tools { flex-wrap: nowrap; gap: var(--ha-space-4, 16px); }
      .table-tools vyp-ha-menu { flex: none; white-space: nowrap; }
      /* Keep the query on the scroll container when the header moves out of flow. */
      .frame[data-integrated]:not([data-selection]) .scroller {
        --_table-header-position: absolute; --_table-header-size: 1px; --_table-header-overflow: hidden;
        --_table-header-clip: inset(50%); --_table-sort-display: none;
      }
      .frame[data-integrated] :is(.header, .data-row) {
        grid-template-columns: var(--_table-narrow-integrated); min-inline-size: var(--_table-narrow-integrated-min);
      }
      .frame[data-integrated][data-flex-columns] :is(.header, .data-row) { display: grid; }
      .frame[data-integrated][data-flex-columns] [data-column] {
        min-inline-size: 0; padding-inline: var(--ha-space-2, 8px);
      }
      .frame[data-integrated] :is(.data-row, .empty-row) {
        min-block-size: var(--ha-data-table-narrow-row-height, 72px);
      }
      .empty-row { padding-inline: var(--ha-space-2, 8px); }
      .frame[data-integrated] .cell[data-fold] { display: none; }
      .frame[data-integrated] .data-row .cell[data-numeric] {
        padding-inline: var(--ha-space-2, 8px); overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
      }
      .frame[data-integrated] [role=rowheader] { padding-inline: var(--ha-space-4, 16px); }
      .frame[data-integrated] .row-command, .frame[data-integrated] .summary {
        min-block-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .frame[data-integrated] .summary { display: block; margin-block-start: 2px; }
    }
    /* Match the registry's one-line text clip inside the centered row. */
    .frame[data-integrated][data-flex-columns] .cell[data-text-cell] { padding-block: 0; }
    .frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric]:dir(rtl) { direction: ltr; text-align: left; }
    /* Plain text keeps its ellipsis without a scrollable cell. */
    .frame[data-flex-columns] .data-row .cell[data-text-cell]:dir(ltr) { overflow: clip; }
  `;

  #state?: DataTableState;
  #view?: ReturnType<typeof dataTableView>;
  #openMenu: string | null = null;
  #columnsOpen = false;
  #dragColumn: string | null = null;
  #touchDrag?: ColumnTouchDrag;
  #focused?: HTMLElement;
  #selectionAnchor: string | null = null;
  #selectionScope: string | null = null;

  get state(): DataTableState | undefined {return this.#state;}
  set state(raw: DataTableState) {
    const next = dataTableState(raw), previous = this.#state;
    const view = dataTableView(next);
    const selectionScope = next.selectable && next.selectionMode && !next.disabled
      ? JSON.stringify([view.page, next.groupBy, next.sort?.column, next.sort?.direction, next.search?.query,
        next.search?.groups.map(group => group.selected), view.selectable]) : null;
    const focus = this.shadowRoot?.activeElement;
    if (focus instanceof HTMLElement) this.#focused = focus;
    this.#clearColumnTouch();
    if (this.#selectionScope !== selectionScope) this.#selectionAnchor = null;
    this.#selectionScope = selectionScope;
    this.#state = next;
    this.#view = view;
    if (next.disabled || next.columnLayout === undefined) {
      this.#columnsOpen = false;
      this.#dragColumn = null;
    }
    if (next.disabled || (this.#openMenu?.startsWith('row:') && !this.#view.visibleRows.some(row => `row:${row.id}` === this.#openMenu && row.actions.length))) {
      this.#openMenu = null;
    }
    this.requestUpdate('state', previous);
  }
  focus(options?: FocusOptions): void {
    this.shadowRoot?.querySelector<HTMLElement>('.scroller')?.focus(options);
  }
  get scrollPosition(): Readonly<{top: number; left: number}> {
    const scroller = this.shadowRoot?.querySelector<HTMLElement>('.scroller');
    return {top: scroller?.scrollTop ?? 0, left: scroller?.scrollLeft ?? 0};
  }
  set scrollPosition({top, left}: Readonly<{top: number; left: number}>) {
    this.shadowRoot?.querySelector<HTMLElement>('.scroller')?.scrollTo({top, left, behavior: 'instant'});
  }
  disconnectedCallback(): void {
    this.#clearColumnTouch();
    super.disconnectedCallback();
    this.#openMenu = null;
    this.#columnsOpen = false;
    this.#dragColumn = null;
    this.#focused = undefined;
    this.#selectionAnchor = null;
    this.requestUpdate();
  }
  protected updated(): void {
    const focus = this.#focused;
    this.#focused = undefined;
    const outer = (this.getRootNode() as Document | ShadowRoot).activeElement;
    if (!focus || !this.isConnected || this.shadowRoot!.activeElement || (outer && outer !== this && outer !== this.ownerDocument.body)) return;
    if (focus.isConnected && focus.getClientRects().length > 0) focus.focus({preventScroll: true});
    else this.focus({preventScroll: true});
  }

  #request(intent: DataTableIntent): boolean {
    if (!this.isConnected || this.#state!.disabled) return false;
    return this.dispatchEvent(new CustomEvent('ha-data-table-request', {detail: dataTableIntent(intent), bubbles: true, composed: true, cancelable: true}));
  }
  #sort(column: string): boolean {
    const state = this.#state!;
    if (!state.columns.some(item => item.id === column && item.sortable)) return false;
    return this.#request({kind: 'sort', column, direction: state.sort?.column === column && state.sort.direction === 'ascending' ? 'descending' : 'ascending'});
  }
  #group(column: string | null): boolean {
    const state = this.#state!;
    if (column !== null && !state.columns.some(item => item.id === column && item.groupable)) return false;
    return this.#request({kind: 'group', column});
  }
  #toggleGroup(key: DataTableCell): void {
    const group = this.#view!.groups.find(item => item.key === key);
    if (group && this.#state!.groupBy !== null) this.#request({kind: 'group-toggle', group: key, expanded: group.collapsed});
  }
  #chooseGroup(id: string): boolean {
    if (id !== 'collapse-all' && id !== 'expand-all') return this.#group(id === 'none' ? null : id.slice(7));
    const {groupBy, rows} = this.#state!;
    if (groupBy === null) return false;
    const groups = [...new Set(rows.map(row => dataTableGroupKey(row, groupBy)))];
    return this.#request({kind: 'groups-toggle', groups, expanded: id === 'expand-all'});
  }
  #selectionMode(): void {
    const state = this.#state!;
    if (state.selectable) this.#request({kind: 'selection-mode', enabled: !state.selectionMode});
  }
  #openColumns(event: MouseEvent): void {
    if (this.#state!.disabled || this.#state!.columnLayout === undefined) return;
    (event.currentTarget as HTMLButtonElement).focus({preventScroll: true});
    this.#columnsOpen = true;
    this.requestUpdate();
  }
  #closeColumns(): void {
    this.#columnsOpen = false;
    this.#dragColumn = null;
    this.#clearColumnTouch();
    this.requestUpdate();
  }
  #changeLayout(previous: DataTableColumnLayout, layout: DataTableColumnLayout): boolean {
    return this.#columnsOpen && this.#state!.columnLayout === previous && this.#request({kind: 'column-layout', layout});
  }
  #movableColumns() {
    const layout = this.#state!.columnLayout;
    return layout === undefined ? [] : layout.order.slice(1).filter(id => !layout.hidden.includes(id));
  }
  #moveColumn(column: string, destination: string): void {
    const movable = this.#movableColumns();
    if (column === destination || !movable.includes(column) || !movable.includes(destination)) return;
    const layout = this.#state!.columnLayout!, order = [...layout.order];
    const from = order.indexOf(column), to = order.indexOf(destination);
    order.splice(from, 1);
    order.splice(to, 0, column);
    this.#changeLayout(layout, {...layout, order});
  }
  #moveKey(event: KeyboardEvent, column: string): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const movable = this.#movableColumns();
    const destination = movable[movable.indexOf(column) + (event.key === 'ArrowUp' ? -1 : 1)];
    if (destination !== undefined) this.#moveColumn(column, destination);
  }
  #startColumnDrag(event: DragEvent, column: string): void {
    if (this.#touchDrag) {event.preventDefault(); return;}
    if (!event.dataTransfer) return;
    this.#dragColumn = column;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', column);
  }
  #allowColumnDrag(event: DragEvent): void {
    if (this.#dragColumn !== null) event.preventDefault();
  }
  #dropColumn(event: DragEvent, destination: string): void {
    if (this.#dragColumn === null) return;
    event.preventDefault();
    const column = this.#dragColumn;
    this.#dragColumn = null;
    this.#moveColumn(column, destination);
  }
  #startColumnTouch(event: PointerEvent, column: string): void {
    if (event.pointerType !== 'touch' || !event.isPrimary || this.#touchDrag || !this.#columnsOpen) return;
    const handle = event.currentTarget as HTMLButtonElement;
    const row = handle.closest('li')!;
    const list = row.closest('ul')!;
    const scroller = list.closest('vyp-ha-dialog')!.shadowRoot!.querySelector<HTMLElement>('[part=body]')!;
    handle.setPointerCapture(event.pointerId);
    this.#touchDrag = {pointer: event.pointerId, column, handle, row, list, scroller, startY: event.clientY,
      x: event.clientX, y: event.clientY, moved: false, target: null, displaced: [], frame: 0};
  }
  #updateColumnTouch(event: PointerEvent): void {
    const drag = this.#touchDrag;
    if (drag?.pointer !== event.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!drag.moved && Math.abs(drag.y - drag.startY) >= 5) {
      drag.moved = true;
      drag.handle.setAttribute('data-dragging', '');
      drag.list.setAttribute('data-touch-preview', '');
    }
    if (drag.moved && drag.frame === 0) this.#tickColumnTouch();
  }
  #preventColumnTouchScroll(event: TouchEvent): void {
    const drag = this.#touchDrag;
    // Keep the drag from starting a native scroll gesture that consumes the next tap.
    if (drag?.moved && drag.handle === event.currentTarget && event.touches.length === 1 && event.cancelable) {
      event.preventDefault();
    }
  }
  #columnTouchTarget(drag: ColumnTouchDrag): HTMLElement | null {
    const viewport = drag.scroller.getBoundingClientRect();
    if (drag.x < viewport.left || drag.x >= viewport.right || drag.y < viewport.top || drag.y >= viewport.bottom) return null;
    const y = drag.y - drag.list.getBoundingClientRect().top;
    for (const row of drag.list.querySelectorAll<HTMLElement>('[data-column]:has(.column-handle)')) {
      // The drop position is based on layout even while the preview translates rows.
      if (row !== drag.row && y >= row.offsetTop && y < row.offsetTop + row.offsetHeight) return row;
    }
    return null;
  }
  #previewColumnTouch(drag: ColumnTouchDrag, target: HTMLElement | null): void {
    for (const row of drag.displaced) row.style.removeProperty('translate');
    drag.displaced = [];
    drag.target?.removeAttribute('data-touch-destination');
    drag.target = target;
    if (!target) return;
    target.setAttribute('data-touch-destination', '');
    const items = [...drag.list.querySelectorAll<HTMLElement>('.column-option')];
    const from = items.indexOf(drag.row), to = items.indexOf(target);
    const movingDown = from < to;
    const spacing = drag.row.offsetHeight;
    const dropTop = target.offsetTop + (movingDown ? target.offsetHeight - spacing : 0);
    drag.displaced = items.slice(Math.min(from, to), Math.max(from, to) + 1);
    for (const row of drag.displaced) {
      const shift = row === drag.row ? dropTop - drag.row.offsetTop : movingDown ? -spacing : spacing;
      row.style.translate = `0 ${shift}px`;
    }
  }
  #tickColumnTouch = (): void => {
    const drag = this.#touchDrag!;
    drag.frame = 0;
    const viewport = drag.scroller.getBoundingClientRect();
    const acceleration = drag.y < viewport.top + 24 ? -12 : drag.y > viewport.bottom - 24 ? 12 : 0;
    const previous = drag.scroller.scrollTop;
    if (acceleration && drag.x >= viewport.left && drag.x < viewport.right && drag.y >= viewport.top && drag.y < viewport.bottom) {
      drag.scroller.scrollTop += acceleration;
    }
    const target = this.#columnTouchTarget(drag);
    if (drag.target !== target) this.#previewColumnTouch(drag, target);
    if (drag.scroller.scrollTop !== previous) {
      drag.frame = this.ownerDocument.defaultView!.requestAnimationFrame(this.#tickColumnTouch);
    }
  };
  #finishColumnTouch(event: PointerEvent): void {
    const drag = this.#touchDrag;
    if (drag?.pointer !== event.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    const destination = event.type === 'pointerup' && drag.moved ? this.#columnTouchTarget(drag)?.dataset.column : undefined;
    this.#clearColumnTouch();
    if (destination !== undefined) this.#moveColumn(drag.column, destination);
  }
  #clearColumnTouch(): void {
    const drag = this.#touchDrag;
    if (!drag) return;
    this.#touchDrag = undefined;
    this.ownerDocument.defaultView!.cancelAnimationFrame(drag.frame);
    drag.list.removeAttribute('data-touch-preview');
    this.#previewColumnTouch(drag, null);
    drag.handle.removeAttribute('data-dragging');
    if (drag.handle.hasPointerCapture(drag.pointer)) drag.handle.releasePointerCapture(drag.pointer);
  }
  #searchRequest(event: SearchFilterEvent): void {
    event.stopPropagation();
    if (event.defaultPrevented) return;
    const {disabled, search} = this.#state!;
    if (disabled || search === undefined || search.disabled || !this.dispatchEvent(new CustomEvent('ha-search-filters-request', {
      detail: event.detail, bubbles: true, composed: true, cancelable: true,
    }))) event.preventDefault();
  }
  #select(context: string | null, checked: boolean): boolean {
    const state = this.#state!, view = this.#view!;
    if (!state.selectable || !state.selectionMode) return false;
    const rows = context === null ? view.selectable : view.selectable.filter(id => id === context);
    return rows.length > 0 && this.#requestSelection({kind: 'selection', rows, checked, scope: context === null ? 'page' : 'row'}, context);
  }
  #requestSelection(intent: Extract<DataTableIntent, {kind: 'selection'}>, anchor: string | null): boolean {
    const scope = this.#selectionScope;
    const allowed = this.#request(intent);
    if (allowed && this.isConnected && this.#selectionScope === scope) this.#selectionAnchor = anchor;
    return allowed;
  }
  #selectRange(event: MouseEvent, rowId: string): void {
    const anchor = this.#selectionAnchor;
    if (!event.shiftKey || event.defaultPrevented || anchor === null) return;
    const {selectable, selected} = this.#view!;
    const start = selectable.indexOf(anchor), end = selectable.indexOf(rowId);
    if (end < 0) return;
    event.preventDefault();
    const rows = selectable.slice(Math.min(start, end), Math.max(start, end) + 1).filter(id => !selected.has(id));
    if (rows.length === 0) this.#selectionAnchor = rowId;
    else this.#requestSelection({kind: 'selection', rows, checked: true, scope: 'range'}, rowId);
  }
  #activate(rowId: string): void {
    const row = this.#view!.visibleRows.find(item => item.id === rowId);
    if (!row) return;
    const state = this.#state!;
    if (state.selectable && state.selectionMode) this.#select(rowId, !this.#view!.selected.has(rowId));
    else if (row.openable) this.#request({kind: 'open-row', rowId});
  }
  #activateFromRow(event: MouseEvent, rowId: string): void {
    if (event.defaultPrevented) return;
    const row = event.currentTarget as HTMLElement;
    const path = event.composedPath();
    const control = path.slice(0, path.indexOf(row)).some(node => node instanceof Element && node.matches(
      'button, a[href], input, select, textarea, label, summary, [contenteditable]:not([contenteditable=false]), [tabindex], [role=button], [role=link]'
    ));
    if (control) return;
    row.querySelector<HTMLButtonElement>('.row-command')!.focus({preventScroll: true});
    this.#activate(rowId);
  }
  #action(rowId: string, actionId: string): boolean {
    const row = this.#view!.visibleRows.find(item => item.id === rowId);
    if (!row?.actions.some(action => action.id === actionId && !action.disabled)) return false;
    return this.#request({kind: 'row-action', rowId, actionId});
  }
  #page(delta: number): void {
    const {page, pageCount} = this.#view!;
    const next = page + delta;
    if (next >= 0 && next < pageCount) this.#request({kind: 'page', page: next});
  }

  #text(value: DataTableCell, number: Intl.NumberFormat): string {
    const {labels} = this.#state!;
    if (value === null || value === '') return '—';
    if (typeof value === 'number') return number.format(value);
    if (typeof value === 'boolean') return value ? labels.yes : labels.no;
    return value;
  }
  #checkbox(label: string, checked: boolean, mixed: boolean, disabled: boolean, rowId: string | null) {
    return html`<vyp-ha-checkbox .state=${checkboxState({label, indeterminate: mixed})} .checked=${checked} .disabled=${disabled}
      @click=${rowId === null ? nothing : (event: MouseEvent) => this.#selectRange(event, rowId)}
      @ha-check-request=${(event: CheckboxChangeEvent) => {
        event.stopPropagation();
        if (event.detail.reason === 'change' && !this.#select(rowId, event.detail.checked)) event.preventDefault();
      }}></vyp-ha-checkbox>`;
  }
  #menu(key: string, label: string, items: readonly Partial<MenuItem>[], request: (id: string) => boolean, trigger: 'icon' | 'button', integrated = false) {
    const placement = integrated ? 'bottom-start' : 'bottom-end';
    const keepOpen = integrated && key === 'sort';
    return html`<vyp-ha-menu .state=${menuState({label, items, open: this.#openMenu === key, disabled: this.#state!.disabled, placement, trigger})}
      @ha-menu-request=${(event: MenuRequestEvent) => {
        event.stopPropagation();
        if (event.detail.open) this.#openMenu = key;
        else if (this.#openMenu === key) this.#openMenu = null;
        this.requestUpdate();
      }}
      @ha-menu-select=${(event: MenuSelectEvent) => {
        event.stopPropagation();
        if (!request(event.detail.id) || keepOpen) event.preventDefault();
      }}>${integrated ? html`<svg slot="trigger-trailing" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d=${paths.menuDown}></path></svg>` : nothing}</vyp-ha-menu>`;
  }
  #selectionTool(state: DataTableState, inSearch = false) {
    const {labels, selectable, selectionMode, disabled} = state;
    return selectable ? html`<button class=${inSearch ? 'icon-control table-toolbar-icon' : 'icon-control'} slot=${inSearch ? 'before-search' : nothing} type="button" aria-label=${selectionMode ? labels.closeSelection : labels.openSelection}
      aria-pressed=${String(selectionMode)} ?disabled=${disabled} @click=${this.#selectionMode}>${icon(inSearch ? paths.listChecks : paths.check)}</button>` : nothing;
  }
  #columnToggle(state: DataTableState, copy: typeof columnSettingsCopy.en) {
    return state.columnLayout === undefined ? nothing : html`<button class="icon-control table-toolbar-icon column-settings-trigger"
      type="button" title=${copy.open} aria-label=${copy.open} aria-haspopup="dialog" aria-expanded=${String(this.#columnsOpen)}
      ?disabled=${state.disabled} @click=${this.#openColumns}>${icon(paths.tableCog)}</button>`;
  }
  #columnDialog(state: DataTableState, layout: DataTableColumnLayout, copy: typeof columnSettingsCopy.en) {
    const {order, hidden, showIcons} = layout;
    const options = [...order.filter(id => !hidden.includes(id)), ...order.filter(id => hidden.includes(id))];
    const visibleButton = (label: string, isVisible: boolean, update: () => void, disabled = false) => html`
      <button class="icon-control" type="button" title=${`${isVisible ? copy.hide : copy.show} ${label}`} aria-label=${`${isVisible ? copy.hide : copy.show} ${label}`}
        ?disabled=${disabled} @click=${update}>${icon(isVisible ? paths.eye : paths.eyeOff)}</button>`;
    return html`<vyp-ha-dialog class="column-settings" lang=${state.locale} .open=${this.#columnsOpen}
      .state=${dialogState({title: copy.title, cancelLabel: '', closeLabel: copy.close})}
      @ha-dialog-request=${(event: Event) => {event.stopPropagation(); this.#closeColumns();}}>
      <ul class="column-options">
        ${state.iconColumn || this.#view!.hasRowIcons || !showIcons ? html`<li class="column-option" ?data-hidden=${!showIcons}>
          <span>${state.labels.icon}</span>${visibleButton(state.labels.icon, showIcons, () => this.#changeLayout(layout, {...layout, showIcons: !showIcons}))}
        </li>` : nothing}
        ${repeat(options, id => id, id => {
          const label = state.columns.find(column => column.id === id)!.label;
          const isVisible = !hidden.includes(id), locked = id === state.primary, movable = isVisible && !locked;
          return html`<li class="column-option" data-column=${id} ?data-hidden=${!isVisible}
            @dragover=${movable ? this.#allowColumnDrag : nothing} @drop=${movable ? (event: DragEvent) => this.#dropColumn(event, id) : nothing}>
            ${movable ? html`<button class="icon-control column-handle" type="button" draggable="true" aria-label=${`${copy.move} ${label}`}
              aria-description=${copy.shortcut} aria-keyshortcuts="ArrowUp ArrowDown"
              @keydown=${(event: KeyboardEvent) => this.#moveKey(event, id)}
              @pointerdown=${(event: PointerEvent) => this.#startColumnTouch(event, id)}
              @pointermove=${this.#updateColumnTouch} @pointerup=${this.#finishColumnTouch}
              @pointercancel=${this.#finishColumnTouch} @lostpointercapture=${this.#finishColumnTouch}
              @touchmove=${this.#preventColumnTouchScroll}
              @dragstart=${(event: DragEvent) => this.#startColumnDrag(event, id)} @dragend=${() => {this.#dragColumn = null;}}>${icon(paths.drag)}</button>` : nothing}
            <span>${label}</span>${visibleButton(label, isVisible, () => this.#changeLayout(layout, {...layout, hidden: isVisible ? [...hidden, id] : hidden.filter(key => key !== id)}), locked)}
          </li>`;
        })}
      </ul>
      <div slot="footer">
        <vyp-ha-button .state=${buttonState({label: copy.restore, variant: 'plain'})} @ha-press-request=${() => {
          if (this.#changeLayout(layout, dataTableColumnLayout({}, state))) this.#closeColumns();
        }}></vyp-ha-button>
        <vyp-ha-button .state=${buttonState({label: copy.done, variant: 'primary'})} @ha-press-request=${this.#closeColumns}></vyp-ha-button>
      </div>
    </vyp-ha-dialog>`;
  }
  #columnTools(state: DataTableState) {
    const {labels, columns, groupBy, sort} = state;
    const sortable = columns.filter(column => column.sortable);
    const groupable = columns.filter(column => column.groupable);
    const sortColumn = sortable.find(column => column.id === sort?.column);
    const groupColumn = groupable.find(column => column.id === groupBy);
    const integrated = state.search !== undefined;
    const separator = integrated ? ' ' : ' · ';
    const options = (columnsToShow: readonly DataTableColumn[]) => columnsToShow.map(({id, label}) => ({id: 'column-' + id, label}));
    const grouping = options(groupable).map(item => ({...item, checked: item.id === `column-${groupBy}`}));
    const ungrouped = {id: 'none', label: labels.clearGrouping, checked: groupBy === null};
    const sorting = options(sortable).map(item => {
      const direction = sort && item.id === `column-${sort.column}` ? sort.direction : undefined;
      if (integrated) return {...item, checked: direction !== undefined, description: direction && labels[direction]};
      return direction === undefined ? item : {...item, label: `${item.label} · ${labels[direction]}`};
    });
    return html`
      ${groupable.length ? this.#menu('group', groupColumn ? `${labels.groupBy}${separator}${groupColumn.label}` : labels.groupBy,
        [
          ...(integrated ? [...grouping, ungrouped] : [ungrouped, ...grouping]),
          {id: 'collapse-all', label: labels.collapseAllGroups!, iconPath: paths.collapseAll, separatorBefore: true, disabled: groupBy === null},
          {id: 'expand-all', label: labels.expandAllGroups!, iconPath: paths.expandAll, disabled: groupBy === null},
        ], id => this.#chooseGroup(id), 'button', integrated) : nothing}
      ${sortable.length ? this.#menu('sort', sortColumn ? `${labels.sortBy}${separator}${sortColumn.label}` : labels.sortBy,
        sorting, id => this.#sort(id.slice(7)), 'button', integrated) : nothing}
    `;
  }
  #header(state: DataTableState, selection: boolean, sizing: ReadonlyMap<string, string>) {
    const {primary, sort, labels, disabled} = state, view = this.#view!;
    const columns = view.visibleColumns;
    return html`<div class="row header" role="row" part="header">
      ${selection ? html`<div class="cell selection" role="columnheader" aria-label=${labels.selectPage}>
        ${this.#checkbox(labels.selectPage, view.allSelected, view.someSelected, disabled || view.selectable.length === 0, null)}</div>` : nothing}
      ${view.hasIcons ? html`<div class="cell icon-cell" role="columnheader"><span class="sr-only">${labels.icon}</span></div>` : nothing}
      ${repeat(columns, column => column.id, column => {
        const direction = sort?.column === column.id ? sort.direction : null;
        const proportional = sizing.has(column.id);
        const sortableCaption = proportional
          ? html`${icon(direction === 'descending' ? paths.registryDown : paths.registryUp)}<span>${column.label}</span>`
          : html`${column.label}${direction ? icon(direction === 'ascending' ? paths.up : paths.down) : nothing}`;
        return html`<div class="cell" data-column style=${sizing.get(column.id) ?? nothing} role="columnheader" aria-label=${column.label} aria-sort=${direction ?? nothing} ?data-fold=${column.id !== primary && !column.showNarrow} ?data-numeric=${column.numeric}>
          ${column.sortable ? html`<button class="sort" type="button" ?disabled=${disabled} @click=${() => this.#sort(column.id)}>
            ${sortableCaption}</button>` : column.label}
        </div>`;
      })}
      ${view.hasActions ? html`<div class="cell action-cell" role="columnheader"><span class="sr-only">${labels.actions}</span></div>` : nothing}
    </div>`;
  }
  #row(row: DataTableRow, selection: boolean, numbers: Intl.NumberFormat, sizing: ReadonlyMap<string, string>) {
    const {primary, labels, disabled, search} = this.#state!, view = this.#view!;
    const columns = view.visibleColumns;
    const accepted = view.selected.has(row.id);
    const hasCommand = selection ? row.selectable : row.openable;
    const actionable = search !== undefined && hasCommand && !disabled;
    const primaryCell = row.cells[primary] ?? null;
    const primaryValue = this.#text(primaryCell, numbers);
    const name = Array.from(primaryValue).slice(0, 144).join('');
    const selectionLabel = typeof primaryCell === 'string' && primaryCell !== ''
      ? `${labels.selectRow} ${name}` : labels.selectRowGeneric!;
    return html`<div role="row" class="row data-row" part="row" ?data-selected=${accepted} ?data-actionable=${actionable}
      @click=${actionable ? (event: MouseEvent) => this.#activateFromRow(event, row.id) : nothing}>
      ${selection ? html`<div class="cell selection" role="cell">${this.#checkbox(selectionLabel, accepted, false, disabled || !row.selectable, row.id)}</div>` : nothing}
      ${view.hasIcons ? html`<div class="cell icon-cell" role="cell">
        <span class="row-icon" aria-hidden="true" inert><slot name=${`icon-${row.id}`}>${row.iconPath ? icon(row.iconPath) : nothing}</slot></span>
      </div>` : nothing}
      ${repeat(columns, column => column.id, column => {
        const width = sizing.get(column.id) ?? nothing;
        if (column.id !== primary) {
          const value = row.cells[column.id] ?? null;
          const text = column.empty === 'blank' && (value === null || value === '') ? '' : this.#text(value, numbers);
          const contents = column.projected ? html`<slot name=${`cell-${column.id}:${row.id}`}>${text}</slot>` : text;
          return html`<div class="cell" data-column style=${width} role="cell"
            ?data-fold=${!column.showNarrow} ?data-numeric=${column.numeric} ?data-text-cell=${!column.projected}>${contents}</div>`;
        }
        const summary = columns.filter(item => item.id !== primary && !item.showNarrow && row.cells[item.id] != null && row.cells[item.id] !== '');
        const label = search !== undefined && sizing.size > 0 ? html`<span class="row-command-label">${primaryValue}</span>` : primaryValue;
        return html`<div class="cell" data-column style=${width} role="rowheader">
          ${hasCommand ? html`<button class="row-command" type="button" ?disabled=${disabled}
            @click=${() => this.#activate(row.id)}>${label}</button>` : primaryValue}
          ${summary.length ? html`<div class="summary">${summary.map((item, index) => html`${index ? html`<span aria-hidden="true"> · </span>` : nothing}<span><span class="sr-only">${item.label} </span>${this.#text(row.cells[item.id], numbers)}</span>`)}</div>` : nothing}
          <slot name=${`row-extra-${row.id}`}></slot>
        </div>`;
      })}
      ${view.hasActions ? html`<div class="cell action-cell" role="cell">
        ${row.actions.length ? this.#menu(`row:${row.id}`, `${labels.actions} · ${primaryValue === '—' ? row.id : name}`, row.actions, id => this.#action(row.id, id), 'icon') : nothing}</div>` : nothing}
    </div>`;
  }
  #groupHeader(group: DataTableGroup, numbers: Intl.NumberFormat) {
    const {labels, disabled} = this.#state!;
    const label = group.label === null || group.label === '' ? labels.noGroup : this.#text(group.label, numbers);
    const count = numbers.format(group.count);
    return html`<div class="row group" part="group" role="row"><div class="cell" role="rowheader">
      <button class="group-control" type="button" aria-expanded=${String(!group.collapsed)}
        aria-label=${`${group.collapsed ? labels.expandGroup : labels.collapseGroup} ${label} ${count}`} ?disabled=${disabled} @click=${() => this.#toggleGroup(group.key)}>
        ${icon(group.collapsed ? paths.expand : paths.collapse)}<span>${label}</span> <span class="count">${count}</span>
      </button></div></div>`;
  }

  protected render() {
    const state = this.#state, view = this.#view;
    if (state === undefined || view === undefined) return nothing;
    const {labels, locale, primary, groupBy, disabled, search, columnLayout} = state;
    const emptyMessage = search?.results.phase === 'empty' ? search.results.message : labels.empty;
    const columns = view.visibleColumns;
    const copy = columnSettingsCopy[locale.split('-')[0] === 'es' ? 'es' : 'en'];
    const selection = state.selectable && state.selectionMode;
    const numbers = new Intl.NumberFormat(locale);
    const narrow = columns.filter(column => column.id === primary || column.showNarrow);
    const tracks = (cells: readonly string[], iconWidth: number, selectionWidth: number) => [
      selection ? `${selectionWidth}px` : '', view.hasIcons ? `${iconWidth}px` : '', ...cells, view.hasActions ? '48px' : '',
    ].filter(Boolean).join(' ');
    const minimumFlexibleWidth = 128;
    const flexible = columns.some(column => column.minWidth !== undefined || column.grow !== undefined);
    const minimum = (column: DataTableColumn) => column.width ?? column.minWidth ?? minimumFlexibleWidth;
    const sizing = new Map<string, string>();
    if (flexible) for (const column of columns) {
      const flex = column.width === undefined ? `${column.grow ?? 1} 1 0%` : `0 0 ${column.width}px`;
      sizing.set(column.id, `--_column-flex:${flex}; --_column-min:${minimum(column)}px`);
    }
    const wideCells = columns.map(column => column.width === undefined ? `minmax(${minimum(column)}px, 1fr)` : `${column.width}px`);
    const wideMinimum = columns.reduce((total, column) => total + minimum(column), 0);
    const compactMinimum = (column: DataTableColumn, secondary: number) => column.narrowWidth ?? (column.id === primary ? 96 : secondary);
    const compactTracks = (secondary: number) => narrow.map(column => column.narrowWidth === undefined
      ? `minmax(${compactMinimum(column, secondary)}px, ${column.id === primary ? 3 : 1}fr)` : `${column.narrowWidth}px`);
    const compactWidth = (secondary: number) => narrow.reduce((total, column) => total + compactMinimum(column, secondary), 0);
    const compactIcon = flexible ? 64 : 56;
    const styles = styleMap({'--_table-wide': tracks(wideCells, 64, 60), '--_table-narrow': tracks(compactTracks(56), 40, 48),
      '--_table-min': `${wideMinimum + (selection ? 60 : 0) + (view.hasIcons ? 64 : 0) + (view.hasActions ? 48 : 0)}px`,
      '--_table-narrow-min': `${compactWidth(56) + (selection ? 48 : 0) + (view.hasIcons ? 40 : 0) + (view.hasActions ? 48 : 0)}px`,
      '--_table-narrow-integrated': tracks(compactTracks(64), compactIcon, 48),
      '--_table-narrow-integrated-min': `${compactWidth(64) + (selection ? 48 : 0) + (view.hasIcons ? compactIcon : 0) + (view.hasActions ? 48 : 0)}px`});
    const surface = html`<div class="frame" part="frame" lang=${locale} ?data-integrated=${search !== undefined}
      ?data-selection=${selection} ?data-flex-columns=${flexible}>
      ${search === undefined ? html`<div class="toolbar" part="tools">${this.#selectionTool(state)}${this.#columnTools(state)}${this.#columnToggle(state, copy)}</div>` : nothing}
      <div class="scroller" part="scroll" tabindex="0" role="region" aria-label=${state.label} style=${styles}>
        <div role="table" aria-label=${state.label}>
          <div role="rowgroup" class="header-group">${this.#header(state, selection, sizing)}</div>
          ${repeat(view.groups, group => group.key, group => html`<div role="rowgroup">
            ${groupBy === null ? nothing : this.#groupHeader(group, numbers)}
            ${repeat(group.rows, row => row.id, row => this.#row(row, selection, numbers, sizing))}
          </div>`)}
          ${search && view.resultCount === 0 ? html`<div role="rowgroup"><div class="empty-row" role="row">
            <div part="empty" role="cell">${emptyMessage}</div>
          </div></div>` : nothing}
        </div>
        ${search === undefined && view.resultCount === 0 ? html`<div class="empty" part="empty" role="status">${labels.empty}</div>` : nothing}
      </div>
      ${view.resultCount > 0 && (state.pagination === undefined || view.pageCount > 1) ? html`<div class="pagination" part="pagination">
        <span role="status">${labels.page} ${numbers.format(view.page + 1)} ${labels.pageOf} ${numbers.format(view.pageCount)}</span>
        <button type="button" class="icon-control directional" aria-label=${labels.previousPage} ?disabled=${disabled || view.page === 0} @click=${() => this.#page(-1)}>${icon(paths.previous)}</button>
        <button type="button" class="icon-control directional" aria-label=${labels.nextPage} ?disabled=${disabled || view.page + 1 >= view.pageCount} @click=${() => this.#page(1)}>${icon(paths.next)}</button>
      </div>` : nothing}
    </div>`;
    const table = search === undefined ? surface : html`<vyp-ha-search-filters data-vyp-ha-table-toolbar
      .state=${{...search, disabled: disabled || search.disabled}} @ha-search-filters-request=${this.#searchRequest}>
      ${this.#selectionTool(state, true)}
      <slot name="search-action" slot="search-action"><span class="search-edge" aria-hidden="true"></span></slot>
      <div class="table-tools" slot="table-tools" part="tools">${this.#columnTools(state)}${this.#columnToggle(state, copy)}</div>
      ${surface}
    </vyp-ha-search-filters>`;
    return html`${table}${columnLayout === undefined ? nothing : this.#columnDialog(state, columnLayout, copy)}`;
  }
}

markComponent(HaDataTable, 'vyp-ha-data-table');
export function registerDataTable(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaDataTable {
  return registerComponent(registry, 'vyp-ha-data-table', HaDataTable, 'registerDataTable requires a browser CustomElementRegistry',
    () => {registerCheckbox(registry); registerDialog(registry); registerMenu(registry); registerSearchFilters(registry);});
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-data-table': HaDataTable;}
  interface HTMLElementEventMap {'ha-data-table-request': DataTableEvent;}
}
