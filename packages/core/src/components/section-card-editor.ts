import {LitElement, css, html, nothing, type PropertyValues} from 'lit';
import {buttonState} from '../button-contracts.js';
import {navigationState} from '../contracts.js';
import {dialogOpen, dialogState, type DialogAction} from '../dialog-contracts.js';
import {
  sectionCardEditorState, sectionSizePickerState, type SectionCardEditorPanel, type SectionCardEditorRequest,
  type SectionCardEditorState, type SectionCardSize,
} from '../sections-contracts.js';
import {switchState} from '../switch-contracts.js';
import {registerDialog, type DialogRequestEvent} from './dialog.js';
import {markComponent, registerComponent} from './registration.js';
import {registerSectionSizePicker, type SectionSizeEvent} from './section-size-picker.js';
import {registerSwitch, type SwitchChangeEvent} from './switch.js';
import {registerTabs, type NavigationSelectionEvent} from './tabs.js';

export type SectionCardEditorEvent = CustomEvent<SectionCardEditorRequest>;
const panels = ['configuration', 'visibility', 'layout'] as const;

/** Leave application events from projected panels alone. */
function ownEvent(event: Event): boolean {
  if (event.composedPath()[0] !== event.currentTarget) return false;
  event.stopPropagation();
  return !event.defaultPrevented;
}

