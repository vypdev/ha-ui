import {describe, expect, it} from 'vitest';
import {activeViewerConditions, evaluateTileRule, evaluateTileVisibility, readTileRules as readRules, serializeTileRules, updateTileRules,
  type TileVisibilityRule} from '../stories/tile-visibility-rules.js';
import {queryForScreens, screenQueries, screensForQuery, type ViewerContext} from '../stories/tile-visibility-context.js';
import {evaluateDemoServerRule} from '../stories/tile-visibility-server-demo.js';
import {readServerRule, sunMode, withSunMode, writeServerRule, type SunRule} from '../stories/tile-visibility-server-rules.js';

const readTileRules = (code: string) => readRules(JSON.parse(code));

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

  it('uses live entity states for numeric bounds and delegates value templates',()=>{
    const withLimits={...numeric,above:'input_number.floor',below:'input_number.ceiling'};
    const bounded={...readings,'input_number.floor':{state:'20',attributes:{}},'input_number.ceiling':{state:'30',attributes:{}}};
    expect(evaluateTileRule(withLimits,bounded)).toBe('visible');
    expect(evaluateTileRule(withLimits,{...bounded,'input_number.floor':{state:'21.5',attributes:{}}})).toBe('hidden');
    expect(evaluateTileRule(withLimits,readings)).toBe('unknown');
    expect(evaluateTileRule(withLimits,{...bounded,'input_number.ceiling':{state:'unavailable',attributes:{}}})).toBe('unknown');
    expect(evaluateTileRule({...withLimits,value_template:' '},bounded)).toBe('visible');
    const rule={...withLimits,value_template:'{{ state.state | float + 2.5 }}'};
    expect(evaluateTileRule(rule,bounded)).toBe('unknown');
    expect(evaluateTileRule(rule,bounded,undefined,rule=>{
      expect(rule).toMatchObject({condition:'numeric_state',value_template:'{{ state.state | float + 2.5 }}'});
      return 'visible';
    })).toBe('visible');
    expect(evaluateDemoServerRule(rule,new Date(),false)).toBe('unknown');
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
    for (const option of ['state','numeric_state','and','or','not','screen','time','user','location','template','sun','zone','device']) {
      expect(updateTileRules(rules,{type:'add',option},'c')[2]).toMatchObject({id:'c',condition:option});
    }
  });

  it('moves complete branches between lists without losing drafts or allowing cyclic destinations',()=>{
    const watts={...numeric,id:'b'};
    const source={...group('and',state,watts),id:'g'};
    const target={...group('or'),id:'h'};
    const root=[source,target,{...state,id:'g2'}];
    const move=(input:readonly TileVisibilityRule[],sourcePath:string[],destination:string[],index:number)=>
      updateTileRules(input,{type:'reorder',source:sourcePath,destination,index},'fresh');
    const cross=move(root,['g','b'],['h'],0);
    expect(cross[0]).toMatchObject({conditions:[state]});
    expect(cross[1]).toMatchObject({conditions:[watts]});
    const up=move(cross,['h','b'],[],0);
    expect(up[0]).toBe(watts);
    expect(up[2]).toMatchObject({conditions:[]});
    expect(move(up,['b'],[],2)[2]).toBe(watts);
    expect(move(up,['b'],[],0)).toBe(up);
    expect(move(up,['g'],['g'],0)).toBe(up);
    expect(move(up,['missing','b'],[],0)).toBe(up);
    expect(move(up,['g','missing'],[],0)).toBe(up);
    expect(move(up,['b'],['h','missing'],0)).toBe(up);
    expect(move(up,['b'],['g2'],0)).toBe(up);
    expect(move(up,['b'],['h'],-1)).toBe(up);
    expect(move(up,['b'],['h'],2)).toBe(up);
    expect(move(up,['b'],['h'],.5)).toBe(up);
    const full=[source,{...group('or',...Array.from({length:128},(_,index)=>({...state,id:'entry-'+index}))),id:'h'}];
    expect(move(full,['g','b'],['h'],0)).toBe(full);
    const duplicate=[source,{...group('or',watts),id:'h'}];
    expect(move(duplicate,['g','b'],['h'],0)).toBe(duplicate);
    const copied=updateTileRules(root,{type:'duplicate',id:'g'},'copy').at(-1);
    expect(copied).toMatchObject({id:'copy',expanded:false,conditions:[{...state,id:'copy.0'},{...watts,id:'copy.1'}]});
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

  it('round-trips numeric entity bounds and the complete value template',()=>{
    const condition={condition:'numeric_state',entity_id:'sensor.power',above:'input_number.floor',
      below:'input_number.ceiling',value_template:' {{ state.state | float + 2.5 }}\n'};
    expect(serializeTileRules(readRules({visibility:[condition]}))).toEqual([condition]);
    expect(serializeTileRules(readRules({visibility:[{...condition,above:'21.5',below:30,value_template:' '}]})))
      .toEqual([{condition:'numeric_state',entity_id:'sensor.power',above:21.5,below:30}]);
  });

  it.each([
    null,[],{visibility:{}},{visibility:Array(129).fill({condition:'and'})},{visibility:[null]},
    {visibility:[{condition:'unsupported'}]},{visibility:[{condition:'state',entity_id:1,state:'on'}]},
    {visibility:[{condition:'state',entity_id:'not-an-entity',state:'on'}]},
    {visibility:[{condition:'state',entity_id:'light.'+'a'.repeat(260),state:'on'}]},
    {visibility:[{condition:'state',state:'on',state_not:'off'}]},
    {visibility:[{condition:'state',state:4}]},{visibility:[{condition:'state',state:'a'.repeat(101)}]},
    {visibility:[{condition:'state',state:'\uD800'}]},
    {visibility:[{condition:'numeric_state',attribute:'invalid space'}]},
    {visibility:[{condition:'numeric_state',attribute:1}]},
    {visibility:[{condition:'numeric_state',above:'bad'}]},
    {visibility:[{condition:'numeric_state',above:'sensor.'+'a'.repeat(250)}]},
    {visibility:[{condition:'numeric_state',value_template:false}]},
    {visibility:[{condition:'numeric_state',value_template:'x'.repeat(8193)}]},
    {visibility:[{condition:'numeric_state',value_template:'\uD800'}]},
    {visibility:[Array.from({length:14}).reduce(node=>({condition:'and',conditions:[node]}),{condition:'and',conditions:[]})]},
  ])('rejects invalid code input %j', value => {
    expect(()=>readTileRules(JSON.stringify(value))).toThrow();
  });
});

