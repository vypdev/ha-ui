import {dateRangeAt,dateRangeHost,dateRangeModel,nestedDateRangeRequest,proposeDateRange} from './field-framework-fixture.js';
import {dateRangeFormValue,type DateRangeValue} from '../../packages/core/src/date-range-field-contracts.js';
import {registerDateRangeField,type DateRangeEvent} from '../../packages/core/src/components/date-range-field.js';
import '@angular/compiler';
import {afterEach,expect,test,vi} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed,type ComponentFixture} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {FormControl,FormGroup,ReactiveFormsModule,FormsModule,NgModel} from '@angular/forms';
import {By} from '@angular/platform-browser';
import {DateField,DateRangeField,TimeField,NumberField,Slider,TextField} from '../../packages/angular/src/index.js';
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
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[TextField,ReactiveFormsModule],template:`<form [formGroup]="group"><vyp-ha-field name="task" defaultValue="Native baseline" [state]="state()" formControlName="task" (valueRequest)="observe($event)" /><button type="reset">Reset</button></form>`})
class ReactiveConsumer {
  group=new FormGroup({task:new FormControl('Kitchen',{nonNullable:true})});state=signal(fieldModel());observe=vi.fn((_event:FieldValueEvent)=>{});
}
@Component({standalone:true,imports:[TextField,FormsModule],template:'<form><vyp-ha-field [state]="state" [(ngModel)]="value" name="task" /></form>'})
class ModelConsumer {state=fieldModel();value:string|null='Kitchen';}
@Component({standalone:true,imports:[TextField],template:`<form id="plain-form"><vyp-ha-field [state]="state()" [value]="value()" [disabled]="disabled()" [form]="external()" (valueRequest)="observe($event)" name="task" /></form>`})
class PlainConsumer {state=signal(fieldModel());value=signal('Kitchen');disabled=signal(false);external=signal<string|undefined>(undefined);observe=vi.fn((_event:FieldValueEvent)=>{});}
function reactive(strategy:'change'|'blur'|'submit'='change'){
  const fixture=TestBed.createComponent(ReactiveConsumer);fixture.componentInstance.group=new FormGroup({task:new FormControl('Kitchen',{nonNullable:true,updateOn:strategy})});fixture.detectChanges();return fixture;
}
async function settle(fixture:ComponentFixture<unknown>){fixture.detectChanges();await fixture.whenStable();await fieldHost().updateComplete;}
afterEach(()=>{TestBed.resetTestingModule();document.body.replaceChildren();});
test('CVA validates and preserves a model written before explicit element upgrade',async()=>{
  const fixture=reactive();const field=fieldHost();expect(customElements.get('vyp-ha-field')).toBeUndefined();expect(field.value).toBe('Kitchen');expect(fixture.componentInstance.group.valid).toBe(true);
  registerField();await settle(fixture);expect(fieldInput(field).value).toBe('Kitchen');expect(field.getAttribute('value')).toBe('Native baseline');expect(field.hasAttribute('state')).toBe(false);expect(document.querySelectorAll('vyp-ha-field')).toHaveLength(1);
});
test('reactive controls receive exactly one accepted change, dirty/touched and programmatic writes',async()=>{
  registerField();const fixture=reactive(),field=fieldHost(),control=fixture.componentInstance.group.controls.task;await settle(fixture);const values=vi.fn();control.valueChanges.subscribe(values);
  propose(field,'Laundry');await settle(fixture);expect(control.value).toBe('Laundry');expect(control.dirty).toBe(true);expect(values).toHaveBeenCalledExactlyOnceWith('Laundry');expect(formEntries()).toEqual([['task','Laundry']]);expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);
  field.focus();field.blur();expect(control.touched).toBe(true);control.setValue('Programmatic');await settle(fixture);expect(fieldInput(field).value).toBe('Programmatic');expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);
});
test('canceled requests never change Angular model/view state',async()=>{
  registerField();const fixture=reactive(),field=fieldHost();await settle(fixture);fixture.componentInstance.observe.mockImplementation(event=>event.preventDefault());propose(field,'Rejected');
  expect(fixture.componentInstance.group.controls.task.value).toBe('Kitchen');expect(fieldInput(field).value).toBe('Kitchen');expect(fixture.componentInstance.group.pristine).toBe(true);
});
test('shared constraints update Angular validation without copying presentation policy',async()=>{
  registerField();const fixture=reactive(),field=fieldHost(),control=fixture.componentInstance.group.controls.task;await settle(fixture);
  control.setValue('');expect(control.errors?.['haField'].valueMissing).toBe(true);control.setValue('a');expect(control.errors?.['haField'].tooShort).toBe(true);control.setValue('Long'.repeat(6));expect(control.errors?.['haField'].tooLong).toBe(true);
  control.setValue('Kitchen');fixture.componentInstance.state.set(fieldModel({error:'Review this value.'}));await settle(fixture);expect(control.errors?.['haField'].customError).toBe(true);
  fixture.componentInstance.state.set(fieldModel({readOnly:true,error:'Review this value.'}));await settle(fixture);expect(control.valid).toBe(true);expect(field.willValidate).toBe(false);
  fixture.componentInstance.state.set(fieldModel());await settle(fixture);expect(control.valid).toBe(true);
});
test('enable/disable and native/model resets preserve Angular defaults and pristine state',async()=>{
  registerField();const fixture=reactive(),field=fieldHost(),control=fixture.componentInstance.group.controls.task;await settle(fixture);control.disable();await settle(fixture);expect(fieldInput(field).disabled).toBe(true);expect(formEntries()).toEqual([]);
  control.enable();await settle(fixture);propose(field,'Laundry');field.focus();field.blur();document.querySelector('form')!.reset();await settle(fixture);
  expect(control.value).toBe('Kitchen');expect(field.value).toBe('Kitchen');expect(control.pristine).toBe(true);expect(control.untouched).toBe(true);
  control.setValue('Changed');control.reset();await settle(fixture);expect(fieldInput(field).value).toBe('Kitchen');
});
test('updateOn blur preserves the draft until touch commits the model',async()=>{
  registerField();const fixture=reactive('blur'),field=fieldHost(),control=fixture.componentInstance.group.controls.task;await settle(fixture);field.focus();propose(field,'Laundry');
  expect(control.value).toBe('Kitchen');expect(fieldInput(field).value).toBe('Laundry');field.blur();await settle(fixture);expect(control.value).toBe('Laundry');expect(control.touched).toBe(true);
});
test('updateOn submit commits through the actual Angular form directive',async()=>{
  registerField();const fixture=reactive('submit'),field=fieldHost(),control=fixture.componentInstance.group.controls.task;await settle(fixture);propose(field,'Laundry');expect(control.value).toBe('Kitchen');
  const form=document.querySelector('form')!;form.addEventListener('submit',event=>event.preventDefault());form.requestSubmit();await settle(fixture);expect(control.value).toBe('Laundry');expect(field.value).toBe('Laundry');
});
test('ngModel supports nullable programmatic reset and user changes',async()=>{
  registerField();const fixture=TestBed.createComponent(ModelConsumer);await settle(fixture);const field=fieldHost();expect(field.value).toBe('Kitchen');propose(field,'Laundry');await settle(fixture);expect(fixture.componentInstance.value).toBe('Laundry');
  const directive=fixture.debugElement.query(By.directive(NgModel)).injector.get(NgModel);directive.control.reset();await settle(fixture);expect(field.value).toBe('');expect(directive.control.pristine).toBe(true);
});
test('standalone value/output, disabled/external owner and no registered callbacks remain safe',async()=>{
  registerField();const fixture=TestBed.createComponent(PlainConsumer);await settle(fixture);const field=fieldHost();propose(field,'Unhandled');expect(field.value).toBe('Kitchen');field.focus();field.blur();
  fixture.componentInstance.external.set('plain-form');fixture.componentInstance.disabled.set(true);await settle(fixture);expect(field.form?.id).toBe('plain-form');expect(fieldInput(field).disabled).toBe(true);fixture.componentInstance.disabled.set(false);fixture.componentInstance.external.set(undefined);fixture.componentInstance.value.set('Acknowledged');await settle(fixture);expect(field.hasAttribute('form')).toBe(false);expect(field.value).toBe('Acknowledged');
});
test('destroy removes both field and touch subscriptions from a retained host',async()=>{
  registerField();const fixture=reactive(),field=fieldHost(),control=fixture.componentInstance.group.controls.task;await settle(fixture);const observer=fixture.componentInstance.observe;fixture.destroy();propose(field,'Retained');field.dispatchEvent(new FocusEvent('focusout'));
  expect(observer).not.toHaveBeenCalled();expect(control.value).toBe('Kitchen');expect(control.untouched).toBe(true);
});

