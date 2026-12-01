import {describe, expect, it} from 'vitest';
import {appearanceSnapshot, AppearanceInputError} from '../../packages/core/src/appearance-contracts.js';

const base = {version: 1, revision: 0, locale: 'es-es'};
describe('appearance snapshots', () => {
  it('canonicalizes and freezes the data accepted by same-document and frame consumers', () => {
    const palette = {primary: '#FF8043'};
    const snapshot = appearanceSnapshot({...base, palette, fontScale: 1.5});
    expect(snapshot).toEqual({version: 1, revision: 0, locale: 'es-ES', theme: 'system', direction: 'ltr',
      motion: 'system', profile: 'native', palette: {primary: '#ff8043'}, fontScale: 1.5});
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.palette)).toBe(true);
    palette.primary = '#ffffff';
    expect(snapshot.palette.primary).toBe('#ff8043');
    expect(appearanceSnapshot({...base, theme: 'light', profile: 'accessible', direction: 'rtl', motion: 'reduced'}).palette).toEqual({});
    expect(appearanceSnapshot({...base, theme: 'dark', fontScale: .75}).fontScale).toBe(.75);
    expect(appearanceSnapshot({...base, fontScale: 2}).fontScale).toBe(2);
  });

  it('rejects unknown keys, accessors and unsupported values without applying their content', () => {
    const getter = {get primary() {throw new Error('must not evaluate');}};
    for (const raw of [null, [], 4, {...base, credential: 'ignore'}, {...base, [Symbol()]: 'ignore'},
      {...base, revision: -1}, {...base, revision: '1'}, {...base, revision: Infinity}, {...base, revision: .1},
      {...base, theme: 'invalid'}, {...base, locale: '_ar'}, {...base, locale: 'a'.repeat(49)}, {...base, locale: 3},
      {...base, direction: 'auto'}, {...base, profile: 'other'}, {...base, motion: true},
      {...base, fontScale: NaN}, {...base, fontScale: .7}, {...base, fontScale: 2.1}, {...base, fontScale: '1'},
      {...base, palette: getter}, {...base, palette: {primary: 5}}, {...base, palette: {primary: 'url(x)'}},
      {...base, palette: {'--primary-color': '#ffffff'}}, {...base, palette: {unexpected: '#ffffff'}},
    ]) expect(() => appearanceSnapshot(raw)).toThrow('invalid_appearance');
    expect(() => appearanceSnapshot({...base, version: 2})).toThrow('unsupported_appearance_version');
    expect(new AppearanceInputError('invalid_appearance').name).toBe('AppearanceInputError');
  });
});
