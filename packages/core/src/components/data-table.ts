import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {checkboxState} from '../checkbox-contracts.js';
import {dataTableIntent, dataTableState, type DataTableCell, type DataTableColumn, type DataTableIntent,
  type DataTableRow, type DataTableState} from '../data-table-contracts.js';
import {dataTableView, type DataTableGroup} from '../data-table-view.js';
import {menuState, type MenuItem} from '../menu-contracts.js';
import {registerCheckbox, type CheckboxChangeEvent} from './checkbox.js';
import {registerMenu, type MenuRequestEvent, type MenuSelectEvent} from './menu.js';
import {registerSearchFilters, type SearchFilterEvent} from './search-filters.js';
import {markComponent, registerComponent} from './registration.js';

export type DataTableEvent = CustomEvent<DataTableIntent>;

const paths = {
  up: 'M12 4 5 11H10V20H14V11H19Z',
  down: 'M12 20 19 13H14V4H10V13H5Z',
  previous: 'M15.41 7.41 14 6 8 12 14 18 15.41 16.59 10.83 12Z',
  next: 'M8.59 7.41 10 6 16 12 10 18 8.59 16.59 13.17 12Z',
  expand: 'M7.41 8.59 12 13.17 16.59 8.59 18 10 12 16 6 10Z',
  collapse: 'M7.41 15.41 12 10.83 16.59 15.41 18 14 12 8 6 14Z',
  check: 'M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M10 17 5 12 6.41 10.59 10 14.17 17.59 6.58 19 8Z',
  listChecks: 'M3,5H9V11H3V5M5,7V9H7V7H5M11,7H21V9H11V7M11,15H21V17H11V15M5,20L1.5,16.5L2.91,15.09L5,17.17L9.59,12.59L11,14L5,20Z',
  menuDown: 'M7,10L12,15L17,10H7Z',
};