test('ignores requests from a nested field without canceling the DOM event',async()=>{
  registerField();const fixture=reactive(),field=fieldHost();await settle(fixture);
  const {observe,group}=fixture.componentInstance;
  const bubbled=vi.fn();document.body.addEventListener('ha-value-request',bubbled,{once:true});
  nestedFieldRequest(field);
  expect(bubbled).toHaveBeenCalledTimes(1);expect(bubbled.mock.calls[0][0].defaultPrevented).toBe(false);
  expect(observe).not.toHaveBeenCalled();expect(group.controls.task.value).toBe('Kitchen');expect(group.pristine).toBe(true);
});
test('rejects malformed native request detail before Angular output or model changes',async()=>{registerField();const fixture=reactive(),field=fieldHost();await settle(fixture);fixture.componentInstance.observe.mockImplementation(event=>event.preventDefault());expect(malformedRequest(field)).toHaveLength(1);expect(fixture.componentInstance.observe).not.toHaveBeenCalled();expect(fixture.componentInstance.group.controls.task.value).toBe('Kitchen');});

test('CVA uses its validated snapshot after a foreign payload is mutated',async()=>{registerField();const fixture=reactive(),field=fieldHost();await settle(fixture);fixture.componentInstance.observe.mockImplementation(event=>{Reflect.set(event.detail,'value',42);});mutableRequest(field);await settle(fixture);expect(fixture.componentInstance.group.controls.task.value).toBe('Snapshot');expect(field.value).toBe('Snapshot');});

