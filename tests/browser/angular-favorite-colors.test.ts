import '@angular/compiler';
import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BrowserTestingModule, platformBrowserTesting} from '@angular/platform-browser/testing';
import {FavoriteColors} from '../../packages/angular/src/index.js';
import {favoriteColorsAdapterCases, initialFavoriteColors, type FavoriteColorsMount,
  type FavoriteColorsOptions} from './favorite-colors-framework-fixture.js';

TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
@Component({standalone: true, imports: [FavoriteColors], template: `<vyp-ha-favorite-colors [state]="options().state"
  (request)="options().onRequest?.($event)" (intent)="options().onIntent?.($event)"
  id="bound-favorites" class="favorites" lang="en" dir="ltr" />`})
class Consumer {options = signal<FavoriteColorsOptions>({state: initialFavoriteColors});}
favoriteColorsAdapterCases(async (target, initial) => {
  const fixture = TestBed.createComponent(Consumer);
  target.append(fixture.nativeElement); fixture.componentInstance.options.set(initial);
  fixture.detectChanges(); await fixture.whenStable();
  return {host: target.querySelector<FavoriteColorsMount['host']>('vyp-ha-favorite-colors')!,
    update: async patch => {fixture.componentInstance.options.update(value => ({...value, ...patch})); fixture.detectChanges(); await fixture.whenStable();},
    unmount: async () => {fixture.destroy(); TestBed.resetTestingModule();}};
});