function icon(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

/** Grouped table with controlled commands, responsive cells and native focusable controls. */
export class HaDataTable extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = css`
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
    .table-tools:not(:has(vyp-ha-menu)) { display: none; }
    .table-tools vyp-ha-menu {
      --vyp-ha-button-height: 32px; --vyp-ha-button-radius: var(--ha-border-radius-lg, 10px);
      --vyp-ha-button-padding: 15px; --vyp-ha-button-trailing-padding: 7px;
      --vyp-ha-button-trailing-gap: var(--ha-space-2, 8px); --vyp-ha-button-icon-size: 18px;
    }
    .table-tools vyp-ha-menu::part(trigger) {
      --vyp-ha-text: var(--primary-text-color, #141414); --vyp-ha-surface: var(--card-background-color, #fff);
      --vyp-ha-border: var(--outline-color, #d5d5d5);
      font-size: var(--ha-chip-label-size, 12.25px); font-weight: var(--ha-font-weight-normal, 400);
    }
    .table-tools svg { inline-size: 18px; block-size: 18px; }
    .icon-control.table-selection {
      position: relative; box-sizing: border-box; border: 1px solid var(--outline-color, #d5d5d5);
      border-radius: var(--ha-border-radius-lg, 10px); background: var(--card-background-color, #fff);
    }
    .table-selection svg { inline-size: 18px; block-size: 18px; }
    @media (pointer: fine) {
      .icon-control.table-selection { inline-size: 34px; block-size: 32px; }
      .table-selection::after { content: ''; position: absolute; inset: -7px -6px; }
    }
    @container (min-width: 601px) { .table-tools { gap: var(--ha-space-4, 16px); } }
    .frame { background: var(--_table-surface); border: 1px solid var(--_table-border); border-radius: var(--ha-border-radius-sm, 4px); }
    .frame[data-integrated] { border-radius: 0; border-inline: 0; border-block-start: 0; container-type: inline-size; }
    .frame[data-integrated] .data-row { font-size: var(--ha-data-table-compact-font-size, .875em); }
    .scroller { max-block-size: var(--ha-data-table-max-height, 640px); overflow: auto; overscroll-behavior: contain; }
    .row {
      position: relative; box-sizing: border-box; display: grid; grid-template-columns: var(--_table-wide); min-inline-size: var(--_table-min);
      align-items: center; min-block-size: var(--data-table-row-height, 60px);
    }
    .row::after { content: ''; position: absolute; inset: auto 0 0; border-block-end: 1px solid var(--_table-border); pointer-events: none; }
    .header-group { position: sticky; inset-block-start: 0; z-index: 2; }
    .header { min-block-size: var(--ha-data-table-header-height, 57px); background: var(--_table-surface); }
    .cell { min-inline-size: 0; padding: 8px var(--ha-space-4, 16px); overflow-wrap: anywhere; }
    .cell[data-numeric] { text-align: end; font-variant-numeric: tabular-nums; }
    .selection { display: grid; place-items: center; padding: 0; }
    .selection vyp-ha-checkbox::part(label), .sr-only {
      position: absolute; inline-size: 1px; block-size: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .icon-cell, .action-cell { display: grid; place-items: center; padding: 0; color: var(--_table-secondary); }
    svg { display: block; inline-size: 24px; block-size: 24px; fill: currentColor; }
    button { appearance: none; border: 0; outline: 0; padding: 0; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:disabled { opacity: .5; cursor: not-allowed; }
    button:focus-visible, .scroller:focus-visible { outline: 2px solid var(--ha-color-focus, var(--primary-color, #00639c)); outline-offset: -2px; }
    .sort { display: inline-flex; gap: 4px; align-items: center; min-block-size: 40px; font-weight: var(--ha-font-weight-medium, 500); }
    .sort svg { inline-size: 18px; block-size: 18px; flex: none; }
    .summary { display: none; color: var(--_table-secondary); margin-block-start: 4px; }
    .row-command { display: block; inline-size: 100%; min-block-size: 32px; }
    .row:has(.row-command:focus-visible) { outline: 2px solid var(--ha-color-focus, var(--primary-color, #00639c)); outline-offset: -2px; }
    .data-row:hover { background: var(--ha-color-fill-neutral-quiet-hover, rgba(var(--rgb-primary-text-color, 20, 20, 20), .04)); }
    .data-row[data-selected] { background: var(--ha-color-fill-primary-quiet-resting, rgba(var(--rgb-primary-color, 3, 169, 244), .08)); }
    .group { display: grid; grid-template-columns: 1fr; }
    .group > .cell { grid-column: 1 / -1; padding-block: 4px; }
    .group-control { display: flex; align-items: center; inline-size: 100%; min-block-size: 44px; gap: 8px; font-weight: var(--ha-font-weight-medium, 500); }
    .group-control svg { flex: none; }
    .count { color: var(--_table-secondary); }
    .empty { color: var(--_table-secondary); padding: 24px 16px; }
    .pagination { justify-content: flex-end; padding: 6px 12px; color: var(--_table-secondary); }
    .icon-control { display: grid; place-items: center; inline-size: 44px; block-size: 44px; border-radius: 50%; }
    .icon-control:hover:not(:disabled) { background: var(--ha-color-fill-neutral-quiet-hover, rgba(var(--rgb-primary-text-color, 20, 20, 20), .04)); }
    .icon-control[aria-pressed=true] { color: var(--primary-color, #00639c); }
    :host(:dir(rtl)) .directional svg { transform: scaleX(-1); }
    @container (max-width: 600px) {
      .row { grid-template-columns: var(--_table-narrow); min-inline-size: var(--_table-narrow-min); min-block-size: var(--ha-data-table-narrow-row-height, 72px); }
      .header { min-block-size: var(--ha-data-table-header-height, 57px); }
      .group { grid-template-columns: 1fr; }
      .cell { padding: 4px var(--ha-space-2, 8px); }
      .cell[data-fold] { display: none; }
      .summary { display: block; }
      .row-command { min-block-size: 24px; }
      .selection, .icon-cell, .action-cell { padding: 0; }
    }
  `;

  #state?: DataTableState;
  #view?: ReturnType<typeof dataTableView>;
  #openMenu: string | null = null;
  #focused?: HTMLElement;

  get state(): DataTableState | undefined {return this.#state;}
  set state(raw: DataTableState) {
    const next = dataTableState(raw), previous = this.#state;
    const focus = this.shadowRoot?.activeElement;
    if (focus instanceof HTMLElement) this.#focused = focus;
    this.#state = next;
    this.#view = dataTableView(next);
    if (next.disabled || (this.#openMenu?.startsWith('row:') && !this.#view.visibleRows.some(row => `row:${row.id}` === this.#openMenu && row.actions.length))) {
      this.#openMenu = null;
    }
    this.requestUpdate('state', previous);
  }
  focus(options?: FocusOptions): void {
    this.shadowRoot?.querySelector<HTMLElement>('.scroller')?.focus(options);
  }
  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#openMenu = null;
    this.#focused = undefined;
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
  #selectionMode(): void {
    const state = this.#state!;
    if (state.selectable) this.#request({kind: 'selection-mode', enabled: !state.selectionMode});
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
    return rows.length > 0 && this.#request({kind: 'selection', rows, checked, scope: context === null ? 'page' : 'row'});
  }
  #activate(rowId: string): void {
    const row = this.#view!.visibleRows.find(item => item.id === rowId);
    if (!row) return;
    const state = this.#state!;
    if (state.selectable && state.selectionMode) this.#select(rowId, !this.#view!.selected.has(rowId));
    else if (row.openable) this.#request({kind: 'open-row', rowId});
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
      @ha-check-request=${(event: CheckboxChangeEvent) => {
        event.stopPropagation();
        if (event.detail.reason === 'change' && !this.#select(rowId, event.detail.checked)) event.preventDefault();
      }}></vyp-ha-checkbox>`;
  }
  #menu(key: string, label: string, items: readonly Partial<MenuItem>[], request: (id: string) => boolean, trigger: 'icon' | 'button', indicator = false) {
    return html`<vyp-ha-menu .state=${menuState({label, items, open: this.#openMenu === key, disabled: this.#state!.disabled, placement: 'bottom-end', trigger})}
      @ha-menu-request=${(event: MenuRequestEvent) => {
        event.stopPropagation();
        if (event.detail.open) this.#openMenu = key;
        else if (this.#openMenu === key) this.#openMenu = null;
        this.requestUpdate();
      }}
      @ha-menu-select=${(event: MenuSelectEvent) => {
        event.stopPropagation();
        if (!request(event.detail.id)) event.preventDefault();
      }}>${indicator ? html`<svg slot="trigger-trailing" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d=${paths.menuDown}></path></svg>` : nothing}</vyp-ha-menu>`;
  }
  #selectionTool(state: DataTableState, inSearch = false) {
    const {labels, selectable, selectionMode, disabled} = state;
    return selectable ? html`<button class=${inSearch ? 'icon-control table-selection' : 'icon-control'} slot=${inSearch ? 'before-search' : nothing} type="button" aria-label=${selectionMode ? labels.closeSelection : labels.openSelection}
      aria-pressed=${String(selectionMode)} ?disabled=${disabled} @click=${this.#selectionMode}>${icon(inSearch ? paths.listChecks : paths.check)}</button>` : nothing;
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
    return html`
      ${groupable.length ? this.#menu('group', groupColumn ? `${labels.groupBy}${separator}${groupColumn.label}` : labels.groupBy,
        [{id: 'none', label: labels.clearGrouping}, ...options(groupable)], id => this.#group(id === 'none' ? null : id.slice(7)), 'button', integrated) : nothing}
      ${sortable.length ? this.#menu('sort', sortColumn ? `${labels.sortBy}${separator}${sortColumn.label}` : labels.sortBy,
        options(sortable).map(item => sort && item.id === `column-${sort.column}` ? {...item, label: `${item.label} · ${labels[sort.direction]}`} : item),
        id => this.#sort(id.slice(7)), 'button', integrated) : nothing}
    `;
  }
  #header(state: DataTableState, selection: boolean) {
    const {columns, primary, sort, labels, disabled} = state, view = this.#view!;
    return html`<div class="row header" role="row" part="header">
      ${selection ? html`<div class="cell selection" role="columnheader" aria-label=${labels.selectPage}>
        ${this.#checkbox(labels.selectPage, view.allSelected, view.someSelected, disabled || view.selectable.length === 0, null)}</div>` : nothing}
      ${view.hasIcons ? html`<div class="cell icon-cell" role="columnheader"><span class="sr-only">${labels.icon}</span></div>` : nothing}
      ${repeat(columns, column => column.id, column => {
        const direction = sort?.column === column.id ? sort.direction : null;
        return html`<div class="cell" role="columnheader" aria-sort=${direction ?? nothing} ?data-fold=${column.id !== primary && !column.showNarrow} ?data-numeric=${column.numeric}>
          ${column.sortable ? html`<button class="sort" type="button" ?disabled=${disabled} @click=${() => this.#sort(column.id)}>
            ${column.label}${direction ? icon(direction === 'ascending' ? paths.up : paths.down) : nothing}</button>` : column.label}
        </div>`;
      })}
      ${view.hasActions ? html`<div class="cell action-cell" role="columnheader"><span class="sr-only">${labels.actions}</span></div>` : nothing}
    </div>`;
  }
  #row(row: DataTableRow, selection: boolean, numbers: Intl.NumberFormat) {
    const {columns, primary, labels, disabled} = this.#state!, view = this.#view!;
    const accepted = view.selected.has(row.id);
    const primaryValue = this.#text(row.cells[primary] ?? null, numbers);
    const name = Array.from(primaryValue === '—' ? row.id : primaryValue).slice(0, 144).join('');
    return html`<div role="row" class="row data-row" part="row" ?data-selected=${accepted}>
      ${selection ? html`<div class="cell selection" role="cell">${this.#checkbox(`${labels.selectRow} ${name}`, accepted, false, disabled || !row.selectable, row.id)}</div>` : nothing}
      ${view.hasIcons ? html`<div class="cell icon-cell" role="cell">${row.iconPath ? icon(row.iconPath) : nothing}</div>` : nothing}
      ${repeat(columns, column => column.id, column => {
        if (column.id !== primary) return html`<div class="cell" role="cell" ?data-fold=${!column.showNarrow} ?data-numeric=${column.numeric}>${this.#text(row.cells[column.id] ?? null, numbers)}</div>`;
        const summary = columns.filter(item => item.id !== primary && !item.showNarrow && row.cells[item.id] != null && row.cells[item.id] !== '');
        return html`<div class="cell" role="rowheader">
          ${(selection ? row.selectable : row.openable) ? html`<button class="row-command" type="button" ?disabled=${disabled}
            @click=${() => this.#activate(row.id)}>${primaryValue}</button>` : primaryValue}
          ${summary.length ? html`<div class="summary">${summary.map((item, index) => html`${index ? html`<span aria-hidden="true"> · </span>` : nothing}<span><span class="sr-only">${item.label} </span>${this.#text(row.cells[item.id], numbers)}</span>`)}</div>` : nothing}
        </div>`;
      })}
      ${view.hasActions ? html`<div class="cell action-cell" role="cell">
        ${row.actions.length ? this.#menu(`row:${row.id}`, `${labels.actions} · ${name}`, row.actions, id => this.#action(row.id, id), 'icon') : nothing}</div>` : nothing}
    </div>`;
  }
  #groupHeader(group: DataTableGroup, numbers: Intl.NumberFormat) {
    const {labels, disabled} = this.#state!;
    const label = group.key === null || group.key === '' ? labels.noGroup : this.#text(group.key, numbers);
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
    const {labels, columns, locale, primary, groupBy, disabled, search} = state;
    const selection = state.selectable && state.selectionMode;
    const numbers = new Intl.NumberFormat(locale);
    const narrow = columns.filter(column => column.id === primary || column.showNarrow);
    const tracks = (cells: readonly string[], iconWidth: number, selectionWidth: number) => [
      selection ? `${selectionWidth}px` : '', view.hasIcons ? `${iconWidth}px` : '', ...cells, view.hasActions ? '48px' : '',
    ].filter(Boolean).join(' ');
    const minimumFlexibleWidth = 128;
    const wideCells = columns.map(column => column.width === undefined ? `minmax(${minimumFlexibleWidth}px, 1fr)` : `${column.width}px`);
    const wideMinimum = columns.reduce((total, column) => total + (column.width ?? minimumFlexibleWidth), 0);
    const narrowCells = narrow.map(column => column.id === primary ? 'minmax(96px, 3fr)' : 'minmax(56px, 1fr)');
    const styles = styleMap({'--_table-wide': tracks(wideCells, 64, 60), '--_table-narrow': tracks(narrowCells, 40, 48),
      '--_table-min': `${wideMinimum + (selection ? 60 : 0) + (view.hasIcons ? 64 : 0) + (view.hasActions ? 48 : 0)}px`,
      '--_table-narrow-min': `${96 + (narrow.length - 1) * 56 + (selection ? 48 : 0) + (view.hasIcons ? 40 : 0) + (view.hasActions ? 48 : 0)}px`});
    const surface = html`<div class="frame" part="frame" lang=${locale} ?data-integrated=${search !== undefined}>
      ${search === undefined ? html`<div class="toolbar" part="tools">${this.#selectionTool(state)}${this.#columnTools(state)}</div>` : nothing}
      <div class="scroller" part="scroll" tabindex="0" role="region" aria-label=${state.label} style=${styles}>
        <div role="table" aria-label=${state.label}>
          <div role="rowgroup" class="header-group">${this.#header(state, selection)}</div>
          ${repeat(view.groups, group => group.key, group => html`<div role="rowgroup">
            ${groupBy === null ? nothing : this.#groupHeader(group, numbers)}
            ${repeat(group.rows, row => row.id, row => this.#row(row, selection, numbers))}
          </div>`)}
        </div>
        ${view.resultCount === 0 ? html`<div class="empty" part="empty" role="status">${labels.empty}</div>` : nothing}
      </div>
      ${view.resultCount > 0 ? html`<div class="pagination" part="pagination">
        <span role="status">${labels.page} ${numbers.format(view.page + 1)} ${labels.pageOf} ${numbers.format(view.pageCount)}</span>
        <button type="button" class="icon-control directional" aria-label=${labels.previousPage} ?disabled=${disabled || view.page === 0} @click=${() => this.#page(-1)}>${icon(paths.previous)}</button>
        <button type="button" class="icon-control directional" aria-label=${labels.nextPage} ?disabled=${disabled || view.page + 1 >= view.pageCount} @click=${() => this.#page(1)}>${icon(paths.next)}</button>
      </div>` : nothing}
    </div>`;
    return search === undefined ? surface : html`<vyp-ha-search-filters data-vyp-ha-table-toolbar
      .state=${{...search, disabled: disabled || search.disabled}} @ha-search-filters-request=${this.#searchRequest}>
      ${this.#selectionTool(state, true)}
      <div class="table-tools" slot="table-tools" part="tools">${this.#columnTools(state)}</div>
      ${surface}
    </vyp-ha-search-filters>`;
  }
}

markComponent(HaDataTable, 'vyp-ha-data-table');
export function registerDataTable(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaDataTable {
  return registerComponent(registry, 'vyp-ha-data-table', HaDataTable, 'registerDataTable requires a browser CustomElementRegistry',
    () => {registerCheckbox(registry); registerMenu(registry); registerSearchFilters(registry);});
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-data-table': HaDataTable;}
  interface HTMLElementEventMap {'ha-data-table-request': DataTableEvent;}
}
