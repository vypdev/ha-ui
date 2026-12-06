import {dateRangeAt,dateRangeHost,dateRangeModel,nestedDateRangeRequest,proposeDateRange} from './field-framework-fixture.js';
import {dateRangeFormValue,type DateRangeValue} from '../../packages/core/src/date-range-field-contracts.js';
import {registerDateRangeField,type DateRangeEvent} from '../../packages/core/src/components/date-range-field.js';
import {afterEach,expect,test,vi} from 'vitest';
import {createApp,h,nextTick,shallowRef,type App} from 'vue';
import {DateField,DateRangeField,TimeField,NumberField,Slider,TextField} from '../../packages/vue/src/index.js';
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
let app:App|undefined;
function mount(observer?:(event:FieldValueEvent)=>void){
  const value=shallowRef('Kitchen'),state=shallowRef(fieldModel()),disabled=shallowRef(false),external=shallowRef(false),listener=shallowRef(observer),ack=shallowRef(true);
  const target=document.createElement('main');document.body.append(target);app=createApp({render:()=>h('form',{id:'vue-form'},[h(TextField,{state:state.value,modelValue:value.value,'onUpdate:modelValue':ack.value?(next:string)=>{value.value=next;}:undefined,onValueRequest:listener.value,name:'task',defaultValue:'Initial',disabled:disabled.value,form:external.value?'vue-form':undefined,id:'vue-field',class:'field',lang:'en',dir:'ltr'})])});app.mount(target);return {value,state,disabled,external,listener,ack};
}
afterEach(()=>{app?.unmount();app=undefined;document.body.replaceChildren();});
test('Vue preserves field properties before explicit upgrade',async()=>{
  mount();const field=fieldHost();expect(customElements.get('vyp-ha-field')).toBeUndefined();registerField();await field.updateComplete;
  expect(fieldInput(field).value).toBe('Kitchen');expect(field.state.label).toBe('Task name');expect(field.getAttribute('value')).toBe('Initial');expect(field.hasAttribute('state')).toBe(false);expect(field.id).toBe('vue-field');expect(field.className).toBe('field');
});
test('v-model acknowledges one original request and prop updates do not emit changes',async()=>{
  registerField();const observe=vi.fn();const model=mount(observe),field=fieldHost();await field.updateComplete;
  propose(field,'Laundry');await nextTick();await field.updateComplete;expect(model.value.value).toBe('Laundry');expect(formEntries()).toEqual([['task','Laundry']]);expect(observe).toHaveBeenCalledTimes(1);expect(observe.mock.calls[0][0].detail).toEqual({value:'Laundry',reason:'input'});
  model.value.value='Programmatic';await nextTick();await field.updateComplete;expect(fieldInput(field).value).toBe('Programmatic');expect(observe).toHaveBeenCalledTimes(1);
});
test('synchronous cancellation and listener/model-handler removal retain the accepted value',async()=>{
  registerField();const old=vi.fn(),current=vi.fn((event:FieldValueEvent)=>event.preventDefault());const model=mount(old),field=fieldHost();await field.updateComplete;
  model.listener.value=current;await nextTick();propose(field,'Rejected');await nextTick();expect(model.value.value).toBe('Kitchen');expect(field.value).toBe('Kitchen');expect(old).not.toHaveBeenCalled();expect(current).toHaveBeenCalledTimes(1);
  model.listener.value=undefined;model.ack.value=false;await nextTick();propose(field,'Unhandled');await nextTick();expect(fieldInput(field).value).toBe('Kitchen');expect(current).toHaveBeenCalledTimes(1);
});
test('updates shared constraints, disabled and external owner properties and acknowledges reset',async()=>{
  registerField();const model=mount(),field=fieldHost();await field.updateComplete;model.external.value=true;model.disabled.value=true;await nextTick();await field.updateComplete;
  expect(field.form?.id).toBe('vue-form');expect(fieldInput(field).disabled).toBe(true);expect(formEntries()).toEqual([]);model.disabled.value=false;model.external.value=false;model.state.value=fieldModel({label:'Nombre',maxLength:3});await nextTick();await field.updateComplete;
  expect(field.hasAttribute('form')).toBe(false);expect(field.validity.tooLong).toBe(true);expect(fieldInput(field).labels![0].textContent).toBe('Nombre*');expect(fieldInput(field).getAttribute('aria-label')).toBe('Nombre');model.state.value=fieldModel();await nextTick();document.querySelector('form')!.reset();await nextTick();await field.updateComplete;expect(model.value.value).toBe('Initial');expect(field.value).toBe('Initial');
});
test('Vue unmount removes native field subscriptions',async()=>{
  registerField();const observe=vi.fn();mount(observe);const field=fieldHost();await field.updateComplete;app!.unmount();app=undefined;propose(field,'Retained');expect(observe).not.toHaveBeenCalled();
});

