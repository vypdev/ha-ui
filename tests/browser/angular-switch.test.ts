import '@angular/compiler';
import {afterEach,expect,test,vi} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {FormControl,FormGroup,ReactiveFormsModule,FormsModule,NgModel} from '@angular/forms';
import {By} from '@angular/platform-browser';
import {registerSwitch,type SwitchChangeEvent} from '../../packages/core/src/components/switch.js';
import {Switch} from '../../packages/angular/src/index.js';
import {switchAdapterCases,switchModel,switchInput,type SwitchOptions} from './switch-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[Switch],template:`<vyp-ha-switch [state]="options().state" [checked]="options().checked" [defaultChecked]="options().defaultChecked??false" [value]="options().value??'on'" [name]="options().name??''" [disabled]="options().disabled??false" [form]="options().form" (checkedRequest)="options().onCheckedRequest?.($event)" (checkedChange)="options().onCheckedChange?.($event)" id="bound-switch" class="choice" dir="ltr" lang="en" />`})
class Consumer {options=signal<SwitchOptions>({state:switchModel(),checked:false});}
afterEach(()=>TestBed.resetTestingModule());
switchAdapterCases(async(target,initial)=>{const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();return {host:target.querySelector('vyp-ha-switch')!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();}};});

@Component({standalone:true,imports:[Switch,ReactiveFormsModule],template:`<form ngNativeValidate [formGroup]="group"><vyp-ha-switch [state]="state()" name="done" [defaultChecked]="true" formControlName="done" (checkedRequest)="observe($event)" /></form>`})
class ReactiveConsumer {group=new FormGroup({done:new FormControl(false,{nonNullable:true})});state=signal(switchModel({required:true}));observe=vi.fn((_event:SwitchChangeEvent)=>{});}
@Component({standalone:true,imports:[Switch,FormsModule],template:`<form ngNativeValidate><vyp-ha-switch [state]="state" [(ngModel)]="value" name="done" [defaultChecked]="true" /></form>`})
class ModelConsumer {state=switchModel();value:boolean|null=false;}
const host=()=>document.querySelector('vyp-ha-switch')!;
async function reactive(strategy:'change'|'blur'|'submit'='change'){
 const fixture=TestBed.createComponent(ReactiveConsumer);fixture.componentInstance.group=new FormGroup({done:new FormControl(false,{nonNullable:true,updateOn:strategy})});fixture.detectChanges();await fixture.whenStable();await host().updateComplete;return fixture;
}
test('CVA preserves one accepted boolean, dirty/touched and programmatic writes',async()=>{
 registerSwitch();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.done,changes=vi.fn();control.valueChanges.subscribe(changes);field.click();fixture.detectChanges();await field.updateComplete;expect(control.value).toBe(true);expect(control.dirty).toBe(true);expect(changes).toHaveBeenCalledExactlyOnceWith(true);field.focus();field.blur();expect(control.touched).toBe(true);control.setValue(false);await field.updateComplete;expect(field.checked).toBe(false);expect(switchInput(field).checked).toBe(false);
});
test('shared Angular validation follows checked while label visibility remains independent',async()=>{
 registerSwitch();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.done;expect(control.errors?.['haSwitch'].valueMissing).toBe(true);fixture.componentInstance.state.set(switchModel({required:true,labelHidden:true}));fixture.detectChanges();control.setValue(true);await field.updateComplete;expect(control.valid).toBe(true);expect(field.state.labelHidden).toBe(true);fixture.componentInstance.state.set(switchModel({error:'Review'}));fixture.detectChanges();expect(control.errors?.['haSwitch'].customError).toBe(true);fixture.componentInstance.state.set(switchModel());fixture.detectChanges();control.setValue(false);expect(control.valid).toBe(true);
});
test('canceled requests leave the Angular control pristine and the view unchecked',async()=>{
 registerSwitch();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.done;fixture.componentInstance.observe.mockImplementation(event=>event.preventDefault());field.click();expect(control.value).toBe(false);expect(control.pristine).toBe(true);expect(switchInput(field).checked).toBe(false);
});
test('Angular disable/enable and nonnullable native/model resets preserve its model default',async()=>{
 registerSwitch();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.done,resetModels:{model:boolean;proposal:boolean}[]=[];
 fixture.componentInstance.observe.mockImplementation(event=>{if(event.detail.reason==='reset')resetModels.push({model:control.value,proposal:event.detail.checked});});
 control.disable();await field.updateComplete;expect(switchInput(field).disabled).toBe(true);expect([...new FormData(field.form!)]).toEqual([]);control.enable();await field.updateComplete;field.click();field.focus();field.blur();document.querySelector('form')!.reset();fixture.detectChanges();await field.updateComplete;expect(resetModels).toEqual([{model:false,proposal:true}]);expect(control.value).toBe(false);expect(field.checked).toBe(false);expect(control.pristine).toBe(true);expect(control.untouched).toBe(true);control.setValue(true);control.reset();await field.updateComplete;expect(field.checked).toBe(false);
});
test('updateOn blur retains the checked draft until touch commits the boolean',async()=>{
 registerSwitch();const fixture=await reactive('blur'),field=host(),control=fixture.componentInstance.group.controls.done;field.focus();field.click();expect(control.value).toBe(false);expect(field.checked).toBe(true);field.blur();expect(control.value).toBe(true);expect(control.touched).toBe(true);
});
test('updateOn submit commits through the real Angular form directive',async()=>{
 registerSwitch();const fixture=await reactive('submit'),field=host(),control=fixture.componentInstance.group.controls.done;field.click();expect(control.value).toBe(false);const form=document.querySelector('form')!;form.addEventListener('submit',event=>event.preventDefault());form.requestSubmit();fixture.detectChanges();await field.updateComplete;expect(control.value).toBe(true);expect(field.checked).toBe(true);
});
test('ngModel accepts booleans and nullable reset renders unchecked without coercing the nullable model',async()=>{
 registerSwitch();const fixture=TestBed.createComponent(ModelConsumer);fixture.detectChanges();await fixture.whenStable();await host().updateComplete;expect(host().checked).toBe(false);host().click();fixture.detectChanges();await fixture.whenStable();expect(fixture.componentInstance.value).toBe(true);const directive=fixture.debugElement.query(By.directive(NgModel)).injector.get(NgModel);directive.control.reset();fixture.detectChanges();await fixture.whenStable();await host().updateComplete;expect(host().checked).toBe(false);expect(directive.control.value).toBe(null);expect(directive.control.pristine).toBe(true);
});
test('CVA snapshots a foreign boolean before observer mutation and destroys model/touch listeners',async()=>{
 registerSwitch();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.done;fixture.componentInstance.observe.mockImplementation(event=>Reflect.set(event.detail,'checked',false));field.dispatchEvent(new CustomEvent('ha-switch-request',{detail:{checked:true,reason:'change'},cancelable:true}));expect(control.value).toBe(true);const observer=fixture.componentInstance.observe;observer.mockClear();control.markAsUntouched();fixture.destroy();field.dispatchEvent(new CustomEvent('ha-switch-request',{detail:{checked:false,reason:'change'},cancelable:true}));field.dispatchEvent(new FocusEvent('focusout'));expect(observer).not.toHaveBeenCalled();expect(control.value).toBe(true);expect(control.untouched).toBe(true);
});
test('native validation blocks unchecked required controls before ngSubmit',async()=>{
 registerSwitch();const fixture=await reactive(),field=host(),control=fixture.componentInstance.group.controls.done,form=document.querySelector('form')!,submits=vi.fn((event:Event)=>event.preventDefault());form.addEventListener('submit',submits);field.addEventListener('invalid',event=>event.preventDefault());form.requestSubmit();expect(submits).not.toHaveBeenCalled();control.setValue(true);form.requestSubmit();expect(submits).toHaveBeenCalledTimes(1);expect([...new FormData(form)]).toEqual([['done','on']]);
});
