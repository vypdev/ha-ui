import '@angular/compiler';
import {afterEach} from 'vitest';
import {Component,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule,platformBrowserTesting} from '@angular/platform-browser/testing';
import {Grid,Row,Sections,SectionsView,MasonryView,SectionSizePicker,SectionCardEditor} from '../../packages/angular/src/index.js';
import {gridState,rowState} from '../../packages/core/src/layout-contracts.js';
import {dashboard,dashboardView,layoutAdapterCases,type LayoutOptions} from './layout-framework-fixture.js';

TestBed.initTestEnvironment(BrowserTestingModule,platformBrowserTesting());
@Component({standalone:true,imports:[Grid,Row,Sections,SectionsView,MasonryView,SectionSizePicker,SectionCardEditor],template:`<vyp-ha-sections-view [state]="options().view ?? defaultView" (reorderRequest)="options().onSectionsReorder?.($event)" (transferRequest)="options().onTransfer?.($event)" (createRequest)="options().onCreate?.($event)" (panelChange)="options().onPanelChange?.($event)">
 <vyp-ha-sections slot="group" [state]="options().dashboard ?? defaultDashboard" (reorderRequest)="options().onCardsReorder?.($event)"><vyp-ha-grid slot="main" [state]="options().grid">
 <div role="list"><vyp-ha-row [state]="options().row">
 @if(options().project){<span slot="leading">Prep</span><button slot="trailing" (click)="options().onReview()">Review row</button>}
 </vyp-ha-row></div></vyp-ha-grid></vyp-ha-sections>
 @if(options().sidebar;as slot){<input [attr.slot]="slot" aria-label="Sidebar test draft" /> }
 @if(options().otherSection;as other){<vyp-ha-sections slot="other" [state]="other"/>}
 </vyp-ha-sections-view>
 @if(options().sizePicker;as sizePicker){<vyp-ha-section-size-picker [state]="sizePicker" (request)="options().onSizeRequest?.($event)"/>}
 @if(options().editor;as editor){
 <vyp-ha-section-card-editor [state]="editor" [open]="options().editorOpen ?? false" (request)="options().onEditorRequest?.($event)">
  <p slot="configuration">Configure card fields</p><p slot="preview">Tile preview</p>
 </vyp-ha-section-card-editor>}
 @if(options().masonry;as masonry){<vyp-ha-masonry-view [state]="masonry"><div slot="one">Masonry card one</div><div slot="two">Masonry card two</div></vyp-ha-masonry-view>}`})
class Consumer{defaultDashboard=dashboard;defaultView=dashboardView;options=signal<LayoutOptions>({grid:gridState({}),row:rowState({label:'Tasks'}),project:false,onReview:()=>{}});}
afterEach(()=>TestBed.resetTestingModule());
layoutAdapterCases(async(target,initial)=>{
 const fixture=TestBed.createComponent(Consumer);target.append(fixture.nativeElement);fixture.componentInstance.options.set(initial);
 fixture.detectChanges();await fixture.whenStable();
 return{update:async patch=>{fixture.componentInstance.options.update(options=>({...options,...patch}));fixture.detectChanges();await fixture.whenStable();},unmount:async()=>{fixture.destroy();fixture.nativeElement.remove();}};
});
