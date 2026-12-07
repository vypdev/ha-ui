import {describe, expect, it} from 'vitest';
import {VisibilityInputError, visibilityEditorState} from '../packages/core/src/visibility-contracts.js';

const options = [{id:'numeric_state', label:'Numeric state', iconPath:'M1 1L4 4'}];
const row = {id:'rule-1', label:'Humidity', status:'Condition passes'};
const make = (patch: Record<string, unknown> = {}) => visibilityEditorState({options, rows:[row], ...patch});

describe('visibility editor view state', () => {
  it('accepts localized commands and snapshots options, rows and notice', () => {
    const input = {
      options, rows:[{...row, expanded:true, tone:'warning'}],
      labels:{actions:'Condition menu', add:'Add a rule', duplicate:'Copy', remove:'Remove', earlier:'Earlier', later:'Later'},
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
