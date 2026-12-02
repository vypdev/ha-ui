import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {pickerIntent, pickerState, type PickerIntent, type PickerOption, type PickerState} from '../picker-contracts.js';
import {pickerIndex, pickerView, pickerWindow, type PickerIndex, type PickerOptionRow, type PickerRow, type PickerView} from '../picker-view.js';
import {markComponent, registerComponent} from './registration.js';
import {SelectionPopup} from './selection-popup.js';

export type PickerEvent = CustomEvent<PickerIntent>;

const paths = {
  entity: 'M4 5H20V19H4ZM6 7V17H18V7ZM8 10H16V12H8ZM8 14H13V16H8Z',
  area: 'M12 2A7 7 0 0 1 19 9C19 14 12 22 12 22S5 14 5 9A7 7 0 0 1 12 2M12 7A2 2 0 1 0 12 11 2 2 0 0 0 12 7Z',
  icon: 'M12 3 21 12 12 21 3 12ZM12 6 6 12 12 18 18 12Z',
  search: 'M9.5 3A6.5 6.5 0 0 1 14.74 13.35L20 18.59 18.59 20 13.35 14.74A6.5 6.5 0 1 1 9.5 3M9.5 5A4.5 4.5 0 1 0 9.5 14 4.5 4.5 0 0 0 9.5 5Z',
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4Z',
  expand: 'M7.4 8.6 12 13.2 16.6 8.6 18 10 12 16 6 10Z',
  check: 'M4 12 9 17 20 6 21.4 7.4 9 19.8 2.6 13.4Z',
};
const defaultViewportHeight = 336;
const compactViewport = '(max-width: 870px), (max-height: 500px)';

