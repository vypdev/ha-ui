import {expect, test} from 'vitest';
import {FavoriteColorsInputError, favoriteColorIntent, favoriteColorsState, visibleFavoriteColorCount} from '../../packages/core/src/favorite-colors-contracts.js';

const valid = {colors: ['#ff890e', '#FFFFFF'], label: 'Favorite colors', actionLabel: 'Set favorite color'};

test('snapshots safe colors and labels for an inert favorite feature', () => {
  const state = favoriteColorsState(valid);
  expect(state).toEqual({...valid, disabled: false});
  expect(Object.isFrozen(state)).toBe(true);
  expect(Object.isFrozen(state.colors)).toBe(true);
  valid.colors.push('#000000');
  expect(state.colors).toHaveLength(2);
  expect(favoriteColorsState({...valid, disabled: true}).disabled).toBe(true);
  const intent = favoriteColorIntent({index: 1, color: '#FFFFFF'});
  expect(intent).toEqual({index: 1, color: '#FFFFFF'});
  expect(Object.isFrozen(intent)).toBe(true);
});

test('rejects malformed, oversized and unsafe favorite presentation data', () => {
  const cases: unknown[] = [null, [], 'invalid', {...valid, surprise: true},
    {...valid, colors: null}, {...valid, colors: Array(129).fill('#ffffff')},
    {...valid, colors: ['red']}, {...valid, colors: [1]},
    {...valid, label: null}, {...valid, label: ' '}, {...valid, label: 'x'.repeat(97)},
    {...valid, actionLabel: null}, {...valid, actionLabel: ' '}, {...valid, actionLabel: 'x'.repeat(97)},
    {...valid, disabled: 'yes'}];
  for (const candidate of cases) expect(() => favoriteColorsState(candidate)).toThrow(FavoriteColorsInputError);
  const withSymbol = {...valid, [Symbol('extra')]: true};
  expect(() => favoriteColorsState(withSymbol)).toThrow(FavoriteColorsInputError);
  expect(new FavoriteColorsInputError()).toMatchObject({name: 'FavoriteColorsInputError', code: 'invalid_favorite_colors'});
});

test('rejects malformed color intentions', () => {
  for (const candidate of [null, [], 'invalid', {index: 0, color: '#ffffff', extra: 1},
    {index: .5, color: '#ffffff'}, {index: -1, color: '#ffffff'}, {index: 0, color: 'red'},
    {index: 0, color: 3}, {[Symbol('extra')]: true, index: 0, color: '#ffffff'}]) {
    expect(() => favoriteColorIntent(candidate)).toThrow(FavoriteColorsInputError);
  }
});

test('uses the exact HA 32 px minimum and 8 px gap at the mobile Tile widths', () => {
  expect([151, 162, 334].map(width => visibleFavoriteColorCount(width, 8))).toEqual([3, 4, 8]);
  expect(visibleFavoriteColorCount(334, 2)).toBe(2);
  expect([NaN, 0, -1].map(width => visibleFavoriteColorCount(width, 8))).toEqual([0, 0, 0]);
  expect([.5, -1].map(available => visibleFavoriteColorCount(334, available))).toEqual([0, 0]);
  expect(visibleFavoriteColorCount(10, 8)).toBe(0);
});
