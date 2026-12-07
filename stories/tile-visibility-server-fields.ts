import {html, nothing} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {numberFieldState} from '@vypdev/ha-ui/number-field-contracts';
import type {NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {entityPickerState,genericPickerState} from '@vypdev/ha-ui/picker-contracts';
import type {PickerEvent} from '@vypdev/ha-ui/picker';
import {radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import {selectState,type SelectValue} from '@vypdev/ha-ui/select-contracts';
import type {SelectValueEvent} from '@vypdev/ha-ui/select';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import type {TextAreaValueEvent} from '@vypdev/ha-ui/textarea';
import {demoDevices,demoZones,zoneEntities,type ServerVisibility} from './tile-visibility-server-demo.js';
import {sunMode,withSunMode,type SunBoundary,type SunEvent,type SunMode} from './tile-visibility-server-rules.js';
import type {ServerTileRule} from './tile-visibility-rules.js';

const copy = {
  en:{
    template:'Template value', enableTest:'Enable testing', stopTest:'Disable testing', result:'Template result',
    pending:'Home Assistant is needed to evaluate this expression.',
    sunMode:'Condition type', before:'Before', after:'After', between:'Between', sunrise:'Sunrise', sunset:'Sunset',
    beforeOffset:'Time before (optional)', afterOffset:'Time after (optional)', none:'No offset',
    negative:'Earlier', positive:'Later', hours:'Hours', minutes:'Minutes', seconds:'Seconds',
    locationEntity:'Entity with location', zone:'Zone', chooseEntity:'Select an entity', clear:'Clear',
    device:'Device', chooseDevice:'Select a device', capability:'Condition', chooseCondition:'Select a condition',
    noConditions:'No conditions available',
  },
  es:{
    template:'Valor de la plantilla', enableTest:'Activar las pruebas', stopTest:'Desactivar las pruebas', result:'Resultado de la plantilla',
    pending:'Esta expresión se evalúa en Home Assistant.',
    sunMode:'Tipo de condición', before:'Antes de', after:'Después de', between:'Entre', sunrise:'Amanecer', sunset:'Puesta de sol',
    beforeOffset:'Tiempo antes (opcional)', afterOffset:'Tiempo después (opcional)', none:'Sin desfase',
    negative:'Más temprano', positive:'Más tarde', hours:'Horas', minutes:'Minutos', seconds:'Segundos',
    locationEntity:'Entidad con la ubicación', zone:'Zona', chooseEntity:'Selecciona una entidad', clear:'Borrar',
    device:'Dispositivo', chooseDevice:'Selecciona un dispositivo', capability:'Condición', chooseCondition:'Selecciona una condición',
    noConditions:'No hay condiciones',
  },
};

function dropdown<T extends SelectValue>(label: string, value: T | null, options: readonly {value:T; label:string; disabled?:boolean}[],
  change: (value: T) => void, placeholder = label, disabled = false) {
  return html`<vyp-ha-select .state=${selectState({label, options, mode:'dropdown', clearable:false, placeholder})}
    .value=${value} .disabled=${disabled} @ha-select-request=${(event: SelectValueEvent) => change(event.detail.value as T)}></vyp-ha-select>`;
}

type Text = typeof copy[keyof typeof copy];

function renderOffset(label: string, duration: number | null, text: Text, update: (value: number | null) => void) {
  const negative = duration !== null && (duration < 0 || Object.is(duration, -0));
  const sign = negative ? -1 : 1;
  const magnitude = Math.abs(duration ?? 0);
  const values = [Math.floor(magnitude/3600), Math.floor(magnitude%3600/60), magnitude%60];
  const weights = [3600,60,1];
  return html`<div class="visibility-sun-offset"><p aria-hidden="true">${label}</p>
    ${dropdown(label, duration === null ? 'none' : negative ? 'negative' : 'positive',
    (['none','negative','positive'] as const).map(value => ({value,label:text[value]})),
    mode => update(mode === 'none' ? null : magnitude*(mode === 'negative' ? -1 : 1)))}
    ${duration === null ? nothing : html`<fieldset class="visibility-duration"><legend>${label}</legend>
      ${([text.hours,text.minutes,text.seconds]).map((unit,index) => html`<vyp-ha-number-field
        .state=${numberFieldState({label:unit,min:0,max:index===0?null:59,step:index===2?'any':1,hideSpinButtons:true})}
        .value=${values[index]} @ha-number-value-request=${(event: NumberFieldEvent) => {
          const value = event.detail.value ?? 0;
          update((magnitude + (value-values[index])*weights[index])*sign);
        }}></vyp-ha-number-field>`)}
    </fieldset>`}</div>`;
}

export function renderServerFields(rule: ServerTileRule, locale: keyof typeof copy, status: ServerVisibility,
  change: (next: ServerTileRule) => void) {
  const text = copy[locale];
  switch (rule.condition) {
    case 'template': return html`<div class="visibility-template">
      <vyp-ha-textarea .state=${textAreaState({label:text.template,rows:2,placeholder:'{{ ... }}',maxLength:8192,resize:'vertical',required:true})}
        .value=${rule.value_template} @ha-value-request=${(event: TextAreaValueEvent) => change({...rule,value_template:event.detail.value})}>
      </vyp-ha-textarea>
      <vyp-ha-button .state=${buttonState({label:rule.testing?text.stopTest:text.enableTest,variant:'plain',pressed:rule.testing})}
        @ha-press-request=${() => change({...rule,testing:!rule.testing})}></vyp-ha-button>
      ${rule.testing ? html`<output aria-label=${text.result}>${status === 'unknown' ? text.pending : String(status === 'visible')}</output>` : nothing}
    </div>`;
    case 'sun': {
      const directionOptions = (['before','after','between'] as const).map(value => ({value,label:text[value]}));
      const events = (['sunrise','sunset'] as const).map(value => ({value,label:text[value]}));
      const form = (direction: SunBoundary, selected: SunEvent) => {
        const key = direction === 'before' ? 'before_offset' : 'after_offset';
        const label = direction === 'before' ? text.beforeOffset : text.afterOffset;
        return html`<div class="visibility-sun-boundary">
          <vyp-ha-radio-group .state=${radioGroupState({label:text[direction],options:events})}
            .value=${selected} @ha-radio-group-request=${(event: RadioValueEvent) => change({...rule,[direction]:event.detail.value as SunEvent})}>
          </vyp-ha-radio-group>
          ${renderOffset(label,rule[key],text,value=>change({...rule,[key]:value}))}
        </div>`;
      };
      return html`<div class="visibility-server-form visibility-sun">
        ${dropdown(text.sunMode,sunMode(rule),directionOptions, mode => change({...rule,...withSunMode(rule,mode as SunMode)}))}
        ${rule.after ? form('after',rule.after) : nothing}
        ${rule.before ? form('before',rule.before) : nothing}
      </div>`;
    }
    case 'zone': return html`<div class="visibility-server-form">
      ${([['entity_id',text.locationEntity,zoneEntities],['zone',text.zone,demoZones]] as const).map(([field,label,choices]) => html`
        <vyp-ha-picker .state=${entityPickerState({label,locale,value:rule[field]||null,labels:{placeholder:text.chooseEntity,clear:text.clear+' '+label},
          options:choices.map(entry=>({id:entry.id,label:entry[locale]}))})}
          @ha-picker-request=${(event: PickerEvent) => change({...rule,[field]:event.detail.value??''})}></vyp-ha-picker>`)}
    </div>`;
    case 'device': {
      const device = demoDevices.find(entry => entry.id === rule.device_id);
      const capabilities = device?.conditions ?? [];
      const typed: {value:string; label:string; disabled?:boolean}[] = capabilities.map(({type, [locale]:label}) => ({value:type,label}));
      const current = capabilities.find(option => option.type === rule.capability.type && option.domain === rule.capability.domain
        && option.entity_id === rule.capability.entity_id);
      const unknown = !!rule.capability.type && !current;
      if (unknown) typed.push({value:'imported:'+rule.capability.type,label:rule.capability.type,disabled:true});
      return html`<div class="visibility-server-form">
        <vyp-ha-picker .state=${genericPickerState({label:text.device,locale,value:rule.device_id||null,
          labels:{placeholder:text.chooseDevice,clear:text.clear+' '+text.device},
          options:demoDevices.map(entry=>({id:entry.id,label:entry[locale]}))})}
          @ha-picker-request=${(event: PickerEvent) => change({...rule,device_id:event.detail.value??'',capability:{domain:'',type:''}})}>
        </vyp-ha-picker>
        ${dropdown(text.capability,unknown?'imported:'+rule.capability.type:rule.capability.type||null,typed, type => {
          const option = capabilities.find(entry => entry.type === type);
          if (option) change({...rule,capability:{domain:option.domain,type:option.type,entity_id:option.entity_id}});
        },typed.length ? text.chooseCondition : text.noConditions,!capabilities.length)}
      </div>`;
    }
  }
}
