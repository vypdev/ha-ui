import {dateRangeAt,dateRangeHost,dateRangeModel,nestedDateRangeRequest,proposeDateRange} from './field-framework-fixture.js';
import {dateRangeFormValue,type DateRangeValue} from '../../packages/core/src/date-range-field-contracts.js';
import {registerDateRangeField,type DateRangeEvent} from '../../packages/core/src/components/date-range-field.js';
import {afterEach,expect,test,vi} from 'vitest';
import {act,createElement,StrictMode,useState} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {DateField,DateRangeField,TimeField,NumberField,Slider,TextField} from '../../packages/react/src/index.js';
import {registerSlider,type SliderEvent} from '../../packages/core/src/components/slider.js';
import {sliderHost,sliderModel,proposeSlider,nestedSliderEvents} from './field-framework-fixture.js';
import {registerDateField,type DateFieldEvent} from '../../packages/core/src/components/date-field.js';
import {registerTimeField,type TimeFieldEvent} from '../../packages/core/src/components/time-field.js';
import {dateHost,dateModel,proposeDate,nestedDateRequest} from './field-framework-fixture.js';
import {timeHost,timeModel,proposeTime,nestedTimeRequest} from './field-framework-fixture.js';
import type {DateFieldValue} from '../../packages/core/src/date-field-contracts.js';
import type {TimeFieldValue} from '../../packages/core/src/time-field-contracts.js';
import {registerNumberField,type NumberFieldEvent} from '../../packages/core/src/components/number-field.js';
import type {NumberFieldValue} from '../../packages/core/src/number-field-contracts.js';
import {numberHost,numberModel,proposeNumber,nestedNumberRequest} from './field-framework-fixture.js';
import {registerField,type FieldValueEvent} from '../../packages/core/src/components/field.js';
import {fieldModel,fieldHost,fieldInput,propose,formEntries,malformedRequest,mutableRequest,nestedFieldRequest} from './field-framework-fixture.js';
import type {TextFieldState} from '../../packages/core/src/field-contracts.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
let root:Root|undefined;let setValue:(value:string)=>void;let current='';
type Options={state?:TextFieldState;observe?:(event:FieldValueEvent)=>void;change?:(value:string)=>void;ack?:boolean;disabled?:boolean;external?:boolean};
function Consumer({state=fieldModel(),observe,change,ack=true,disabled=false,external=false}:Options){
  const [value,set]=useState('Kitchen');setValue=set;current=value;
  return createElement('form',{id:'react-form'},createElement(TextField,{state,value,onValueRequest:observe,onValueChange:ack?(next:string)=>{change?.(next);set(next);}:undefined,name:'task',defaultValue:'Initial',disabled,form:external?'react-form':undefined,id:'react-field',className:'field',lang:'en',dir:'ltr'}));
}
async function render(options:Options={}){if(!root){const target=document.createElement('main');document.body.append(target);root=createRoot(target);}await act(()=>root!.render(createElement(StrictMode,null,createElement(Consumer,options))));return fieldHost();}
afterEach(async()=>{await act(()=>root?.unmount());root=undefined;document.body.replaceChildren();});
test('pre-upgrade field props survive explicit registration without object/current-value attributes',async()=>{
  const field=await render();expect(customElements.get('vyp-ha-field')).toBeUndefined();expect(field.value).toBe('Kitchen');registerField();await field.updateComplete;
  expect(fieldInput(field).value).toBe('Kitchen');expect(field.state.label).toBe('Task name');expect(field.getAttribute('value')).toBe('Initial');expect(field.hasAttribute('state')).toBe(false);expect(field.id).toBe('react-field');expect(field.className).toBe('field');
});
test('controlled React state acknowledges one request and programmatic changes emit none',async()=>{
  registerField();const observe=vi.fn(),change=vi.fn();const field=await render({observe,change});await field.updateComplete;
  await act(()=>propose(field,'Laundry'));await field.updateComplete;expect(current).toBe('Laundry');expect(field.value).toBe('Laundry');expect(formEntries()).toEqual([['task','Laundry']]);expect(observe).toHaveBeenCalledTimes(1);expect(change).toHaveBeenCalledExactlyOnceWith('Laundry');
  await act(()=>setValue('Programmatic'));await field.updateComplete;expect(fieldInput(field).value).toBe('Programmatic');expect(observe).toHaveBeenCalledTimes(1);
  field.focus();expect(field.shadowRoot!.activeElement).toBe(fieldInput(field));
});
test('cancellation, callback replacement/removal and unhandled requests retain the accepted model',async()=>{
  registerField();const old=vi.fn(),currentObserver=vi.fn((event:FieldValueEvent)=>event.preventDefault()),change=vi.fn();const field=await render({observe:old});await field.updateComplete;
  await render({observe:currentObserver,change});await act(()=>propose(field,'Rejected'));expect(current).toBe('Kitchen');expect(fieldInput(field).value).toBe('Kitchen');expect(change).not.toHaveBeenCalled();expect(old).not.toHaveBeenCalled();expect(currentObserver).toHaveBeenCalledTimes(1);
  await render({ack:false});await act(()=>propose(field,'Unhandled'));expect(field.value).toBe('Kitchen');expect(currentObserver).toHaveBeenCalledTimes(1);
});
test('preserves required validation, disabled/external form properties and model reset',async()=>{
  registerField();const field=await render({external:true});await field.updateComplete;expect(field.form?.id).toBe('react-form');
  await act(()=>setValue(''));await field.updateComplete;field.addEventListener('invalid',event=>event.preventDefault());expect(document.querySelector('form')!.checkValidity()).toBe(false);
  await render({disabled:true});await field.updateComplete;expect(fieldInput(field).disabled).toBe(true);expect(formEntries()).toEqual([]);
  await render();await field.updateComplete;expect(field.hasAttribute('form')).toBe(false);expect(fieldInput(field).disabled).toBe(false);
  await act(()=>document.querySelector('form')!.reset());await field.updateComplete;expect(current).toBe('Initial');expect(field.value).toBe('Initial');
});
test('unmount releases both callbacks even if the old host emits later',async()=>{
  registerField();const observe=vi.fn(),change=vi.fn();const field=await render({observe,change});await field.updateComplete;await act(()=>root!.unmount());root=undefined;
  propose(field,'Retained');expect(observe).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();
});

