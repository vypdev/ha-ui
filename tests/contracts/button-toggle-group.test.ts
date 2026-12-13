import {describe, expect, test} from 'vitest';
import {ButtonToggleGroupInputError, buttonToggleGroupRequest, buttonToggleGroupState, buttonToggleGroupValue} from '../../packages/core/src/button-toggle-group-contracts.js';

const options = [
  {value: 'one', label: 'One'},
  {value: false, label: 'Off', disabled: true, iconPath: 'M1 1h2v2Z'},
];

describe('button toggle group contracts', () => {
  test('normalizes and freezes configuration and options', () => {
    const state = buttonToggleGroupState({label: 'View', options});
    expect(state).toMatchObject({
      label: 'View', size: 'medium', variant: 'brand', activeVariant: 'brand',
      fullWidth: false, nowrap: false, disabled: false,
      options: [{value: 'one', label: 'One', disabled: false}, options[1]],
    });
    expect(Object.isFrozen(state)).toBe(true);
    expect(Object.isFrozen(state.options)).toBe(true);
    expect(Object.isFrozen(state.options[0])).toBe(true);
    expect(buttonToggleGroupState({
      label: 'View', options, size: 'small', variant: 'neutral', activeVariant: 'success',
      fullWidth: true, nowrap: true, disabled: true,
    })).toMatchObject({
      size: 'small', variant: 'neutral', activeVariant: 'success', fullWidth: true, nowrap: true, disabled: true,
    });
  });

  test.each([
    null, [], 10, {title: 'Other'}, {[Symbol('other')]: true}, {},
    {label: 'View', options, size: 'large'}, {label: 'View', options, disabled: 'yes'},
    {label: 'View', options, variant: 'unknown'}, {label: 'View', options, activeVariant: 'unknown'},
    {label: 'View', options: [options[0], options[0]]},
  ])('rejects unsupported configuration %j', raw => {
    expect(() => buttonToggleGroupState(raw)).toThrow(ButtonToggleGroupInputError);
  });

  test('accepts a single value or no value', () => {
    expect(buttonToggleGroupValue(null)).toBeNull();
    expect(buttonToggleGroupValue('one')).toBe('one');
    expect(buttonToggleGroupValue(false)).toBe(false);
    expect(buttonToggleGroupValue(0)).toBe(0);
    expect(() => buttonToggleGroupValue(['one'])).toThrow(ButtonToggleGroupInputError);
    expect(() => buttonToggleGroupValue({})).toThrow(ButtonToggleGroupInputError);
  });

  test('snapshots one selected scalar in a frozen request', () => {
    const source = {value: false};
    const request = buttonToggleGroupRequest(source);
    expect(request).toEqual({value: false});
    expect(Object.isFrozen(request)).toBe(true);
    expect(buttonToggleGroupRequest({value: 0}).value).toBe(0);
    for (const raw of [0, null, [], {}, {extra: 1}, {value: 1, extra: 1}, {value: null}, {value: [1]}]) {
      expect(() => buttonToggleGroupRequest(raw)).toThrow(ButtonToggleGroupInputError);
    }
  });
});
