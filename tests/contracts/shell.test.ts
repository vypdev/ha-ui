import {describe, expect, it} from 'vitest';
import {shellIntent, shellState, ShellInputError} from '../../packages/core/src/shell-contracts.js';

describe('shell presentation state', () => {
  it('defaults to the embedded page and freezes accepted labels and transient intents', () => {
    expect(shellState({title: 'Settings'})).toEqual({title: 'Settings', context: 'embedded', drawerOpen: false,
      navigationLabel: 'Application navigation', openLabel: 'Open navigation', closeLabel: 'Close navigation'});
    const state = shellState({title: 'Inicio', context: 'standalone', drawerOpen: true,
      navigationLabel: 'Secciones', openLabel: 'Abrir menú', closeLabel: 'Cerrar menú'});
    expect(state.drawerOpen).toBe(true);
    expect(Object.isFrozen(state)).toBe(true);
    expect(shellState({title: 'Devices', compactToolbar: true}).compactToolbar).toBe(true);
    expect(shellState({title: 'Devices', compactToolbar: true, compactToolbarLeading: true}).compactToolbarLeading).toBe(true);
    expect(shellState({title: 'Devices', compactToolbar: false})).toEqual(shellState({title: 'Devices'}));
    expect(shellState({title: 'Devices', subpageNavigation: true}).subpageNavigation).toBe(true);
    expect(shellState({title: 'Devices', subpageNavigation: false})).toEqual(shellState({title: 'Devices'}));
    expect(shellState({title: 'Devices', headerLayout: 'standard'})).toEqual(shellState({title: 'Devices'}));
    expect(shellState({title: 'Device', headerLayout: 'detail'}).headerLayout).toBe('detail');
    expect(shellState({title: 'Devices', drawerCloseButton: 'visible'})).toEqual(shellState({title: 'Devices'}));
    expect(shellState({title: 'Devices', context: 'standalone', drawerCloseButton: 'focus-visible'}).drawerCloseButton)
      .toBe('focus-visible');
    expect(shellState({title: 'Devices', context: 'standalone', sidebarTitle: 'Registry', sidebarCollapsed: true}))
      .toMatchObject({sidebarTitle: 'Registry', sidebarCollapsed: true});
    expect(shellState({title: 'Devices', context: 'standalone', sidebarTitle: 'Registry', sidebarCollapsed: false}))
      .not.toHaveProperty('sidebarCollapsed');
    for (const reason of ['toggle', 'dismiss', 'escape', 'backdrop']) {
      const intent = shellIntent({open: false, reason});
      expect(intent.reason).toBe(reason);
      expect(Object.isFrozen(intent)).toBe(true);
    }
    expect(shellIntent({open: true, reason: 'toggle'}).open).toBe(true);
  });

  it('rejects invalid labels and requests or opening a second drawer inside a host page', () => {
    for (const raw of [null, [], 4, {title: 'Home', [Symbol()]: 'unknown'}, {title: 'Home', extra: true},
      {title: ''}, {title: 'Home', context: 'outside'}, {title: 'Home', drawerOpen: true},
      {title: 'Home', drawerOpen: 'true'}, {title: 'Home', drawerCloseButton: 'hidden'},
      {title: 'Home', headerLayout: 'unknown'},
      {title: 'Home', headerLayout: 'detail', compactToolbar: true},
      {title: 'Home', headerLayout: 'detail', compactToolbarLeading: true},
      {title: 'Home', headerLayout: 'detail', subpageNavigation: true},
      {title: 'Home', headerLayout: 'detail', context: 'standalone', drawerOpen: true},
      {title: 'Home', compactToolbar: 'true'}, {title: 'Home', compactToolbarLeading: 'true'},
      {title: 'Home', subpageNavigation: 'true'}, {title: 'Home', navigationLabel: ''},
      {title: 'Home', sidebarCollapsed: true}, {title: 'Home', context: 'standalone', sidebarCollapsed: true},
      {title: 'Home', sidebarTitle: 'Registry', sidebarCollapsed: true}, {title: 'Home', sidebarTitle: ''},
      {title: 'Home', context: 'standalone', sidebarTitle: 'Registry', sidebarCollapsed: 'false'},
      {title: 'Home', openLabel: ''}, {title: 'Home', closeLabel: ''}]) {
      expect(() => shellState(raw)).toThrow('invalid_shell');
    }
    for (const raw of [{}, {open: false, reason: 'app'}, {open: true, reason: 'escape'}, {open: 'false', reason: 'toggle'}]) {
      expect(() => shellIntent(raw)).toThrow(ShellInputError);
    }
    expect(new ShellInputError().code).toBe('invalid_shell');
  });
});