test('optional Vue field props and model subscribers need no extra attributes',async()=>{
  registerField();const target=document.createElement('main');document.body.append(target);app=createApp(TextField,{state:fieldModel(),modelValue:'Kitchen'});app.mount(target);const field=fieldHost();await field.updateComplete;
  propose(field,'Unhandled');await nextTick();expect(field.value).toBe('Kitchen');expect(field.name).toBe('');expect(field.defaultValue).toBe('');expect(field.disabled).toBe(false);
});

test('ignores requests from a nested field without canceling the DOM event',async()=>{
  registerField();const observe=vi.fn(),model=mount(observe),field=fieldHost();await field.updateComplete;
  const bubbled=vi.fn();document.body.addEventListener('ha-value-request',bubbled,{once:true});
  nestedFieldRequest(field);await nextTick();
  expect(bubbled).toHaveBeenCalledTimes(1);expect(bubbled.mock.calls[0][0].defaultPrevented).toBe(false);
  expect(observe).not.toHaveBeenCalled();expect(model.value.value).toBe('Kitchen');
});
test('rejects malformed native request detail before the app or model subscriber',async()=>{registerField();const observe=vi.fn((event:FieldValueEvent)=>event.preventDefault()),model=mount(observe),field=fieldHost();await field.updateComplete;expect(malformedRequest(field)).toHaveLength(1);expect(observe).not.toHaveBeenCalled();expect(model.value.value).toBe('Kitchen');});

test('model updates use the validated snapshot after a foreign payload is mutated',async()=>{registerField();const model=mount(event=>{Reflect.set(event.detail,'value',42);}),field=fieldHost();await field.updateComplete;mutableRequest(field);await nextTick();await field.updateComplete;expect(model.value.value).toBe('Snapshot');expect(field.value).toBe('Snapshot');});

test('Vue date field accepts a nullable model and native reset',async()=>{
  registerDateField();
  const model=shallowRef<DateFieldValue>(null),external=shallowRef(false),state=dateModel();
  const observe=vi.fn((event:DateFieldEvent)=>{if(event.detail.value==='2024-03-01')event.preventDefault();});
  const target=document.createElement('main');document.body.append(target);
  app=createApp({render:()=>h('form',{id:'date-form'},[h(DateField,{state,modelValue:model.value,
    name:'date',defaultValue:'2024-02-28',form:external.value?'date-form':undefined,onValueRequest:observe,
    'onUpdate:modelValue':(value:DateFieldValue)=>{model.value=value;}})])});
  app.mount(target);
  const host=dateHost();await host.updateComplete;
  expect(host.value).toBeNull();nestedDateRequest(host);proposeDate(host,'2024-03-01');expect(observe).toHaveBeenCalledTimes(1);
  external.value=true;await nextTick();proposeDate(host,'2024-02-29');await nextTick();
  expect(model.value).toBe('2024-02-29');expect(formEntries()).toEqual([['date','2024-02-29']]);
  host.form!.reset();await nextTick();expect(model.value).toBe('2024-02-28');
  app.unmount();app=undefined;proposeDate(host,'2024-03-02');expect(observe).toHaveBeenCalledTimes(3);
});

test('Vue time field accepts a nullable model and native reset',async()=>{
  registerTimeField();
  const model=shallowRef<TimeFieldValue>(null),external=shallowRef(false),state=timeModel();
  const observe=vi.fn((event:TimeFieldEvent)=>{if(event.detail.value==='09:01')event.preventDefault();});
  const target=document.createElement('main');document.body.append(target);
  app=createApp({render:()=>h('form',{id:'time-form'},[h(TimeField,{state,modelValue:model.value,
    name:'time',defaultValue:'08:05',form:external.value?'time-form':undefined,onValueRequest:observe,
    'onUpdate:modelValue':(value:TimeFieldValue)=>{model.value=value;}})])});
  app.mount(target);
  const host=timeHost();await host.updateComplete;
  expect(host.value).toBeNull();nestedTimeRequest(host);proposeTime(host,'09:01');expect(observe).toHaveBeenCalledTimes(1);
  external.value=true;await nextTick();proposeTime(host,'09:02');await nextTick();
  expect(model.value).toBe('09:02');expect(formEntries()).toEqual([['time','09:02']]);
  host.form!.reset();await nextTick();expect(model.value).toBe('08:05');
  app.unmount();app=undefined;proposeTime(host,'09:03');expect(observe).toHaveBeenCalledTimes(3);
});

