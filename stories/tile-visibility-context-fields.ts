import {html, nothing} from 'lit';
import {checkboxState} from '@vypdev/ha-ui/checkbox-contracts';
import type {CheckboxChangeEvent} from '@vypdev/ha-ui/checkbox';
import {radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {timeFieldParts, timeFieldState} from '@vypdev/ha-ui/time-field-contracts';
import type {TimeFieldEvent} from '@vypdev/ha-ui/time-field';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
import {selectState} from '@vypdev/ha-ui/select-contracts';
import type {SelectValueEvent} from '@vypdev/ha-ui/select';
import {queryForScreens, screensForQuery, targetKeys, weekdays, type LocationTarget, type TargetKey} from './tile-visibility-context.js';
import type {ContextTileRule} from './tile-visibility-rules.js';

const copy = {
  en: {
    sizes:'Screen sizes', query:'Media query', screen:['Mobile','Tablet (min: 768px)','Desktop (min: 1024px)','Wide (min: 1280px)'],
    after:'After', before:'Before', weekdays:'Weekdays', users:'Users',
    people:{resident:'Home resident', family:'Family member', visitor:'Guest', tablet:'Wall tablet'},
    days:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
    zones:'Zones', target:'Add target', match:'Match', away:'Away', legacy:'Legacy zone names',
    any:'Any zone the person is in', anyDescription:'Includes passive zones and zones that are not the current person state.',
    active:'Zone that is shown as their state', activeDescription:'Matches the active zone. Passive zones never match.',
    targetHelp:'Matches the viewer’s person in a selected zone, or in one reached by label, area, or floor. Match controls which zones count.',
    awayHelp:'Also matches when the viewer’s person is away. Passive zones do not change their away state.',
    places:['Home','Office','Neighborhood (passive)','Study · Area','Ground floor · Floor','Nearby · Label'],
  },
  es: {
    sizes:'Tamaños de pantalla', query:'Consulta de medios', screen:['Móvil','Tableta (mín.: 768px)','Escritorio (mín.: 1024px)','Ancho (mín.: 1280px)'],
    after:'Después de', before:'Antes de', weekdays:'Días laborables', users:'Usuarios',
    people:{resident:'Residente de casa', family:'Familiar', visitor:'Invitado', tablet:'Tableta de pared'},
    days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],
    zones:'Zonas', target:'Añadir objetivo', match:'Coincidencia', away:'Ausente', legacy:'Nombres de zona anteriores',
    any:'Cualquier zona en la que se encuentre', anyDescription:'Incluye zonas pasivas y zonas que no sean el estado actual de la persona.',
    active:'Zona que aparece como su estado', activeDescription:'Coincide con la zona activa. Las zonas pasivas nunca coinciden.',
    targetHelp:'Coincide si la persona que está viendo el panel se encuentra en una zona elegida o en una zona de la etiqueta, área o planta seleccionada. El modo de coincidencia indica qué zonas cuentan.',
    awayHelp:'También coincide cuando la persona que está viendo el panel está fuera. Las zonas pasivas no cambian su estado de ausencia.',
    places:['Casa','Oficina','Barrio (pasiva)','Despacho · Área','Planta baja · Planta','Cerca · Etiqueta'],
  },
};

const targets: readonly (readonly [TargetKey, string])[] = [
  ['entity_id','zone.home'], ['entity_id','zone.office'], ['entity_id','zone.neighborhood'],
  ['area_id','study'], ['floor_id','ground'], ['label_id','nearby'],
];

function toggle<T>(values: readonly T[], item: T, checked: boolean): readonly T[] {
  return checked ? [...values, item] : values.filter(value => value !== item);
}

function check(label: string, checked: boolean, update: (checked: boolean) => void) {
  return html`<vyp-ha-checkbox .state=${checkboxState({label})} .checked=${checked}
    @ha-check-request=${(event: CheckboxChangeEvent) => update(event.detail.checked)}></vyp-ha-checkbox>`;
}

function choices<T extends string | number>(label: string, options: readonly {value:T; label:string}[],
  selected: readonly T[], update: (value: readonly T[]) => void) {
  return html`<vyp-ha-select .state=${selectState({label, options, mode:'list', multiple:true})} .value=${selected}
    @ha-select-request=${(event: SelectValueEvent) => update(event.detail.value as readonly T[])}></vyp-ha-select>`;
}

