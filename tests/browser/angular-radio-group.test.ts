import '@angular/compiler';
import {afterEach,expect,test,vi} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {FormControl,FormGroup,ReactiveFormsModule,FormsModule,NgModel} from '@angular/forms';
import {By} from '@angular/platform-browser';
import {registerRadioGroup,type RadioValueEvent} from '../../packages/core/src/components/radio-group.js';
import type {RadioSelection} from '../../packages/core/src/radio-contracts.js';
import {RadioGroup} from '../../packages/angular/src/index.js';
import {radioGroupAdapterCases,radioGroupModel,radioGroupPropose,radioGroupControl,type RadioGroupOptions} from './radio-group-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[RadioGroup],template:`<vyp-ha-radio-group [state]="options().state" [value]="options().value" [defaultValue]="options().defaultValue??null" [name]="options().name??''" [disabled]="options().disabled??false" [form]="options().form" (valueRequest)="options().onValueRequest?.($event)" (valueChange)="options().onValueChange?.($event)" id="bound-radio-group" class="choice" dir="ltr" lang="en" />`})
class Consumer {options=signal<RadioGroupOptions>({state:radioGroupModel(),value:null});}
afterEach(()=>TestBed.resetTestingModule());
radioGroupAdapterCases(async(target,initial)=>{const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();return {host:target.querySelector('vyp-ha-radio-group')!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();}};});

