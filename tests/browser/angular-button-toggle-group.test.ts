import '@angular/compiler';
import {afterEach} from 'vitest';
import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule, platformBrowserTesting} from '@angular/platform-browser/testing';
import {ButtonToggleGroup} from '../../packages/angular/src/index.js';
import {buttonToggleGroupAdapterCases, groupState, type GroupOptions} from './button-toggle-group-framework-fixture.js';

TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());

@Component({
  standalone: true,
  imports: [ButtonToggleGroup],
  template: '<vyp-ha-button-toggle-group [state]="options().state" [value]="options().value" (valueRequest)="options().onValueRequest?.($event)" (valueChange)="options().onValueChange?.($event)" id="bound-toggle-group" class="choice" dir="rtl" lang="ar" />',
})
class Consumer {
  options = signal<GroupOptions>({state: groupState(), value: null});
}

afterEach(() => TestBed.resetTestingModule());
buttonToggleGroupAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(Consumer);
  target.append(fixture.nativeElement);
  fixture.componentInstance.options.set(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  return {
    host: target.querySelector('vyp-ha-button-toggle-group')!,
    update: async patch => {
      fixture.componentInstance.options.update(value => ({...value, ...patch}));
      fixture.detectChanges();
      await fixture.whenStable();
    },
    unmount: async () => { fixture.destroy(); },
  };
});
