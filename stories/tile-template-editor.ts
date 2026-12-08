import {defaultKeymap, history, historyKeymap, redo, redoDepth, undo, undoDepth} from '@codemirror/commands';
import {jinja} from '@codemirror/lang-jinja';
import {HighlightStyle, syntaxHighlighting} from '@codemirror/language';
import {openSearchPanel, search, searchKeymap} from '@codemirror/search';
import {Annotation, Compartment, EditorState, Transaction} from '@codemirror/state';
import {EditorView, keymap, placeholder} from '@codemirror/view';
import {tags} from '@lezer/highlight';
import {LitElement, css, html, nothing, svg} from 'lit';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';

const templateLimit = 8192;
const externalValue = Annotation.define<boolean>();
const english = {
  label: 'Template value', enable: 'Enable testing', disable: 'Disable testing',
  undo: 'Undo', redo: 'Redo', copy: 'Copy to clipboard', copied: 'Copied to clipboard',
  copyFailed: 'Unable to copy the template', find: 'Find and replace',
  expand: 'Enter fullscreen', collapse: 'Exit fullscreen',
};
const spanish = {
  label: 'Valor de la plantilla', enable: 'Activar las pruebas', disable: 'Desactivar las pruebas',
  undo: 'Deshacer', redo: 'Rehacer', copy: 'Copiar al portapapeles', copied: 'Copiado al portapapeles',
  copyFailed: 'No se pudo copiar la plantilla', find: 'Buscar y reemplazar',
  expand: 'Entrar en pantalla completa', collapse: 'Salir de pantalla completa',
};
const spanishSearch = {
  Find: 'Buscar', Replace: 'Reemplazar', next: 'siguiente', previous: 'anterior', all: 'todo',
  'match case': 'Distinguir mayúsculas y minúsculas', regexp: 'Expresión regular',
  'by word': 'Por palabra', replace: 'reemplazar', 'replace all': 'reemplazar todo', close: 'Cerrar',
};
const templateColors = HighlightStyle.define([
  {tag:tags.keyword,color:'var(--codemirror-keyword,light-dark(#4a37a6,#b7aaff))'},
  {tag:[tags.name,tags.propertyName],color:'var(--codemirror-property,light-dark(#884267,#f1a7ce))'},
  {tag:[tags.bool,tags.atom,tags.number],color:'var(--codemirror-atom,light-dark(#895208,#ffbe75))'},
  {tag:tags.string,color:'var(--codemirror-string,light-dark(#006684,#7ed5ec))'},
  {tag:[tags.brace,tags.separator,tags.punctuation],color:'var(--codemirror-def,light-dark(#395983,#a7c7f5))'},
  {tag:tags.comment,color:'var(--codemirror-comment,var(--secondary-text-color,#5e5e5e))'},
]);
const icon = {
  test: 'M9 3h6m-5 0v7l-4 8a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-4-8V3M8 16h8',
  undo: 'M3 9h11a5 5 0 0 1 0 10h-4M7 5 3 9l4 4',
  redo: 'M21 9H10a5 5 0 0 0 0 10h4m3-14 4 4-4 4',
  copy: 'M8 8h12v13H8zM4 17V3h12',
  find: 'M20 20l-5-5m1-5a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  collapse: 'M9 4v5H4m16 0h-5V4m0 16v-5h5m-16 0h5v5',
};

class TileTemplateEditor extends LitElement {
  static properties = {
    value: {attribute: false}, locale: {attribute: false}, testing: {type: Boolean}, optional: {type: Boolean},
  };

