import {html, type TemplateResult} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {feedbackState, type FeedbackTone} from '@vypdev/ha-ui/feedback-contracts';
import {entityPickerState} from '@vypdev/ha-ui/picker-contracts';
import type {PickerEvent} from '@vypdev/ha-ui/picker';
import {numberFieldState} from '@vypdev/ha-ui/number-field-contracts';
import type {NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import {selectState, type SelectValue} from '@vypdev/ha-ui/select-contracts';
import type {SelectValueEvent} from '@vypdev/ha-ui/select';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
import {visibilityEditorState} from '@vypdev/ha-ui/visibility-contracts';
import type {VisibilityEditorEvent} from '@vypdev/ha-ui/visibility';
import {examplePowerReading, tileExampleEntities, type TilePreview} from './tile-configuration.js';
import {renderContextFields} from './tile-visibility-context-fields.js';
import {renderServerFields} from './tile-visibility-server-fields.js';
import type {ServerConditionEvaluator} from './tile-visibility-server-demo.js';
import {registerTileTemplateEditor} from './tile-template-editor.js';
import type {ViewerContext} from './tile-visibility-context.js';
import {evaluateTileRule, evaluateTileVisibility, isContextRule, isLogicalRule, isServerRule, ruleKinds, updateTileRules,
  type NumericBound, type NumericVisibilityRule, type TileVisibilityRule, type VisibilityOutcome, type VisibilityReadings} from './tile-visibility-rules.js';

const copy = {
  en: {
    entity: 'Entity', selectEntity: 'Select an entity', value: 'State', attribute:'Attribute', stateValue:'Entity state',
    above: 'Above', below: 'Below', comparison: 'Match', is: 'Is equal to', 'is-not': 'Is not equal to',
    lower: 'Lower limit', upper: 'Upper limit', fixedNumber: 'Fixed number', entityValue: 'Value of an entity',
    floor: 'Reading floor', ceiling: 'Reading ceiling', templateResult: 'Condition result', templatePending: 'This expression is evaluated in Home Assistant.',
    state: 'Entity state', numeric_state: 'Numeric entity state', numericRow:'Numeric state', and: 'And', or: 'Or', not: 'Not',
    screen:'Screen', time:'Time', user:'User', location:'Location', template:'Template', sun:'Sun', zone:'Zone', device:'Device',
    brightness: 'Brightness', voltage:'Voltage', empty:'No visibility conditions are set',
    labels: {add:'Add condition', actions:'Condition actions', duplicate:'Duplicate', remove:'Delete', earlier:'Move up', later:'Move down'},
    status: {
      visible: ['Condition passes', 'Current visibility: Visible', 'All visibility conditions are met'],
      hidden: ['Condition did not pass', 'Current visibility: Hidden', 'Not all visibility conditions are met'],
      unknown: ['Condition has not been evaluated', 'Current visibility: Unknown', 'Waiting for the result of one or more conditions'],
      invalid: ['The condition is not valid.', 'Invalid configuration', 'One or more conditions have an invalid configuration'],
    },
  },
  es: {
    entity: 'Entidad', selectEntity: 'Selecciona una entidad', value: 'Estado', attribute:'Atributo', stateValue:'Estado de la entidad',
    above: 'Por encima de', below: 'Por debajo de', comparison: 'Coincidencia', is: 'Es igual a', 'is-not': 'No es igual a',
    lower: 'Límite inferior', upper: 'Límite superior', fixedNumber: 'Número fijo', entityValue: 'Valor de una entidad',
    floor: 'Límite inferior de lectura', ceiling: 'Límite superior de lectura', templateResult: 'Resultado de la condición', templatePending: 'Esta expresión se evalúa en Home Assistant.',
    state: 'Estado de la entidad', numeric_state: 'Entidad de estado numérico', numericRow:'Estado numérico', and: 'Y', or: 'O', not: 'No',
    screen:'Pantalla', time:'Hora', user:'Usuario', location:'Ubicación', template:'Plantilla', sun:'Sol', zone:'Zona', device:'Dispositivo',
    brightness: 'Brillo', voltage:'Tensión', empty:'No se han establecido condiciones de visibilidad.',
    labels: {add:'Añadir condición', actions:'Menú de la condición', duplicate:'Duplicar', remove:'Eliminar', earlier:'Mover hacia arriba', later:'Mover hacia abajo',
      drag:'Mover', dragInstructions:'Pulsa Espacio y después Arriba o Abajo para mover una condición. Pulsa Escape para salir.'},
    status: {
      visible: ['La condición pasó', 'Visibilidad actual: Visible', 'Se cumplen las condiciones de visibilidad.'],
      hidden: ['La condición no pasó', 'Visibilidad actual: Oculta', 'Hay condiciones sin cumplir.'],
      unknown: ['La condición aún no se ha evaluado', 'Visibilidad actual: Desconocida', 'Esperando el resultado de una condición o entidad.'],
      invalid: ['La condición no es válida.', 'Configuración no válida', 'Una o más condiciones tienen una configuración no válida.'],
    },
  },
};

const tone: Readonly<Record<VisibilityOutcome, FeedbackTone>> = {
  visible:'success', hidden:'warning', unknown:'info', invalid:'error',
};

const optionIcons = {
  location:'M12 2A7 7 0 0 0 5 9C5 14 12 22 12 22S19 14 19 9A7 7 0 0 0 12 2ZM12 6A3 3 0 1 1 12 12A3 3 0 0 1 12 6Z',
  screen:'M2 3H22V17H14V20H18V22H6V20H10V17H2ZM4 5V15H20V5Z',
  time:'M12 2A10 10 0 1 0 12 22A10 10 0 0 0 12 2ZM12 4A8 8 0 1 1 12 20A8 8 0 0 1 12 4ZM11 6H13V11L17 14L16 16L11 12Z',
  user:'M12 3A4 4 0 1 1 12 11A4 4 0 0 1 12 3ZM4 21V17C4 11 20 11 20 17V21Z',
  template:'M2 5H22V19H2ZM4 7V17H20V7ZM10 8L6 12L10 16L11 15L8 12L11 9ZM14 8L13 9L16 12L13 15L14 16L18 12Z',
  sun:'M11 1H13V4H11ZM11 20H13V23H11ZM1 11H4V13H1ZM20 11H23V13H20ZM12 6A6 6 0 1 1 12 18A6 6 0 0 1 12 6ZM3 4L4 3L7 6L6 7ZM17 18L18 17L21 20L20 21ZM17 6L20 3L21 4L18 7ZM3 20L6 17L7 18L4 21Z',
  zone:'M12 2A10 10 0 1 1 12 22A10 10 0 0 1 12 2ZM12 4A8 8 0 1 0 12 20A8 8 0 0 0 12 4ZM12 8A4 4 0 1 1 12 16A4 4 0 0 1 12 8Z',
  device:'M6 2H18V22H6ZM8 4V20H16V4ZM10 16H14V18H10Z',
  state:'M3 19H5V9H3ZM7 19H9V5H7ZM11 19H13V12H11ZM15 19H17V7H15ZM19 19H21V3H19Z',
  numeric_state:'M7 3H9L8 9H14L15 3H17L16 9H21V11H15.67L15 15H20V17H14.67L14 21H12L12.67 17H6.67L6 21H4L4.67 17H1V15H5L5.67 11H2V9H6ZM7.67 11L7 15H13L13.67 11Z',
  and:'M3 4H12A8 8 0 0 1 12 20H3ZM5 6V18H12A6 6 0 0 0 12 6Z',
  or:'M3 4H10C16 4 20 8 22 12C20 16 16 20 10 20H3C7 16 7 8 3 4ZM6.8 6C8.5 9.5 8.5 14.5 6.8 18H10C14.3 18 17.6 15.4 19.7 12C17.6 8.6 14.3 6 10 6Z',
  not:'M4 3L19 12L4 21ZM6 6.5V17.5L15 12ZM21 10A2 2 0 1 1 21 14A2 2 0 0 1 21 10Z',
};

type Locale = keyof typeof copy;

export function tileVisibilityReadings(preview: TilePreview): VisibilityReadings {
  return {
    'light.reading': {state:preview.level === 0 ? 'off' : 'on', attributes:{brightness:preview.level}},
    'sensor.power': {state:String(examplePowerReading), attributes:{voltage:230.4}},
    'input_number.fixture_floor': {state:'20', attributes:{}},
    'input_number.fixture_ceiling': {state:'30', attributes:{}},
  };
}

function select<T extends SelectValue | null>(label: string, value: T, options: readonly {value:T; label:string}[],
  change: (next: T) => void, disabled = false) {
  return html`<vyp-ha-select .state=${selectState({label, options, mode:'dropdown', clearable:false, placeholder:label})}
    .value=${value} .disabled=${disabled}
    @ha-select-request=${(event: SelectValueEvent) => change(event.detail.value as T)}></vyp-ha-select>`;
}

interface VisibilityPanel {
  readonly locale: Locale;
  readonly rules: readonly TileVisibilityRule[];
  readonly readings: VisibilityReadings;
  readonly viewer?: ViewerContext;
  readonly evaluateServer?: ServerConditionEvaluator;
  readonly freshId: string;
  readonly update: (next: readonly TileVisibilityRule[]) => void;
}

export function renderTileVisibility(panel: VisibilityPanel) {
  const {locale, rules, readings, viewer, evaluateServer, freshId, update} = panel;
  const text = copy[locale];
  const entities = tileExampleEntities(locale);
  const numericEntities = [...entities.filter(entity => entity.id === 'sensor.power').map(({id,label}) => ({id,label})),
    {id:'input_number.fixture_floor',label:text.floor}, {id:'input_number.fixture_ceiling',label:text.ceiling}];
  const options = ruleKinds.map(kind => ({id:kind, label:text[kind], iconPath:optionIcons[kind]}));
  const attrLabels: Readonly<Record<string, string>> = {brightness:text.brightness, voltage:text.voltage};

  function renderBound(rule: NumericVisibilityRule, key: NumericBound, change: (next: NumericVisibilityRule) => void) {
    const value = rule[key];
    const usesEntity = typeof value === 'string' || (value === null && rule.entityLimits?.[key] === true);
    const pickerOptions = typeof value === 'string' && !numericEntities.some(entry => entry.id === value)
      ? [...numericEntities,{id:value,label:value}] : numericEntities;
    return html`<div class="visibility-numeric-bound">
      <vyp-ha-radio-group .state=${radioGroupState({label:key === 'above' ? text.lower : text.upper, appearance:'cards', columns:2,
        options:[{value:'fixed',label:text.fixedNumber},{value:'entity',label:text.entityValue}]})}
        .value=${usesEntity ? 'entity' : 'fixed'} @ha-radio-group-request=${(event: RadioValueEvent) => {
          const entity = event.detail.value === 'entity';
          change({...rule, [key]:null, entityLimits:{...rule.entityLimits,[key]:entity}});
        }}></vyp-ha-radio-group>
      ${usesEntity ? html`<vyp-ha-picker .state=${entityPickerState({label:text[key],locale,value:typeof value === 'string' ? value : null,
        options:pickerOptions, labels:{placeholder:text.selectEntity}})}
        @ha-picker-request=${(event: PickerEvent) => change({...rule,[key]:event.detail.value})}></vyp-ha-picker>` :
        html`<vyp-ha-number-field .state=${numberFieldState({label:text[key],step:'any',hideSpinButtons:true})}
          .value=${typeof value === 'number' ? value : null}
          @ha-number-value-request=${(event: NumberFieldEvent) => change({...rule,[key]:event.detail.value})}></vyp-ha-number-field>`}
    </div>`;
  }

  const renderRules = (ruleList: readonly TileVisibilityRule[], apply: VisibilityPanel['update'], top: boolean): TemplateResult => {
    const outcome = evaluateTileVisibility(ruleList, readings, viewer, evaluateServer);
    const [, title, message] = text.status[outcome];
    const summary = top ? feedbackState({kind:'notice', tone:tone[outcome], title, message:ruleList.length ? message : text.empty}) : null;
    return html`<vyp-ha-visibility-editor .state=${visibilityEditorState({
      labels:text.labels, options, summary, rows:ruleList.map(rule => {
        const status = evaluateTileRule(rule, readings, viewer, evaluateServer);
        return {id:rule.id, expanded:rule.expanded, label:rule.condition === 'numeric_state' ? text.numericRow : text[rule.condition],
          status:text.status[status][0], tone:tone[status]};
      }),
    })} @ha-visibility-request=${(event: VisibilityEditorEvent) => {
      if (event.composedPath()[0] !== event.currentTarget) return;
      event.stopPropagation();
      apply(updateTileRules(ruleList, event.detail, freshId));
    }}>
      ${repeat(ruleList, rule=>rule.id, (rule): TemplateResult => {
        const change = (next: TileVisibilityRule) => apply(ruleList.map(previous => previous === rule ? next : previous));
        return html`<div slot=${'condition-' + rule.id} class="tile-visibility-fields">${renderFields(rule, change)}</div>`;
      })}
    </vyp-ha-visibility-editor>`;
  };

  function renderFields(rule: TileVisibilityRule, change: (next: TileVisibilityRule) => void): TemplateResult {
    if (isLogicalRule(rule)) return renderRules(rule.conditions, conditions => change({...rule, conditions}), false);
    if (isContextRule(rule)) return renderContextFields(rule, locale, change);
    if (isServerRule(rule)) return renderServerFields(rule,locale,evaluateServer?.(rule)??'unknown',change);
    const picker = html`<vyp-ha-picker .state=${entityPickerState({label:text.entity, locale, value:rule.entity_id,
      options:entities.map(({id,label,description,iconPath})=>({id,label,description,iconPath})),
      labels:{placeholder:text.selectEntity}})}
      @ha-picker-request=${(event: PickerEvent) => {
        const entity_id = event.detail.value;
        change(rule.condition === 'state' ? {...rule, entity_id} : {...rule, entity_id, attribute:null});
      }}></vyp-ha-picker>`;
    if (rule.condition === 'state') {
      return html`${picker}
        ${select(text.comparison, rule.compare, [{value:'is',label:text.is},{value:'is-not',label:text['is-not']}],
          compare => change({...rule, compare}))}
        <vyp-ha-field .state=${textFieldState({label:text.value})} .value=${rule.value}
          @ha-value-request=${(event: FieldValueEvent) => {
            const value=Array.from(event.detail.value.toWellFormed()).slice(0,100).join('').replace(/[\u0000-\u001f\u007f-\u009f]/gu,'');
            change({...rule,value});
          }}></vyp-ha-field>`;
    }
    const attributes = Object.keys(rule.entity_id === null ? {} : readings[rule.entity_id]?.attributes ?? {});
    const choices = [{value:'',label:text.stateValue}, ...attributes.map(value => ({value, label:attrLabels[value] ?? value}))];
    registerTileTemplateEditor();
    const templateStatus = rule.testing ? evaluateTileRule(rule, readings, viewer, evaluateServer) : 'unknown';
    return html`${picker}
      ${select(text.attribute, rule.entity_id === null ? null : rule.attribute ?? '', choices,
        attribute=>change({...rule,attribute:attribute || null}), rule.entity_id === null)}
      ${renderBound(rule, 'above', change)}
      ${renderBound(rule, 'below', change)}
      <div class="visibility-template">
        <vyp-catalog-template-editor .value=${rule.value_template ?? ''} .locale=${locale} .optional=${true} .testing=${rule.testing ?? false}
          .change=${(value_template: string) => change({...rule,value_template})}
          .toggleTesting=${() => change({...rule,testing:!rule.testing})}></vyp-catalog-template-editor>
        ${rule.testing ? html`<output aria-label=${text.templateResult}>${templateStatus === 'unknown'
          ? text.templatePending : text.status[templateStatus][0]}</output>` : ''}
      </div>`;
  }

  return html`<div slot="visibility" class="tile-visibility">
    <style>
      vyp-ha-section-card-editor .tile-visibility vyp-ha-picker,
      vyp-ha-section-card-editor .tile-visibility vyp-ha-select {
        --vyp-ha-text-secondary: light-dark(var(--secondary-text-color,#5e5e5e),
          color-mix(in srgb, var(--secondary-text-color,#9b9b9b) 90%, white));
      }
      .tile-visibility-fields {display:grid; gap:var(--ha-space-3,12px);}
      .tile-visibility-fields > vyp-ha-number-field {margin-inline:var(--ha-space-5,20px);}
      .tile-visibility .visibility-numeric-bound {display:grid; min-inline-size:0; gap:var(--ha-space-3,12px);}
      .tile-visibility .visibility-options {border:0; min-inline-size:0; margin:0; padding:0; display:grid;}
      .tile-visibility .visibility-options legend {margin-block-end:var(--ha-space-2,8px);}
      .tile-visibility .visibility-time {display:grid; gap:var(--ha-space-6,24px); margin-inline:var(--ha-space-1,4px);}
      .tile-visibility .visibility-time vyp-ha-time-field::part(label) {font-size:var(--ha-font-size-m,14px); padding-inline-start:0;}
      .tile-visibility .visibility-time vyp-ha-time-field {--ha-input-padding-bottom:0px;}
      .tile-visibility .visibility-location-condition {display:grid; gap:var(--ha-space-2,8px); padding-inline:var(--ha-space-1,4px);}
      .tile-visibility .visibility-location {display:grid; gap:var(--ha-space-6,24px);}
      .tile-visibility .visibility-location-target {display:grid; gap:var(--ha-space-3,12px);}
      .tile-visibility .visibility-location-target vyp-ha-select::part(action) {margin-block-start:5px;}
      .tile-visibility .visibility-location-target vyp-ha-select::part(help) {
        margin-block-start:4px; padding-inline:0; font-size:var(--ha-font-size-s,12px);
        line-height:calc(4 / 3); letter-spacing:normal;
      }
      .tile-visibility .visibility-location vyp-ha-radio-group::part(option) {min-block-size:75.6px;}
      .tile-visibility .visibility-location vyp-ha-switch::part(hint) {
        margin-block-start:-6.4px; margin-inline-start:calc(var(--ha-switch-width,48px) + var(--ha-space-2,8px));
        font-size:var(--ha-font-size-m,14px); line-height:1.6;
      }
      .tile-visibility .visibility-target-label {margin:0;}
      .tile-visibility .visibility-template {display:grid; gap:var(--ha-space-3,12px); padding-inline:var(--ha-space-5,20px);}
      .tile-visibility .visibility-server-form {display:grid; gap:var(--ha-space-6,24px); padding-inline:var(--ha-space-5,20px);}
      .tile-visibility .visibility-sun {gap:var(--ha-space-4,16px);}
      .tile-visibility .visibility-sun-boundary, .tile-visibility .visibility-sun-offset {display:grid;}
      .tile-visibility .visibility-sun-boundary {gap:var(--ha-space-6,24px);}
      .tile-visibility .visibility-sun-offset > p {margin:0;}
      .tile-visibility .visibility-duration {
        border:0; margin:var(--ha-space-2,8px) 0 0; padding:0; min-inline-size:0; display:grid;
        grid-template-columns:repeat(auto-fit,minmax(min(88px,100%),1fr)); gap:var(--ha-space-2,8px);
      }
      .tile-visibility .visibility-person {display:flex; align-items:center; gap:var(--ha-space-2,8px);}
      .tile-visibility .visibility-person vyp-ha-checkbox {flex:1; min-inline-size:0;}
      .tile-visibility .visibility-person vyp-ha-checkbox::part(row) {min-block-size:44px;}
      .tile-visibility .visibility-person span {
        display:grid; place-items:center; flex:0 0 32px; block-size:32px; border-radius:50%;
        color:var(--primary-text-color); background:var(--secondary-background-color);
      }
    </style>
    ${renderRules(rules,update,true)}
  </div>`;
}
