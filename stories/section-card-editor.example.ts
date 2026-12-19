import {html, nothing} from 'lit';
import {parseDocument, stringify as writeYaml} from 'yaml';
import '@vypdev/ha-ui/theme.css';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {sectionCardEditorState, sectionSizePickerState, sectionsState, type SectionCardSize} from '@vypdev/ha-ui/sections-contracts';
import type {SectionCardEditorEvent} from '@vypdev/ha-ui/sections';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import type {SectionsArgs} from './sections.example.js';
import {closedTileGroups, initialConfiguration, readTileConfiguration, renderConfiguredTile,
  renderTileConfiguration, type TileConfiguration, type TilePreview} from './tile-configuration.js';
import {renderTileVisibility, tileVisibilityReadings} from './tile-visibility.js';
import {activeViewerConditions, evaluateTileVisibility, readTileRules, serializeTileRules, type TileVisibilityRule} from './tile-visibility-rules.js';
import {tileVisibilityEnvironment} from './tile-visibility-environment.js';
import {evaluateDemoServerRule,type ServerConditionEvaluator} from './tile-visibility-server-demo.js';

const copy = {
  en: {
    title: 'Tile card configuration', edit: 'Edit tile', code: 'Card configuration code', help: 'Tile card help',
    invalid: 'Enter a valid configuration for this tile.',
    labels: {},
    picker: {columns: 'Width', rows: 'Height', autoHeight: 'Fit height to content'},
  },
  es: {
    title: 'Configuración de tarjeta Mosaico',
    edit: 'Editar mosaico', code: 'Código de configuración de la tarjeta', help: 'Ayuda sobre la tarjeta Mosaico',
    invalid: 'Introduce una configuración válida para este mosaico.',
    labels: {
      configuration: 'Configuración', visibility: 'Visibilidad', layout: 'Diseño', recommended: 'Utilizar el tamaño recomendado',
      autoHeightHelp: 'Ajustar la altura de la tarjeta a su contenido',
      fullWidthHelp: 'Ocupa siempre todo el ancho de la sección, independientemente de su tamaño', preview: 'Vista previa',
      showCode: 'Mostrar editor de código', showVisual: 'Mostrar editor visual', close: 'Cerrar',
      cancel: 'Cancelar', save: 'Guardar', saving: 'Guardando…',
    },
    picker: {columns: 'Ancho', rows: 'Altura', precision: 'Ajuste preciso', autoHeight: 'Ajustar altura al contenido', fullWidth: 'Ancho completo'},
  },
};

interface TileDraft {
  readonly config: TileConfiguration;
  readonly size: SectionCardSize | null;
  readonly visibility: readonly TileVisibilityRule[];
}

interface ExampleModel {
  readonly saved: TileDraft;
  readonly draft: TileDraft;
  readonly open: boolean;
  readonly codeText: string | null;
  readonly invalidCode: boolean;
  readonly groups: typeof closedTileGroups;
  readonly actionMenuOpen: boolean;
  readonly featureMenuOpen: boolean;
  readonly editingFeature: number | null;
  readonly preview: TilePreview;
  readonly dashboard: TilePreview;
  readonly nextRule: number;
}

const defaultPreview: TilePreview = {level: 55, showInfo: false, cover: 'closed', coverPosition: 0,
  lastChanged: Date.UTC(2026, 11, 7, 9, 15, 24), lastUpdated: Date.UTC(2026, 11, 7, 9, 18, 30)};

function tileSizeRecommendation(config: TileConfiguration, labels: typeof copy.en.picker | typeof copy.es.picker) {
  const featureCount = config.features.length;
  const inline = featureCount > 0 && !config.vertical && config.featurePosition === 'inline';
  const featureRows = inline ? Math.ceil((featureCount - 1) / 2) : featureCount;
  const rows = 1 + Number(config.vertical) + featureRows;
  const minColumns = config.vertical ? 3 : inline ? 12 : 6;
  return sectionSizePickerState({columnCount: 48, minColumns, minRows: rows, autoRows: rows, labels,
    size: {columns: Math.max(6, minColumns), rows}});
}

