import {describe, expect, it} from 'vitest';
import {placeSectionCards, SectionsInputError, sectionsState, sectionsViewState} from '../../packages/core/src/sections-contracts.js';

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
      {layout: 'dense'}, {columns: 18}, {columns: '24'}, {items: {}}, {items: Array(129).fill({id: 'valid'})},
      {items: Array(1)}, {items: [{id: '<invalid>'}]}, {items: [{}]},
      {items: [{id: 'dup'}, {id: 'dup'}]}, {items: [{id: 'x', columns: 13}]},
      {items: [{id: 'x', compactColumns: 0}]}, {items: [{id: 'x', rows: 25}]},
      {columns: 0}, {columns: 12.5}, {columns: 1548},
      {columns: 24, items: [{id: 'x', columns: 25}]}, {columns: 24, items: [{id: 'x', columns: 24, compactColumns: 13}]},
      {items: [{id: 'x', columns: '6'}]}, {items: [{id: 'x', rows: 1.5}]}, {items: [{id: 'x', hidden: 'true'}]},
    ]) {
      expect(() => sectionsState(raw)).toThrow(SectionsInputError);
    }
    expect(new SectionsInputError().code).toBe('invalid_sections');
  });

  it('accepts twelve tracks per section column with independently bounded compact spans', () => {
    expect(sectionsState({columns: 12})).toEqual(sectionsState({}));
    const state = sectionsState({columns: 24, items: [{id: 'wide'}, {id: 'middle', columns: 18}, {id: 'small', columns: 6}]});
    expect(state.columns).toBe(24);
    expect(state.items.map(item => [item.columns, item.compactColumns])).toEqual([[24, 12], [18, 12], [6, 6]]);
    expect(sectionsState(state)).toEqual(state);
    for (const columns of [36, 48, 60, 1536]) {
      const wide = sectionsState({columns, items: [{id: 'full'}, {id: 'narrow', columns: 18, compactColumns: 6}]});
      expect(wide.columns).toBe(columns);
      expect(wide.items.map(item => [item.columns, item.compactColumns])).toEqual([[columns, 12], [18, 6]]);
      expect(sectionsState(wide)).toEqual(wide);
    }
  });

  it('retains explicit visibility for cards and sections through normalization', () => {
    const items = [{id: 'weather', hidden: true}, {id: 'climate', hidden: false}, {id: 'lights'}];
    for (const create of [sectionsState, sectionsViewState]) {
      const state = create({items});
      expect(state.items.map(item => item.hidden)).toEqual([true, false, undefined]);
      expect(Object.hasOwn(state.items[2], 'hidden')).toBe(false);
      expect(create(state)).toEqual(state);
      expect(() => create({items: [{id: 'bad', hidden: null}]})).toThrow(SectionsInputError);
    }
  });

  it('accepts localized reorder controls only with bounded accessible text', () => {
    for (const create of [sectionsState, sectionsViewState]) {
      const state = create({reorderInstructions: 'Usa las flechas', items: [{id: 'room', reorderLabel: 'Mover salón'}]});
      expect(state.reorderInstructions).toBe('Usa las flechas');
      expect(state.items[0].reorderLabel).toBe('Mover salón');
      expect(create(state)).toEqual(state);
      for (const invalid of ['', null, 2, 'x'.repeat(257)]) {
        expect(() => create({reorderInstructions: invalid})).toThrow(SectionsInputError);
        expect(() => create({items: [{id: 'room', reorderLabel: invalid}]})).toThrow(SectionsInputError);
      }
    }
  });
});