@Component({standalone:true,imports:[RadioGroup,ReactiveFormsModule],template:`<form ngNativeValidate [formGroup]="group"><vyp-ha-radio-group [state]="state()" name="category" [defaultValue]="false" formControlName="category" (valueRequest)="observe($event)" /></form>`})
class ReactiveConsumer {group=new FormGroup({category:new FormControl<RadioSelection>(1,{nonNullable:true})});state=signal(radioGroupModel({required:true}));observe=vi.fn((_event:RadioValueEvent)=>{});}
@Component({standalone:true,imports:[RadioGroup,FormsModule],template:`<form><vyp-ha-radio-group [state]="state" [(ngModel)]="value" name="category" [defaultValue]="1" /></form>`})
class ModelConsumer {state=radioGroupModel();value:RadioSelection=false;}
const host=()=>document.querySelector('vyp-ha-radio-group')!;
async function reactive(strategy:'change'|'blur'|'submit'='change',initial:RadioSelection=1){
 const fixture=TestBed.createComponent(ReactiveConsumer);fixture.componentInstance.group=new FormGroup({category:new FormControl<RadioSelection>(initial,{nonNullable:true,updateOn:strategy})});fixture.componentInstance.state.set(radioGroupModel({required:true}));fixture.detectChanges();await fixture.whenStable();await host().updateComplete;return fixture;
}
test('Angular CVA preserves primitive types, one dirty change, touched state and programmatic writes',async()=>{
 registerRadioGroup();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.category,changes=vi.fn();control.valueChanges.subscribe(changes);await radioGroupPropose(field,['2']);fixture.detectChanges();await field.updateComplete;expect(control.value).toBe(false);expect(control.dirty).toBe(true);expect(changes).toHaveBeenCalledExactlyOnceWith(false);field.focus();field.blur();expect(control.touched).toBe(true);control.setValue('1');await field.updateComplete;expect(field.value).toBe('1');expect(radioGroupControl(field).value).toBe('1');
});
test('Angular shared validation follows required, unavailable options, mode and state-error changes',async()=>{
 registerRadioGroup();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.category;control.setValue(null);expect(control.errors?.['haRadioGroup'].valueMissing).toBe(true);control.setValue('missing');expect(control.errors?.['haRadioGroup'].customError).toBe(true);control.setValue(1);expect(control.valid).toBe(true);fixture.componentInstance.state.set(radioGroupModel({error:'Review'}));fixture.detectChanges();expect(control.errors?.['haRadioGroup'].customError).toBe(true);fixture.componentInstance.state.set(radioGroupModel());fixture.detectChanges();control.setValue(false);await field.updateComplete;expect(control.valid).toBe(true);
});
test('canceled Angular requests leave the control pristine and preserve native radio-groupion',async()=>{
 registerRadioGroup();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.category;fixture.componentInstance.observe.mockImplementation(event=>event.preventDefault());await radioGroupPropose(field,['2']);expect(control.value).toBe(1);expect(control.pristine).toBe(true);expect(radioGroupControl(field).value).toBe('0');
});
test('Angular disable/enable and nonnullable native/model reset preserve the framework default',async()=>{
 registerRadioGroup();const fixture=await reactive('change','1'),field=host(),control=fixture.componentInstance.group.controls.category;control.disable();await field.updateComplete;expect(radioGroupControl(field).disabled).toBe(true);expect([...new FormData(field.form!)]).toEqual([]);control.enable();await field.updateComplete;await radioGroupPropose(field,['1']);field.focus();field.blur();document.querySelector('form')!.reset();fixture.detectChanges();await field.updateComplete;expect(control.value).toBe('1');expect(field.value).toBe('1');expect(control.pristine).toBe(true);expect(control.untouched).toBe(true);control.setValue(null);control.reset();await field.updateComplete;expect(field.value).toBe('1');
});
test('Angular updateOn blur keeps the draft until touch commits it',async()=>{
 registerRadioGroup();const fixture=await reactive('blur'),field=host(),control=fixture.componentInstance.group.controls.category;field.focus();await radioGroupPropose(field,['2']);expect(control.value).toBe(1);expect(field.value).toBe(false);field.blur();expect(control.value).toBe(false);expect(control.touched).toBe(true);
});
test('Angular updateOn submit commits through the real form directive',async()=>{
 registerRadioGroup();const fixture=await reactive('submit'),field=host(),control=fixture.componentInstance.group.controls.category;await radioGroupPropose(field,['2']);expect(control.value).toBe(1);const form=document.querySelector('form')!;form.addEventListener('submit',event=>event.preventDefault());form.requestSubmit();fixture.detectChanges();await field.updateComplete;expect(control.value).toBe(false);expect(field.value).toBe(false);
});
test('ngModel preserves boolean values and nullable reset instead of the native default',async()=>{
 registerRadioGroup();const fixture=TestBed.createComponent(ModelConsumer);fixture.detectChanges();await fixture.whenStable();await host().updateComplete;expect(host().value).toBe(false);await radioGroupPropose(host(),['0']);fixture.detectChanges();await fixture.whenStable();expect(fixture.componentInstance.value).toBe(1);const directive=fixture.debugElement.query(By.directive(NgModel)).injector.get(NgModel);directive.control.reset();fixture.detectChanges();await fixture.whenStable();await host().updateComplete;expect(host().value).toBe(null);expect(directive.control.pristine).toBe(true);
});
test('Angular CVA snapshots foreign requests before mutation and destroy removes model/touch listeners',async()=>{
 registerRadioGroup();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.category;fixture.componentInstance.observe.mockImplementation(event=>Reflect.set(event.detail,'value','tampered'));field.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:{value:false,reason:'change'},cancelable:true}));expect(control.value).toBe(false);const observer=fixture.componentInstance.observe;observer.mockClear();control.markAsUntouched();fixture.destroy();field.dispatchEvent(new CustomEvent('ha-radio-group-request',{detail:{value:1,reason:'change'},cancelable:true}));field.dispatchEvent(new FocusEvent('focusout'));expect(observer).not.toHaveBeenCalled();expect(control.value).toBe(false);expect(control.untouched).toBe(true);
});

test('reactive native validation blocks an empty required radio-groupion before ngSubmit',async()=>{
 registerRadioGroup();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.category,form=document.querySelector('form')!,submits=vi.fn((event:Event)=>event.preventDefault());form.addEventListener('submit',submits);field.addEventListener('invalid',event=>event.preventDefault());control.setValue(null);form.requestSubmit();expect(submits).not.toHaveBeenCalled();control.setValue(false);form.requestSubmit();expect(submits).toHaveBeenCalledTimes(1);expect([...new FormData(form)]).toEqual([['category','false']]);
});


