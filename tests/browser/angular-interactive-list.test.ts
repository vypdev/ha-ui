import '@angular/compiler';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {InteractiveRow,List} from '../../packages/angular/src/index.js';
import type {InteractiveRowState,ListState} from '../../packages/core/src/interactive-row-contracts.js';
import {interactiveAdapterCases,interactiveModel,type InteractiveMode,type InteractiveOptions} from './interactive-list-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[InteractiveRow,List],template:`@if(mode==='row'){<vyp-ha-interactive-row [state]="rowState" (pressRequest)="options().onPressRequest?.($event)" (press)="options().onPress?.($event)" id="bound-interactive" class="action" lang="en" dir="ltr">@if(options().icons){<span slot="leading">+</span><span slot="trailing">Meta</span>}@if(options().secondary){<button type="button" data-secondary slot="secondary" (click)="options().onSecondary?.()">More actions</button>}</vyp-ha-interactive-row>}@else{<vyp-ha-list [state]="listState" (pressRequest)="options().onPressRequest?.($event)" (press)="options().onPress?.($event)" id="bound-interactive" class="action" lang="en" dir="ltr">@if(options().icons){<span slot="leading-general">+</span><span slot="trailing-general">Meta</span>}@if(options().secondary){<button type="button" data-secondary slot="secondary-general" (click)="options().onSecondary?.()">More actions</button>}</vyp-ha-list>}`})
class Consumer{mode:InteractiveMode='row';options=signal<InteractiveOptions>({state:interactiveModel('row')});get rowState(){return this.options().state as InteractiveRowState;}get listState(){return this.options().state as ListState;}}
interactiveAdapterCases(async(target,mode,initial)=>{
 const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.mode=mode;fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();return{host:target.querySelector(mode==='row'?'vyp-ha-interactive-row':'vyp-ha-list')!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();TestBed.resetTestingModule();}};
});
