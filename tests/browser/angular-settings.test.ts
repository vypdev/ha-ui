import '@angular/compiler';
import {afterEach} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {SettingsSection,FormRow,PageActions} from '../../packages/angular/src/index.js';
import {settingsAdapterCases,initialSettings,type SettingsOptions} from './settings-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[SettingsSection,FormRow,PageActions],template:`<vyp-ha-settings-section [state]="options().section"><vyp-ha-form-row [state]="options().row">@if(options().project){<span slot="prefix">Prefix</span><input aria-label="App name" />}</vyp-ha-form-row><vyp-ha-page-actions [state]="options().actions">@if(options().project){<button (click)="options().onSave()">Save</button>}</vyp-ha-page-actions></vyp-ha-settings-section>`})
class Consumer{options=signal<SettingsOptions>(initialSettings());}
afterEach(()=>TestBed.resetTestingModule());
settingsAdapterCases(async(target,initial)=>{const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();return{update:async patch=>{fixture.componentInstance.options.update(options=>({...options,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();fixture.nativeElement.remove();}};});
