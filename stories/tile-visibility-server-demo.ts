import type {ServerRule} from './tile-visibility-server-rules.js';
import type {NumericVisibilityRule} from './tile-visibility-rules.js';

export const zoneEntities = [
  {id:'person.resident', en:'Home resident', es:'Residente de casa', zone:'zone.home'},
  {id:'device_tracker.visitor', en:'Guest phone', es:'Teléfono de invitado', zone:'zone.office'},
];

export const demoZones = [
  {id:'zone.home', en:'Home', es:'Casa'},
  {id:'zone.office', en:'Office', es:'Oficina'},
];

export const demoDevices = [
  {id:'reading-light', en:'Reading light', es:'Luz de lectura', conditions:[
    {en:'Is on', es:'Está encendida', domain:'light', type:'is_on', entity_id:'light.reading'},
    {en:'Is off', es:'Está apagada', domain:'light', type:'is_off', entity_id:'light.reading'},
  ]},
  {id:'entry-door', en:'Entrance door', es:'Puerta de entrada', conditions:[
    {en:'Is open', es:'Está abierta', domain:'binary_sensor', type:'is_open', entity_id:'binary_sensor.entrance'},
    {en:'Is closed', es:'Está cerrada', domain:'binary_sensor', type:'is_not_open', entity_id:'binary_sensor.entrance'},
  ]},
  {id:'power-meter', en:'Power meter', es:'Medidor de potencia', conditions:[]},
] as const;

export type ServerVisibility = 'visible' | 'hidden' | 'unknown';
export type ServerConditionEvaluator = (rule: ServerRule | NumericVisibilityRule) => ServerVisibility;

function outcome(match: boolean): ServerVisibility {return match ? 'visible' : 'hidden';}

/** Fixed daylight and registry data for the disconnected catalog. Template execution belongs to Home Assistant. */
export function evaluateDemoServerRule(rule: ServerRule | NumericVisibilityRule, now: Date, lightOn: boolean): ServerVisibility {
  switch (rule.condition) {
    case 'numeric_state': return 'unknown';
    case 'template': {
      const literal = /^\s*\{\{\s*(true|false)\s*\}\}\s*$/u.exec(rule.value_template)?.[1];
      return literal === undefined ? 'unknown' : outcome(literal === 'true');
    }
    case 'sun': {
      const events = {sunrise:7*3600+30*60, sunset:18*3600+30*60};
      const seconds = now.getHours()*3600+now.getMinutes()*60+now.getSeconds();
      const after = rule.after ? events[rule.after]+(rule.after_offset ?? 0) : -Infinity;
      const before = rule.before ? events[rule.before]+(rule.before_offset ?? 0) : Infinity;
      return outcome(after > before ? seconds >= after || seconds < before : seconds >= after && seconds < before);
    }
    case 'zone': {
      const entity = zoneEntities.find(entry => entry.id === rule.entity_id);
      return entity && demoZones.some(zone => zone.id === rule.zone) ? outcome(entity.zone === rule.zone) : 'unknown';
    }
    case 'device': {
      const device = demoDevices.find(entry => entry.id === rule.device_id);
      const option = device?.conditions.find(entry => entry.type === rule.capability.type
        && entry.domain === rule.capability.domain && entry.entity_id === rule.capability.entity_id);
      if (!option) return 'unknown';
      return outcome(option.domain === 'light' ? (option.type === 'is_on') === lightOn : option.type === 'is_not_open');
    }
  }
}
