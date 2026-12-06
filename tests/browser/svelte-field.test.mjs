import {dateRangeAt,dateRangeHost,dateRangeModel,nestedDateRangeRequest,proposeDateRange} from './field-framework-fixture.js';
import {dateRangeFormValue} from '../../packages/core/src/date-range-field-contracts.js';
import {registerDateRangeField} from '../../packages/core/src/components/date-range-field.js';
import DateRangeField from '../../packages/svelte/src/DateRangeField.svelte';
import {afterEach,expect,test,vi} from 'vitest';
import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteField.svelte';
import TextField from '../../packages/svelte/src/Field.svelte';
import DateField from '../../packages/svelte/src/DateField.svelte';
import TimeField from '../../packages/svelte/src/TimeField.svelte';
import NumberField from '../../packages/svelte/src/NumberField.svelte';
import Slider from '../../packages/svelte/src/Slider.svelte';
import {registerSlider} from '../../packages/core/src/components/slider.js';
import {sliderHost,sliderModel,proposeSlider,nestedSliderEvents} from './field-framework-fixture.js';
import {registerDateField} from '../../packages/core/src/components/date-field.js';
import {registerTimeField} from '../../packages/core/src/components/time-field.js';
import {dateHost,dateModel,proposeDate,nestedDateRequest} from './field-framework-fixture.js';
import {timeHost,timeModel,proposeTime,nestedTimeRequest} from './field-framework-fixture.js';
import {registerNumberField} from '../../packages/core/src/components/number-field.js';
import {numberHost,numberModel,proposeNumber,nestedNumberRequest} from './field-framework-fixture.js';
import {registerField} from '../../packages/core/src/components/field.js';
import {fieldModel,fieldHost,fieldInput,propose,formEntries,malformedRequest,mutableRequest,nestedFieldRequest} from './field-framework-fixture.js';
let instance;
function attach(component=Consumer,props={}){const target=document.createElement('main');document.body.append(target);instance=mount(component,{target,props});flushSync();return instance;}
afterEach(async()=>{if(instance)await unmount(instance);instance=undefined;document.body.replaceChildren();});
test('compiled Svelte preserves pre-upgrade field props',async()=>{
  attach();const field=fieldHost();expect(customElements.get('vyp-ha-field')).toBeUndefined();registerField();await field.updateComplete;
  expect(fieldInput(field).value).toBe('Kitchen');expect(field.state.label).toBe('Task name');expect(field.getAttribute('value')).toBe('Initial');expect(field.hasAttribute('state')).toBe(false);expect(field.id).toBe('svelte-field');expect(field.className).toBe('field');
});
test('typed callback props acknowledge one request through application runes',async()=>{
  registerField();const observe=vi.fn(),consumer=attach(Consumer,{observe}),field=fieldHost();await field.updateComplete;
  flushSync(()=>propose(field,'Laundry'));await field.updateComplete;expect(consumer.current()).toBe('Laundry');expect(formEntries()).toEqual([['task','Laundry']]);expect(observe).toHaveBeenCalledTimes(1);
  flushSync(()=>consumer.update('Programmatic'));await field.updateComplete;expect(fieldInput(field).value).toBe('Programmatic');expect(observe).toHaveBeenCalledTimes(1);
});
test('replacement, cancellation and callback removal preserve the controlled model',async()=>{
  registerField();const old=vi.fn(),current=vi.fn(event=>event.preventDefault()),consumer=attach(Consumer,{observe:old}),field=fieldHost();await field.updateComplete;
  flushSync(()=>consumer.setHandler(current));flushSync(()=>propose(field,'Rejected'));expect(consumer.current()).toBe('Kitchen');expect(fieldInput(field).value).toBe('Kitchen');expect(old).not.toHaveBeenCalled();expect(current).toHaveBeenCalledTimes(1);
  flushSync(()=>{consumer.setHandler(undefined);consumer.stopAcknowledging();});flushSync(()=>propose(field,'Unhandled'));expect(field.value).toBe('Kitchen');expect(current).toHaveBeenCalledTimes(1);
});
test('updates constraints, disabled/external owner and reset through the application model',async()=>{
  registerField();const consumer=attach(),field=fieldHost();await field.updateComplete;flushSync(()=>{consumer.setExternal(true);consumer.setDisabled(true);});await field.updateComplete;
  expect(field.form?.id).toBe('svelte-form');expect(fieldInput(field).disabled).toBe(true);expect(formEntries()).toEqual([]);
  flushSync(()=>{consumer.setExternal(false);consumer.setDisabled(false);consumer.configure(fieldModel({label:'Nombre',maxLength:3}));});await field.updateComplete;expect(field.hasAttribute('form')).toBe(false);expect(field.validity.tooLong).toBe(true);expect(fieldInput(field).labels[0].textContent).toBe('Nombre*');expect(fieldInput(field).getAttribute('aria-label')).toBe('Nombre');
  flushSync(()=>document.querySelector('form').reset());await field.updateComplete;expect(consumer.current()).toBe('Initial');expect(field.value).toBe('Initial');
});
test('standalone defaults and absent callbacks stay controlled and unmount releases subscriptions',async()=>{
  registerField();attach(TextField,{state:fieldModel(),value:'Kitchen'});const field=fieldHost();await field.updateComplete;propose(field,'Unhandled');expect(fieldInput(field).value).toBe('Kitchen');expect(field.name).toBe('');expect(field.defaultValue).toBe('');
  await unmount(instance);instance=undefined;const observe=vi.fn();attach(Consumer,{observe});const retained=fieldHost();await retained.updateComplete;await unmount(instance);instance=undefined;propose(retained,'Retained');expect(observe).not.toHaveBeenCalled();
});