test('optional React field props and callbacks need no wrapper model or attributes',async()=>{
  registerField();const target=document.createElement('main');document.body.append(target);root=createRoot(target);
  await act(()=>root!.render(createElement(TextField,{state:fieldModel(),value:'Kitchen'})));const field=fieldHost();await field.updateComplete;
  await act(()=>propose(field,'Unhandled'));expect(field.value).toBe('Kitchen');expect(field.name).toBe('');expect(field.defaultValue).toBe('');expect(field.disabled).toBe(false);
});

test('ignores requests from a nested field without canceling the DOM event',async()=>{
  registerField();const observe=vi.fn(),change=vi.fn(),field=await render({observe,change});await field.updateComplete;
  const bubbled=vi.fn();document.body.addEventListener('ha-value-request',bubbled,{once:true});
  await act(()=>{nestedFieldRequest(field);});
  expect(bubbled).toHaveBeenCalledTimes(1);expect(bubbled.mock.calls[0][0].defaultPrevented).toBe(false);
  expect(observe).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();expect(current).toBe('Kitchen');
});
test('rejects malformed native request detail before either application callback',async()=>{registerField();const observe=vi.fn((event:FieldValueEvent)=>event.preventDefault());const field=await render({observe});await field.updateComplete;expect(malformedRequest(field)).toHaveLength(1);expect(observe).not.toHaveBeenCalled();expect(current).toBe('Kitchen');});

test('uses the validated snapshot if an observer mutates a foreign event payload',async()=>{registerField();const field=await render({observe:event=>{Reflect.set(event.detail,'value',42);}});await field.updateComplete;await act(()=>mutableRequest(field));await field.updateComplete;expect(current).toBe('Snapshot');expect(field.value).toBe('Snapshot');});

