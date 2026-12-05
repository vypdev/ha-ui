import '@angular/compiler';
import {afterEach} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {Progress} from '../../packages/angular/src/index.js';
import {progressState} from '../../packages/core/src/progress-contracts.js';
import {progressAdapterCases,type ProgressOptions} from './progress-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[Progress],template:`@if(options().visible){<vyp-ha-progress [state]="options().state" [attr.lang]="options().lang" style="--vyp-ha-motion-duration:0ms" />}`})
class Consumer{options=signal<ProgressOptions>({state:progressState({label:'Preparing'}),lang:'en',visible:true});}
afterEach(()=>TestBed.resetTestingModule());
progressAdapterCases(async(target,initial)=>{const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);fixture.detectChanges();await fixture.whenStable();return{update:async patch=>{fixture.componentInstance.options.update(options=>({...options,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();fixture.nativeElement.remove();}};});