test('ignores requests from a nested field without canceling the DOM event',async()=>{
  registerField();const observe=vi.fn(),consumer=attach(Consumer,{observe}),field=fieldHost();await field.updateComplete;
  const bubbled=vi.fn();document.body.addEventListener('ha-value-request',bubbled,{once:true});
  flushSync(()=>{nestedFieldRequest(field);});
  expect(bubbled).toHaveBeenCalledTimes(1);expect(bubbled.mock.calls[0][0].defaultPrevented).toBe(false);
  expect(observe).not.toHaveBeenCalled();expect(consumer.current()).toBe('Kitchen');
});
test('rejects malformed native request detail before Svelte callbacks',async()=>{registerField();const observe=vi.fn(event=>event.preventDefault()),consumer=attach(Consumer,{observe}),field=fieldHost();await field.updateComplete;expect(malformedRequest(field)).toHaveLength(1);expect(observe).not.toHaveBeenCalled();expect(consumer.current()).toBe('Kitchen');});

test('application rune updates use the validated snapshot after a foreign payload is mutated',async()=>{registerField();const consumer=attach(Consumer,{observe:event=>{Reflect.set(event.detail,'value',42);}}),field=fieldHost();await field.updateComplete;flushSync(()=>mutableRequest(field));await field.updateComplete;expect(consumer.current()).toBe('Snapshot');expect(field.value).toBe('Snapshot');});

test('Svelte date field keeps a controlled model and releases observers',async()=>{
  registerDateField();const state=dateModel();
  attach(DateField,{state,value:null});const first=dateHost();await first.updateComplete;
  proposeDate(first,'2024-03-01');expect(first.value).toBeNull();await unmount(instance);instance=undefined;
  const observe=vi.fn(event=>{if(event.detail.value==='2024-03-01')event.preventDefault();});
  const change=vi.fn(value=>{dateHost().value=value;});
  const owner=document.createElement('form');owner.id='date-form';document.body.append(owner);
  attach(DateField,{state,value:null,form:owner.id,name:'date',defaultValue:'2024-02-28',disabled:false,onValueRequest:observe,onValueChange:change});
  const host=dateHost();await host.updateComplete;
  nestedDateRequest(host);proposeDate(host,'2024-03-01');expect(change).not.toHaveBeenCalled();expect(observe).toHaveBeenCalledTimes(1);
  proposeDate(host,'2024-02-29');expect(host.value).toBe('2024-02-29');expect(formEntries()).toEqual([['date','2024-02-29']]);
  owner.reset();expect(host.value).toBe('2024-02-28');
  await unmount(instance);instance=undefined;
  proposeDate(host,'2024-03-02');expect(observe).toHaveBeenCalledTimes(3);
});

test('Svelte time field keeps a controlled model and releases observers',async()=>{
  registerTimeField();const state=timeModel();
  attach(TimeField,{state,value:null});const first=timeHost();await first.updateComplete;
  proposeTime(first,'09:01');expect(first.value).toBeNull();await unmount(instance);instance=undefined;
  const observe=vi.fn(event=>{if(event.detail.value==='09:01')event.preventDefault();});
  const change=vi.fn(value=>{timeHost().value=value;});
  const owner=document.createElement('form');owner.id='time-form';document.body.append(owner);
  attach(TimeField,{state,value:null,form:owner.id,name:'time',defaultValue:'08:05',disabled:false,onValueRequest:observe,onValueChange:change});
  const host=timeHost();await host.updateComplete;
  nestedTimeRequest(host);proposeTime(host,'09:01');expect(change).not.toHaveBeenCalled();expect(observe).toHaveBeenCalledTimes(1);
  proposeTime(host,'09:02');expect(host.value).toBe('09:02');expect(formEntries()).toEqual([['time','09:02']]);
  owner.reset();expect(host.value).toBe('08:05');
  await unmount(instance);instance=undefined;
  proposeTime(host,'09:03');expect(observe).toHaveBeenCalledTimes(3);
});

