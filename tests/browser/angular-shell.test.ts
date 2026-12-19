import {dashboardAdapterCases,initialDashboard,type DashboardOptions} from './dashboard-framework-fixture.js';
import '@angular/compiler';
import {afterEach} from 'vitest';
import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule, platformBrowserTesting} from '@angular/platform-browser/testing';
import {AppShell, Toast, DataTable, SearchFilters, Picker, Heading, StateDisplay, Tile, TileFeatures} from '../../packages/angular/src/index.js';
import {initialShell, shellAdapterCases, initialToast,initialDataTable,initialSearchFilters,initialPicker,pickerAdapterCases,searchFiltersAdapterCases,toastAdapterCases,dataTableAdapterCases,type ShellOptions,type ToastOptions,type DataTableOptions,type SearchFiltersOptions,type PickerOptions} from './shell-framework-fixture.js';

TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
@Component({standalone: true, imports: [AppShell], template: `
  <vyp-ha-app-shell [state]="options().state"
    (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)">
    @if (options().project) {
      <span slot="leading">Before</span><button slot="actions">Save</button>
      <a slot="sidebar" href="#overview">Overview</a>
      <button slot="sidebar-control">Toggle density</button><a slot="sidebar-footer" href="#docs">Help</a>
      <a slot="section-navigation" href="#registry">Registry</a>
    }
    <p>Settings content</p>
  </vyp-ha-app-shell>
`})
class Consumer {options = signal<ShellOptions>({state: initialShell, project: false});}
afterEach(() => TestBed.resetTestingModule());
shellAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(Consumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  return {update: async patch => {
    fixture.componentInstance.options.update(value => ({...value, ...patch}));
    fixture.detectChanges();
    await fixture.whenStable();
  }, unmount: async () => {fixture.destroy(); fixture.nativeElement.remove();}};
});

@Component({standalone:true,imports:[Toast],template:`
 <vyp-ha-toast [state]="options().state" (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)" />
`})
class ToastConsumer {options=signal<ToastOptions>({state:initialToast});}
toastAdapterCases(async(target,initial)=>{
  const fixture=TestBed.createComponent(ToastConsumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();await fixture.whenStable();
  return {update:async patch=>{
    fixture.componentInstance.options.update(value=>({...value,...patch}));
    fixture.detectChanges();await fixture.whenStable();
  },unmount:async()=>{fixture.destroy();fixture.nativeElement.remove();}};
});

@Component({standalone:true,imports:[DataTable],template:`
 <vyp-ha-data-table [state]="options().state" (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)"
    (searchRequest)="options().onSearchRequest?.($event)" (searchIntent)="options().onSearchIntent?.($event)">
    <div slot="search-action">@if (options().projectSearchAction) {<button type="button">More</button>}</div>
 </vyp-ha-data-table>
`})
class DataTableConsumer {options=signal<DataTableOptions>({state:initialDataTable});}
dataTableAdapterCases(async(target,initial)=>{
  const fixture=TestBed.createComponent(DataTableConsumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();await fixture.whenStable();
  return {update:async patch=>{
    fixture.componentInstance.options.update(value=>({...value,...patch}));
    fixture.detectChanges();await fixture.whenStable();
  },unmount:async()=>{fixture.destroy();fixture.nativeElement.remove();}};
});

@Component({standalone: true, imports: [SearchFilters], template: `
  <vyp-ha-search-filters [state]="options().state"
    (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)">
    @if (options().project) {<button slot="actions">More</button><p>Projected device</p>}
  </vyp-ha-search-filters>
`})
class SearchFiltersConsumer {
  options = signal<SearchFiltersOptions>({state: initialSearchFilters, project: false});
}
searchFiltersAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(SearchFiltersConsumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  return {update: async patch => {
    fixture.componentInstance.options.update(value => ({...value, ...patch}));
    fixture.detectChanges();
    await fixture.whenStable();
  }, unmount: async () => {fixture.destroy(); fixture.nativeElement.remove();}};
});

@Component({standalone: true, imports: [Picker], template: `
  <vyp-ha-picker [state]="options().state"
    (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)"
    (addAreaRequest)="options().onAddAreaRequest?.($event)" />
`})
class PickerConsumer {
  options = signal<PickerOptions>({state: initialPicker});
}
pickerAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(PickerConsumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  return {update: async patch => {
    fixture.componentInstance.options.update(value => ({...value, ...patch}));
    fixture.detectChanges();
    await fixture.whenStable();
  }, unmount: async () => {fixture.destroy(); fixture.nativeElement.remove();}};
});

@Component({standalone: true, imports: [Heading, Tile, TileFeatures, StateDisplay], template: `
  <vyp-ha-heading [state]="options().heading" (request)="options().onHeadingRequest?.($event)" (intent)="options().onHeadingIntent?.($event)">
    @if (options().project) {<span>Projected badge</span>}
  </vyp-ha-heading>
  <vyp-ha-tile [state]="options().tile" (request)="options().onTileRequest?.($event)" (intent)="options().onTileIntent?.($event)">
    @if (options().project) {<vyp-ha-tile-features position="inline"><p>Feature settings</p><p>Extra settings</p></vyp-ha-tile-features><span slot="inline-features">Inline adjustment</span>}
  </vyp-ha-tile>
  <vyp-ha-state-display [state]="options().display" />
`})
class DashboardConsumer {
  options = signal<DashboardOptions>(initialDashboard);
}
dashboardAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(DashboardConsumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  return {update: async patch => {
    fixture.componentInstance.options.update(value => ({...value, ...patch}));
    fixture.detectChanges();
    await fixture.whenStable();
  }, unmount: async () => {fixture.destroy(); fixture.nativeElement.remove();}};
});
