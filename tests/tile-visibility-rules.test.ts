import {describe, expect, it} from 'vitest';
import {evaluateTileRule, evaluateTileVisibility, readTileRules, serializeTileRules, updateTileRules,
  type TileVisibilityRule} from '../stories/tile-visibility-rules.js';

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
    for (const option of ['state','numeric_state','and','or','not']) {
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