test('React date field controls nullable model, veto, form reset and teardown',async()=>{
  registerDateField();
  const container=document.createElement('main');document.body.append(container);root=createRoot(container);
  const observe=vi.fn((event:DateFieldEvent)=>{if(event.detail.value==='2024-03-01')event.preventDefault();});
  const state=dateModel();
  function Consumer({options}:{options:boolean}){
    const [value,setValue]=useState<DateFieldValue>(null);
    return createElement('form',{id:'date-form'},createElement(DateField,{state,value,
      ...(options&&{name:'date',defaultValue:'2024-02-28',disabled:false,form:'date-form',onValueRequest:observe,onValueChange:setValue})}));
  }
  await act(()=>root!.render(createElement(Consumer,{options:true})));
  const host=dateHost();await host.updateComplete;
  expect(host.value).toBeNull();expect(host.form?.id).toBe('date-form');
  await act(()=>{nestedDateRequest(host);proposeDate(host,'2024-03-01');});
  expect(host.value).toBeNull();expect(observe).toHaveBeenCalledTimes(1);
  await act(()=>proposeDate(host,'2024-02-29'));
  expect(host.value).toBe('2024-02-29');expect(formEntries()).toEqual([['date','2024-02-29']]);
  await act(()=>host.form!.reset());expect(host.value).toBe('2024-02-28');
  await act(()=>root!.render(createElement(Consumer,{options:false})));
  await act(()=>proposeDate(host,'2024-03-02'));expect(host.value).toBe('2024-02-28');expect(host.hasAttribute('form')).toBe(false);
  await act(()=>root!.unmount());root=undefined;
  proposeDate(host,'2024-03-02');expect(observe).toHaveBeenCalledTimes(3);
});

test('React time field controls nullable model, veto, form reset and teardown',async()=>{
  registerTimeField();
  const container=document.createElement('main');document.body.append(container);root=createRoot(container);
  const observe=vi.fn((event:TimeFieldEvent)=>{if(event.detail.value==='09:01')event.preventDefault();});
  const state=timeModel();
  function Consumer({options}:{options:boolean}){
    const [value,setValue]=useState<TimeFieldValue>(null);
    return createElement('form',{id:'time-form'},createElement(TimeField,{state,value,
      ...(options&&{name:'time',defaultValue:'08:05',disabled:false,form:'time-form',onValueRequest:observe,onValueChange:setValue})}));
  }
  await act(()=>root!.render(createElement(Consumer,{options:true})));
  const host=timeHost();await host.updateComplete;
  expect(host.value).toBeNull();expect(host.form?.id).toBe('time-form');
  await act(()=>{nestedTimeRequest(host);proposeTime(host,'09:01');});
  expect(host.value).toBeNull();expect(observe).toHaveBeenCalledTimes(1);
  await act(()=>proposeTime(host,'09:02'));
  expect(host.value).toBe('09:02');expect(formEntries()).toEqual([['time','09:02']]);
  await act(()=>host.form!.reset());expect(host.value).toBe('08:05');
  await act(()=>root!.render(createElement(Consumer,{options:false})));
  await act(()=>proposeTime(host,'09:03'));expect(host.value).toBe('08:05');expect(host.hasAttribute('form')).toBe(false);
  await act(()=>root!.unmount());root=undefined;
  proposeTime(host,'09:03');expect(observe).toHaveBeenCalledTimes(3);
});

test('React date range field controls nullable model, veto, form reset and teardown',async()=>{
  registerDateRangeField();
  const container=document.createElement('main');document.body.append(container);root=createRoot(container);
  const observe=vi.fn((event:DateRangeEvent)=>{if(event.detail.value?.end.date==='2024-02-25')event.preventDefault();});
  const state=dateRangeModel();
  function Consumer({options}:{options:boolean}){
    const [value,setValue]=useState<DateRangeValue>(null);
    return createElement('form',{id:'range-form'},createElement(DateRangeField,{state,value,
      ...(options&&{name:'window',defaultValue:dateRangeAt('2024-02-24'),disabled:false,form:'range-form',onValueRequest:observe,onValueChange:setValue})}));
  }
  await act(()=>root!.render(createElement(Consumer,{options:true})));
  const host=dateRangeHost();await host.updateComplete;
  expect(host.value).toBeNull();expect(host.form?.id).toBe('range-form');
  await act(()=>{nestedDateRangeRequest(host);proposeDateRange(host,'2024-02-25');});
  expect(host.value).toBeNull();expect(observe).toHaveBeenCalledTimes(1);
  await act(()=>proposeDateRange(host,'2024-02-26'));
  expect(host.value).toEqual(dateRangeAt('2024-02-26'));expect(formEntries()).toEqual([['window',dateRangeFormValue(dateRangeAt('2024-02-26'))]]);
  await act(()=>host.form!.reset());expect(host.value).toEqual(dateRangeAt('2024-02-24'));
  await act(()=>root!.render(createElement(Consumer,{options:false})));
  await act(()=>proposeDateRange(host,'2024-02-27'));expect(host.value).toEqual(dateRangeAt('2024-02-24'));expect(host.hasAttribute('form')).toBe(false);
  await act(()=>root!.unmount());root=undefined;
  proposeDateRange(host,'2024-02-27');expect(observe).toHaveBeenCalledTimes(3);
});