function customTileSize(size: SectionCardSize | null, recommendation: ReturnType<typeof tileSizeRecommendation>) {
  if (!size) return null;
  const columns = size.columns === 'full' ? size.columns : Math.max(size.columns, recommendation.minColumns);
  const rows = size.rows === 'auto' ? size.rows : Math.max(size.rows, recommendation.minRows);
  return {columns, rows};
}

function describeRecommendation(locale: keyof typeof copy, {columns, rows}: SectionCardSize) {
  return locale === 'es' ? `${columns} columnas × ${rows} ${rows === 1 ? 'fila' : 'filas'}` :
    `${columns} columns × ${rows} ${rows === 1 ? 'row' : 'rows'}`;
}

export function renderCardEditor(args: SectionsArgs, context: {globals: Record<string, unknown>}) {
  const {locale, theme, motion} = catalogSettings(context.globals);
  const text = copy[locale];
  const config: TileConfiguration = {...initialConfiguration, name: ['entity'], vertical: args.editorPanel === 'layout'};
  const recommendation = tileSizeRecommendation(config, text.picker);
  const availability = args.editorAvailability;
  const preview = availability && availability !== 'available' ? {...defaultPreview, availability} : defaultPreview;
  const original: TileDraft = {config, size: args.double ? recommendation.size : null, visibility: []};
  const controls: ExampleModel = {saved: original, draft: original, open: false, codeText: null, invalidCode: false,
    groups: closedTileGroups, actionMenuOpen: false, featureMenuOpen: false, editingFeature: null,
    preview, dashboard: preview, nextRule:1};
  const environment = tileVisibilityEnvironment();
  const readingsFor = (draft: TileDraft, preview: TilePreview) => {
    const readings = tileVisibilityReadings(preview);
    const {entity} = draft.config;
    return entity && preview.availability ? {...readings, [entity]: {state: preview.availability, attributes: {}}} : readings;
  };
  return catalogExample(controls, (model, update) => {
    const {saved, draft, open, codeText, invalidCode} = model;
    const recommendation = tileSizeRecommendation(draft.config, text.picker);
    const configWithVisibility = (item: TileDraft) => ({...item.config, visibility:serializeTileRules(item.visibility)});
    const dirty = JSON.stringify(configWithVisibility(saved)) !== JSON.stringify(configWithVisibility(draft))
      || saved.size?.columns !== draft.size?.columns || saved.size?.rows !== draft.size?.rows;
    const previewReadings = readingsFor(draft, model.preview);
    const viewer = environment.context();
    const previewServer: ServerConditionEvaluator = rule => evaluateDemoServerRule(rule,viewer.now,!model.preview.availability && model.preview.level>0);
    const dashboardServer: ServerConditionEvaluator = rule => evaluateDemoServerRule(rule,viewer.now,!model.dashboard.availability && model.dashboard.level>0);
    environment.observe(activeViewerConditions(open ? draft.visibility : saved.visibility), () => update(model));
    const invalidVisibility = evaluateTileVisibility(draft.visibility, previewReadings, viewer, previewServer) === 'invalid';
    const dashboardVisible = open || evaluateTileVisibility(saved.visibility, readingsFor(saved, model.dashboard), viewer, dashboardServer) === 'visible';
    const edit = (patch: Partial<TileConfiguration>) => {
      update({...model, actionMenuOpen: false, featureMenuOpen: false,
        editingFeature: patch.entity === undefined ? model.editingFeature : null,
        draft: {...draft, config: {...draft.config, ...patch}}, codeText: null, invalidCode: false});
    };
    const onRequest = (event: SectionCardEditorEvent) => {
      const {detail} = event;
      if (detail.type === 'layout') {
        update({...model, draft: {...draft, size: detail.size}});
      } else {
        const accepted = detail.action === 'confirm' ? draft : saved;
        update({...model, saved: accepted, draft: accepted, open: false, editingFeature: null, codeText: null, invalidCode: false});
      }
    };
    const editCode = (event: InputEvent) => {
      const next = (event.currentTarget as HTMLTextAreaElement).value;
      try {
        const document = parseDocument(next);
        if (document.errors.length || document.warnings.length) throw new Error('Invalid card YAML');
        const values:unknown = document.toJS({maxAliasCount:0});
        update({...model, codeText: next, editingFeature: null, draft: {...draft, config: readTileConfiguration(values, locale),
          visibility:readTileRules(values)}, invalidCode:false});
      } catch {
        update({...model, codeText: next, invalidCode: true});
      }
    };
    const tile = (configuration: TileDraft, port: 'dashboard' | 'preview') => {
      const defaults = tileSizeRecommendation(configuration.config, text.picker);
      const actual = customTileSize(configuration.size, defaults) ?? defaults.size;
      // HA previews the draft at its configured section width, before the dashboard is saved.
      const columns = actual.columns === 'full' ? 12 : Math.min(12, actual.columns);
      const items = configuration.config.entity === null ? [] : [{id: 'tile', columns, compactColumns: columns,
        rows: actual.rows === 'auto' ? 0 : actual.rows}];
      return html`<vyp-ha-sections .state=${sectionsState({items})}>
        ${renderConfiguredTile(configuration.config, locale, model[port], state => update({...model, [port]: state}))}
      </vyp-ha-sections>`;
    };
    return html`<section data-vyp-ha-context="standalone" data-vyp-ha-profile=${theme === 'dark' ? 'exact' : 'accessible'} data-vyp-ha-theme=${theme} data-vyp-ha-motion=${motion}
      lang=${locale} dir=${args.rtl ? 'rtl' : nothing}>
      <style>
        .tile-editor-preview vyp-ha-tile::part(label) {
          white-space: nowrap;
          text-overflow: ellipsis;
        }
        .tile-color-feature, .tile-temperature-feature, .tile-favorite-feature, .tile-toggle-feature {
          box-sizing: border-box;
          margin-inline: 11px;
          inline-size: calc(100% - 22px);
          min-inline-size: 0;
        }
        .tile-color-feature, .tile-temperature-feature {display: flex;align-items: center;gap: 8px;}
        .tile-color-feature[data-combined] {gap: 12px;}
        .tile-color-mode-button {flex: none;inline-size: 42px;--vyp-ha-button-height: 42px;--vyp-ha-button-radius: 12px;}
        .tile-color-mode-button::part(button) {min-inline-size: 42px;inline-size: 42px;min-block-size: 42px;block-size: 42px;}
        .tile-color-mode-button::part(surface) {inline-size: 42px;block-size: 42px;border: 0;background: var(--tile-color-mode-fill);}
        .tile-temperature-value {position: absolute;inline-size: 1px;block-size: 1px;overflow: hidden;clip-path: inset(50%);white-space: nowrap;}
        .tile-favorite-feature {display: grid;grid-template-columns: repeat(var(--tile-favorite-columns,4),minmax(0,1fr));gap: 8px;}
        .tile-favorite-swatch {flex: 1;min-inline-size: 0;--vyp-ha-button-radius: 12px;}
        .tile-favorite-swatch::part(button) {inline-size: 100%;min-inline-size: 0;min-block-size: 42px;block-size: 42px;}
        .tile-favorite-swatch::part(surface) {inline-size: 100%;min-block-size: 42px;block-size: 42px;border-radius: 12px;}
        .tile-toggle-feature {position: relative;block-size: 42px;}
        .tile-control-toggle {inline-size: 100%;--ha-switch-size: 42px;--ha-switch-width: 100%;--ha-switch-thumb-size: 42px;--ha-switch-min-touch-size: 42px;}
        .tile-control-toggle::part(row) {inline-size: 100%;min-block-size: 42px;block-size: 42px;}
        .tile-control-toggle::part(input) {inline-size: 100%;}
        .tile-control-toggle::part(control) {inline-size: 100%;block-size: 42px;border: 0;border-radius: 12px;background: color-mix(in srgb,var(--tile-color,#ffc107) 15%,var(--card-background-color,#fff));}
        .tile-control-toggle::part(thumb) {position: absolute;inset-inline-start: 0;inline-size: 50%;block-size: 42px;border: 0;border-radius: 12px;box-shadow: none;translate: 0;background: color-mix(in srgb,var(--tile-color,#ffc107) 65%,var(--card-background-color,#fff));}
        .tile-control-toggle[data-on]::part(thumb) {translate: 100%;}
        .tile-control-toggle[data-on]:dir(rtl)::part(thumb) {translate: -100%;}
        .tile-control-toggle-icon {position: absolute;inset-block-start: 11px;inset-inline-end: calc(25% - 10px);inline-size: 20px;block-size: 20px;pointer-events: none;color: white;}
        .tile-editor-help {
          display: grid;
          place-items: center;
          inline-size: 48px;
          block-size: 48px;
          margin-inline-end: -8px;
          color: light-dark(var(--ha-color-text-secondary, currentColor), var(--secondary-text-color, #9b9b9b));
        }
        .tile-editor-help svg {inline-size: 24px; block-size: 24px; fill: currentColor;}
        .tile-editor-help:focus-visible {outline: 2px solid var(--ha-color-primary-40, #009ac7); outline-offset: -2px;}
      </style>
      ${dashboardVisible ? tile(saved, 'dashboard') : nothing}
      <vyp-ha-button .state=${buttonState({label: text.edit, variant: 'primary'})}
        style=${theme === 'dark'
          ? '--vyp-ha-primary:#90caf9;--vyp-ha-on-accent:#141414;--ha-color-fill-primary-loud-hover:#b9e6fc;--ha-color-fill-primary-loud-active:#7bd4fb'
          : '--vyp-ha-primary:#006fae;--vyp-ha-on-accent:#fff'}
        @ha-press-request=${(event: Event) => {
          // Pointer activation in Safari does not necessarily focus the launcher.
          (event.currentTarget as HTMLElement).focus({preventScroll: true});
          update({...model, draft: saved, open: true, groups: closedTileGroups, actionMenuOpen: false, featureMenuOpen: false,
            editingFeature: null,
            preview: {...model.dashboard, showInfo: false}});
        }}></vyp-ha-button>
      <vyp-ha-section-card-editor
        style=${draft.config.entity === 'light.reading' && model.preview.level > 0 && !model.preview.availability
          ? '--vyp-ha-picker-selected-icon-color: color-mix(in srgb, var(--state-light-active-color, #ffc107) 77%, black)'
          : ''}
        .state=${sectionCardEditorState({title: text.title, size: customTileSize(draft.size, recommendation), picker: recommendation,
          initialPanel: args.editorPanel, codeEnabled: true, dirty,
          saveDisabled: draft.config.entity === null || invalidCode || invalidVisibility,
          labels: {...text.labels, recommendation: describeRecommendation(locale, recommendation.size)}})}
        .open=${open} @ha-section-card-editor-request=${onRequest}>
        <a class="tile-editor-help" slot="help" href="https://www.home-assistant.io/dashboards/tile/"
          target="_blank" rel="noopener noreferrer" aria-label=${text.help} title=${text.help}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z"/></svg>
        </a>
        ${renderTileConfiguration({config: draft.config, locale, groups: model.groups, actionMenuOpen: model.actionMenuOpen,
          featureMenuOpen: model.featureMenuOpen, setFeatureMenuOpen: featureMenuOpen => update({...model, featureMenuOpen}), theme,
          editingFeature: model.editingFeature, setEditingFeature: editingFeature => update({...model, editingFeature}),
          setActionMenuOpen: actionMenuOpen => update({...model, actionMenuOpen}), update: edit,
          expand: (group, expanded) => update({...model, groups: {...model.groups, [group]: expanded}})})}
        ${renderTileVisibility({locale, rules:draft.visibility, readings:previewReadings, viewer, evaluateServer:previewServer, freshId:'rule-' + model.nextRule,
          update:visibility => update({...model, draft:{...draft, visibility}, nextRule:model.nextRule+1, codeText:null, invalidCode:false})})}
        <div slot="code">
          <textarea aria-label=${text.code} aria-invalid=${String(invalidCode)} rows="6"
            style="box-sizing:border-box;width:100%;font-family:var(--code-font-family,monospace);color:inherit;background:var(--card-background-color)"
            .value=${codeText ?? writeYaml(configWithVisibility(draft),{aliasDuplicateObjects:false})} @input=${editCode}></textarea>
          ${invalidCode ? html`<p role="alert">${text.invalid}</p>` : nothing}
        </div>
        <div class="tile-editor-preview" slot="preview">${tile(draft, 'preview')}</div>
      </vyp-ha-section-card-editor>
    </section>`;
  }, environment);
}