/** Native-style modal composition for an application-owned Sections card draft. */
export class HaSectionCardEditor extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}, open: {type: Boolean, noAccessor: true}};

  // Pane geometry is measured against the Home Assistant card editor. See NOTICE.
  static styles = css`
    :host {display: contents;}
    vyp-ha-dialog {
      --dialog-surface-margin-top: var(--ha-space-10, 40px);
      --dialog-content-padding: var(--ha-space-2, 8px);
      --dialog-footer-padding: 12px var(--ha-space-4, 16px) 16px;
      --dialog-scroll-fade-color: transparent;
    }
    .content {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--ha-space-3, 12px);
      align-items: start;
    }
    .editor {min-inline-size: 0; padding-inline: var(--ha-space-1, 4px);}
    .preview {
      min-inline-size: 0;
      padding: 12px 14px 0;
      background: var(--primary-background-color, var(--secondary-background-color, #f3f3f3));
      border-radius: var(--ha-border-radius-sm, 4px);
    }
    .title-toggle {
      background: none;
      border: 0;
      color: inherit;
      cursor: pointer;
      font: inherit;
      padding: 0;
      text-align: start;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: clip;
      max-inline-size: 100%;
    }
    vyp-ha-tabs {
      --vyp-ha-tab-border: 0;
      --vyp-ha-tab-indicator-color: var(--app-header-selection-bar-color, var(--ha-color-primary-40, #009ac7));
      --vyp-ha-tab-selected-color: light-dark(var(--ha-color-on-primary-normal, #00639c), var(--app-header-selection-bar-color, var(--ha-color-primary-40, #009ac7)));
    }
    vyp-ha-tabs::part(frame), vyp-ha-tabs::part(bar) {height: 46px;}
    vyp-ha-tabs::part(frame) {background: transparent;}
    vyp-ha-tabs::part(bar) {
      background: transparent;
      box-shadow: inset 0 -2px var(--divider-color, #e0e0e0);
    }
    vyp-ha-tabs::part(item) {
      height: 46px;
      min-height: 46px;
      flex: 1 1 0%;
      min-width: auto;
      justify-content: center;
      opacity: 1;
      --vyp-ha-text-secondary: light-dark(var(--secondary-text-color, #5e5e5e),
        color-mix(in srgb, var(--primary-text-color, #e1e1e1) 80%, var(--card-background-color, #1c1c1c)));
    }
    vyp-ha-tabs::part(content) {align-items: center; min-height: 44px; padding: 0 21px;}
    vyp-ha-tabs::part(panel) {padding-block-start: var(--ha-space-4, 16px);}
    .option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-block-size: 65.6px;
      box-sizing: border-box;
      gap: var(--ha-space-3, 12px);
      padding: 13.6px var(--ha-space-4, 16px);
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-normal, 400);
      line-height: 19.2px;
      cursor: pointer;
    }
    .option vyp-ha-switch {flex: none; margin-block: -6px;}
    .option vyp-ha-switch::part(hint) {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .support {font-size: var(--ha-font-size-s, 12px); color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #5e5e5e));}
    vyp-ha-section-size-picker {margin-block: var(--ha-space-4, 16px);}
    .actions {
      display: flex;
      flex-wrap: nowrap;
      inline-size: 100%;
      align-items: center;
      justify-content: flex-end;
      gap: var(--ha-space-3, 12px);
    }
    .code-toggle {min-inline-size: 44px; margin-inline-end: auto;}
    .actions > vyp-ha-button:not(.code-toggle) {flex: none;}
    .actions > vyp-ha-button::part(button) {min-height: 40px;}
    .code-toggle, .cancel {
      --vyp-ha-primary: var(--ha-color-on-primary-normal, #00639c);
    }
    .save {
      --vyp-ha-primary: light-dark(var(--ha-color-primary-30, #006787), var(--ha-color-fill-primary-loud-resting, #90caf9));
      --vyp-ha-on-accent: light-dark(#fff, #141414);
    }
    .code-toggle svg {display: block; inline-size: 20px; block-size: 20px; fill: none; stroke: currentColor; stroke-width: 2;}
    @media (min-width: 1000px) {
      vyp-ha-dialog {--ha-dialog-max-height: calc(var(--safe-height, 100dvh) - 48px);}
      .content {
        grid-template-columns: minmax(0, calc(50% + 6px)) minmax(0, calc(50% - 6px));
        column-gap: 0;
      }
      .editor {padding-inline-end: var(--ha-space-4, 16px);}
      .editor, .preview {max-block-size: calc(100dvh - 209px); overflow: auto;}
      .preview {align-self: stretch;}
    }
    @media (max-width: 999px) {
      .content {grid-template-columns: minmax(0, 1fr);}
      .editor {padding-inline-end: var(--ha-space-2, 8px);}
      .preview {padding: 8px;}
    }
    @media (max-width: 450px) {
      .code-toggle {margin-inline-start: 0;}
    }
    @media (max-width: 350px) {
      .actions {gap: 6px;}
      .code-toggle {margin-inline-start: 0;}
      .code-toggle, .cancel, .save {--vyp-ha-button-padding: 8px;}
    }
  `;

  #state = sectionCardEditorState({title: 'Card configuration'});
  #open = false;
  #panel: SectionCardEditorPanel = 'configuration';
  #code = false;
  #expanded = false;
  #revealed = false;
  #precise: boolean | undefined;

  get state(): SectionCardEditorState { return this.#state; }
  set state(raw: SectionCardEditorState) {
    const previous = this.#state;
    this.#state = sectionCardEditorState(raw);
    if (!this.#state.codeEnabled) this.#code = false;
    if (previous.size !== null && this.#state.size === null) {
      this.#revealed = false;
      this.#precise = undefined;
    }
    this.requestUpdate('state', previous);
  }

  get open(): boolean { return this.#open; }
  set open(raw: boolean) {
    const open = dialogOpen(raw);
    const previous = this.#open;
    if (open === previous) return;
    this.#open = open;
    this.requestUpdate('open', previous);
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('open') && this.open) {
      this.#panel = this.state.initialPanel;
      this.#code = false;
      this.#expanded = false;
      this.#revealed = false;
      this.#precise = undefined;
    }
  }

  #request(detail: SectionCardEditorRequest): void {
    if (!this.open) return;
    this.dispatchEvent(new CustomEvent<SectionCardEditorRequest>('ha-section-card-editor-request', {
      detail: Object.freeze(detail), bubbles: true, composed: true, cancelable: true,
    }));
  }

  #action(action: DialogAction): void {
    if (action === 'confirm' && (!this.state.dirty || this.state.saveDisabled || this.state.pending)) return;
    if (action === 'scrim' && this.state.dirty) return;
    this.#request({type: 'dialog', action});
  }

  #toggleCode(): void {
    this.#code = !this.#code;
    this.requestUpdate();
  }

  #shortcut(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing || event.altKey || !event.shiftKey || !(event.metaKey || event.ctrlKey)
      || event.code !== 'KeyY' || !this.state.codeEnabled) return;
    event.preventDefault();
    this.#toggleCode();
  }

  #updateSize(raw: SectionCardSize | null): void {
    const size = raw === null ? null : sectionSizePickerState({...this.state.picker, size: raw}).size;
    if (size?.columns === this.state.size?.columns && size?.rows === this.state.size?.rows) return;
    this.#request({type: 'layout', size});
  }

  #recommended(checked: boolean): void {
    this.#revealed = !checked;
    if (checked) this.#updateSize(null);
    this.requestUpdate();
  }

  #changeSize(event: SectionSizeEvent): void {
    if (!ownEvent(event)) return;
    const {size, precise, reason} = event.detail;
    if (reason !== 'precision') {
      this.#updateSize(size);
      return;
    }
    this.#precise = precise;
    this.requestUpdate();
    if (!precise && typeof size.columns === 'number' && size.columns % 3 !== 0) {
      this.#updateSize({...size, columns: Math.min(this.state.picker.maxColumns, Math.ceil(size.columns / 3) * 3)});
    }
  }

  #option(label: string, help: string, checked: boolean, update: (next: boolean) => void) {
    return html`<div class="option" part="layout-option" @click=${(event: MouseEvent) => {
      const option = event.currentTarget as HTMLElement;
      const toggle = option.querySelector('vyp-ha-switch')!;
      if (!event.composedPath().includes(toggle)) toggle.click();
    }}>
      <div aria-hidden="true">${label}${help ? html`<div class="support">${help}</div>` : nothing}</div>
      <vyp-ha-switch .state=${switchState({label, description: help, labelHidden: true})} .checked=${checked}
        @ha-switch-request=${(event: SwitchChangeEvent) => {if (ownEvent(event)) update(event.detail.checked);}}>
      </vyp-ha-switch>
    </div>`;
  }

  #layout() {
    const {picker, labels, size: custom} = this.state;
    const size = custom ?? picker.size;
    const precise = this.#precise ?? (picker.precise || typeof size.columns === 'number' && size.columns % 3 !== 0);
    const recommended = !custom && !this.#revealed;
    const manualColumns = picker.size.columns === 'full' ? picker.maxColumns : picker.size.columns;
    const manualRows = picker.size.rows === 'auto' ? picker.autoRows : picker.size.rows;
    return html`
      ${this.#option(labels.recommended, labels.recommendation, recommended, checked => this.#recommended(checked))}
      ${recommended ? nothing : html`
        <vyp-ha-section-size-picker .state=${sectionSizePickerState({...picker, size, precise})}
          @ha-section-size-request=${this.#changeSize}></vyp-ha-section-size-picker>
        ${this.#option(picker.labels.autoHeight, labels.autoHeightHelp, size.rows === 'auto',
          checked => this.#updateSize({...size, rows: checked ? 'auto' : manualRows}))}
        ${this.#option(picker.labels.fullWidth, labels.fullWidthHelp, size.columns === 'full',
          checked => this.#updateSize({...size, columns: checked ? 'full' : manualColumns}))}
      `}`;
  }

  protected render() {
    const state = this.state;
    const {labels} = state;
    const dialog = dialogState({title: state.title, titleSlot: true, width: this.#expanded ? 'full' : 'large', initialFocus: 'surface', closeLabel: labels.close,
      cancelLabel: '', guardDismiss: state.guardDismiss});
    const tabs = navigationState({kind: 'panels', label: state.title, selected: this.#panel,
      items: panels.map(id => ({id, label: labels[id]}))});
    return html`<vyp-ha-dialog .open=${this.open} .state=${dialog}
      exportparts="dialog, header, title, body, footer" @keydown=${this.#shortcut}
      @ha-dialog-request=${(event: DialogRequestEvent) => {if (ownEvent(event)) this.#action(event.detail.action);}}>
      <button slot="title" class="title-toggle" type="button" aria-pressed=${this.#expanded} title=${state.title}
        @click=${() => {this.#expanded = !this.#expanded; this.requestUpdate();}}>${state.title}</button>
      <slot name="help" slot="header-actions"></slot>
      <div class="content" part="content">
        <div class="editor" part="editor">
          <vyp-ha-tabs .state=${tabs} ?hidden=${this.#code}
            @ha-selection-request=${(event: NavigationSelectionEvent) => {
              const next = event.detail.id as SectionCardEditorPanel;
              if (!ownEvent(event) || !panels.includes(next)) return;
              this.#panel = next;
              this.requestUpdate();
            }}>
            <slot name="configuration" slot="configuration"></slot>
            <slot name="visibility" slot="visibility"></slot>
            <div slot="layout">${this.#layout()}</div>
          </vyp-ha-tabs>
          <div part="code" ?hidden=${!this.#code}><slot name="code"></slot></div>
        </div>
        <aside class="preview" part="preview" aria-label=${labels.preview}><slot name="preview"></slot></aside>
      </div>
      <div slot="footer" class="actions">
        ${state.codeEnabled ? html`
          <vyp-ha-button class="code-toggle" .state=${buttonState({label: this.#code ? labels.showVisual : labels.showCode, variant: 'plain'})}
            @ha-press-request=${(event: Event) => {
              if (ownEvent(event)) this.#toggleCode();
            }}></vyp-ha-button>` : nothing}
        <vyp-ha-button class="cancel" .state=${buttonState({label: labels.cancel, variant: 'plain'})}
          @ha-press-request=${(event: Event) => {if (ownEvent(event)) this.#action('cancel');}}></vyp-ha-button>
        <vyp-ha-button class="save" .disabled=${!state.dirty || state.saveDisabled} .state=${buttonState({label: labels.save, variant: 'primary',
          loading: state.pending, loadingLabel: labels.saving})}
          @ha-press-request=${(event: Event) => {if (ownEvent(event)) this.#action('confirm');}}></vyp-ha-button>
      </div>
    </vyp-ha-dialog>`;
  }
}

markComponent(HaSectionCardEditor, 'vyp-ha-section-card-editor');
export function registerSectionCardEditor(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSectionCardEditor {
  return registerComponent(registry, 'vyp-ha-section-card-editor', HaSectionCardEditor,
    'Section card editor registration requires a browser CustomElementRegistry', () => {
      registerDialog(registry);
      registerTabs(registry);
      registerSwitch(registry);
      registerSectionSizePicker(registry);
    });
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-section-card-editor': HaSectionCardEditor;}
  interface HTMLElementEventMap {'ha-section-card-editor-request': SectionCardEditorEvent;}
}
