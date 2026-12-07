import {describe, expect, it} from 'vitest';
import {activeViewerConditions, evaluateTileRule, evaluateTileVisibility, readTileRules, serializeTileRules, updateTileRules,
  type TileVisibilityRule} from '../stories/tile-visibility-rules.js';
import {queryForScreens, screenQueries, screensForQuery, type ViewerContext} from '../stories/tile-visibility-context.js';

const light={state:'on',attributes:{brightness:55}};
const readings={'light.reading':light,'sensor.power':{state:'21.5',attributes:{voltage:230.4}}};
const identity={id:'a',expanded:true};
const state={...identity,condition:'state',entity_id:'light.reading',value:'on',compare:'is'} as const;
const numeric={...identity,condition:'numeric_state',entity_id:'sensor.power',attribute:null,above:21,below:22} as const;
const hidden={...state,value:'off'};
const unknown={...state,entity_id:'light.missing'};
const invalid={...state,entity_id:null};
const group=(condition:'and'|'or'|'not', ...conditions:TileVisibilityRule[]):TileVisibilityRule=>({...identity,condition,conditions});

describe('the Mosaico example visibility rules',()=>{
  it('uses exact matching, strict numeric thresholds and attributes',()=>{
    expect(evaluateTileRule(state,readings)).toBe('visible');
    expect(evaluateTileRule({...state,compare:'is-not'},readings)).toBe('hidden');
    expect(evaluateTileRule({...hidden,compare:'is-not'},readings)).toBe('visible');
    expect(evaluateTileRule({...state,value:''},readings)).toBe('invalid');
    expect(evaluateTileRule(unknown,readings)).toBe('unknown');
    expect(evaluateTileRule(numeric,readings)).toBe('visible');
    expect(evaluateTileRule({...numeric,above:21.5},readings)).toBe('hidden');
    expect(evaluateTileRule({...numeric,above:null,below:21.5},readings)).toBe('hidden');
    expect(evaluateTileRule({...numeric,above:21.4,below:null},readings)).toBe('visible');
    expect(evaluateTileRule({...numeric,above:null,below:null},readings)).toBe('invalid');
    expect(evaluateTileRule({...numeric,attribute:'voltage',above:230,below:null},readings)).toBe('visible');
    expect(evaluateTileRule({...numeric,attribute:'unknown'},readings)).toBe('unknown');
    expect(evaluateTileRule({...numeric,entity_id:'light.reading'},readings)).toBe('unknown');
    expect(evaluateTileRule(numeric,{'sensor.power':{state:' ',attributes:{}}})).toBe('unknown');
  });

  it.each([
    [group('and'), 'visible'], [group('and',state,hidden), 'hidden'], [group('and',state,unknown),'unknown'],
    [group('or',state,unknown),'visible'], [group('or',hidden,unknown),'unknown'], [group('or',hidden),'hidden'],
    [group('not',state),'hidden'], [group('not',state,hidden),'visible'], [group('not',state,unknown),'unknown'],
    [group('or',state,invalid),'invalid'], [group('and',state,group('not',hidden)),'visible'],
  ] as const)('evaluates group %j', (rule,expected) => {
    expect(evaluateTileVisibility([rule],readings)).toBe(expected);
  });

  it('keeps stable rule IDs while changing the list',()=>{
    const rules=[state,{...numeric,id:'b'}];
    expect(updateTileRules(rules,{type:'add',option:'missing'},'c')).toBe(rules);
    expect(updateTileRules(rules,{type:'remove',id:'missing'},'c')).toBe(rules);
    expect(updateTileRules(rules,{type:'move',id:'a',direction:'earlier'},'c')).toBe(rules);
    expect(updateTileRules(rules,{type:'move',id:'b',direction:'later'},'c')).toBe(rules);
    expect(updateTileRules(rules,{type:'move',id:'a',direction:'later'},'c').map(rule=>rule.id)).toEqual(['b','a']);
    expect(updateTileRules(rules,{type:'move',id:'b',direction:'earlier'},'c').map(rule=>rule.id)).toEqual(['b','a']);
    expect(updateTileRules(rules,{type:'expand',id:'a',expanded:false},'c')[0]).toMatchObject({id:'a',expanded:false});
    expect(updateTileRules(rules,{type:'duplicate',id:'a'},'c')[2]).toEqual({...state,id:'c',expanded:false});
    expect(updateTileRules(rules,{type:'remove',id:'a'},'c')).toEqual(rules.slice(1));
    for (const option of ['state','numeric_state','and','or','not','screen','time','user','location']) {
      expect(updateTileRules(rules,{type:'add',option},'c')[2]).toMatchObject({id:'c',condition:option});
    }
  });

  it('reads legacy entities and writes native condition keys without UI identity',()=>{
    const rules=[group('and',state,group('not',{...numeric,attribute:'voltage',above:null})),{...state,compare:'is-not' as const}];
    const native=serializeTileRules(rules);
    expect(native).toEqual([{condition:'and',conditions:[
      {condition:'state',entity_id:'light.reading',state:'on'},
      {condition:'not',conditions:[{condition:'numeric_state',entity_id:'sensor.power',attribute:'voltage',below:22}]},
    ]},{condition:'state',entity_id:'light.reading',state_not:'on'}]);
    expect(serializeTileRules(readTileRules(JSON.stringify({visibility:native})))).toEqual(native);
    expect(serializeTileRules(readTileRules('{"visibility":[{"condition":"numeric_state","entity":"sensor.power","above":0}]}'))).toEqual([
      {condition:'numeric_state',entity_id:'sensor.power',above:0},
    ]);
    expect(readTileRules('{}')).toEqual([]);
    expect(readTileRules('{"visibility":[{"condition":"or"},{"condition":"state","state":"on"}]}')[0]).toMatchObject({condition:'or',conditions:[]});
    expect(serializeTileRules(readTileRules('{"visibility":[{"condition":"state","entity_id":null,"state":"on"}]}'))).toEqual([
      {condition:'state',entity_id:null,state:'on'},
    ]);
    expect(serializeTileRules(readTileRules('{"visibility":[{"condition":"and","conditions":{"condition":"screen","media_query":"(orientation: portrait)"}}]}'))).toEqual([
      {condition:'and',conditions:[{condition:'screen',media_query:'(orientation: portrait)'}]},
    ]);
  });

  it.each([
    null,[],{visibility:{}},{visibility:Array(129).fill({condition:'and'})},{visibility:[null]},
    {visibility:[{condition:'template'}]},{visibility:[{condition:'state',entity_id:1,state:'on'}]},
    {visibility:[{condition:'state',entity_id:'not-an-entity',state:'on'}]},
    {visibility:[{condition:'state',entity_id:'light.'+'a'.repeat(260),state:'on'}]},
    {visibility:[{condition:'state',state:'on',state_not:'off'}]},
    {visibility:[{condition:'state',state:4}]},{visibility:[{condition:'state',state:'a'.repeat(101)}]},
    {visibility:[{condition:'state',state:'\uD800'}]},
    {visibility:[{condition:'numeric_state',attribute:'invalid space'}]},
    {visibility:[{condition:'numeric_state',attribute:1}]},
    {visibility:[{condition:'numeric_state',above:'bad'}]},
    {visibility:[Array.from({length:14}).reduce(node=>({condition:'and',conditions:[node]}),{condition:'and',conditions:[]})]},
  ])('rejects invalid code input %j', value => {
    expect(()=>readTileRules(JSON.stringify(value))).toThrow();
  });
});