test('React number field controls nullable model, veto, form reset and teardown',async()=>{
  registerNumberField();
  const container=document.createElement('main');document.body.append(container);root=createRoot(container);
  const observe=vi.fn((event:NumberFieldEvent)=>{if(event.detail.value===12)event.preventDefault();});
  const state=numberModel();
  function Consumer({options}:{options:boolean}){
    const [value,setValue]=useState<NumberFieldValue>(null);
    return createElement('form',{id:'number-form'},createElement(NumberField,{state,value,
      ...(options&&{name:'setpoint',defaultValue:20,disabled:false,form:'number-form',onValueRequest:observe,onValueChange:setValue})}));
  }
  await act(()=>root!.render(createElement(Consumer,{options:true})));
  const host=numberHost();await host.updateComplete;
  expect(host.value).toBeNull();expect(host.form?.id).toBe('number-form');
  await act(()=>{nestedNumberRequest(host);proposeNumber(host,'12');});
  expect(host.value).toBeNull();expect(observe).toHaveBeenCalledTimes(1);
  await act(()=>proposeNumber(host,'-2.25'));
  expect(host.value).toBe(-2.25);expect(formEntries()).toEqual([['setpoint','-2.25']]);
  await act(()=>host.form!.reset());expect(host.value).toBe(20);
  await act(()=>root!.render(createElement(Consumer,{options:false})));
  await act(()=>proposeNumber(host,'21'));expect(host.value).toBe(20);expect(host.hasAttribute('form')).toBe(false);
  await act(()=>root!.unmount());root=undefined;
  proposeNumber(host,'21');expect(observe).toHaveBeenCalledTimes(3);
});

test('React slider accepts controlled changes, vetoes and restores the default',async()=>{
  registerSlider();
  const container=document.createElement('main');document.body.append(container);root=createRoot(container);
  const observe=vi.fn((event:SliderEvent)=>{if(event.detail.value===25)event.preventDefault();});
  const commit=vi.fn();
  const state=sliderModel();
  function Consumer({options}:{options:boolean}){
    const [value,setValue]=useState(35);
    return createElement('form',{id:'slider-form'},createElement(Slider,{state,value,
      ...(options&&{name:'brightness',defaultValue:40,disabled:false,form:'slider-form',onValueRequest:observe,onValueChange:setValue,onValueCommit:commit})}));
  }
  await act(()=>root!.render(createElement(Consumer,{options:true})));
  const host=sliderHost();await host.updateComplete;
  expect(host.form?.id).toBe('slider-form');
  await act(()=>{nestedSliderEvents(host);proposeSlider(host,25,true);});
  expect(host.value).toBe(35);expect(observe).toHaveBeenCalledTimes(1);
  expect(commit).not.toHaveBeenCalled();
  await act(()=>proposeSlider(host,45,true));expect(formEntries()).toEqual([['brightness','45']]);
  expect(commit).toHaveBeenCalledExactlyOnceWith(45);
  await act(()=>host.form!.reset());expect(host.value).toBe(40);
  await act(()=>root!.render(createElement(Consumer,{options:false})));
  await act(()=>proposeSlider(host,60,true));expect(host.value).toBe(40);expect(host.hasAttribute('form')).toBe(false);
  await act(()=>root!.unmount());root=undefined;
  proposeSlider(host,55);expect(observe).toHaveBeenCalledTimes(3);
  expect(commit).toHaveBeenCalledTimes(1);
});