function glyph(path: string) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
}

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
      --_focus: var(--ha-color-focus, var(--primary-color, #00639c));
      --_hover: var(--ha-color-fill-neutral-quiet-hover, color-mix(in srgb, currentColor 8%, transparent));
      --_active: var(--ha-color-fill-primary-quiet-resting, color-mix(in srgb, var(--primary-color, #0377af) 13%, transparent));
    }
    :host([hidden]) {display: none;}
    .field {
      display: flex; align-items: stretch; position: relative; min-block-size: 56px;
      border-radius: var(--ha-border-radius-md, 8px);
      border: 1px solid var(--_divider); background: var(--_surface);
    }
    .label {
      display: block; color: var(--_context); margin: 0 0 4px;
      font-weight: var(--ha-font-weight-medium, 500); overflow-wrap: anywhere;
    }
    .helper {color: var(--_context); margin: 6px 0 0; overflow-wrap: anywhere;}
    button {
      border: 0; color: inherit; background: transparent; padding: 0; font: inherit; cursor: pointer;
    }
    button:disabled {opacity: .52; cursor: not-allowed;}
    button:focus-visible, input:focus-visible {outline: 2px solid var(--_focus); outline-offset: -2px;}
    .trigger {
      display: flex; gap: 12px; align-items: center; flex: 1 1 auto; min-inline-size: 0;
      padding-inline: 12px; border-radius: inherit; text-align: start;
    }
    .trigger:hover:not(:disabled), .icon-button:hover:not(:disabled), .option:hover:not([aria-disabled=true]) {background: var(--_hover);}
    svg {display: block; inline-size: 24px; block-size: 24px; flex: none; fill: currentColor;}
    .icon-button {display: grid; place-items: center; inline-size: 44px; block-size: 44px; flex: none; border-radius: 50%; align-self: center;}
    .copy {display: grid; gap: 3px; flex: 1; min-inline-size: 0;}
    .copy > * {overflow: hidden; white-space: nowrap; text-overflow: ellipsis;}
    .detail, .placeholder {color: var(--_context);}
    .detail {font-size: var(--ha-font-size-s, 12px);}
    .required {color: var(--vyp-ha-danger, var(--error-color, #b3261e));}
    .panel {
      box-sizing: border-box; padding: 0; border: 0; color: inherit; background: var(--_surface);
      box-shadow: var(--ha-card-box-shadow, 0 3px 16px rgb(0 0 0 / .24));
    }
    .panel:is(:popover-open,[open]) {display: flex; flex-direction: column;}
    .popup {
      position: fixed; inset: auto; margin: 0; width: min(398px, calc(100vw - 16px)); max-width: calc(100vw - 16px);
      border-radius: var(--ha-border-radius-lg, 12px);
    }
    dialog.panel {
      position: fixed; inset: auto 0 0; margin: 0 auto; max-inline-size: none;
      inline-size: min(100%, 600px); max-block-size: calc(100dvh - 32px); border-radius: 20px 20px 0 0;
    }
    dialog::backdrop {background: var(--ha-dialog-scrim-color, rgb(0 0 0 / .32));}
    .search {
      box-sizing: border-box; align-items: center; display: flex; gap: 4px; min-block-size: 40px;
      margin: 6px 12px; padding-inline-start: 10px;
      border: 1px solid var(--_divider); border-radius: var(--ha-border-radius-md, 8px);
      color: var(--_context); flex: none;
    }
    .search:focus-within {border-color: var(--_focus);}
    .search input {
      appearance: none; background: transparent; color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      border: 0; outline: 0; padding: 0 6px; min-inline-size: 0; flex: 1; align-self: stretch; font: inherit;
    }
    .search input::placeholder {color: var(--_context); opacity: 1;}
    .search input::-webkit-search-cancel-button {appearance: none;}
    .list {min-block-size: 0; max-block-size: 336px; overflow: auto; overscroll-behavior: contain;}
    .group-title {
      box-sizing: border-box; display: flex; align-items: center; padding-inline: 16px; height: 32px;
      color: var(--_context); font-weight: var(--ha-font-weight-medium, 500);
      overflow: hidden;
    }
    .option {
      box-sizing: border-box; height: 56px; padding-inline: 14px;
      display: flex; align-items: center; gap: 12px; border-block-end: 1px solid var(--_divider);
      cursor: pointer;
    }
    .option[aria-disabled=true] {opacity: .55; cursor: not-allowed;}
    .option[data-active], .option[aria-selected=true] {background: var(--_active);}
    .option[data-active] {outline: 2px solid var(--_focus); outline-offset: -2px;}
    .empty {margin: 0; padding: 20px 16px; color: var(--_context); overflow-wrap: anywhere;}
    .footer {
      display: flex; justify-content: flex-end; padding: 6px 12px max(6px, env(safe-area-inset-bottom));
      border-block-start: 1px solid var(--_divider);
    }
    .footer button {min-block-size: 44px; padding-inline: 16px; border-radius: 22px; overflow-wrap: anywhere;}
    .footer button:hover {background: var(--_hover);}
    @media (forced-colors: active) {.option[data-active], button:focus-visible {outline-color: Highlight;}}
  `;

  #state?: PickerState;
  #index?: PickerIndex;
  #view?: PickerView;
  #popup = new SelectionPopup(this, () => this.#close());
  #layout?: AbortController;
  #visibility?: ResizeObserver;
  #open = false;
  #compact = false;
  #query = '';
  #active = -1;
  #scroll = 0;
  #height = defaultViewportHeight;
  #syncScroll = false;

  get state(): PickerState | undefined {return this.#state;}

  set state(raw: PickerState) {
    const state = pickerState(raw);
    const previous = this.#state;
    this.#state = state;
    if (!previous || previous.options !== state.options || previous.locale !== state.locale || previous.kind !== state.kind) {
      this.#index = pickerIndex(state);
      if (this.#open) this.#filter(this.#query);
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
    const media = window.matchMedia(compactViewport);
    this.#compact = media.matches;
    this.#layout = new AbortController();
    this.#visibility = new ResizeObserver(entries => {
      if (entries[0].contentRect.width === 0) this.#close(false);
    });
    this.#visibility.observe(this);
    media.addEventListener('change', event => {
      this.#closeSurface();
      this.#compact = event.matches;
      this.#syncScroll = true;
      this.requestUpdate();
    }, {signal: this.#layout.signal});
    this.#filter('');
    const index = this.#view!.selectable.findIndex(row => row.option.id === this.#state!.value);
    if (index >= 0) this.#move(index);
    this.requestUpdate();
  }

  #closeSurface(): void {
    this.#popup.close();
    const panel = this.#panel;
    if (panel instanceof HTMLDialogElement && panel.open) panel.close();
  }

  #close(restore = true): void {
    if (!this.#open) return;
    const focus = this.shadowRoot?.activeElement;
    const inside = focus !== null && focus !== undefined && this.#panel?.contains(focus);
    this.#open = false;
    this.#layout?.abort();
    this.#visibility?.disconnect();
    this.#closeSurface();
    if (restore && inside) this.focus({preventScroll: true});
    this.requestUpdate();
  }

  protected updated(): void {
    if (!this.#open || !this.isConnected) return;
    const panel = this.#panel!;
    if (panel instanceof HTMLDialogElement) {
      if (!panel.open) {
        panel.showModal();
        this.#input.focus({preventScroll: true});
      }
    } else if (!this.#popup.opened) {
      this.#popup.show(this.#trigger!, panel);
      this.#input.focus({preventScroll: true});
    } else {
      this.#popup.position();
    }
    const input = this.#input;
    if (input.value !== this.#query && this.#syncScroll) input.value = this.#query;
    const list = this.#list;
    if (list) {
      if (this.#syncScroll) list.scrollTop = this.#scroll;
      if (list.clientHeight > 0 && list.clientHeight !== this.#height) {
        this.#height = list.clientHeight;
        this.requestUpdate();
      }
    }
    this.#syncScroll = false;
  }

  #filter(query: string): void {
    this.#query = query;
    this.#view = pickerView(this.#index!, query);
    this.#active = -1;
    this.#scroll = 0;
    this.#syncScroll = true;
    if (query.trim()) this.#move(0);
    this.requestUpdate();
  }

  #search(event: Event): void {
    if (event instanceof InputEvent && event.isComposing) return;
    const value = (event.currentTarget as HTMLInputElement).value;
    if (value !== this.#query) this.#filter(value);
  }

  #move(index: number): void {
    const rows = this.#view!.selectable;
    if (!rows.length) return;
    this.#active = Math.max(0, Math.min(index, rows.length - 1));
    const row = rows[this.#active];
    if (row.offset < this.#scroll) this.#scroll = row.offset;
    else if (row.offset + row.height > this.#scroll + this.#height) this.#scroll = row.offset + row.height - this.#height;
    this.#syncScroll = true;
    this.requestUpdate();
  }

  #onScroll(event: Event): void {
    const scroll = (event.currentTarget as HTMLElement).scrollTop;
    if (this.#syncScroll || scroll === this.#scroll) return;
    this.#scroll = scroll;
    this.requestUpdate();
  }

  #key(event: KeyboardEvent): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const {key} = event;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      const step = key === 'ArrowDown' ? 1 : -1;
      this.#move(this.#active < 0 && step < 0 ? this.#view!.selectable.length - 1 : this.#active + step);
    } else if (key === 'Enter' && this.#active >= 0) {
      event.preventDefault();
      this.#choose(this.#view!.selectable[this.#active].option.id);
    }
  }

  #request(intent: PickerIntent): boolean {
    return this.dispatchEvent(new CustomEvent('ha-picker-request', {
      detail: pickerIntent(intent), bubbles: true, composed: true, cancelable: true,
    }));
  }

  #choose(id: string): void {
    const state = this.#state!;
    const option = state.options.find(candidate => candidate.id === id);
    if (!this.#open || state.disabled || !option || option.disabled) return;
    if (state.value === id || this.#request({kind: state.kind, value: id, reason: 'select'})) this.#close();
  }

  #clear(): void {
    const state = this.#state!;
    if (state.disabled || state.required || state.value === null) return;
    if (this.#request({kind: state.kind, value: null, reason: 'clear'})) this.focus({preventScroll: true});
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

  #detail(option: PickerOption): string {
    return [option.description, option.unavailable ? this.#state!.labels.unavailable : ''].filter(Boolean).join(' · ');
  }

  #paint(row: PickerRow, selected: string | null, active: PickerOptionRow | undefined, count: number) {
    if ('group' in row) return html`<div class="group-title" aria-hidden="true">${row.group}</div>`;
    const {option, position} = row;
    const detail = this.#detail(option);
    return html`<div class="option" part="option" role="option" id=${`option-${position}`} aria-posinset=${position} aria-setsize=${count}
      aria-selected=${option.id === selected} aria-disabled=${option.disabled} aria-description=${option.group || nothing} ?data-active=${row === active}
      @mousedown=${(event: MouseEvent) => event.preventDefault()} @click=${() => this.#choose(option.id)}>
      ${glyph(option.iconPath ?? paths[this.#state!.kind])}
      <span class="copy"><span>${option.label}</span>${detail ? html`<span class="detail">${detail}</span>` : nothing}</span>
      ${option.id === selected ? glyph(paths.check) : nothing}
    </div>`;
  }

  #body(state: PickerState) {
    const view = this.#view!;
    const shown = pickerWindow(view, this.#scroll, this.#height);
    const active = view.selectable[this.#active];
    const first = shown[0], last = shown[shown.length - 1];
    return html`
      <div class="search" part="search">
        ${glyph(paths.search)}
        <input type="search" role="combobox" autocomplete="off" spellcheck="false" maxlength="192" aria-expanded=${view.count > 0}
          aria-autocomplete="list" aria-controls=${view.count ? 'picker-options' : nothing}
          aria-activedescendant=${active && shown.includes(active) ? `option-${active.position}` : nothing}
          aria-label=${state.labels.search} placeholder=${state.labels.search} @input=${this.#search}
          @compositionend=${this.#search} @keydown=${this.#key}>
      </div>
      ${first ? html`<div class="list" part="list" id="picker-options" role="listbox" aria-label=${state.label} @scroll=${this.#onScroll}>
        <div aria-hidden="true" style=${styleMap({blockSize: `${first.offset}px`})}></div>
        ${repeat(shown, row => 'group' in row ? `group/${row.group}` : `option/${row.option.id}`,
          row => this.#paint(row, state.value, active, view.count))}
        <div aria-hidden="true" style=${styleMap({blockSize: `${Math.max(0, view.height - last.offset - last.height)}px`})}></div>
      </div>` : html`<p class="empty" role="status">${state.options.length ? state.labels.noMatches : state.labels.empty}</p>`}
      ${this.#compact ? html`<div class="footer"><button type="button" @click=${() => this.#close()}>${state.labels.close}</button></div>` : nothing}
    `;
  }

  protected render() {
    const state = this.#state;
    if (!state) return nothing;
    const {label, description, value, options, kind, labels, disabled, required, locale} = state;
    const selection = value === null ? undefined : options.find(option => option.id === value);
    const detail = selection ? this.#detail(selection) : value === null ? '' : labels.missing;
    return html`<div lang=${locale}>
      <span id="picker-label" class="label">${label}${required ? html` <span aria-hidden="true" class="required">*</span>` : nothing}</span>
      <div class="field" part="field">
        <button type="button" class="trigger" part="trigger" aria-haspopup="dialog" aria-expanded=${this.#open}
          aria-controls=${this.#open ? 'picker-panel' : nothing} aria-labelledby="picker-label picker-value"
          aria-describedby=${description ? 'picker-description' : nothing}
          ?disabled=${disabled} @click=${this.#start}>
          ${glyph(selection?.iconPath ?? paths[kind])}
          <span class="copy" id="picker-value">
            <span class=${value === null ? 'placeholder' : ''}>${selection?.label ?? value ?? labels.placeholder}</span>
            ${detail ? html`<span class="detail">${detail}</span>` : nothing}
          </span>
          ${glyph(paths.expand)}
        </button>
        ${value !== null && !required ? html`<button type="button" class="icon-button" aria-label=${labels.clear}
          ?disabled=${disabled} @click=${this.#clear}>${glyph(paths.close)}</button>` : nothing}
      </div>
      ${description ? html`<p class="helper" id="picker-description">${description}</p>` : nothing}
      ${this.#open ? (this.#compact
        ? html`<dialog class="panel" part="panel" id="picker-panel" aria-labelledby="picker-label"
          @cancel=${this.#cancel} @click=${this.#outside}>${this.#body(state)}</dialog>`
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
  interface HTMLElementEventMap {'ha-picker-request': PickerEvent;}
}
