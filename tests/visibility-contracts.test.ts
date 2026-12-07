import {describe, expect, it, vi} from 'vitest';
import {subscribeHomeAssistantCondition,testHomeAssistantCondition,VisibilityInputError,visibilityEditorState}
  from '../packages/core/src/visibility-contracts.js';

const options = [{id:'numeric_state', label:'Numeric state', iconPath:'M1 1L4 4'}];
const row = {id:'rule-1', label:'Humidity', status:'Condition passes'};
const make = (patch: Record<string, unknown> = {}) => visibilityEditorState({options, rows:[row], ...patch});

describe('visibility editor view state', () => {
  it('accepts localized commands and snapshots options, rows and notice', () => {
    const input = {
      options, rows:[{...row, expanded:true, tone:'warning'}],
      labels:{actions:'Condition menu', add:'Add a rule', duplicate:'Copy', remove:'Remove', earlier:'Earlier', later:'Later',
        drag:'Move rule', dragInstructions:'Use the arrow keys to move.'},
      summary:{kind:'notice',title:'Current visibility',message:'Waiting for an update'},
    };
    const accepted=visibilityEditorState(input);
    expect(accepted.labels).toEqual(input.labels);
    expect(accepted.options).toEqual(options);
    expect(accepted.rows).toEqual(input.rows);
    expect(accepted.summary?.message).toBe('Waiting for an update');
    for (const value of [accepted,accepted.labels,accepted.options,accepted.options[0],accepted.rows,accepted.rows[0],accepted.summary]) {
      expect(Object.isFrozen(value)).toBe(true);
    }
    input.rows[0].label='Changed';
    expect(accepted.rows[0].label).toBe('Humidity');
    expect(make().rows[0]).toMatchObject({expanded:false,tone:'info'});
    expect(visibilityEditorState({options}).rows).toEqual([]);
  });

  it.each([undefined,null,42,[],{}, {options,unknown:true},{options,[Symbol()]:true},
    Object.defineProperty({options},'summary',{get(){throw Error('must stay inert');}})])('rejects invalid snapshots %j', raw => {
    expect(()=>visibilityEditorState(raw)).toThrow(VisibilityInputError);
  });

  it.each([
    {labels:[]},{labels:{add:'\ninvalid'}},{labels:{bad:'Invalid'}},{options:[]},{options:[{id:'a',label:'One',iconPath:'<svg>'}]},
    {options:[{id:'state',label:'State',unknown:true}]},{rows:'rows'},{rows:Array(1)},{rows:Array(129).fill(row)},
    {rows:[row,row]},{rows:[{...row,id:null}]},{rows:[{...row,id:'invalid[selector]'}]},
    {rows:[{...row,label:'x'.repeat(157)}]},{rows:[{...row,status:''}]},{rows:[{...row,expanded:0}]},{rows:[{...row,tone:'custom'}]},
    {summary:{kind:'empty',title:'Missing'}},{summary:{kind:'notice',message:''}},
  ])('rejects invalid option, status or row data %j', patch => {
    expect(()=>make(patch)).toThrow(VisibilityInputError);
  });
});

describe('Home Assistant condition evaluation transport', () => {
  const condition={condition:'template',value_template:'{{ true }}'};

  it('uses the native test command and distinguishes a result from template warnings and transport errors', async () => {
    const call=vi.fn().mockResolvedValueOnce({result:true,template_errors:['A warning',4]})
      .mockResolvedValueOnce({result:false,error:{code:'condition',message:'Bad condition'}})
      .mockResolvedValueOnce({error:'Unavailable'}).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('Offline'));
    const tested=await testHomeAssistantCondition(call,[condition],{sample:true});
    expect(tested).toEqual({visibility:'visible',error:null,templateErrors:['A warning']});
    expect(Object.isFrozen(tested.templateErrors)).toBe(true);
    expect(call.mock.calls[0]).toEqual([{type:'test_condition',condition:[condition],variables:{sample:true}}]);
    expect(await testHomeAssistantCondition(call,condition)).toEqual({visibility:'hidden',error:'Bad condition',templateErrors:[]});
    expect(call.mock.calls[1]).toEqual([{type:'test_condition',condition}]);
    expect(await testHomeAssistantCondition(call,condition)).toMatchObject({visibility:'unknown',error:'Unavailable'});
    expect(await testHomeAssistantCondition(call,condition)).toMatchObject({visibility:'unknown',error:null});
    await expect(testHomeAssistantCondition(call,condition)).rejects.toThrow('Offline');
  });

  it('emits live results through a native subscription and closes once even when called twice', async () => {
    let delivery!: (value:unknown)=>void;
    const unsubscribe=vi.fn();
    const subscribeMessage=vi.fn(async receive=>{delivery=receive;return unsubscribe;});
    const lifecycle=new AbortController();
    const receive=vi.fn();
    const stop=await subscribeHomeAssistantCondition({subscribeMessage},condition,receive,lifecycle.signal);
    expect(subscribeMessage).toHaveBeenCalledWith(expect.any(Function),{type:'subscribe_condition',condition});
    delivery({result:false});
    delivery({result:true});
    await Promise.all([stop(),stop()]);
    delivery({result:false});
    lifecycle.abort();
    expect(receive.mock.calls.map(([state])=>state.visibility)).toEqual(['hidden','visible']);
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it('silences an aborted request while its socket subscription is still opening', async () => {
    let delivery!: (value:unknown)=>void;
    let ready!: () => void;
    const unsubscribe=vi.fn();
    const subscribeMessage=vi.fn(async receive=>{
      delivery=receive;
      return new Promise<()=>void>(resolve=>{ready=()=>resolve(unsubscribe);});
    });
    const lifecycle=new AbortController();
    const receive=vi.fn();
    const opening=subscribeHomeAssistantCondition({subscribeMessage},condition,receive,lifecycle.signal);
    lifecycle.abort();
    delivery({result:true});
    ready();
    const stop=await opening;
    await stop();
    await (await subscribeHomeAssistantCondition({subscribeMessage},condition,receive,lifecycle.signal))();
    expect(subscribeMessage).toHaveBeenCalledOnce();
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(receive).not.toHaveBeenCalled();
  });

  it('runs teardown on abort and exposes an unsubscribe failure to the disposing caller', async () => {
    const error=new Error('Disconnected');
    const unsubscribe=vi.fn().mockRejectedValue(error);
    const lifecycle=new AbortController();
    const stop=await subscribeHomeAssistantCondition({subscribeMessage:async()=>unsubscribe},condition,vi.fn(),lifecycle.signal);
    lifecycle.abort();
    await expect(stop()).rejects.toBe(error);
    expect(unsubscribe).toHaveBeenCalledOnce();
  });
});
