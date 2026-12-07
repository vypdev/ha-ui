# Number field

Import `registerNumberField` from `@vypdev/ha-ui/number-field` and call it in
the browser before mounting a `vyp-ha-number-field` or the React, Vue,
Angular or Svelte `NumberField` adapter. Import state and value contracts from
the pure root or `@vypdev/ha-ui/number-field-contracts`.

The value is a finite number or `null` for an empty field. Set a label and
optionally a description, unit, placeholder, minimum, maximum, positive
step or `"any"`, required, read-only and app-supplied error text. The
default step is 1. Steps are decimal increments relative to the minimum,
or zero when the minimum is absent. Native input semantics govern editing,
locale, spinner actions and arrow keys. Number fields leave the keyboard
hint unset when negative values are allowed so a minus sign remains
available on mobile keyboards that omit it in numeric mode.
If the native decimal keypad produces an empty insertion for its comma
key, the field asks the native editor to insert the decimal point. The
model and form value use the browser's canonical numeric value.

The field emits the cancelable `ha-number-value-request` with a frozen
`{value, reason}` detail. A consumer accepts a proposal by assigning
`value`. Framework adapters expose the corresponding request and model
callbacks. Incomplete native input stays visible while it is being
edited. It blocks validity, keeps the accepted form value and clears on
blur or when the app writes a value. Out-of-range and off-step finite
edits remain proposals, so the app can accept and display them with a
validation error or reject them. No proposal is emitted for a programmatic
update.

The form-associated host submits a canonical numeric string, or an empty
string when the model value is `null`. It supports external form owners,
disabled fieldsets, native validation, and controlled reset and restore.
Set `defaultValue` to specify the proposed reset value. Native read-only
fields remain in form data. The label, hint, unit and error render as
literal text. A revealed error takes the hint's visual position and the
input retains the help text in its accessible description. Correcting
the number restores the visible hint. Theme and spacing inherit from the
text field. The unit follows the pinned Home Assistant appearance in each
theme, including its narrower spacing in dark mode. The exposed parts are
`field`, `label`, `control`, `input`, `help`, `unit` and `error`.
