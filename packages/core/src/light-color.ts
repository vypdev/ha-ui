// Formula and stop sampling adapted from Home Assistant frontend 20261125.5 (Apache-2.0).
// https://github.com/home-assistant/frontend/blob/20261125.5/src/common/color/convert-light-color.ts
// https://github.com/home-assistant/frontend/blob/20261125.5/src/dialogs/more-info/components/lights/light-color-temp-picker.ts
export const DEFAULT_MIN_KELVIN = 2700;
export const DEFAULT_MAX_KELVIN = 6500;

const channel = (value: number) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0');

function kelvinColor(kelvin: number): string {
  const temperature = kelvin / 100;
  const red = temperature <= 66 ? 255 : 329.698727446 * (temperature - 60) ** -0.1332047592;
  const green = temperature <= 66
    ? 99.4708025861 * Math.log(temperature) - 161.1195681661
    : 288.1221695283 * (temperature - 60) ** -0.0755148492;
  const blue = temperature >= 66 ? 255 : temperature <= 19
    ? 0 : 138.5177312231 * Math.log(temperature - 10) - 305.0447927307;
  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

export function colorTemperatureGradient(min: number, max: number): string {
  return `linear-gradient(to right,${Array.from({length: 11}, (_, index) =>
    `${kelvinColor(min + (max - min) / 10 * index)} ${(1 / 10 * index) * 100}%`).join(',')})`;
}
