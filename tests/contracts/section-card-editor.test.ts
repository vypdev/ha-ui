import {expect, it} from 'vitest';
import {sectionCardEditorState, SectionsInputError} from '../../packages/core/src/sections-contracts.js';

it('derives recommended and custom size within the same card limits', () => {
  const defaultState = sectionCardEditorState({title: 'Tile configuration'});
  expect(defaultState.size).toBeNull();
  expect(defaultState.initialPanel).toBe('configuration');
  expect(defaultState.picker.size).toEqual({columns: 6, rows: 2});
  const raw = {columns: 8, rows: 'auto'};
  const state = sectionCardEditorState({title: 'Tile', picker: {columnCount: 48, minRows: 2, autoRows: 3},
    size: raw, initialPanel: 'layout', codeEnabled: true, dirty: true, pending: true,
    guardDismiss: true, labels: {save: 'Guardar'}});
  raw.columns = 11;
  expect(state.size).toEqual({columns: 8, rows: 'auto'});
  expect(state.labels.save).toBe('Guardar');
  expect([state, state.labels, state.size, state.picker].every(Object.isFrozen)).toBe(true);
});

it('rejects malformed control settings, translations and dimensions', () => {
  for (const patch of [
    {title: ''}, {initialPanel: 'code'}, {codeEnabled: 1}, {dirty: 'true'}, {pending: null}, {saveDisabled: null},
    {guardDismiss: 0}, {labels: {save: ''}}, {labels: {cancel: 1}}, {labels: {unknown: 'Unknown'}},
    {size: {columns: 13}}, {picker: {columnCount: 13}}, {unknown: true},
  ]) expect(() => sectionCardEditorState({title: 'Tile', ...patch})).toThrow(SectionsInputError);
});
