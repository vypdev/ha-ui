import '@angular/compiler';
import {afterEach,expect,test,vi} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {FormControl,FormGroup,ReactiveFormsModule,FormsModule,NgModel} from '@angular/forms';
import {By} from '@angular/platform-browser';
import {registerRadio,type RadioChangeEvent} from '../../packages/core/src/components/radio.js';
import {Radio} from '../../packages/angular/src/index.js';
import {radioAdapterCases,radioModel,radioInput,type RadioOptions} from './radio-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[Radio],template:`<vyp-ha-radio [state]="options().state" [checked]="options().checked" [defaultChecked]="options().defaultChecked??false" [value]="options().value??'on'" [name]="options().name??''" [disabled]="options().disabled??false" [form]="options().form" (checkedRequest)="options().onCheckedRequest?.($event)" (checkedChange)="options().onCheckedChange?.($event)" id="bound-radio" class="choice" dir="ltr" lang="en" />`})
class Consumer {options=signal<RadioOptions>({state:radioModel(),checked:false});}
afterEach(()=>TestBed.resetTestingModule());
radioAdapterCases(async(target,initial)=>{const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();return {host:target.querySelector('vyp-ha-radio')!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();}};});


@Component({standalone:true,imports:[Radio,ReactiveFormsModule],template:`<form ngNativeValidate [formGroup]="group"><vyp-ha-radio [state]="state()" name="mode" value="first" [defaultChecked]="true" formControlName="mode" (checkedRequest)="observe($event)" /><vyp-ha-radio [state]="second" name="mode" value="second" formControlName="mode" /></form>`})
class ReactiveConsumer {group=new FormGroup({mode:new FormControl<string|null>(null)});state=signal(radioModel({required:true}));second=radioModel({label:'Second'});observe=vi.fn((_event:RadioChangeEvent)=>{});}
@Component({standalone:true,imports:[Radio,FormsModule],template:`<form><vyp-ha-radio [state]="state" [(ngModel)]="value" name="mode" value="first" /></form>`})
class ModelConsumer {state=radioModel();value:string|null=null;}
const hosts=()=>[...document.querySelectorAll('vyp-ha-radio')];
async function reactive(strategy:'change'|'blur'|'submit'='change',nonNullable=false){const fixture=TestBed.createComponent(ReactiveConsumer);fixture.componentInstance.group=new FormGroup({mode:new FormControl<string|null>(nonNullable?'first':null,{nonNullable,updateOn:strategy})});fixture.detectChanges();await fixture.whenStable();await Promise.all(hosts().map(host=>host.updateComplete));return fixture;}
test('native radio CVAs share one string selection and one successful form entry',async()=>{
 registerRadio();const fixture=await reactive(),[first,second]=hosts(),control=fixture.componentInstance.group.controls.mode,changes=vi.fn();control.valueChanges.subscribe(changes);first.click();expect(control.value).toBe('first');expect(control.dirty).toBe(true);expect(changes).toHaveBeenCalledExactlyOnceWith('first');second.click();expect(control.value).toBe('second');expect(first.checked).toBe(false);expect(second.checked).toBe(true);fixture.componentInstance.state.set(radioModel({label:'Updated'}));fixture.detectChanges();expect(first.checked).toBe(false);expect([...new FormData(first.form!)]).toEqual([['mode','second']]);control.setValue('first');expect(first.checked).toBe(true);expect(second.checked).toBe(false);second.focus();second.blur();expect(control.touched).toBe(true);
});
test('radio CVA required, state error, cancellation and programmatic disable preserve the shared model',async()=>{
 registerRadio();const fixture=await reactive(),[first]=hosts(),control=fixture.componentInstance.group.controls.mode;expect(control.errors?.['haRadio'].valueMissing).toBe(true);fixture.componentInstance.observe.mockImplementation(event=>event.preventDefault());first.click();expect(control.value).toBe(null);expect(control.pristine).toBe(true);fixture.componentInstance.observe.mockImplementation(()=>{});control.setValue('second');expect(control.valid).toBe(true);fixture.componentInstance.state.set(radioModel({error:'Review'}));fixture.detectChanges();expect(control.errors?.['haRadio'].customError).toBe(true);control.disable();await first.updateComplete;expect(radioInput(first).disabled).toBe(true);expect([...new FormData(first.form!)]).toEqual([]);control.enable();await first.updateComplete;expect(radioInput(first).disabled).toBe(false);
});
test.each(['blur','submit'] as const)('independent radio CVA respects updateOn %s',async strategy=>{
 registerRadio();const fixture=await reactive(strategy),[first]=hosts(),control=fixture.componentInstance.group.controls.mode;first.focus();first.click();expect(control.value).toBe(null);expect(first.checked).toBe(true);if(strategy==='blur')first.blur();else{const form=first.form!;form.addEventListener('submit',event=>event.preventDefault());form.requestSubmit();}fixture.detectChanges();expect(control.value).toBe('first');
});
test('nullable and nonnullable resets follow Angular defaults rather than the native checked attribute',async()=>{
 registerRadio();const fixture=await reactive(),[first]=hosts(),control=fixture.componentInstance.group.controls.mode;first.click();first.form!.reset();fixture.detectChanges();expect(control.value).toBe(null);expect(first.checked).toBe(false);expect(control.pristine&&control.untouched).toBe(true);fixture.destroy();const other=await reactive('change',true),[a,b]=hosts(),nonnullable=other.componentInstance.group.controls.mode;b.click();expect(nonnullable.value).toBe('second');a.form!.reset();other.detectChanges();expect(nonnullable.value).toBe('first');expect(a.checked).toBe(true);expect(b.checked).toBe(false);
});
test('ngModel preserves a nullable selection and updates after the radio value changes',async()=>{
 registerRadio();const fixture=TestBed.createComponent(ModelConsumer);fixture.detectChanges();await fixture.whenStable();const [first]=hosts();await first.updateComplete;first.click();fixture.detectChanges();await fixture.whenStable();expect(fixture.componentInstance.value).toBe('first');const directive=fixture.debugElement.query(By.directive(NgModel)).injector.get(NgModel);directive.control.reset();fixture.detectChanges();await fixture.whenStable();expect(first.checked).toBe(false);expect(directive.control.value).toBe(null);
});
test('CVA observes immutable snapshots and teardown removes change and touch listeners',async()=>{
 registerRadio();const fixture=await reactive(),[first]=hosts(),control=fixture.componentInstance.group.controls.mode;fixture.componentInstance.observe.mockImplementation(event=>Reflect.set(event.detail,'checked',false));first.dispatchEvent(new CustomEvent('ha-radio-request',{detail:{checked:true,reason:'change'},cancelable:true}));expect(control.value).toBe('first');first.formStateRestoreCallback('false','restore');expect(control.value).toBe(null);control.setValue('second');first.formStateRestoreCallback('false','restore');expect(control.value).toBe('second');const observe=fixture.componentInstance.observe;observe.mockClear();control.markAsUntouched();fixture.destroy();first.dispatchEvent(new CustomEvent('ha-radio-request',{detail:{checked:true,reason:'change'},cancelable:true}));first.dispatchEvent(new FocusEvent('focusout'));expect(observe).not.toHaveBeenCalled();expect(control.value).toBe('second');expect(control.untouched).toBe(true);
});
test('the CVA model bridge is bounded to the same FormControl',async()=>{
 registerRadio();const first=await reactive(),firstHosts=hosts(),second=TestBed.createComponent(ReactiveConsumer);second.detectChanges();await second.whenStable();document.body.append(first.nativeElement);await Promise.all(hosts().map(host=>host.updateComplete));firstHosts[0].click();expect(first.componentInstance.group.controls.mode.value).toBe('first');expect(second.componentInstance.group.controls.mode.value).toBe(null);expect([...second.nativeElement.querySelectorAll('vyp-ha-radio')].every((host:import('../../packages/core/src/components/radio.js').HaRadio)=>!host.checked)).toBe(true);
});