test('Svelte date range field keeps a controlled model and releases observers',async()=>{
  registerDateRangeField();const state=dateRangeModel();
  attach(DateRangeField,{state,value:null});const first=dateRangeHost();await first.updateComplete;
  proposeDateRange(first,'2024-02-25');expect(first.value).toBeNull();await unmount(instance);instance=undefined;
  const observe=vi.fn(event=>{if(event.detail.value?.end.date==='2024-02-25')event.preventDefault();});
  const change=vi.fn(value=>{dateRangeHost().value=value;});
  const owner=document.createElement('form');owner.id='range-form';document.body.append(owner);
  attach(DateRangeField,{state,value:null,form:owner.id,name:'window',defaultValue:dateRangeAt('2024-02-24'),disabled:false,onValueRequest:observe,onValueChange:change});
  const host=dateRangeHost();await host.updateComplete;
  nestedDateRangeRequest(host);proposeDateRange(host,'2024-02-25');expect(change).not.toHaveBeenCalled();expect(observe).toHaveBeenCalledTimes(1);
  proposeDateRange(host,'2024-02-26');expect(host.value).toEqual(dateRangeAt('2024-02-26'));expect(formEntries()).toEqual([['window',dateRangeFormValue(dateRangeAt('2024-02-26'))]]);
  owner.reset();expect(host.value).toEqual(dateRangeAt('2024-02-24'));
  await unmount(instance);instance=undefined;
  proposeDateRange(host,'2024-02-27');expect(observe).toHaveBeenCalledTimes(3);
});

test('Svelte number field keeps a controlled model and releases observers',async()=>{
  registerNumberField();const state=numberModel();
  attach(NumberField,{state,value:null});const first=numberHost();await first.updateComplete;
  proposeNumber(first,'12');expect(first.value).toBeNull();await unmount(instance);instance=undefined;
  const observe=vi.fn(event=>{if(event.detail.value===12)event.preventDefault();});
  const change=vi.fn(value=>{numberHost().value=value;});
  const owner=document.createElement('form');owner.id='number-form';document.body.append(owner);
  attach(NumberField,{state,value:null,form:owner.id,name:'setpoint',defaultValue:20,disabled:false,onValueRequest:observe,onValueChange:change});
  const host=numberHost();await host.updateComplete;
  nestedNumberRequest(host);proposeNumber(host,'12');expect(change).not.toHaveBeenCalled();expect(observe).toHaveBeenCalledTimes(1);
  proposeNumber(host,'-2.25');expect(host.value).toBe(-2.25);expect(formEntries()).toEqual([['setpoint','-2.25']]);
  owner.reset();expect(host.value).toBe(20);
  await unmount(instance);instance=undefined;
  proposeNumber(host,'21');expect(observe).toHaveBeenCalledTimes(3);
});

test('Svelte slider keeps app-owned values and form reset callbacks through mount',async()=>{
  registerSlider();const state=sliderModel();
  attach(Slider,{state,value:35});const first=sliderHost();await first.updateComplete;
  proposeSlider(first,25);expect(first.value).toBe(35);await unmount(instance);instance=undefined;
  const observe=vi.fn(event=>{if(event.detail.value===25)event.preventDefault();});
  const change=vi.fn(value=>{sliderHost().value=value;});
  const commit=vi.fn();
  const owner=document.createElement('form');owner.id='slider-form';document.body.append(owner);
  attach(Slider,{state,value:35,form:owner.id,name:'brightness',defaultValue:40,disabled:false,onValueRequest:observe,onValueChange:change,onValueCommit:commit});
  const host=sliderHost();await host.updateComplete;
  nestedSliderEvents(host);proposeSlider(host,25,true);expect(change).not.toHaveBeenCalled();expect(observe).toHaveBeenCalledTimes(1);
  expect(commit).not.toHaveBeenCalled();
  proposeSlider(host,45,true);expect(host.value).toBe(45);expect(formEntries()).toEqual([['brightness','45']]);
  expect(commit).toHaveBeenCalledExactlyOnceWith(45);
  owner.reset();expect(host.value).toBe(40);
  await unmount(instance);instance=undefined;
  proposeSlider(host,55);expect(observe).toHaveBeenCalledTimes(3);
});
