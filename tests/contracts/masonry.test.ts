import {describe, expect, it} from 'vitest';
import {distributeMasonry, masonryColumnCount, masonryViewState, MasonryInputError} from '../../packages/core/src/masonry-contracts.js';

const cards = [
  {id: 'one', size: 1}, {id: 'two', size: 1}, {id: 'three', size: 2},
  {id: 'four', size: 1}, {id: 'five', size: 1},
];

describe('Masonry view contracts', () => {
  it('snapshots cards and distributes by native logical height', () => {
    const state = masonryViewState({items: cards, label: 'Rooms'});
    expect(state).toEqual({items: cards, maxColumns: 4, label: 'Rooms'});
    expect([state, state.items, ...state.items].every(Object.isFrozen)).toBe(true);
    expect(distributeMasonry(state.items, 3).map(column => column.map(item => item.id)))
      .toEqual([['one', 'two', 'three', 'four'], ['five']]);
    expect(distributeMasonry(state.items, 1).map(column => column.map(item => item.id)))
      .toEqual([cards.map(item => item.id)]);
    expect(distributeMasonry([...cards, {id: 'six', size: 1, hidden: true}], 2).flat().map(item => item.id))
      .toEqual(cards.map(item => item.id));
    expect(distributeMasonry([], 4)).toEqual([]);
    expect(distributeMasonry(cards, 0).length).toBe(1);
    expect(distributeMasonry([{id: 'a', size: 5}, {id: 'b', size: 6}, {id: 'c', size: 1}], 2)
      .map(column => column.map(item => item.id))).toEqual([['a', 'c'], ['b']]);
    expect(distributeMasonry([{id: 'a', size: 6}, {id: 'b', size: 5}, {id: 'c', size: 1}], 2)
      .map(column => column.map(item => item.id))).toEqual([['a'], ['b', 'c']]);
  });

  it('uses 300px responsive intervals capped at four columns', () => {
    expect([299, 300, 599, 600, 899, 900, 1199, 1200].map(width => masonryColumnCount(width)))
      .toEqual([1, 1, 1, 2, 2, 3, 3, 4]);
    expect(masonryColumnCount(1200, 2)).toBe(2);
  });

  it('rejects duplicate or malformed cards and invalid view settings', () => {
    for (const raw of [
      {items: {}}, {items: Array(129).fill(cards[0])}, {items: [{id: '', size: 1}]},
      {items: [{id: 'a', size: 1}, {id: 'a', size: 1}]}, {items: [{id: 'a', size: 0}]},
      {items: [{id: 'a', size: Infinity}]}, {items: [{id: 'a', size: 1, hidden: 'yes'}]},
      {maxColumns: 0}, {maxColumns: 5}, {maxColumns: 1.5}, {label: 1}, {label: 'x'.repeat(201)},
    ]) expect(() => masonryViewState(raw as never)).toThrow(MasonryInputError);
  });
});