test('Vue date range field accepts a nullable model and native reset',async()=>{
  registerDateRangeField();
  const model=shallowRef<DateRangeValue>(null),external=shallowRef(false),state=dateRangeModel();
  const observe=vi.fn((event:DateRangeEvent)=>{if(event.detail.value?.end.date==='2024-02-25')event.preventDefault();});
  const target=document.createElement('main');document.body.append(target);
  app=createApp({render:()=>h('form',{id:'range-form'},[h(DateRangeField,{state,modelValue:model.value,
    name:'window',defaultValue:dateRangeAt('2024-02-24'),form:external.value?'range-form':undefined,onValueRequest:observe,
    'onUpdate:modelValue':(value:DateRangeValue)=>{model.value=value;}})])});
  app.mount(target);
  const host=dateRangeHost();await host.updateComplete;
  expect(host.value).toBeNull();nestedDateRangeRequest(host);proposeDateRange(host,'2024-02-25');expect(observe).toHaveBeenCalledTimes(1);
  external.value=true;await nextTick();proposeDateRange(host,'2024-02-26');await nextTick();
  expect(model.value).toEqual(dateRangeAt('2024-02-26'));expect(formEntries()).toEqual([['window',dateRangeFormValue(dateRangeAt('2024-02-26'))]]);
  host.form!.reset();await nextTick();expect(model.value).toEqual(dateRangeAt('2024-02-24'));
  app.unmount();app=undefined;proposeDateRange(host,'2024-02-27');expect(observe).toHaveBeenCalledTimes(3);
});

test('Vue number field accepts a nullable model and native reset',async()=>{
  registerNumberField();
  const model=shallowRef<NumberFieldValue>(null),external=shallowRef(false),state=numberModel();
  const observe=vi.fn((event:NumberFieldEvent)=>{if(event.detail.value===12)event.preventDefault();});
  const target=document.createElement('main');document.body.append(target);
  app=createApp({render:()=>h('form',{id:'number-form'},[h(NumberField,{state,modelValue:model.value,
    name:'setpoint',defaultValue:20,form:external.value?'number-form':undefined,onValueRequest:observe,
    'onUpdate:modelValue':(value:NumberFieldValue)=>{model.value=value;}})])});
  app.mount(target);
  const host=numberHost();await host.updateComplete;
  expect(host.value).toBeNull();nestedNumberRequest(host);proposeNumber(host,'12');expect(observe).toHaveBeenCalledTimes(1);
  external.value=true;await nextTick();proposeNumber(host,'-2.25');await nextTick();
  expect(model.value).toBe(-2.25);expect(formEntries()).toEqual([['setpoint','-2.25']]);
  host.form!.reset();await nextTick();expect(model.value).toBe(20);
  app.unmount();app=undefined;proposeNumber(host,'21');expect(observe).toHaveBeenCalledTimes(3);
});

test('Vue slider binds numeric proposals through v-model and cleans up on unmount',async()=>{
  registerSlider();
  const model=shallowRef(35),external=shallowRef(false),state=sliderModel();
  const observe=vi.fn((event:SliderEvent)=>{if(event.detail.value===25)event.preventDefault();});
  const commit=vi.fn();
  const target=document.createElement('main');document.body.append(target);
  app=createApp({render:()=>h('form',{id:'slider-form'},[h(Slider,{state,modelValue:model.value,
    name:'brightness',defaultValue:external.value?40:undefined,form:external.value?'slider-form':undefined,onValueRequest:observe,
    onValueCommit:commit,'onUpdate:modelValue':(value:number)=>{model.value=value;}})])});
  app.mount(target);
  const host=sliderHost();await host.updateComplete;
  expect(host.defaultValue).toBe(0);
  nestedSliderEvents(host);proposeSlider(host,25,true);expect(observe).toHaveBeenCalledTimes(1);
  expect(commit).not.toHaveBeenCalled();
  external.value=true;await nextTick();proposeSlider(host,45,true);await nextTick();
  expect(model.value).toBe(45);expect(formEntries()).toEqual([['brightness','45']]);
  expect(commit).toHaveBeenCalledExactlyOnceWith(45);
  host.form!.reset();await nextTick();expect(model.value).toBe(40);
  app.unmount();app=undefined;proposeSlider(host,60);expect(observe).toHaveBeenCalledTimes(3);
});
