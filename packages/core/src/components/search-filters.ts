import {LitElement, css, html, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {repeat} from 'lit/directives/repeat.js';
import {
  requestFilter, searchFilterIntent, searchFiltersState, searchQuery,
  type FilterGroup, type SearchFilterIntent, type SearchFiltersState,
} from '../search-filters-contracts.js';
import {markComponent, registerComponent} from './registration.js';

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
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4Z',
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
    .search:focus-within {outline: 2px solid var(--_focus); outline-offset: -2px;}
    .search svg, button svg {flex: none; inline-size: 20px; block-size: 20px; fill: currentColor;}
    input[type=search] {
      flex: 1; min-inline-size: 0; align-self: stretch; padding: 0 8px;
      appearance: none; border: 0; outline: 0; background: transparent; color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: inherit;
    }
    input[type=search]::-webkit-search-cancel-button {appearance: none;}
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
    .table-commands > .toggle, ::slotted([slot=before-search]) {order: -2;}
    ::slotted([slot=before-search]) {flex: none;}
    :host([data-vyp-ha-table-toolbar]) .search {order: -1;}
    :host([data-vyp-ha-table-toolbar]) .toolbar {
      box-sizing: border-box; min-block-size: 56px; padding: 5px 16px;
      background: var(--ha-panel-toolbar-background, var(--primary-background-color, transparent));
      border-block-end: 1px solid var(--_divider);
    }
    :host([data-vyp-ha-table-toolbar]) .toggle {
      position: relative; gap: var(--ha-space-2, 8px); padding-inline: 7px 15px;
      color: var(--primary-text-color, #141414); background: var(--_surface); border-color: var(--outline-color, var(--_divider));
      font-size: var(--ha-chip-label-size, 12.25px); font-weight: var(--ha-font-weight-normal, 400);
    }
    :host([data-vyp-ha-table-toolbar]) .toggle:is([aria-expanded=true],[data-active]) {
      background: color-mix(in srgb, var(--primary-color, #009ac7) 15%, transparent);
    }
    :host([data-vyp-ha-table-toolbar]) .toggle:hover:not(:disabled) {
      box-shadow: inset 0 0 0 120px color-mix(in srgb, currentColor 5%, transparent);
    }
    :host([data-vyp-ha-table-toolbar]) .search {
      gap: 0; padding-inline-start: var(--ha-space-2, 8px); color: var(--primary-text-color, #141414);
    }
    :host([data-vyp-ha-table-toolbar]) .search input {padding-inline: var(--ha-space-1, 4px) 0;}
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
    :host([data-vyp-ha-table-toolbar]) .status[data-ready] {
      position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden;
      clip-path: inset(50%); padding: 0; white-space: nowrap;
    }
    @container ((width > 870px) or style(--ha-integrated-table-layout: wide)) {
      :host([data-vyp-ha-table-toolbar]) :is(.toolbar, .commands) {gap: var(--ha-space-4, 16px);}
      :host([data-vyp-ha-table-toolbar]) .toolbar {flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none;}
      :host([data-vyp-ha-table-toolbar]) .commands {flex: none; flex-wrap: nowrap;}
      :host([data-vyp-ha-table-toolbar]) .toggle {flex: none; white-space: nowrap;}
      :host([data-vyp-ha-table-toolbar]) .search {flex-basis: 160px; min-inline-size: min-content;}
      :host([data-vyp-ha-table-toolbar]) .search input {padding-inline-end: var(--ha-space-2, 8px);}
      @media (pointer: fine) {
        :host([data-vyp-ha-table-toolbar]) :is(.search, .toggle) {
          min-block-size: 32px; border-radius: var(--ha-border-radius-lg, 10px);
        }
        :host([data-vyp-ha-table-toolbar]) .toggle::before {
          content: ''; position: absolute; inset-block: -7px; inset-inline: 0;
        }
        :host([data-vyp-ha-table-toolbar]) .clear {inline-size: 32px; min-block-size: 30px;}
      }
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
      .table-commands {
        box-sizing: border-box; display: flex; flex-wrap: nowrap; align-items: center;
        gap: var(--ha-space-4, 16px); min-block-size: 57px; padding: 5px 16px 6px;
        overflow-x: auto; scrollbar-width: none;
        border-block: 1px solid var(--_divider);
      }
      .table-commands > * {flex: none; order: 0;}
      ::slotted([slot=before-search]) {order: 0;}
      .table-commands .commands {flex-wrap: nowrap; gap: var(--ha-space-4, 16px); margin-inline-start: auto;}
      .table-commands button {white-space: nowrap;}
      @media (pointer: fine) {
        :host([data-vyp-ha-table-toolbar]) .table-commands .toggle {min-block-size: 32px;}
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
  #panelFocused = false;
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
    this.shadowRoot?.querySelector('dialog')?.close();
    this.#composing = false;
    this.#queryEdit = undefined;
    this.#panelFocused = false;
    this.#resultsFocused = false;
    super.disconnectedCallback();
  }

  #measure(width: number): void {
    const compact = width <= 600, available = width > 0;
    if (this.#compact === compact && this.#available === available) return;
    this.#rememberFocus();
    this.#compact = compact;
    this.#available = available;
    this.requestUpdate();
  }

  #rememberFocus(): void {
    const focused = this.shadowRoot?.activeElement;
    if (focused?.closest('.pane')) this.#panelFocused = true;
    if (focused?.closest('.results')) this.#resultsFocused = true;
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
    if (this.#available && this.#panelFocused && !root.activeElement?.closest('.pane')) {
      const dismiss = root.querySelector<HTMLButtonElement>('.pane [data-dismiss]');
      const toggle = root.querySelector<HTMLButtonElement>('.toggle:not(:disabled)');
      (dismiss ?? toggle ?? this.#input).focus({preventScroll: true});
    } else if (this.#resultsFocused && !root.activeElement && !dialog?.open) {
      this.#input.focus({preventScroll: true});
    }
    this.#panelFocused = false;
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

  #cancel(event: Event): void {
    event.preventDefault();
    this.#closePane();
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

  #group(group: FilterGroup) {
    return html`<fieldset @change=${(event: Event) => this.#optionChange(event, group.id)}>
      <legend>${group.label}</legend>
      ${repeat(group.options, option => option.id, option => html`<label class="option">
        <input type=${group.mode === 'single' ? 'radio' : 'checkbox'} name=${group.id} .value=${option.id}
          .checked=${live(group.selected.includes(option.id))} ?disabled=${option.disabled}>
        <span>${option.label}</span>
      </label>`)}
    </fieldset>`;
  }

  #panel(active: number, count: string) {
    const {groups, labels} = this.#state!;
    return html`<div class="pane" part="filter-pane" @keydown=${(event: KeyboardEvent) => {
      if (!this.#compact && event.key === 'Escape') this.#cancel(event);
    }}>
      <h2 id="filter-title">${labels.filters}</h2>
      <div class="groups">${repeat(groups, group => group.id, group => this.#group(group))}</div>
      <div class="footer">
        ${active ? html`<button type="button" @click=${() => this.#request({kind: 'clear-filters'})}>${labels.clearFilters}</button>` : nothing}
        <button type="button" class=${this.#compact && active ? 'primary' : ''} data-dismiss ?autofocus=${this.#compact} @click=${this.#closePane}>
          ${this.#compact && active ? [labels.showResults, count && ` (${count})`] : labels.close}
        </button>
      </div>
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
    const resultText = results.phase === 'ready'
      ? count && `${count} ${results.count === 1 ? labels.oneResult : labels.results}`
      : results.message;
    const search = html`<div class="search" part="search" role="search" aria-label=${searchLabel}>
      ${icon(tableToolbar ? paths.tableSearch : paths.search)}
      <input type="search" part="query" aria-label=${searchLabel} placeholder=${placeholder} ?disabled=${disabled}
        @input=${this.#commitQuery} @keydown=${this.#searchKey}
        @compositionstart=${() => {this.#composing = true;}}
        @compositionend=${() => {this.#composing = false; this.#sendQuery();}}>
      ${query ? html`<button class="clear" part="clear-query" type="button" ?disabled=${disabled} aria-label=${labels.clearQuery}
        @click=${this.#clearQuery}>${icon(paths.close)}</button>` : nothing}
    </div>`;
    const filter = groups.length ? html`<button type="button" class="toggle" aria-expanded=${this.#paneOpen}
      aria-controls=${this.#paneOpen ? 'filter-panel' : nothing} ?data-active=${active > 0} ?disabled=${disabled} aria-label=${filterLabel}
      @click=${() => this.#request({kind: 'filter-pane', open: !state.filtersOpen})}>
      ${icon(tableToolbar ? paths.tableFilter : paths.filter)} ${tableToolbar ? labels.filters : filterLabel}
      ${tableToolbar && filterCount ? html`<span class="filter-count" aria-hidden="true">${numbers.format(filterCount)}</span>` : nothing}
    </button>` : nothing;
    const commands = html`<div class="commands">
          ${tableToolbar ? html`<slot name="table-tools"></slot>` : nothing}
          ${repeat(actions, action => action.id, action => html`<button type="button" ?disabled=${disabled || action.disabled}
            @click=${() => this.#request({kind: 'action', actionId: action.id})}>${action.label}</button>`)}
          <slot name="actions"></slot>
        </div>`;
    // Keep the focus stops on the controls when a browser makes the rail scrollable.
    return html`<div role="group" aria-label=${label} lang=${locale} ?data-compact=${compact}>
      <div class="toolbar" part="toolbar">
        ${tableToolbar ? html`<div class="table-search">${search}<slot name="search-action"></slot></div>` : search}
        ${tableToolbar ? html`<div class="table-commands" part="table-commands" tabindex="-1" @focusin=${this.#revealTableCommand}>
          ${filter}<slot name="before-search"></slot>${commands}
        </div>` : [filter, commands]}
      </div>
      <p class=${resultText ? 'status has-text' : 'status'} part="result-status" role="status" aria-atomic="true"
        ?data-ready=${results.phase === 'ready'} ?data-error=${results.phase === 'error'}>${resultText}</p>
      <div class="workspace" ?data-docked=${docked}>
        ${docked ? html`<aside id="filter-panel" aria-labelledby="filter-title">${this.#panel(active, count)}</aside>` : nothing}
        <div class="results" part="results" aria-busy=${results.phase === 'loading'}>
          <div class="projected" ?hidden=${results.phase !== 'ready'}><slot></slot></div>
          ${results.phase === 'error' && results.retryLabel ? html`<button type="button" ?disabled=${disabled}
            @click=${() => this.#request({kind: 'retry'})}>${results.retryLabel}</button>` : nothing}
        </div>
      </div>
      ${compact && this.#paneOpen ? html`<dialog id="filter-panel" aria-labelledby="filter-title"
        @cancel=${this.#cancel} @click=${this.#backdrop}>${this.#panel(active, count)}</dialog>` : nothing}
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
