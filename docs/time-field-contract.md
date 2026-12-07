# Time field

The time field edits hours and minutes in a group of native number inputs. Set `precision` to `second` or `millisecond` to add segments. The hour cycle follows `locale` or an explicit `clock` of `12` or `24`. The 12-hour selector displays `AM` and `PM` as Home Assistant does across locales. Keyboard focus selects the current number. The segments follow chronological order in either text direction.

Set `placeholderLabels: true` to show the short segment captions inside empty inputs, as in the History range picker. Entered numbers remain vertically centered and each segment retains its accessible name.
Each native input is inset 4 px vertically inside its 56 px segment at the default spacing. Clicking the padding focuses that segment's input.

Import the pure contract from `@vypdev/ha-ui/time-field-contracts` on the server or in the browser. At the application’s browser entry point, import and call `registerTimeField()` from `@vypdev/ha-ui/time-field`. React, Vue, Angular and Svelte expose `TimeField` and consume the same custom element.

```ts
const field = document.querySelector('vyp-ha-time-field')!;
field.state = timeFieldState({
  label: 'Start time', locale: 'en-GB', precision: 'second',
  min: '22:00', max: '06:00', step: 15,
});
field.name = 'start';
field.defaultValue = '22:00:15';
field.addEventListener('ha-time-value-request', (event) => {
  if (!event.defaultPrevented) field.value = event.detail.value;
});
```

A value is `null`, `HH:mm`, `HH:mm:ss` or `HH:mm:ss.S` through `HH:mm:ss.SSS`. Hours range from `00` through `23`. The native form submits the accepted value verbatim, including leading zeroes and fractional precision. A missing value submits an empty string. Disabled controls are omitted, and read-only controls submit their accepted value. Bounds are inclusive. An earlier maximum defines a window across midnight. `step` is in seconds, accepts up to three decimals, and uses the minimum as its anchor when provided. The default step matches the chosen precision.

A segment commits on change or Enter. A missing required time, an out-of-range time, or a time that misses the step remains visible for correction while the form retains the accepted value and reports invalidity. The AM/PM selection stays with the draft during correction. Escape restores the accepted time and its period. Valid edits, clear, reset and restore emit cancelable `ha-time-value-request` events for the consuming application to accept. Localized display and edits keep the same civil time without a date or time zone conversion.

When a validity flag changes, `ha-time-validity-change` bubbles so form adapters can refresh their errors from `field.validity` without accepting the draft. Angular reactive forms track these errors through the field's validator.

In the 12-hour display, the hour spinbutton stops at 12. Typing an hour from 13 through 23 explicitly selects that 24-hour time and the accepted value is shown in 12-hour form. A zero or blank hour uses the selected AM or PM period when another segment is filled.

The field defaults to 0 px of outer bottom padding, matching Home Assistant. Use `--ha-input-padding-bottom` when the surrounding form needs a custom gap.
