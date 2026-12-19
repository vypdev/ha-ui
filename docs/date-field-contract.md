# Date field

Use `dateFieldState()` from `@vypdev/ha-ui/date-field-contracts` to define field and calendar text, locale, availability and validation. Import `registerDateField()` from `@vypdev/ha-ui/date-field` at the browser entry point. React, Vue, Angular and Svelte expose `DateField` over the same renderer. Apply the shipped Home Assistant theme in the containing application.

```ts
const field = document.querySelector('vyp-ha-date-field')!;
field.state = dateFieldState({
  label: 'Fecha de inicio', locale: 'es-ES', min: '2024-02-01', max: '2024-04-30',
  required: true, clearable: true,
});
field.name = 'start';
field.defaultValue = '2024-02-29';
field.addEventListener('ha-date-value-request', (event) => {
  if (!event.defaultPrevented) field.value = event.detail.value;
});
```

A value is `null` or a Gregorian civil date in `YYYY-MM-DD` form from `0001-01-01` through `9999-12-31`. The locale formats labels and the visible date. Native forms submit the original ISO value or an empty string. The minimum defaults to `1970-01-01`, matching the original HA picker. Set `min: null` to allow earlier dates. The browser's current local civil date is the default for **Today**. Pass an ISO `today` to use the application's civil day or make a fixture reproducible. Set `firstWeekday` explicitly from `0` (Sunday) to `6` (Saturday) to override the locale. The fallback for engines without locale week information is Sunday for the US and Monday elsewhere. Pass `labels` to override the calendar, action and validation strings. English and Spanish are included. Set `hideLabel: true` when a surrounding row supplies the visual label. The input keeps the supplied accessible name.

The popover opens by click, Enter or Space. At widths of 870 CSS pixels or less, or heights of 500 CSS pixels or less, it opens as a bottom sheet. On desktop it opens centered from a native dialog and anchors to the field elsewhere. Initial focus stays on the dialog, matching Home Assistant; the first Tab reaches Close. Once a calendar day receives focus, arrow keys move by day or week, Home and End go to the ends of the week, and Page Up and Page Down go by month. Shift with those page keys goes by year. Selecting a day changes the draft and **OK** requests the new value. The application can veto the request and let the user select another date. Escape, Close or Cancel discard the draft and return focus. Clear requests `null` when enabled, including by Delete or Backspace from the field. Disabled fields are omitted from native form submission. Read-only fields retain their submitted values. Reset and state restoration use the same cancelable event with distinct reasons.

The source basis for the adaptive presentation and calendar geometry is the public Home Assistant frontend `20261028.8`. The [earlier Calendar editor comparison](evidence/native-ui-kit.json) records picker and grid measurements in Chromium, Firefox and WebKit. A [current exact-archive comparison](evidence/ha-calendar-date-current-candidate-202612/README.md) measures the official frontend `20261125.5` in installed Chrome at the three agreed mobile viewports and desktop. It also records the remaining raster, host-context and device limits.
The selected day retains its primary fill under pointer hover, including after changing the draft. An unselected day uses the quiet hover fill.
The default confirmation label is `OK` in English and Spanish. Pass `labels.confirm` to supply application copy.