  static styles = css`
    :host {display:block; min-inline-size:0;}
    .caption {display:block; margin-block-end:var(--ha-space-2,8px);}
    .frame {min-inline-size:0; border:1px solid var(--outline-color,#d5d5d5);
      border-radius:var(--ha-border-radius-sm,4px); overflow:hidden;
      color:var(--primary-text-color); background:var(--ha-color-form-background,var(--card-background-color));}
    .frame:focus-within {border-color:var(--ha-focus-ring-color,var(--primary-color));}
    .actions {display:flex; align-items:center; justify-content:flex-end; padding-inline:var(--ha-space-1,4px);}
    vyp-ha-icon-button {--ha-icon-button-size:32px;}
    svg {display:block; inline-size:18px; block-size:18px; fill:none; stroke:currentColor;
      stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round;}
    .actions vyp-ha-icon-button:first-child {margin-inline-end:auto;}
    .mount {min-block-size:0; min-inline-size:0;}
    .mount .cm-editor {min-block-size:46px; font-size:var(--ha-font-size-m,14px);}
    .mount .cm-editor.cm-focused {outline:none;}
    .mount .cm-scroller {max-block-size:240px; font-family:var(--code-font-family,monospace);}
    .mount .cm-content {min-inline-size:0; padding-block:8px;}
    .mount .cm-placeholder {color:var(--ha-color-text-secondary,var(--secondary-text-color,#5e5e5e));}
    .mount .cm-line {padding-inline:var(--ha-space-2,8px);}
    .mount .cm-panels {background:var(--card-background-color); color:inherit; border-color:var(--divider-color);}
    .mount .cm-panel.cm-search {display:flex; flex-wrap:wrap; align-items:center; gap:4px; padding:8px 36px 8px 8px;}
    .mount .cm-panel.cm-search * {max-inline-size:100%;}
    .mount .cm-panel.cm-search br {flex:0 0 100%; block-size:0;}
    .mount .cm-panel.cm-search label {white-space:normal;}
    .mount .cm-panel.cm-search input:not([type=checkbox]) {box-sizing:border-box; inline-size:min(19ch,100%);}
    .mount .cm-panel.cm-search input, .mount .cm-panel.cm-search button {font:inherit; color:inherit;}
    .mount .cm-panel.cm-search button, .mount .cm-panel.cm-search input:not([type=checkbox]) {
      background:var(--card-background-color); border:1px solid var(--outline-color,#d5d5d5); border-radius:4px; padding:3px 6px;}
    .mount .cm-panel.cm-search button:not([name=close]) {text-transform:uppercase;}
    .mount .cm-panel.cm-search button[name=close] {inset-inline:auto 6px; inset-block-start:6px;}
    .expanded {position:fixed; inset:calc(var(--header-height,56px) + 8px) 8px 8px;
      box-sizing:border-box; inline-size:auto; block-size:auto; max-inline-size:none; max-block-size:none; margin:0; padding:0;}
    .expanded[open] {display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr);}
    .expanded::backdrop {background:var(--mdc-dialog-scrim-color,rgba(0,0,0,.32));}
    .expanded .cm-editor {block-size:100%;}
    .expanded .cm-scroller {max-block-size:none;}
    .status {position:absolute; inline-size:1px; block-size:1px; overflow:hidden; clip-path:inset(50%);}
  `;

  declare value: string;
  declare locale: 'en' | 'es';
  declare testing: boolean;
  declare optional: boolean | undefined;
  declare change: (value: string) => void;
  declare toggleTesting: () => void;
  #view?: EditorView;
  #expanded = false;
  #copyStatus = '';
  readonly #translations = new Compartment();

  get #labels() {return this.locale === 'es' ? spanish : english;}

  connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#view?.destroy();
    this.#view = undefined;
    this.renderRoot.querySelector<HTMLDialogElement>('dialog')?.close();
    this.#expanded = false;
    super.disconnectedCallback();
  }

  #localized() {
    return [EditorState.phrases.of(this.locale === 'es' ? spanishSearch : {}),
      EditorView.contentAttributes.of({'aria-label':this.#labels.label,'aria-required':String(!this.optional)})];
  }

  #createView(parent: HTMLElement) {
    return new EditorView({parent,state:EditorState.create({doc:this.value,extensions:[
      history(), jinja(), syntaxHighlighting(templateColors), search({top:true}), placeholder('{{ ... }}'),
      EditorView.lineWrapping,
      keymap.of([...defaultKeymap,...searchKeymap,...historyKeymap]),
      this.#translations.of(this.#localized()),
      EditorState.changeFilter.of(transaction => transaction.newDoc.length <= templateLimit),
      EditorView.updateListener.of(update => {
        if (!update.docChanged) return;
        if (!update.transactions.some(transaction => transaction.annotation(externalValue))) this.change(update.state.doc.toString());
        this.requestUpdate();
      }),
    ]})});
  }

  protected updated(changed: Map<PropertyKey, unknown>): void {
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>('dialog')!;
    const mount = this.renderRoot.querySelector<HTMLElement>(this.#expanded ? '.expanded .mount' : '.inline .mount')!;
    this.#view ??= this.#createView(mount);
    const view = this.#view;
    if (view.dom.parentElement !== mount) {
      mount.append(view.dom);
      if (this.#expanded) {
        dialog.showModal();
        view.focus();
      } else {
        dialog.close();
        this.renderRoot.querySelector<HTMLElement>('.inline [data-expand] vyp-ha-icon-button')!.focus();
      }
      view.requestMeasure();
    }
    if (changed.has('locale') || changed.has('optional')) view.dispatch({effects:this.#translations.reconfigure(this.#localized())});
    const text = view.state.toText(this.value);
    if (!view.state.doc.eq(text)) view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text},
      annotations:[externalValue.of(true),Transaction.addToHistory.of(false)]});
  }

  #toggleExpanded(): void {
    this.#expanded = !this.#expanded;
    this.requestUpdate();
  }

  #cancel(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.#toggleExpanded();
  }

  #keyboard(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.key !== 'F11') return;
    event.preventDefault();
    this.#toggleExpanded();
  }

  async #copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.value);
      this.#copyStatus = this.#labels.copied;
    } catch {
      this.#copyStatus = this.#labels.copyFailed;
    }
    this.requestUpdate();
  }

  #button(label: string, path: string, action: () => void, disabled = false, pressed: boolean | null = null) {
    return html`<vyp-ha-icon-button .state=${iconButtonState({label,pressed})} .disabled=${disabled} @ha-press-request=${action}>
      ${svg`<svg slot="leading" viewBox="0 0 24 24" aria-hidden="true"><path d=${path}/></svg>`}
    </vyp-ha-icon-button>`;
  }

  #toolbar(expanded: boolean) {
    const text = this.#labels;
    const view = this.#view;
    return html`<div class="actions">
      ${this.#button(this.testing ? text.disable : text.enable,icon.test,() => this.toggleTesting(),false,this.testing)}
      ${this.#button(text.undo,icon.undo,() => undo(this.#view!),!view || !undoDepth(view.state))}
      ${this.#button(text.redo,icon.redo,() => redo(this.#view!),!view || !redoDepth(view.state))}
      ${this.#button(text.copy,icon.copy,() => {void this.#copy();},!this.value)}
      ${this.#button(text.find,icon.find,() => openSearchPanel(this.#view!))}
      <span data-expand>
        ${this.#button(expanded ? text.collapse : text.expand,expanded ? icon.collapse : icon.expand,() => this.#toggleExpanded())}
      </span>
    </div>`;
  }

  protected render() {
    return html`<span class="caption">${this.#labels.label}${this.optional ? nothing : html` <span aria-hidden="true">*</span>`}</span>
      <div class="frame inline" ?hidden=${this.#expanded} @keydown=${this.#keyboard}>
        ${this.#toolbar(false)}<div class="mount"></div>
      </div>
      <dialog class="frame expanded" aria-label=${this.#labels.label} @cancel=${this.#cancel} @keydown=${this.#keyboard}>
        ${this.#expanded ? this.#toolbar(true) : nothing}<div class="mount"></div>
      </dialog>
      <span class="status" role="status">${this.#copyStatus}</span>`;
  }
}

export function registerTileTemplateEditor(): void {
  registerIconButton();
  if (!customElements.get('vyp-catalog-template-editor')) customElements.define('vyp-catalog-template-editor',TileTemplateEditor);
}