const template = {condition:'template',value_template:'{{ true }}'};
const solar = {condition:'sun',before:'sunrise',after:'sunset',before_offset:'-01:05:03.5',after_offset:0};
const inZone = {condition:'zone',entity_id:'person.resident',zone:'zone.home'};
const lamp = {condition:'device',device_id:'reading-light',domain:'light',type:'is_on',entity_id:'light.reading'};

describe('server-side Tile conditions', () => {
  it('round-trips the native condition keys, offsets, references and device capability fields', () => {
    const device = {...lamp, integration_options:{mintime:15}, entity_id:'registry-entity-id'};
    const rules = [template,solar,inZone,device,{condition:'sun',after:'sunset',after_offset:'+00:30:00'}].map(read);
    expect(serializeTileRules(rules)).toEqual([
      template,{...solar,before_offset:-3903.5},inZone,device,{condition:'sun',after:'sunset',after_offset:1800},
    ]);
    expect(serializeTileRules([read({condition:'sun',before:'sunrise'}),read({condition:'sun'})])).toEqual([
      {condition:'sun',before:'sunrise'},{condition:'sun'},
    ]);
    expect(serializeTileRules([read({condition:'zone'}),read({condition:'device'}),read({condition:'template'})])).toEqual([
      {condition:'zone',entity_id:'',zone:''},{condition:'device',device_id:'',domain:'',type:''},{condition:'template',value_template:''},
    ]);
    expect(activeViewerConditions(rules).map(rule=>rule.condition)).toEqual(['sun','sun']);
  });

  it('removes controls for the unused solar boundary and preserves the selected boundary and its offset', () => {
    const original=readServerRule('sun',solar) as SunRule;
    expect(sunMode(original)).toBe('between');
    const before=withSunMode(original,'before');
    const after=withSunMode(original,'after');
    expect(sunMode(before)).toBe('before');
    expect(sunMode(after)).toBe('after');
    expect(writeServerRule(before)).toEqual({condition:'sun',before:'sunrise',before_offset:-3903.5});
    expect(writeServerRule(after)).toEqual({condition:'sun',after:'sunset',after_offset:0});
    expect(writeServerRule(withSunMode(before,'between'))).toEqual({condition:'sun',before:'sunrise',before_offset:-3903.5,after:'sunset'});
    expect(writeServerRule(withSunMode(after,'between'))).toEqual({condition:'sun',before:'sunrise',after:'sunset',after_offset:0});
  });

  it('holds unevaluated server rules and uses the caller callback in nested groups', () => {
    const known=read(template);
    const invalid=[{...template,value_template:' '},{condition:'sun'}, {...inZone,entity_id:''},{...inZone,zone:''},
      {...lamp,device_id:''},{...lamp,domain:''},{...lamp,type:''}].map(read);
    expect(evaluateTileRule(known,readings)).toBe('unknown');
    expect(evaluateTileRule(known,readings,undefined,()=> 'visible')).toBe('visible');
    for(const rule of invalid) expect(evaluateTileRule(rule,readings,undefined,()=> 'visible')).toBe('invalid');
    expect(evaluateTileVisibility([group('not',known)],readings,undefined,()=> 'hidden')).toBe('visible');
  });

  it('uses the disconnected fixture for literal templates, fixed daylight, zone membership and device state', () => {
    const at = (hours:number,minute=0) => new Date(2026,11,7,hours,minute);
    const simulate=(rule:object, date=at(20), on=true)=>evaluateTileRule(read(rule),readings,undefined,
      condition=>evaluateDemoServerRule(condition,date,on));
    expect(simulate(template)).toBe('visible');
    expect(simulate({...template,value_template:'{{ false }}'})).toBe('hidden');
    expect(simulate({...template,value_template:"{{ states('sensor.power') }}"})).toBe('unknown');
    expect(simulate(solar,at(23))).toBe('visible');
    expect(simulate(solar,at(6))).toBe('visible');
    expect(simulate(solar,at(7))).toBe('hidden');
    expect(simulate({condition:'sun',before:'sunrise'},at(7))).toBe('visible');
    expect(simulate({condition:'sun',after:'sunset',after_offset:1800},at(18,55))).toBe('hidden');
    expect(simulate({condition:'sun',after:'sunrise',before:'sunset'},at(12))).toBe('visible');
    expect(simulate(inZone)).toBe('visible');
    expect(simulate({...inZone,zone:'zone.office'})).toBe('hidden');
    expect(simulate({...inZone,zone:'zone.missing'})).toBe('unknown');
    expect(simulate({...inZone,entity_id:'person.missing'})).toBe('unknown');
    expect(simulate(lamp)).toBe('visible');
    expect(simulate(lamp,at(20),false)).toBe('hidden');
    expect(simulate({...lamp,type:'is_off'},at(20),false)).toBe('visible');
    expect(simulate({...lamp,device_id:'missing'})).toBe('unknown');
    expect(simulate({...lamp,domain:'switch'})).toBe('unknown');
    expect(simulate({...lamp,entity_id:'light.other'})).toBe('unknown');
    const door={condition:'device',device_id:'entry-door',domain:'binary_sensor',type:'is_not_open',entity_id:'binary_sensor.entrance'};
    expect(simulate(door)).toBe('visible');
    expect(simulate({...door,type:'is_open'})).toBe('hidden');
  });

  it.each([
    {...template,value_template:5},{...template,value_template:'a'.repeat(8193)},{...template,value_template:'\uD800'},
    {...solar,before:'moonrise'},{...solar,after_offset:{}},{...solar,before_offset:'88:61:00'},
    {...solar,after_offset:Number.MAX_SAFE_INTEGER+10},{...inZone,entity_id:'not-an-entity'},{...inZone,zone:'light.room'},
  ])('rejects malformed configuration %j', rule=>expect(()=>read(rule)).toThrow('Invalid server condition'));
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
