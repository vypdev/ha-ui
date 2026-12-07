import {describe,expect,it,vi} from 'vitest';
import {compileHomeAssistantVisibility,watchHomeAssistantVisibility,type HomeAssistantVisibilityCondition}
  from '../packages/core/src/visibility-live.js';
import type {HomeAssistantCondition} from '../packages/core/src/visibility-contracts.js';

const screen = {condition:'screen',media_query:'(min-width: 700px)'};
const user = {condition:'user',users:['operator']};
const template = {condition:'template',value_template:'{{ true }}'};
const zone = {condition:'zone',entity_id:'person.owner',zone:'zone.home'};
const entity = {condition:'state',entity_id:'input_boolean.enabled',state:'on'};
const pending = () => undefined;
const no = () => false;
const yes = () => true;
const group = (condition:string,...conditions:HomeAssistantVisibilityCondition[]):HomeAssistantCondition => ({condition,conditions});

describe('Lovelace condition plans',()=>{
  it('coalesces server siblings and converts an all-server Lovelace not to Core syntax',()=>{
    const plan=compileHomeAssistantVisibility([
      screen,entity,{...group('not',template,zone),alias:'Negate all',note:'Preserve metadata'},
      group('or',user,template,zone),{...zone,enabled:false},
    ]);
    expect(plan.serverConditions).toEqual([
      group('and',entity,{...group('not',group('and',template,zone)),alias:'Negate all',note:'Preserve metadata'}),
      group('or',template,zone),
    ]);
    expect(Object.isFrozen(plan)).toBe(true);
    expect(Object.isFrozen(plan.serverConditions)).toBe(true);
    expect(plan.evaluate(pending)).toBe('unknown');
    expect(plan.evaluate(no)).toBe('hidden');
    expect(plan.evaluate(yes,[false,true])).toBe('hidden');
    expect(plan.evaluate(yes,[true,false])).toBe('visible');
    expect(plan.evaluate(rule=>rule.condition==='screen',[true,true])).toBe('visible');
    expect(plan.evaluate(rule=>rule.condition==='screen',[true,false])).toBe('hidden');
  });

  it('recombines mixed negation with pending inputs and leaves template-enabled browser nodes pending',()=>{
    const locals=[screen,user,{condition:'time'},{condition:'location'},{condition:'view_columns'}];
    const mixed=compileHomeAssistantVisibility([group('not',...locals,template)]);
    expect(mixed.serverConditions).toEqual([template]);
    expect(mixed.evaluate(yes,[true])).toBe('hidden');
    expect(mixed.evaluate(no,[true])).toBe('visible');
    expect(mixed.evaluate(pending,[false])).toBe('visible');
    expect(mixed.evaluate(yes,[])).toBe('unknown');
    expect(mixed.evaluate(pending,[true])).toBe('unknown');
    const dynamic=compileHomeAssistantVisibility([
      {...screen,enabled:'{{ true }}'}, {...group('and',user,template),enabled:'{{ true }}'},
    ]);
    expect(dynamic.serverConditions).toEqual([]);
    expect(dynamic.evaluate(yes)).toBe('unknown');
    const or=compileHomeAssistantVisibility([group('or',screen,template)]);
    expect(or.evaluate(yes)).toBe('visible');
    expect(or.evaluate(no)).toBe('unknown');
    expect(or.evaluate(no,[false])).toBe('hidden');
  });

  it('keeps a local preview override, freezes the configuration at compile time, and accepts single children',()=>{
    const mutable={...screen};
    const plan=compileHomeAssistantVisibility([mutable,{condition:'and',conditions:entity}],rule=>rule.condition==='state');
    mutable.media_query='(max-width: 699px)';
    const client=vi.fn(yes);
    expect(plan.serverConditions).toEqual([]);
    expect(plan.evaluate(client)).toBe('visible');
    expect(client).toHaveBeenCalledWith(screen);
    expect(client).toHaveBeenCalledWith(entity);
    const server=compileHomeAssistantVisibility([{condition:'not'},{condition:'or',conditions:[]},{...template,enabled:'{{ true }}'}]);
    expect(server.serverConditions).toEqual([group('and',group('and'),group('or'),{...template,enabled:'{{ true }}'})]);
    expect(compileHomeAssistantVisibility([]).evaluate(no)).toBe('visible');
  });

  it('keeps legacy viewer-dependent comparisons local and adapts supported state and numeric values',()=>{
    const legacy={entity:'light.reading',state:'on'};
    const legacyLocal=[{...legacy,attribute:'power'},{...legacy,state:['on','sensor.target']},
      {entity:legacy.entity,state_not:'binary_sensor.target'}, {condition:'numeric_state',entity:'sensor.temp',above:'sensor.limit'}];
    const plan=compileHomeAssistantVisibility([
      ...legacyLocal,legacy,{entity:legacy.entity,state_not:['off','unknown'],alias:'legacy'},
      {condition:'state',entity_id:legacy.entity,state_not:'off',state:'on',attribute:'mode'},
      {condition:'state',entity_id:['light.a','light.b'],state_not:'off',match:'any',enabled:'{{ true }}'},
      {condition:'numeric_state',entity:'sensor.temp',above:'10.5',below:20,attribute:'reading'},
      {condition:'numeric_state',entity:'sensor.temp',below:'junk'},
      {condition:'numeric_state',entity:'sensor.temp',attribute:'reading',above:-Infinity,below:Infinity},
      {condition:'numeric_state',entity:'sensor.temp',above:0,below:Infinity},
      {condition:'numeric_state',entity:'sensor.temp',above:null,below:20},
    ]);
    const client=vi.fn(yes);
    expect(plan.serverConditions).toEqual([group('and',
      {condition:'state',entity_id:'light.reading',state:'on'},
      {...group('not',group('and',{condition:'state',entity_id:'light.reading',state:['off','unknown']})),alias:'legacy'},
      {condition:'state',entity_id:'light.reading',state:'on',attribute:'mode'},
      {...group('not',group('and',{condition:'state',entity_id:['light.a','light.b'],state:'off',match:'any'})),enabled:'{{ true }}'},
      {condition:'numeric_state',entity_id:'sensor.temp',above:10.5,below:20,attribute:'reading'},
      {condition:'template',value_template:'{{ is_number(states("sensor.temp")) }}'},
      {condition:'template',value_template:'{{ is_number(state_attr("sensor.temp", "reading")) }}'},
      {condition:'numeric_state',entity_id:'sensor.temp',above:0},
      {condition:'numeric_state',entity_id:'sensor.temp',below:20},
    )]);
    expect(plan.evaluate(client,[true])).toBe('visible');
    expect(client.mock.calls).toEqual(legacyLocal.map(rule=>[rule]));
  });

  it('sends safe native negatives for incomplete or impossible legacy comparisons',()=>{
    const never=group('not',group('and'));
    const plan=compileHomeAssistantVisibility([
      {condition:'state',state:'on'},{condition:'state',entity:'light.x'},
      {condition:'state',entity:1,state:'on'}, {condition:'numeric_state',below:0},
      {condition:'numeric_state',entity:'sensor.x',above:Infinity},
      {condition:'numeric_state',entity:'sensor.x',below:-Infinity},
    ]);
    expect(plan.serverConditions).toEqual([group('and',never,never,never,never,never,never)]);
  });

  it.each([null,[],{},17,{condition:3,entity:'light.x'},{condition:'or',conditions:[false]}])('rejects malformed condition %j',bad=>{
    expect(()=>compileHomeAssistantVisibility([bad as HomeAssistantVisibilityCondition])).toThrow('Invalid Home Assistant visibility condition');
  });

  it('rejects a cycle without rejecting reused conditions',()=>{
    const cyclic:{condition:string; conditions:HomeAssistantCondition[]}={condition:'or',conditions:[]};
    cyclic.conditions.push(cyclic);
    expect(()=>compileHomeAssistantVisibility([cyclic])).toThrow('Cyclic Home Assistant visibility conditions');
    expect(compileHomeAssistantVisibility([template,template]).serverConditions).toEqual([group('and',template,template)]);
  });
});

