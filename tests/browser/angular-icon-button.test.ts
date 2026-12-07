import '@angular/compiler';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {IconButton} from '../../packages/angular/src/index.js';
import {iconButtonAdapterCases,iconButtonModel,type IconButtonOptions} from './icon-button-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[IconButton],template:`<vyp-ha-icon-button [state]="options().state" [type]="options().type??'button'" [name]="options().name??''" [value]="options().value??''" [disabled]="options().disabled??false" [formNoValidate]="options().formNoValidate??false" [form]="options().form" (pressRequest)="options().onPressRequest?.($event)" (press)="options().onPress?.($event)" id="bound-icon-button" class="action" lang="en" dir="ltr">@if(options().icons){<span slot="leading">+</span>}</vyp-ha-icon-button>`})
class Consumer {options=signal<IconButtonOptions>({state:iconButtonModel()});}
iconButtonAdapterCases(async(target,initial)=>{
  const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();
  return {host:target.querySelector('vyp-ha-icon-button')!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();TestBed.resetTestingModule();}};
});
