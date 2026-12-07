import '@angular/compiler';
import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule, platformBrowserTesting} from '@angular/platform-browser/testing';
import {Chip, ChipSet, Badge} from '../../packages/angular/src/index.js';
import {chipBadgeAdapterCases, chipModel, badgeModel, type ChipBadgeOptions, type ChipBadgeMount} from './chip-badge-framework-fixture.js';
TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
@Component({standalone: true, imports: [Chip, ChipSet, Badge], template: `@if(options().kind==='chip'){<vyp-ha-chip-set aria-label="Bound chips"><vyp-ha-chip [state]="options().chip" (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)" id="bound-compact" class="compact" lang="en" dir="ltr" /></vyp-ha-chip-set>}@else{<vyp-ha-badge [state]="options().badge" (pressRequest)="options().onRequest?.($event)" (press)="options().onIntent?.($event)" id="bound-compact" class="compact" lang="en" dir="ltr" />}`})
class Consumer {options = signal<ChipBadgeOptions>({kind: 'chip', chip: chipModel(), badge: badgeModel()});}
chipBadgeAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(Consumer); target.append(fixture.nativeElement); fixture.componentInstance.options.set(initial); fixture.detectChanges(); await fixture.whenStable();
  return {host: target.querySelector<ChipBadgeMount['host']>('vyp-ha-' + initial.kind)!, update: async patch => {fixture.componentInstance.options.update(value => ({...value, ...patch})); fixture.detectChanges(); await fixture.whenStable();}, unmount: async () => {fixture.destroy(); TestBed.resetTestingModule();}};
});