@Component({standalone:true,imports:[DateField,ReactiveFormsModule],template:`
 <form id="date-form" [formGroup]="group">
  <vyp-ha-date-field [state]="state()" defaultValue="2024-02-28" name="date" [form]="'date-form'" formControlName="date" (valueRequest)="observe($event)" />
 </form>`})
class DateConsumer {
  state=signal(dateModel());
  group=new FormGroup({date:new FormControl<DateFieldValue>(null)});
  observe=vi.fn((event:DateFieldEvent)=>{if(event.detail.value==='2024-03-01')event.preventDefault();});
}
@Component({standalone:true,imports:[DateField],template:`
 <form><vyp-ha-date-field [state]="state" value="2024-02-28" [disabled]="disabled()" (valueRequest)="observe($event)" /></form>`})
class PlainDateConsumer{
  state=dateModel();
  disabled=signal(true);
  observe=vi.fn((_event:DateFieldEvent)=>{});
}

test('Angular date CVA validates, retains veto and handles native reset and teardown',async()=>{
  registerDateField();const fixture=TestBed.createComponent(DateConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=dateHost(),{group,observe,state}=fixture.componentInstance;await host.updateComplete;
  const control=group.controls.date;
  expect(control.errors?.['haDateField'].valueMissing).toBe(true);
  nestedDateRequest(host);proposeDate(host,'2024-03-01');expect(observe).toHaveBeenCalledTimes(1);expect(control.value).toBeNull();
  proposeDate(host,'2024-02-29');expect(control.value).toBe('2024-02-29');expect(control.valid).toBe(true);
  expect(formEntries()).toEqual([['date','2024-02-29']]);
  control.setValue('2024-01-31');expect(control.errors?.['haDateField'].rangeUnderflow).toBe(true);
  state.set(dateModel({readOnly:true}));fixture.detectChanges();expect(control.valid).toBe(true);
  state.set(dateModel());fixture.detectChanges();expect(control.valid).toBe(false);
  host.dispatchEvent(new FocusEvent('focusout',{relatedTarget:host}));
  host.focus();host.shadowRoot!.querySelector('input')!.blur();expect(control.touched).toBe(true);
  host.form!.reset();expect(control.value).toBeNull();expect(host.value).toBeNull();expect(control.pristine).toBe(true);
  control.disable();await host.updateComplete;expect(formEntries()).toEqual([]);
  fixture.destroy();proposeDate(host,'2024-03-02');expect(observe).toHaveBeenCalledTimes(3);
});

test('standalone Angular date bindings reflect input props without a form directive',async()=>{
  registerDateField();const fixture=TestBed.createComponent(PlainDateConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=dateHost();await host.updateComplete;expect(host.disabled).toBe(true);
  fixture.componentInstance.disabled.set(false);fixture.detectChanges();await host.updateComplete;
  proposeDate(host,'2024-03-01');host.dispatchEvent(new FocusEvent('focusout',{relatedTarget:host}));
  host.focus();host.shadowRoot!.querySelector('input')!.blur();
  expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);expect(host.value).toBe('2024-02-28');
});

@Component({standalone:true,imports:[TimeField,ReactiveFormsModule],template:`
 <form id="time-form" [formGroup]="group">
  <vyp-ha-time-field [state]="state()" defaultValue="08:05" name="time" [form]="'time-form'" formControlName="time" (valueRequest)="observe($event)" />
 </form>`})
class TimeConsumer {
  state=signal(timeModel());
  group=new FormGroup({time:new FormControl<TimeFieldValue>(null)});
  observe=vi.fn((event:TimeFieldEvent)=>{if(event.detail.value==='09:01')event.preventDefault();});
}
@Component({standalone:true,imports:[TimeField],template:`
 <form><vyp-ha-time-field [state]="state" value="08:05" [disabled]="disabled()" (valueRequest)="observe($event)" /></form>`})
class PlainTimeConsumer{
  state=timeModel();
  disabled=signal(true);
  observe=vi.fn((_event:TimeFieldEvent)=>{});
}

test('Angular time CVA validates, retains veto and handles native reset and teardown',async()=>{
  registerTimeField();const fixture=TestBed.createComponent(TimeConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=timeHost(),{group,observe,state}=fixture.componentInstance;await host.updateComplete;
  const control=group.controls.time;
  expect(control.errors?.['haTimeField'].valueMissing).toBe(true);
  nestedTimeRequest(host);proposeTime(host,'09:01');expect(observe).toHaveBeenCalledTimes(1);expect(control.value).toBeNull();
  proposeTime(host,'09:02');expect(control.value).toBe('09:02');expect(control.valid).toBe(true);
  expect(formEntries()).toEqual([['time','09:02']]);
  control.setValue('07:59');expect(control.errors?.['haTimeField'].rangeUnderflow).toBe(true);
  state.set(timeModel({readOnly:true}));fixture.detectChanges();expect(control.valid).toBe(true);
  state.set(timeModel());fixture.detectChanges();expect(control.valid).toBe(false);
  host.dispatchEvent(new FocusEvent('focusout',{relatedTarget:host}));
  host.focus();host.shadowRoot!.querySelector('input')!.blur();expect(control.touched).toBe(true);
  host.form!.reset();expect(control.value).toBeNull();expect(host.value).toBeNull();expect(control.pristine).toBe(true);
  control.disable();await host.updateComplete;expect(formEntries()).toEqual([]);
  fixture.destroy();proposeTime(host,'09:03');expect(observe).toHaveBeenCalledTimes(3);
});

test('Angular time forms keep the accepted model and expose invalid drafts', async () => {
  registerTimeField();
  const fixture = TestBed.createComponent(TimeConsumer);
  fixture.detectChanges();
  await fixture.whenStable();
  const host = timeHost();
  const {group, observe} = fixture.componentInstance;
  const control = group.controls.time;
  control.setValue('09:02');
  await host.updateComplete;
  const validate = vi.spyOn(control, 'updateValueAndValidity');
  const child = document.createElement('span');
  host.append(child);
  child.dispatchEvent(new Event('ha-time-validity-change', {bubbles: true, composed: true}));
  expect(validate).not.toHaveBeenCalled();

  const hour = host.shadowRoot!.querySelector<HTMLInputElement>('#hour')!;
  hour.value = '19';
  hour.dispatchEvent(new Event('input'));
  expect(control.errors?.['haTimeField'].rangeOverflow).toBe(true);
  expect(control.value).toBe('09:02');
  expect(formEntries()).toEqual([['time', '09:02']]);
  expect(observe).not.toHaveBeenCalled();
  hour.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
  await host.updateComplete;
  expect(control.valid).toBe(true);
  expect(hour.value).toBe('9');
  hour.value = '25';
  hour.dispatchEvent(new Event('input'));
  expect(control.errors?.['haTimeField'].badInput).toBe(true);
  fixture.destroy();
  validate.mockClear();
  host.dispatchEvent(new Event('ha-time-validity-change'));
  expect(validate).not.toHaveBeenCalled();
});

test('standalone Angular time bindings reflect input props without a form directive',async()=>{
  registerTimeField();const fixture=TestBed.createComponent(PlainTimeConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=timeHost();await host.updateComplete;expect(host.disabled).toBe(true);
  fixture.componentInstance.disabled.set(false);fixture.detectChanges();await host.updateComplete;
  proposeTime(host,'09:01');host.dispatchEvent(new FocusEvent('focusout',{relatedTarget:host}));
  host.focus();host.shadowRoot!.querySelector('input')!.blur();
  expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);expect(host.value).toBe('08:05');
});

@Component({standalone:true,imports:[DateRangeField,ReactiveFormsModule],template:`
 <form id="range-form" [formGroup]="group">
  <vyp-ha-date-range-field [state]="state()" [defaultValue]="initial" name="window" [form]="'range-form'" formControlName="window" (valueRequest)="observe($event)" />
 </form>`})
class DateRangeConsumer {
  initial=dateRangeAt('2024-02-24');
  state=signal(dateRangeModel());
  group=new FormGroup({window:new FormControl<DateRangeValue>(null)});
  observe=vi.fn((event:DateRangeEvent)=>{if(event.detail.value?.end.date==='2024-02-25')event.preventDefault();});
}
@Component({standalone:true,imports:[DateRangeField],template:`
 <form><vyp-ha-date-range-field [state]="state" [value]="initial" [disabled]="disabled()" (valueRequest)="observe($event)" /></form>`})
class PlainDateRangeConsumer{
  initial=dateRangeAt('2024-02-24');
  state=dateRangeModel();
  disabled=signal(true);
  observe=vi.fn((_event:DateRangeEvent)=>{});
}

test('Angular date range CVA validates, retains veto and handles native reset and teardown',async()=>{
  registerDateRangeField();const fixture=TestBed.createComponent(DateRangeConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=dateRangeHost(),{group,observe,state}=fixture.componentInstance;await host.updateComplete;
  const control=group.controls.window;
  expect(control.errors?.['haDateRangeField'].valueMissing).toBe(true);
  nestedDateRangeRequest(host);proposeDateRange(host,'2024-02-25');expect(observe).toHaveBeenCalledTimes(1);expect(control.value).toBeNull();
  proposeDateRange(host,'2024-02-26');expect(control.value).toEqual(dateRangeAt('2024-02-26'));expect(control.valid).toBe(true);
  expect(formEntries()).toEqual([['window',dateRangeFormValue(dateRangeAt('2024-02-26'))]]);
  control.setValue(dateRangeAt('2024-02-19'));expect(control.errors?.['haDateRangeField'].rangeUnderflow).toBe(true);
  state.set(dateRangeModel({readOnly:true}));fixture.detectChanges();expect(control.valid).toBe(true);
  state.set(dateRangeModel());fixture.detectChanges();expect(control.valid).toBe(false);
  host.dispatchEvent(new FocusEvent('focusout',{relatedTarget:host}));
  host.focus();host.shadowRoot!.querySelector<HTMLButtonElement>('#trigger')!.blur();expect(control.touched).toBe(true);
  host.form!.reset();expect(control.value).toBeNull();expect(host.value).toBeNull();expect(control.pristine).toBe(true);
  control.disable();await host.updateComplete;expect(formEntries()).toEqual([]);
  fixture.destroy();proposeDateRange(host,'2024-02-27');expect(observe).toHaveBeenCalledTimes(3);
});

test('standalone Angular date range bindings reflect input props without a form directive',async()=>{
  registerDateRangeField();const fixture=TestBed.createComponent(PlainDateRangeConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=dateRangeHost();await host.updateComplete;expect(host.disabled).toBe(true);
  fixture.componentInstance.disabled.set(false);fixture.detectChanges();await host.updateComplete;
  proposeDateRange(host,'2024-02-25');host.dispatchEvent(new FocusEvent('focusout',{relatedTarget:host}));
  host.focus();host.shadowRoot!.querySelector<HTMLButtonElement>('#trigger')!.blur();
  expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);expect(host.value).toEqual(dateRangeAt('2024-02-24'));
});

@Component({standalone:true,imports:[NumberField,ReactiveFormsModule],template:`
 <form id="number-form" [formGroup]="group">
  <vyp-ha-number-field [state]="state()" [defaultValue]="20" name="setpoint" [form]="'number-form'" formControlName="setpoint" (valueRequest)="observe($event)" />
 </form>`})
class NumberConsumer {
  state=signal(numberModel());
  group=new FormGroup({setpoint:new FormControl<NumberFieldValue>(null)});
  observe=vi.fn((event:NumberFieldEvent)=>{if(event.detail.value===12)event.preventDefault();});
}
@Component({standalone:true,imports:[NumberField],template:`
 <form><vyp-ha-number-field [state]="state" [value]="7" [disabled]="disabled()" (valueRequest)="observe($event)" /></form>`})
class PlainNumberConsumer{
  state=numberModel();
  disabled=signal(true);
  observe=vi.fn((_event:NumberFieldEvent)=>{});
}

test('Angular numeric CVA validates, retains veto and handles native reset and teardown',async()=>{
  registerNumberField();const fixture=TestBed.createComponent(NumberConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=numberHost(),{group,observe,state}=fixture.componentInstance;await host.updateComplete;
  const control=group.controls.setpoint;
  expect(control.errors?.['haNumberField'].valueMissing).toBe(true);
  nestedNumberRequest(host);proposeNumber(host,'12');expect(observe).toHaveBeenCalledTimes(1);expect(control.value).toBeNull();
  proposeNumber(host,'-2.25');expect(control.value).toBe(-2.25);expect(control.valid).toBe(true);
  expect(formEntries()).toEqual([['setpoint','-2.25']]);
  control.setValue(-2.1);expect(control.errors?.['haNumberField'].stepMismatch).toBe(true);
  state.set(numberModel({readOnly:true}));fixture.detectChanges();expect(control.valid).toBe(true);
  state.set(numberModel());fixture.detectChanges();expect(control.valid).toBe(false);
  host.focus();host.blur();expect(control.touched).toBe(true);
  host.form!.reset();expect(control.value).toBeNull();expect(host.value).toBeNull();expect(control.pristine).toBe(true);
  control.disable();await host.updateComplete;expect(formEntries()).toEqual([]);
  fixture.destroy();proposeNumber(host,'21');expect(observe).toHaveBeenCalledTimes(3);
});

test('standalone Angular number bindings reflect input props without a form directive',async()=>{
  registerNumberField();const fixture=TestBed.createComponent(PlainNumberConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=numberHost();await host.updateComplete;expect(host.disabled).toBe(true);
  fixture.componentInstance.disabled.set(false);fixture.detectChanges();await host.updateComplete;
  proposeNumber(host,'12');host.focus();host.blur();
  expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);expect(host.value).toBe(7);
});

@Component({standalone:true,imports:[Slider,ReactiveFormsModule],template:`
 <form id="slider-form" [formGroup]="group">
  <vyp-ha-slider [state]="state()" [defaultValue]="40" [form]="'slider-form'" name="brightness" formControlName="brightness" (valueRequest)="observe($event)" (valueCommit)="commit($event)" />
 </form>`})
class SliderConsumer {
  state=signal(sliderModel());
  group=new FormGroup({brightness:new FormControl<number|null>(null)});
  observe=vi.fn((event:SliderEvent)=>{if(event.detail.value===25)event.preventDefault();});
  commit=vi.fn();
}
@Component({standalone:true,imports:[Slider],template:`
 <form><vyp-ha-slider [state]="state" [value]="value()" [disabled]="disabled()" (valueRequest)="observe($event)" /></form>`})
class PlainSliderConsumer {
  state=sliderModel();
  value=signal<number|undefined>(undefined);
  disabled=signal(true);
  observe=vi.fn((_event:SliderEvent)=>{});
}

test('Angular slider CVA handles veto, form submission, focus, reset and teardown',async()=>{
  registerSlider();const fixture=TestBed.createComponent(SliderConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=sliderHost(),{group,observe,commit,state}=fixture.componentInstance;await host.updateComplete;
  const control=group.controls.brightness;
  expect(host.value).toBe(40);
  state.set(sliderModel({min:10}));fixture.detectChanges();expect(host.value).toBe(40);
  nestedSliderEvents(host);proposeSlider(host,25,true);expect(observe).toHaveBeenCalledTimes(1);expect(control.value).toBeNull();
  expect(commit).not.toHaveBeenCalled();
  proposeSlider(host,45,true);expect(control.value).toBe(45);expect(formEntries()).toEqual([['brightness','45']]);
  expect(commit).toHaveBeenCalledExactlyOnceWith(45);
  state.set(sliderModel({min:15}));fixture.detectChanges();expect(host.value).toBe(45);
  host.focus();host.blur();expect(control.touched).toBe(true);
  host.form!.reset();expect(control.value).toBeNull();expect(host.value).toBe(40);expect(control.pristine).toBe(true);
  control.disable();await host.updateComplete;expect(formEntries()).toEqual([]);
  fixture.destroy();proposeSlider(host,60);expect(observe).toHaveBeenCalledTimes(3);
});

test('standalone Angular slider reflects its props without a form directive',async()=>{
  registerSlider();const fixture=TestBed.createComponent(PlainSliderConsumer);fixture.detectChanges();await fixture.whenStable();
  const host=sliderHost();await host.updateComplete;expect(host.disabled).toBe(true);
  expect(host.value).toBe(0);
  fixture.componentInstance.value.set(7);fixture.componentInstance.disabled.set(false);fixture.detectChanges();await host.updateComplete;
  proposeSlider(host,45);host.focus();host.blur();
  expect(fixture.componentInstance.observe).toHaveBeenCalledTimes(1);expect(host.value).toBe(5);
});