describe('live mixed conditions',()=>{
  it('recombines independent replies with local updates, preserves diagnostics, and only emits changes',async()=>{
    const callbacks: ((event:unknown)=>void)[]=[];
    const stop=vi.fn();
    const subscribeMessage=vi.fn(async (callback:(event:unknown)=>void)=>{callbacks.push(callback);return stop;});
    const plan=compileHomeAssistantVisibility([screen,entity,group('or',user,template)]);
    const onResult=vi.fn();
    let wide=true;
    const watch=watchHomeAssistantVisibility({plan,connection:{subscribeMessage},onResult,evaluateClient:rule=>rule.condition==='screen'&&wide});
    expect(onResult.mock.lastCall?.[0]).toEqual({visibility:'unknown',diagnostics:[]});
    expect(subscribeMessage).toHaveBeenCalledTimes(2);
    callbacks[1]({result:true});
    expect(onResult).toHaveBeenCalledTimes(1);
    callbacks[0]({result:true,template_errors:['Warn']});
    const warning=onResult.mock.lastCall?.[0];
    expect(warning).toEqual({visibility:'visible',diagnostics:[{visibility:'visible',error:null,templateErrors:['Warn']}]});
    expect(Object.isFrozen(warning)&&Object.isFrozen(warning.diagnostics)).toBe(true);
    callbacks[0]({result:true,template_errors:['Warn']});
    expect(onResult).toHaveBeenCalledTimes(2);
    wide=false;watch.refresh();
    expect(onResult.mock.lastCall?.[0].visibility).toBe('hidden');
    wide=true;watch.refresh();
    expect(onResult.mock.lastCall?.[0].visibility).toBe('visible');
    callbacks[0]({});
    expect(onResult.mock.lastCall?.[0]).toEqual({visibility:'unknown',diagnostics:[]});
    callbacks[0]({result:false});
    expect(onResult.mock.lastCall?.[0]).toEqual({visibility:'hidden',diagnostics:[]});
    const disposed=watch.dispose();
    expect(watch.dispose()).toBe(disposed);
    await disposed;
    expect(stop).toHaveBeenCalledTimes(2);
    callbacks[0]({result:true});watch.refresh();
    expect(onResult).toHaveBeenCalledTimes(6);
  });

  it('reports server failure with no spurious visibility and can run disconnected local checks',async()=>{
    const onResult=vi.fn();
    const disconnected=watchHomeAssistantVisibility({plan:compileHomeAssistantVisibility([screen,template]),evaluateClient:no,onResult});
    expect(onResult).toHaveBeenCalledExactlyOnceWith({visibility:'hidden',diagnostics:[]});
    await disconnected.dispose();
    const failing=vi.fn().mockRejectedValueOnce({code:'offline',message:'Offline'}).mockRejectedValueOnce('Server failure')
      .mockRejectedValueOnce(null).mockRejectedValueOnce({}).mockRejectedValueOnce({message:12});
    const watch=watchHomeAssistantVisibility({plan:compileHomeAssistantVisibility([entity,group('or',screen,template),
      group('and',screen,template),group('not',screen,template),group('or',user,template)]),
      connection:{subscribeMessage:failing},evaluateClient:yes,onResult});
    await vi.waitFor(()=>expect(onResult.mock.lastCall?.[0]).toEqual({visibility:'unknown',diagnostics:[
      {visibility:'unknown',error:'Offline',templateErrors:[]},{visibility:'unknown',error:'Server failure',templateErrors:[]},
      {visibility:'unknown',error:'null',templateErrors:[]},{visibility:'unknown',error:'[object Object]',templateErrors:[]},
      {visibility:'unknown',error:'[object Object]',templateErrors:[]},
    ]}));
    await watch.dispose();
  });

  it('silences a late rejected registration after changing plans',async()=>{
    let fail!:(error:Error)=>void;
    const onResult=vi.fn();
    const watch=watchHomeAssistantVisibility({plan:compileHomeAssistantVisibility([entity]),evaluateClient:pending,onResult,
      connection:{subscribeMessage:()=>new Promise((_resolve,reject)=>{fail=reject;})}});
    const closing=watch.dispose();
    fail(new Error('stale'));
    await closing;
    expect(onResult).toHaveBeenCalledExactlyOnceWith({visibility:'unknown',diagnostics:[]});
  });
});
