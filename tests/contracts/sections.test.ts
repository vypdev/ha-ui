import {describe, expect, it} from 'vitest';
import {placeSectionCards, SectionsInputError, sectionsState} from '../../packages/core/src/sections-contracts.js';

describe('Sections state', () => {
  it('fills independent defaults and freezes the layout snapshot', () => {
    expect(sectionsState({})).toEqual({items: [], layout: 'grid', label: ''});
    const first = {id: 'first', columns: 4};
    const state = sectionsState({layout: 'masonry', label: 'Dashboard', items: [first, {id: 'second', rows: 2, compactColumns: 12}]});
    expect(state.items).toEqual([
      {id: 'first', columns: 4, compactColumns: 4, rows: 0},
      {id: 'second', columns: 12, compactColumns: 12, rows: 2},
    ]);
    first.columns = 6;
    expect(state.items[0].columns).toBe(4);
    expect([state, state.items, ...state.items].every(Object.isFrozen)).toBe(true);
  });

  it('rejects invalid and ambiguous placement without coercion', () => {
    for (const raw of [
      undefined, null, [], {extra: true}, {[Symbol()]: 'value'}, {label: 99},
      {layout: 'dense'}, {items: {}}, {items: Array(129).fill({id: 'valid'})},
      {items: Array(1)}, {items: [{id: '<invalid>'}]}, {items: [{}]},
      {items: [{id: 'dup'}, {id: 'dup'}]}, {items: [{id: 'x', columns: 13}]},
      {items: [{id: 'x', compactColumns: 0}]}, {items: [{id: 'x', rows: 25}]},
      {items: [{id: 'x', columns: '6'}]}, {items: [{id: 'x', rows: 1.5}]},
    ]) {
      expect(() => sectionsState(raw)).toThrow(SectionsInputError);
    }
    expect(new SectionsInputError().code).toBe('invalid_sections');
  });
});

describe('Sections masonry', () => {
  it('chooses the earliest free span in reading order and leaves no trailing gap', () => {
    expect(placeSectionCards([], 8)).toEqual({positions: [], height: 0});
    const actual = placeSectionCards([
      {columns: 6, height: 120}, {columns: 6, height: 40},
      {columns: 6, height: 40}, {columns: 6, height: 30},
    ], 8);
    expect(actual).toEqual({positions: [
      {column: 0, top: 0, bottom: 120}, {column: 6, top: 0, bottom: 40},
      {column: 6, top: 48, bottom: 88}, {column: 6, top: 96, bottom: 126},
    ], height: 126});
  });

  it('skips an earlier visual hole if filling it would reverse reading order', () => {
    const {positions} = placeSectionCards([
      {columns: 3, height: 90}, {columns: 8, height: 20},
      {columns: 3, height: 30}, {columns: 1, height: 12},
    ], 0);
    expect(positions.map(({column, top}) => [top, column])).toEqual([[0, 0], [0, 3], [20, 3], [20, 6]]);
  });
});
