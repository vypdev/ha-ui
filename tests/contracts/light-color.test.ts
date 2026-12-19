import {expect, test} from 'vitest';
import {colorTemperatureGradient, DEFAULT_MAX_KELVIN, DEFAULT_MIN_KELVIN} from '../../packages/core/src/light-color.js';

test('matches the native 2000–6535 K Tile gradient observed in installed Chrome', () => {
  expect([DEFAULT_MIN_KELVIN, DEFAULT_MAX_KELVIN]).toEqual([2700, 6500]);
  expect(colorTemperatureGradient(2000, 6535)).toBe('linear-gradient(to right,'
    + '#ff890e 0%,#ff9d42 10%,#ffae67 20%,#ffbc85 30.000000000000004%,'
    + '#ffc99d 40%,#ffd4b2 50%,#ffdec4 60.00000000000001%,'
    + '#ffe7d4 70%,#fff0e2 80%,#fff7ef 90%,#fffffb 100%)');
});

test('samples warm and cool endpoints across a wider entity range', () => {
  const gradient = colorTemperatureGradient(1000, 8000);
  expect(gradient).toContain('#ff4400 0%');
  expect(gradient).toContain('#ffffff 80%');
  expect(gradient).toContain('#dde6ff 100%');
});
