import {html, nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {stateDisplayState, tileState} from '@vypdev/ha-ui/dashboard-contracts';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
import {sectionCardEditorState, sectionSizePickerState, sectionsState, type SectionCardSize} from '@vypdev/ha-ui/sections-contracts';
import type {SectionCardEditorEvent} from '@vypdev/ha-ui/sections';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import type {SectionsArgs} from './sections.example.js';

const copy = {
  en: {
    title: 'Tile card configuration', name: 'Name', card: 'Reading light', on: 'On', edit: 'Edit tile', code: 'Card configuration code',
    noConditions: 'No visibility conditions have been set.', add: 'Add condition', remove: 'Remove condition',
    condition: 'Show while the reading light is on', invalid: 'Enter valid JSON with a nonempty name.',
    labels: {recommendation: '6 columns × 2 rows'},
    picker: {columns: 'Width', rows: 'Height', autoHeight: 'Fit height to content'},
  },
  es: {
    title: 'Configuración de tarjeta Mosaico', name: 'Nombre', card: 'Luz de lectura', on: 'Encendida',
    edit: 'Editar mosaico', code: 'Código de configuración de la tarjeta',
    noConditions: 'No se han establecido condiciones de visibilidad.', add: 'Añadir condición', remove: 'Quitar condición',
    condition: 'Mostrar mientras la luz de lectura esté encendida', invalid: 'Introduce JSON válido con un nombre.',
    labels: {
      configuration: 'Configuración', visibility: 'Visibilidad', layout: 'Diseño', recommended: 'Utilizar el tamaño recomendado',
      recommendation: '6 columnas × 2 filas', autoHeightHelp: 'Ajustar la altura de la tarjeta a su contenido',
      fullWidthHelp: 'Ocupa siempre todo el ancho de la sección, independientemente de su tamaño', preview: 'Vista previa',
      showCode: 'Mostrar editor de código', showVisual: 'Mostrar editor visual', close: 'Cerrar',
      cancel: 'Cancelar', save: 'Guardar', saving: 'Guardando…',
    },
    picker: {columns: 'Ancho', rows: 'Altura', precision: 'Ajuste preciso', autoHeight: 'Ajustar altura al contenido', fullWidth: 'Ancho completo'},
  },
};

interface TileDraft {
  readonly name: string;
  readonly size: SectionCardSize | null;
  readonly visibility: boolean;
}

interface ExampleModel {
  readonly saved: TileDraft;
  readonly draft: TileDraft;
  readonly open: boolean;
  readonly codeText: string | null;
  readonly invalidCode: boolean;
}

function readName(code: string): string {
  const parsed: unknown = JSON.parse(code);
  if (typeof parsed !== 'object' || parsed === null || !('name' in parsed) || typeof parsed.name !== 'string'
    || !parsed.name.trim() || parsed.name.length > 100 || !parsed.name.isWellFormed()
    || /[\u0000-\u001f\u007f-\u009f]/u.test(parsed.name)) throw new Error('Invalid card name');
  return parsed.name;
}

export function renderCardEditor(args: SectionsArgs, context: {globals: Record<string, unknown>}) {
  const {locale, theme} = catalogSettings(context.globals);
  const text = copy[locale];
  const recommendation = sectionSizePickerState({columnCount: 48, minRows: 2, autoRows: 2, labels: text.picker});
  const original: TileDraft = {name: text.card, size: args.double ? recommendation.size : null, visibility: false};
  const controls: ExampleModel = {saved: original, draft: original, open: false, codeText: null, invalidCode: false};
  return catalogExample(controls, (model, update) => {
    const {saved, draft, open, codeText, invalidCode} = model;
    const name = draft.name.trim();
    const dirty = saved.name !== draft.name || saved.size?.columns !== draft.size?.columns
      || saved.size?.rows !== draft.size?.rows || saved.visibility !== draft.visibility;
    const onRequest = (event: SectionCardEditorEvent) => {
      const {detail} = event;
      if (detail.type === 'layout') {
        update({...model, draft: {...draft, size: detail.size}});
      } else {
        const accepted = detail.action === 'confirm' ? draft : saved;
        update({saved: accepted, draft: accepted, open: false, codeText: null, invalidCode: false});
      }
    };
    const editCode = (event: InputEvent) => {
      const next = (event.currentTarget as HTMLTextAreaElement).value;
      try {
        update({...model, codeText: next, draft: {...draft, name: readName(next)}, invalidCode: false});
      } catch {
        update({...model, codeText: next, invalidCode: true});
      }
    };
    const tile = (label: string, size: SectionCardSize | null) => {
      const actual = size ?? recommendation.size;
      const columns = actual.columns === 'full' ? 12 : Math.min(12, actual.columns);
      return html`<vyp-ha-sections .state=${sectionsState({items: [{id: 'light', columns, compactColumns: columns,
        rows: actual.rows === 'auto' ? 0 : actual.rows}]})}>
        <vyp-ha-tile slot="light" .state=${tileState({id: 'light', label, layout: 'vertical',
          display: stateDisplayState({locale, state: {kind: 'text', value: text.on}})})}>
          <svg slot="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 18h6m-5 3h4M9 15a6 6 0 1 1 6 0v1H9z"/>
          </svg>
        </vyp-ha-tile>
      </vyp-ha-sections>`;
    };
    return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${theme} lang=${locale} dir=${args.rtl ? 'rtl' : nothing}>
      ${tile(saved.name, saved.size)}
      <vyp-ha-button .state=${buttonState({label: text.edit, variant: 'primary'})}
        style=${theme === 'dark' ? '--vyp-ha-primary:#90caf9;--vyp-ha-on-accent:#141414' : '--vyp-ha-primary:#006fae;--vyp-ha-on-accent:#fff'}
        @ha-press-request=${() => update({...model, draft: saved, open: true})}></vyp-ha-button>
      <vyp-ha-section-card-editor
        .state=${sectionCardEditorState({title: text.title, size: draft.size, picker: recommendation,
          initialPanel: args.editorPanel, codeEnabled: true, dirty, saveDisabled: !name || invalidCode, labels: text.labels})}
        .open=${open} @ha-section-card-editor-request=${onRequest}>
        <vyp-ha-field slot="configuration" .state=${textFieldState({label: text.name})} .value=${draft.name}
          @ha-value-request=${(event: FieldValueEvent) => {
            const name = Array.from(event.detail.value).slice(0, 100).join('').replace(/[\u0000-\u001f\u007f-\u009f]/gu, '');
            update({...model, draft: {...draft, name}, codeText: null, invalidCode: false});
          }}></vyp-ha-field>
        <div slot="visibility">
          <p>${draft.visibility ? text.condition : text.noConditions}</p>
          <vyp-ha-button .state=${buttonState({label: draft.visibility ? text.remove : text.add, variant: 'plain'})}
            @ha-press-request=${() => update({...model, draft: {...draft, visibility: !draft.visibility}})}></vyp-ha-button>
        </div>
        <div slot="code">
          <textarea aria-label=${text.code} aria-invalid=${String(invalidCode)} rows="6"
            style="box-sizing:border-box;width:100%;font:inherit;color:inherit;background:var(--card-background-color)"
            .value=${codeText ?? JSON.stringify({name: draft.name}, null, 2)} @input=${editCode}></textarea>
          ${invalidCode ? html`<p role="alert">${text.invalid}</p>` : nothing}
        </div>
        <div slot="preview">${tile(name || text.card, draft.size)}</div>
      </vyp-ha-section-card-editor>
    </section>`;
  });
}
