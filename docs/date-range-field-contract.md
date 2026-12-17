# Date range field

The date range field opens a calendar with a preset list on wide layouts and preset chips on narrow layouts. In a narrow viewport it opens as a bottom sheet. Select a start and end day, in either order. The calendar displays the result in chronological order. Click **Select** to request a change. Cancel, Escape and an application veto preserve the currently accepted range.

Import `dateRangeFieldState` and `dateRangeValue` from `@vypdev/ha-ui/date-range-field-contracts`. Call `registerDateRangeField()` from `@vypdev/ha-ui/date-range-field` at the browser entry point. React, Vue, Angular and Svelte expose `DateRangeField` over the same element. Angular supports reactive forms.

```ts
const field = document.querySelector('vyp-ha-date-range-field')!;
field.state = dateRangeFieldState({label: 'History range', locale: 'en-GB', timePicker: true,
  min: '2024-01-01', max: '2024-12-31', clearable: true});
field.name = 'window';
field.defaultValue = dateRangeValue({
  start: {date: '2024-02-29', time: '08:05:07.04'},
  end: {date: '2024-03-01', time: '10:00'},
});
field.addEventListener('ha-date-range-request', event => {
  if (!event.defaultPrevented) field.value = event.detail.value;
});
```

A value is `null` or a pair with `start` and `end`. Each endpoint contains a civil Gregorian `date` in `YYYY-MM-DD` form and an optional civil `time` accepted by the [time field](time-field-contract.md). A date-only endpoint normalizes to `time: null`. Values and bounds use inclusive dates. Same-day times maintain their explicit order, and the calendar keeps invalid time drafts visible for correction. The optional time controls edit hours and minutes while retaining existing fractional precision. Localization affects labels and formatting. No time zone conversion takes place.

Set `clock: 12` or `clock: 24` to use the host's clock preference in the caption and both time inputs. The default `clock: 'locale'` follows the language. The accepted value and its form entry keep the same civil time when the display changes.

The native form uses one named JSON entry containing the accepted pair. The empty value submits an empty string. Disabled controls are omitted, and read-only controls submit their last accepted value. Cancelable requests carry the new pair and a reason. Preset requests also carry the configured preset ID. Applications supply preset values, including relative intervals such as today and this week. The navigation buttons move date-only ranges by occupied days and timed ranges by their civil elapsed duration. Set `navigation: false` to hide them.

Set `appearance: 'toolbar'` for the Home Assistant History layout. Previous and next flank the calendar button in keyboard order. The compact caption omits the year for dates in the current year. Supply `today` to fix the reference date across server and browser rendering. On desktop the calendar aligns to the button's inline start, and on tablets the bottom sheet keeps the preset column beside the calendar. The trigger retains the supplied field label in its accessible name. The default `appearance: 'field'` presents the labeled form control.

The History bottom sheet occupies at most 90% of the viewport height. On shorter screens, the preset rail, calendar, time controls and footer scroll together so the footer remains reachable. An 8 px bottom fade indicates content below the visible region and clears at the scroll end. The ordinary form appearance keeps its own sheet layout.

The shared calendar grid follows the History picker in Home Assistant frontend `20261125.5`: a 280 px table with 40 px columns, 42 px date rows, 12.25 px table text, 14 px weekday and date button text, and 1 px cell padding. The weekday color follows `--disabled-text-color` (`#bdbdbd` in the standalone light theme). Both date fields use these grid styles.

The History toolbar's day numbers use `tabular-nums`, matching the computed style of Home Assistant's Cally day buttons. The ordinary form appearance keeps its existing numeric style.

The **History Toolbar** catalog story shows the ten ranges in Home Assistant's extended History menu using a fixed example clock at 2024-02-29 10:00. Applications provide their own live preset values; the component does not query Home Assistant or calculate relative intervals.

The desktop History popover can widen for long preset labels up to the available viewport width. Preset rows start at the top of the list and use the same inset as other Home Assistant action rows. The list shows a single line per preset and clips long text with an ellipsis while retaining the full accessible name. Localized month captions can wrap within the calendar header. The popover realigns to its opener when its size changes.

The History picker initially focuses the dialog surface in both the anchored popover and the compact sheet. The first Tab enters the preset list or the first preset chip, respectively, instead of skipping ahead from a focused day. Field appearance initially focuses the active day. History preset rows and compact preset chips act as actions even when their range is current; they do not expose a selected or pressed state. The desktop preset list takes one Tab stop while it is visible. Arrow Up and Arrow Down move between enabled presets, Home and End reach the first and last, and Page Up and Page Down move by up to ten presets. Enter or Space requests the focused preset. Escape returns focus to the trigger.

In the History layout, hovering over a day in a completed range uses the theme's `--primary-text-color` on the range fill. This also applies when the start and end share a day.
Unselected dates from adjacent months use the same foreground as the current month at half opacity. The accessible profile uses full opacity for these dates. Selected dates keep their range colors.
