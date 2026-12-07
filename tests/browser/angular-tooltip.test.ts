import '@angular/compiler';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {Tooltip,Button} from '../../packages/angular/src/index.js';
import {buttonState} from '../../packages/core/src/button-contracts.js';
import {tooltipAdapterCases,tooltipModel,type TooltipOptions} from './tooltip-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[Tooltip,Button],template:`<vyp-ha-tooltip [state]="options().state" [anchor]="options().anchor??null" (openRequest)="options().onOpenRequest?.($event)" (openChange)="options().onOpenChange?.($event)" id="bound-tooltip" class="help" lang="en" dir="ltr">@if(options().trigger){@if(options().customTrigger){<vyp-ha-button [state]="triggerState" />}@else{<button type="button">More information</button>}}</vyp-ha-tooltip>`})
class Consumer {options=signal<TooltipOptions>({state:tooltipModel()});triggerState=buttonState({label:'More information'});}
tooltipAdapterCases(async(target,initial)=>{
 const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();
 return{host:target.querySelector('vyp-ha-tooltip')!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();TestBed.resetTestingModule();}};
});