function targetSelection(target: LocationTarget | null): string[] {
  return targetKeys.flatMap(key => (target?.[key] ?? []).map(id => key + ':' + id));
}

export function renderContextFields(rule: ContextTileRule, locale: keyof typeof copy, change: (next: ContextTileRule) => void) {
  const text = copy[locale];
  switch (rule.condition) {
    case 'screen': {
      const selected = screensForQuery(rule.media_query);
      if (!selected) {
        return html`<vyp-ha-field .state=${textFieldState({label:text.query})} .value=${rule.media_query}
          @ha-value-request=${(event: FieldValueEvent) => change({...rule, media_query:event.detail.value.slice(0,512).toWellFormed()})}>
        </vyp-ha-field>`;
      }
      return choices(text.sizes,text.screen.map((label,value) => ({value,label})),selected,
        value => change({...rule,media_query:queryForScreens(value)}));
    }
    case 'time': return html`
      ${(['after','before'] as const).map(key => html`<vyp-ha-time-field
        .state=${timeFieldState({label:text[key],locale,clearable:true,precision:rule[key] === null ? 'minute' : timeFieldParts(rule[key]).precision})}
        .value=${rule[key]} @ha-time-value-request=${(event: TimeFieldEvent) => change({...rule,[key]:event.detail.value})}>
      </vyp-ha-time-field>`)}
      ${choices(text.weekdays,weekdays.map((value,index) => ({value,label:text.days[index]})),rule.weekdays,
        value => change({...rule,weekdays:value}))}`;
    case 'user': {
      const people = new Map<string,string>(Object.entries(text.people));
      for (const id of rule.users) if (!people.has(id)) people.set(id,id);
      return html`<fieldset class="visibility-options"><legend>${text.users}</legend>
        ${[...people].map(([value,label]) => html`<div class="visibility-person">
          <span aria-hidden="true">${label.split(' ').slice(0,2).map(word => word.charAt(0)).join('')}</span>
          ${check(label, rule.users.includes(value), checked => change({...rule, users:toggle(rule.users,value,checked)}))}</div>`)}
      </fieldset>`;
    }
    case 'location': {
      const selected = targetSelection(rule.target);
      const options = new Map(targets.map(([key,id], index) => [key + ':' + id,text.places[index]]));
      for (const id of selected) if (!options.has(id)) options.set(id,id);
      return html`<div class="visibility-location"><div class="visibility-location-target">
        <p class="visibility-target-label">${text.zones}</p>
        ${rule.locations ? html`<p>${text.legacy} · ${rule.locations.join(', ')}</p>` : nothing}
        <vyp-ha-select .state=${selectState({label:text.target,multiple:true,mode:'dropdown',chipLayout:'inline',
          searchLabel:locale === 'es' ? 'Buscar objetivos' : 'Search targets',
          searchPlaceholder:locale === 'es' ? 'Buscar' : 'Search', closeLabel:locale === 'es' ? 'Cerrar' : 'Close',
          options:[...options].map(([value,label])=>({value,label}))})} .value=${selected}
          @ha-select-request=${(event: SelectValueEvent) => {
            const values = event.detail.value as readonly string[];
            const target = Object.fromEntries(targetKeys.map(key => {
              const prefix = key + ':';
              return [key, values.filter(value => value.startsWith(prefix)).map(value => value.slice(prefix.length))] as const;
            }).filter(([, values]) => values.length));
            change({...rule,locations:null,target:{...target, ...(rule.target?.exclude && {exclude:rule.target.exclude})}});
          }}></vyp-ha-select>
        <p class="visibility-help">${text.targetHelp}</p></div>
        <vyp-ha-radio-group .state=${radioGroupState({label:text.match,appearance:'cards',columns:1,options:[
          {value:'any_zone',label:text.any,description:text.anyDescription},
          {value:'active_zone',label:text.active,description:text.activeDescription},
        ]})} .value=${rule.match_mode} @ha-radio-group-request=${(event: RadioValueEvent) => {
          change({...rule,match_mode:event.detail.value as 'any_zone'|'active_zone'});
        }}></vyp-ha-radio-group>
        <vyp-ha-switch .state=${switchState({label:text.away,description:text.awayHelp})} .checked=${rule.away}
          @ha-switch-request=${(event: SwitchChangeEvent) => change({...rule,away:event.detail.checked})}></vyp-ha-switch></div>`;
    }
  }
}