const viewer: ViewerContext = {
  matchesMedia: query => query === screenQueries[3],
  now: new Date(2026, 11, 7, 17),
  user:'resident',
  location:{state:'home',activeZone:'zone.home',zones:['zone.home','zone.neighborhood']},
  registry:{entity_id:{'zone.home':['zone.home'],'zone.neighborhood':['zone.neighborhood']},
    label_id:{nearby:['zone.neighborhood']},area_id:{},floor_id:{},device_id:{}},
};

const bounds = {condition:'time',after:'8:0',before:'17:00',weekdays:['mon']} as const;
const location = {condition:'location',target:{label_id:'nearby'}} as const;
const screen = {condition:'screen',media_query:screenQueries[3]} as const;
const user = {condition:'user',users:['resident']} as const;
const read = (rule: object) => readTileRules(JSON.stringify({visibility:[rule]}))[0];

describe('viewer conditions in the example', () => {
  it('uses the native preset syntax, merging adjacent widths and preserving gaps', () => {
    expect(queryForScreens([0,1])).toBe('(min-width: 0px) and (max-width: 1023px)');
    expect(queryForScreens([2,0])).toBe('(min-width: 0px) and (max-width: 767px), (min-width: 1024px) and (max-width: 1279px)');
    expect(queryForScreens([0,1,2,3])).toBe('(min-width: 0px)');
    expect(screensForQuery(queryForScreens([2,3]))).toEqual([2,3]);
    expect(screensForQuery('(orientation: portrait)')).toBeUndefined();
  });
  it('uses the browser query and the active viewer, preserves custom queries and groups, and handles absent context', () => {
    const rules = [read(screen), read(user), group('and',read(screen),state), state];
    expect(activeViewerConditions(rules).map(rule => rule.condition)).toEqual(['screen','user','screen']);
    expect(evaluateTileVisibility(rules, readings, viewer)).toBe('visible');
    expect(evaluateTileVisibility(rules, readings)).toBe('unknown');
    expect(evaluateTileRule(read({...screen,media_query:screenQueries[0]}), readings, viewer)).toBe('hidden');
    expect(evaluateTileRule(read({condition:'screen'}), readings, viewer)).toBe('hidden');
    expect(evaluateTileRule(read(user), readings, {...viewer,user:null})).toBe('hidden');
    expect(evaluateTileRule(read({condition:'user'}), readings, viewer)).toBe('hidden');
    expect(serializeTileRules(rules.slice(0,2))).toEqual([screen,user]);
  });

  it('compares civil time, weekday, overnight bounds and inclusive endpoints', () => {
    const evaluate = (rule: object, now = viewer.now) => evaluateTileRule(read(rule), readings, {...viewer,now});
    expect(evaluate(bounds)).toBe('visible');
    expect(evaluate(bounds,new Date(2026,11,7,17,0,0,1))).toBe('hidden');
    expect(evaluate({...bounds,weekdays:['tue']})).toBe('hidden');
    expect(evaluate({...bounds,after:'22:00',before:'06:00'},new Date(2026,11,7,23))).toBe('visible');
    expect(evaluate({...bounds,after:'22:00',before:'06:00'},new Date(2026,11,7,5))).toBe('visible');
    expect(evaluate({...bounds,after:'22:00',before:'06:00'})).toBe('hidden');
    expect(evaluate({...bounds,after:null,before:'00:00'},new Date(2026,11,7))).toBe('visible');
    expect(evaluate({...bounds,after:'8:00',before:''})).toBe('visible');
    expect(evaluate({...bounds,after:'8:00',before:'08:00:00'})).toBe('invalid');
    expect(evaluate({condition:'time'})).toBe('invalid');
    expect(evaluate({...bounds,after:'8:00',before:'08:00',weekdays:[]})).toBe('invalid');
    expect(evaluateTileRule(read(bounds), readings)).toBe('unknown');
    expect(serializeTileRules([read(bounds), read({condition:'time'})])).toEqual([
      {...bounds,after:'08:00'}, {condition:'time'},
    ]);
  });

  it('resolves zone targets, excludes passive zones in active mode and accepts legacy state names', () => {
    const evaluate = (rule: object, context = viewer) => evaluateTileRule(read(rule), readings, context);
    expect(evaluate(location)).toBe('visible');
    expect(evaluate({...location,match_mode:'active_zone'})).toBe('hidden');
    expect(evaluate({condition:'location',target:{entity_id:'zone.home'},match_mode:'active_zone'})).toBe('visible');
    expect(evaluate({condition:'location',target:{entity_id:'zone.home'}},{...viewer,location:{state:'home',activeZone:'zone.home',zones:[]}})).toBe('visible');
    expect(evaluate(location,{...viewer,location:{state:'not_home',activeZone:null,zones:[]}})).toBe('hidden');
    expect(evaluate(location,{...viewer,location:null})).toBe('hidden');
    expect(evaluate({condition:'location'})).toBe('invalid');
    expect(evaluateTileRule(read(location),readings)).toBe('unknown');
    expect(evaluate({...location,target:{label_id:['nearby','unknown'],exclude:{entity_id:'zone.neighborhood'}}})).toBe('hidden');
    expect(evaluate({condition:'location',away:true},{...viewer,location:{state:'not_home',activeZone:null,zones:['zone.neighborhood']}})).toBe('visible');
    expect(evaluate({condition:'location',away:true})).toBe('hidden');
    expect(evaluate({condition:'location',locations:['home']})).toBe('visible');
    expect(serializeTileRules([read(location),read({condition:'location',locations:['home'],away:true}),read({condition:'location'})])).toEqual([
      {condition:'location',target:{label_id:['nearby']}}, {condition:'location',locations:['home'],away:true}, {condition:'location'},
    ]);
  });

  it.each([
    {...screen,media_query:2}, {...screen,media_query:'x'.repeat(513)}, {...screen,media_query:'\uD800'},
    {...bounds,after:42}, {...bounds,after:'4pm'}, {...bounds,before:'24:00'}, {...bounds,after:'07:61'}, {...bounds,before:'08:00:61'},
    {...bounds,weekdays:'mon'}, {...bounds,weekdays:['anyday']}, {...bounds,weekdays:17},
    {...user,users:1}, {...user,users:['']}, {...user,users:['\uD800']}, {...user,users:['x'.repeat(256)]}, {...user,users:[1]},
    {...user,users:Array(129).fill('resident')}, {...location,target:'zone.home'}, {...location,target:[]},
    {...location,target:{label_id:'nearby',exclude:{exclude:{entity_id:'zone.home'}}}}, {...location,target:{more:['nearby']}},
    {...location,match_mode:'any'}, {...location,away:1}, {...location,locations:['home']},
    {condition:'location',locations:['home'],match_mode:'active_zone'}, {condition:'location',locations:'home'},
  ])('rejects invalid viewer rule %j', rule => expect(() => read(rule)).toThrow('Invalid viewer condition'));
});