describe('Sections view state', () => {
  it('validates and freezes only an explicitly supplied sidebar (HAUI-SectionsSidebar-I93-C001)', () => {
    const items = [{id: 'room'}, {id: 'sidebar'}];
    const existing = sectionsViewState({items});
    expect(existing).not.toHaveProperty('sidebar');
    expect(existing.items.map(({id}) => id)).toEqual(['room', 'sidebar']);
    const input = {slot: `s${'_'.repeat(62)}9`, contentLabel: '  ', sidebarLabel: 'Controles'};
    const state = sectionsViewState({items, sidebar: input});
    expect(state.sidebar).toEqual({slot: input.slot, activePanel: 'content', hidden: false, contentLabel: '', sidebarLabel: 'Controles'});
    expect(Object.isFrozen(state.sidebar)).toBe(true);
    expect(sectionsViewState(state)).toEqual(state);
    input.sidebarLabel = 'Changed';
    expect(state.sidebar?.sidebarLabel).toBe('Controles');
    expect(sectionsViewState({sidebar: {slot: 'valid-sidebar', hidden: true, activePanel: 'sidebar'}}).sidebar)
      .toEqual({slot: 'valid-sidebar', hidden: true, activePanel: 'sidebar'});
    for (const sidebar of [null, [], {}, ...['header', 'footer', 'room', 'sidebar', '-bad', 'x'.repeat(65), 'àrea', 4].map(slot => ({slot})),
      {slot: 'valid', hidden: 'false'}, {slot: 'valid', activePanel: 'main'}, {slot: 'valid', contentLabel: null},
      {slot: 'valid', sidebarLabel: 'x'.repeat(257)}, {slot: 'valid', sidebarLabel: ' '.repeat(257)},
      {slot: 'valid', sidebarLabel: 'broken\t'}, {slot: 'valid', contentLabel: '\n'}, {slot: 'valid', extra: true}]) {
      expect(() => sectionsViewState({items, sidebar})).toThrow(SectionsInputError);
    }
  });

  it('snapshots the localized creation labels as a validated opt-in', () => {
    const createSection = {label: 'Crear sección', dropLabel: 'Suelta la tarjeta para crear una sección'};
    const state = sectionsViewState({createSection});
    expect(sectionsViewState(state)).toEqual(state);
    expect(Object.isFrozen(state.createSection)).toBe(true);
    createSection.label = 'Changed';
    expect(state.createSection?.label).toBe('Crear sección');
    for (const invalid of [null, {}, {label: 'Create section'}, {label: '', dropLabel: 'Drop'},
      {label: 'Create', dropLabel: 'x'.repeat(257)}, {...createSection, extra: true}]) {
      expect(() => sectionsViewState({createSection: invalid})).toThrow(SectionsInputError);
    }
  });

  it('uses localized transfer labels to opt individual view items in', () => {
    const state = sectionsViewState({items: [{id: 'living', transferLabel: 'Mover al salón'}, {id: 'garden'}]});
    expect(state.items.map(item => item.transferLabel)).toEqual(['Mover al salón', undefined]);
    expect(sectionsViewState(state)).toEqual(state);
    for (const invalid of ['', null, 2, 'x'.repeat(257)]) {
      expect(() => sectionsViewState({items: [{id: 'room', transferLabel: invalid}]})).toThrow(SectionsInputError);
    }
  });

  it('defaults to four columns and normalizes independent immutable view items', () => {
    expect(sectionsViewState({})).toEqual({items: [], maxColumns: 4, layout: 'grid', label: ''});
    const first = {id: 'living', columns: 2, rows: 3};
    const state = sectionsViewState({items: [first, {id: 'garden'}], maxColumns: 2, layout: 'dense', label: 'Home'});
    first.columns = 1;
    expect(state).toEqual({items: [{id: 'living', columns: 2, rows: 3}, {id: 'garden', columns: 1, rows: 1}], maxColumns: 2, layout: 'dense', label: 'Home'});
    expect(sectionsViewState(state)).toEqual(state);
    expect([state, state.items, ...state.items].every(Object.isFrozen)).toBe(true);
  });

  it('rejects invalid counts, spans and ambiguous projection', () => {
    for (const raw of [
      {items: {}}, {items: Array(129).fill({id: 'section'})}, {layout: 'masonry'}, {label: 1}, {maxColumns: '4'}, {maxColumns: 0},
      {maxColumns: 129}, {items: [{id: 'header'}]}, {items: [{id: 'footer'}]}, {items: [{id: 'a'}, {id: 'a'}]},
      {items: [{id: 'a', columns: 0}]}, {items: [{id: 'a', columns: 129}]}, {items: [{id: 'a', rows: 0}]}, {items: [{id: 'a', rows: 25}]},
    ]) expect(() => sectionsViewState(raw)).toThrow(SectionsInputError);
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

  it('packs two groups of tracks and a full-span card in a double section', () => {
    const grid = placeSectionCards([
      {columns: 12, height: 120}, {columns: 6, height: 40}, {columns: 6, height: 40}, {columns: 24, height: 30},
    ], 8, 24);
    expect(grid.positions.map(({column, top}) => [column, top])).toEqual([[0, 0], [12, 0], [18, 0], [0, 128]]);
    expect(grid.height).toBe(158);
  });
});
