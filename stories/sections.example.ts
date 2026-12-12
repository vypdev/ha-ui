import {html, nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {headingState, stateDisplayState, tileState} from '@vypdev/ha-ui/dashboard-contracts';
import {sectionsState, sectionsViewState, SECTION_COLUMNS, sectionSizePickerState,
  type SectionCardSize, type SectionSizeRequest, type SectionCardEditorPanel, type SectionsViewPanel} from '@vypdev/ha-ui/sections-contracts';
import type {SectionCardTransferEvent, SectionCreateEvent, SectionSizeEvent, SectionsViewPanelChangeEvent} from '@vypdev/ha-ui/sections';
import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import type {ShellRequestEvent} from '@vypdev/ha-ui/shell';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface SectionsArgs {masonry: boolean; rtl: boolean; compact: boolean; double: boolean; view: boolean; dense: boolean;
  editorPanel?: SectionCardEditorPanel; editorAvailability?: 'available' | 'unavailable' | 'unknown';
  sidebarMode?: 'switch' | 'stack' | 'hidden'; sidebarLanguage?: 'auto' | 'ar'}
export const initialArgs: SectionsArgs = {masonry: false, rtl: false, compact: false, double: false, view: false, dense: false};
const copy = {
  en: {dashboard: 'Home overview', climate: 'Climate', temperature: '21 °C · Heating', lighting: 'Lighting', lights: '3 lights on', energy: 'Energy', usage: '4.8 kWh today', security: 'Entry', door: 'Front door closed'},
  es: {dashboard: 'Resumen del hogar', climate: 'Clima', temperature: '21 °C · Calefacción', lighting: 'Iluminación', lights: '3 luces encendidas', energy: 'Energía', usage: '4,8 kWh hoy', security: 'Entrada', door: 'Puerta principal cerrada'},
};

const editorCopy = {
  en: {recommended: 'Recommended size', dimensions: '6 columns × 2 rows', columns: 'Columns', rows: 'Rows',
    precision: 'Precise sizing', fullWidth: 'Full width', autoHeight: 'Fit to content'},
  es: {recommended: 'Tamaño recomendado', dimensions: '6 columnas × 2 filas', columns: 'Columnas', rows: 'Filas',
    precision: 'Ajuste preciso', fullWidth: 'Ancho completo', autoHeight: 'Ajustar al contenido'},
};

const creationCopy = {
  en: {label: 'Create section', dropLabel: 'Move card to a new section', section: 'Section', move: 'Move to', moveClimate: 'Move climate card'},
  es: {label: 'Crear sección', dropLabel: 'Mover la tarjeta a una sección nueva', section: 'Sección', move: 'Mover a', moveClimate: 'Mover tarjeta de clima'},
};

export const renderEditableDashboard = (args: SectionsArgs, context: {globals: Record<string, unknown>}) => {
  const {locale, theme} = catalogSettings(context.globals);
  const text = copy[locale];
  const {label, dropLabel, section, move, moveClimate} = creationCopy[locale];
  return catalogExample({groups: [{id: 'climate', title: text.climate}], tileGroup: 'climate'}, (draft, update) => {
    const create = ({detail}: SectionCreateEvent) => {
      const id = `section-${draft.groups.length + 1}`;
      const title = `${section} ${draft.groups.length + 1}`;
      update({groups: [...draft.groups, {id, title}], tileGroup: detail.type === 'card' ? id : draft.tileGroup});
    };
    const view = sectionsViewState({label: text.dashboard, createSection: {label, dropLabel},
      items: draft.groups.map(({id, title}) => ({id, transferLabel: `${move} ${title}`}))});
    return html`<vyp-ha-sections-view .state=${view} data-vyp-ha-context="standalone" data-vyp-ha-theme=${theme}
      lang=${locale} dir=${args.rtl ? 'rtl' : 'ltr'} @ha-section-create-request=${create}
      @ha-section-card-transfer-request=${({detail}: SectionCardTransferEvent) => update({...draft, tileGroup: detail.toSectionId})}>
      ${draft.groups.map(({id, title}) => {
        const containsTile = draft.tileGroup === id;
        const items = containsTile ? [{id: 'heading'}, {id: 'tile', reorderLabel: moveClimate, rows: 1}] : [{id: 'heading'}];
        return html`<vyp-ha-sections slot=${id} .state=${sectionsState({items, layout: args.masonry ? 'masonry' : 'grid'})}>
          <vyp-ha-heading slot="heading" .state=${headingState({id, label: title})}></vyp-ha-heading>
          ${containsTile ? html`<vyp-ha-tile slot="tile" .state=${tileState({id: 'climate-tile', label: text.climate,
            display: stateDisplayState({locale, state: {kind: 'text', value: text.temperature}})})}></vyp-ha-tile>` : nothing}
        </vyp-ha-sections>`;
      })}
    </vyp-ha-sections-view>`;
  });
};

const sidebarCopy = {
  en: {dashboard: 'Home overview', content: 'Main', sidebar: 'Side cards', mainCard: 'Living room', sideCard: 'Entry',
    mainState: '21 °C', sideState: 'Door closed', navigation: 'Home navigation', open: 'Open navigation', close: 'Close navigation'},
  es: {dashboard: 'Resumen del hogar', content: 'Principal', sidebar: 'Tarjetas laterales', mainCard: 'Salón', sideCard: 'Entrada',
    mainState: '21 °C', sideState: 'Puerta cerrada', navigation: 'Navegación del hogar', open: 'Abrir menú', close: 'Cerrar menú'},
  ar: {dashboard: 'نظرة عامة على المنزل', content: 'رئيسي', sidebar: 'بطاقات جانبية', mainCard: 'غرفة المعيشة', sideCard: 'المدخل',
    mainState: '٢١ °م', sideState: 'الباب مغلق', navigation: 'التنقل في المنزل', open: 'فتح القائمة', close: 'إغلاق القائمة'},
};

export const renderDashboardSidebar = (args: SectionsArgs, context: {globals: Record<string, unknown>}) => {
  const settings = catalogSettings(context.globals);
  const locale = args.sidebarLanguage === 'ar' ? 'ar' : settings.locale;
  const text = sidebarCopy[locale];
  const direction = locale === 'ar' || args.rtl ? 'rtl' : 'ltr';
  return catalogExample<{panel: SectionsViewPanel; drawerOpen: boolean}>({panel: 'content', drawerOpen: false}, (draft, update) => {
    const shell = shellState({title: text.dashboard, context: 'standalone', sidebarTitle: 'Home Assistant',
      navigationLabel: text.navigation, openLabel: text.open, closeLabel: text.close, drawerOpen: draft.drawerOpen});
    const state = sectionsViewState({label: text.dashboard, maxColumns: 3, items: [{id: 'main', columns: 2}],
      sidebar: {slot: 'dashboard-side', activePanel: draft.panel, hidden: args.sidebarMode === 'hidden',
        contentLabel: args.sidebarMode === 'stack' ? '' : text.content, sidebarLabel: text.sidebar}});
    function cards(id: string, title: string, value: string, columns = SECTION_COLUMNS) {
      return html`<vyp-ha-sections slot=${id} .state=${sectionsState({columns, layout: args.masonry ? 'masonry' : 'grid',
        items: [{id: 'heading'}, {id: 'tile', rows: 1}]})}>
        <vyp-ha-heading slot="heading" .state=${headingState({id, label: title})}></vyp-ha-heading>
        <vyp-ha-tile slot="tile" .state=${tileState({id, label: title,
          display: stateDisplayState({locale, state: {kind: 'text', value}})})}></vyp-ha-tile>
      </vyp-ha-sections>`;
    }
    return html`<vyp-ha-app-shell data-vyp-ha-theme=${settings.theme} lang=${locale} dir=${direction}
      style="inline-size:100vw;margin-inline:calc((100% - 100vw) / 2)" .state=${shell}
      @ha-shell-request=${({detail}: ShellRequestEvent) => update({...draft, drawerOpen: detail.open})}>
      <vyp-ha-list slot="sidebar" .state=${listState({label: text.navigation, items: [
        {id: 'overview', label: text.dashboard, href: '#dashboard-sidebar', current: true},
      ]})}></vyp-ha-list>
      <vyp-ha-sections-view id="dashboard-sidebar" style="min-block-size:calc(100dvh - 56px);--ha-sections-view-switch-selected-background:#006787" .state=${state}
        @ha-sections-view-panel-change=${({detail}: SectionsViewPanelChangeEvent) => update({...draft, panel: detail.panel})}>
        ${cards('main', text.mainCard, text.mainState, 2 * SECTION_COLUMNS)}
        ${cards('dashboard-side', text.sideCard, text.sideState)}
      </vyp-ha-sections-view>
    </vyp-ha-app-shell>`;
  });
};

interface EditorDraft {
  manual: {columns: number; rows: number};
  recommended: boolean;
  auto: boolean;
  full: boolean;
  precise: boolean;
}

export const renderSizeEditor = (args: SectionsArgs, context: {globals: Record<string, unknown>}) => {
  const {locale, theme} = catalogSettings(context.globals);
  const {recommended, dimensions, ...labels} = editorCopy[locale];
  const preferred = {columns: 6, rows: 2};
  const initial: EditorDraft = {manual: preferred, recommended: true, auto: false, full: false, precise: false};
  return catalogExample(initial, (draft, update) => {
    const size: SectionCardSize = draft.recommended ? preferred : {
      columns: draft.full ? 'full' : draft.manual.columns,
      rows: draft.auto ? 'auto' : draft.manual.rows,
    };
    const apply = ({size, precise, reason}: SectionSizeRequest) => {
      if (reason === 'precision') {
        update({...draft, precise});
        return;
      }
      update({recommended: false, precise, full: size.columns === 'full', auto: size.rows === 'auto', manual: {
        columns: size.columns === 'full' ? draft.manual.columns : size.columns,
        rows: size.rows === 'auto' ? draft.manual.rows : size.rows,
      }});
    };
    const switchRow = (key: 'recommended' | 'auto' | 'full', label: string, checked: boolean, support?: string) =>
      html`<div class="size-option" style="display:flex; align-items:center; justify-content:space-between; gap:8px; min-block-size:64px;">
        <div>${label}${support ? html`<div style="color:var(--secondary-text-color)">${support}</div>` : nothing}</div>
        <vyp-ha-switch .state=${switchState({label, labelHidden: true})} .checked=${checked}
          @ha-switch-request=${({detail}: SwitchChangeEvent) => update({...draft, recommended: false, [key]: detail.checked})}>
        </vyp-ha-switch>
      </div>`;
    return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${theme} lang=${locale} dir=${args.rtl ? 'rtl' : nothing}
      style="max-inline-size:490px; padding-block-start:18px;">
      ${switchRow('recommended', recommended, draft.recommended, dimensions)}
      ${switchRow('auto', labels.autoHeight, size.rows === 'auto')}
      ${switchRow('full', labels.fullWidth, size.columns === 'full')}
      <vyp-ha-section-size-picker
        .state=${sectionSizePickerState({size, precise: draft.precise, autoRows: preferred.rows, labels})}
        @ha-section-size-request=${(event: SectionSizeEvent) => apply(event.detail)}>
      </vyp-ha-section-size-picker>
    </section>`;
  });
};

export const renderExample = (controls: SectionsArgs, context: {globals: Record<string, unknown>}) => catalogExample(controls, args => {
  const settings = catalogSettings(context.globals);
  const text = copy[settings.locale];
  if (args.view) {
    const groups = [
      {id: 'climate', title: text.climate, details: text.temperature, columns: 1, rows: 2},
      {id: 'lighting', title: text.lighting, details: text.lights, columns: 4, rows: 1},
      {id: 'energy', title: text.energy, details: text.usage, columns: 1, rows: 1},
      {id: 'entry', title: text.security, details: text.door, columns: 1, rows: 1},
    ];
    const view = sectionsViewState({label: text.dashboard, items: groups.map(({id, columns, rows}) => ({id, columns, rows})), layout: args.dense ? 'dense' : 'grid'});
    return html`<vyp-ha-sections-view .state=${view} data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme}
      lang=${settings.locale} dir=${args.rtl ? 'rtl' : nothing}>
      ${groups.map(({id, title, details, columns, rows}) => html`
        <vyp-ha-sections slot=${id} .state=${sectionsState({columns: columns * SECTION_COLUMNS,
          layout: args.masonry ? 'masonry' : 'grid', items: [{id: 'heading'}, {id: 'tile', rows}]})}>
          <vyp-ha-heading slot="heading" .state=${headingState({id, label: title})}></vyp-ha-heading>
          <vyp-ha-tile slot="tile" .state=${tileState({id, label: title, layout: rows === 2 ? 'vertical' : 'horizontal',
            display: stateDisplayState({locale: settings.locale, state: {kind: 'text', value: details}})})}></vyp-ha-tile>
        </vyp-ha-sections>`)}
    </vyp-ha-sections-view>`;
  }
  const cards = [
    {id: 'climate', label: text.climate, details: text.temperature, columns: 6, compactColumns: 12, rows: 3},
    {id: 'lighting', label: text.lighting, details: text.lights, columns: 6, compactColumns: 12, rows: 2},
    {id: 'energy', label: text.energy, details: text.usage, columns: 6, compactColumns: 12, rows: 2},
    {id: 'entry', label: text.security, details: text.door, columns: 6, compactColumns: 12, rows: 2},
  ];
  const state = sectionsState({
    label: text.dashboard,
    columns: args.double ? 24 : 12,
    layout: args.masonry ? 'masonry' : 'grid',
    items: cards.map(({id, columns, compactColumns, rows}, index) => ({
      id, columns: args.double && index === 0 ? 18 : columns, compactColumns, rows,
    })),
  });
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} lang=${settings.locale} dir=${args.rtl ? 'rtl' : nothing}>
    <h2>${text.dashboard}</h2>
    <vyp-ha-sections .state=${state} style=${args.compact ? 'max-inline-size: 320px' : nothing}>
      ${cards.map(card => html`<vyp-ha-card slot=${card.id} .state=${cardState({title: card.label, headingLevel: 3})}>${card.details}</vyp-ha-card>`)}
    </vyp-ha-sections>
  </section>`;
});
