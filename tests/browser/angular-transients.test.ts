import '@angular/compiler';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {Menu,Expansion} from '../../packages/angular/src/index.js';
import {transientAdapterCases,menuModel,expansionModel,type TransientOptions,type TransientMount} from './transient-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[Menu,Expansion],template:`@if(options().kind==='menu'){<vyp-ha-menu [state]="options().menu" (openRequest)="options().onOpenRequest?.($event)" (openChange)="options().onOpenChange?.($event)" (selectRequest)="options().onSelectRequest?.($event)" (select)="options().onSelect?.($event)" id="bound-transient" class="transient" lang="en" dir="ltr" />}@else{<vyp-ha-expansion [state]="options().expansion" (expandedRequest)="options().onExpandedRequest?.($event)" (expandedChange)="options().onExpandedChange?.($event)" id="bound-transient" class="transient" lang="en" dir="ltr"><input aria-label="Draft" value="Initial" />@if(options().project){<span slot="leading-icon">Icon</span><button slot="actions" data-action type="button">Secondary action</button>}</vyp-ha-expansion>}`})
class Consumer {options=signal<TransientOptions>({kind:'menu',menu:menuModel(),expansion:expansionModel(),project:true});}
transientAdapterCases(async(target,initial)=>{
 const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();
 return{host:target.querySelector<TransientMount['host']>('vyp-ha-'+initial.kind)!,update:async patch=>{fixture.componentInstance.options.update(value=>({...value,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();TestBed.resetTestingModule();}};
});
