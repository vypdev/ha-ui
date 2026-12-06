import {expect, it} from 'vitest';
import {SectionsInputError, sectionSizePickerState} from '../../packages/core/src/sections-contracts.js';

it('freezes bounded card sizes, with aliases for full width and automatic height', () => {
  const raw = {columns: 7, rows: 4};
  const state = sectionSizePickerState({size: raw, columnCount: 48, minColumns: 4, maxColumns: 41,
    maxRows: 6, autoRows: 3, labels: {rows: 'Filas'}});
  raw.rows = 2;
  expect(state.size).toEqual({columns: 7, rows: 4});
  expect(state.labels).toMatchObject({columns: 'Columns', rows: 'Filas'});
  expect([state, state.size, state.labels].every(Object.isFrozen)).toBe(true);
  expect(sectionSizePickerState({minColumns: 9, minRows: 3}).size).toEqual({columns: 9, rows: 3});
  expect(sectionSizePickerState({maxColumns: 4, maxRows: 1}).size).toEqual({columns: 4, rows: 1});
  expect(sectionSizePickerState({size: {columns: 'full', rows: 'auto'}, columnCount: 1536, rowCount: 24}).size)
    .toEqual({columns: 'full', rows: 'auto'});
});

it('rejects invalid limits, values, fields and display labels', () => {
  const invalid = [
    {precise: 1}, {columnCount: 11}, {columnCount: 13}, {columnCount: 1548},
    {rowCount: 0}, {minColumns: 0}, {maxColumns: 5, minColumns: 6},
    {minRows: -1}, {maxRows: 9}, {maxRows: 4, autoRows: 5},
    {size: {columns: 6.5}}, {size: {columns: 'auto'}}, {size: {rows: 'full'}}, {size: {rows: 9}},
    {labels: {rows: ''}}, {labels: {columns: 9}}, {labels: {missing: 'x'}}, {size: {width: 3}}, {unknown: true},
  ];
  for (const raw of invalid) expect(() => sectionSizePickerState(raw)).toThrow(SectionsInputError);
});
