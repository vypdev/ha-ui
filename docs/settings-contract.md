# Settings composition

Import the theme once, and register `registerSettingsSection`, `registerFormRow`
and `registerPageActions` from `@vypdev/ha-ui/settings` at the browser boundary.
The root and `settings-contracts` exports remain DOM-free. React, Vue, Angular
and Svelte export `SettingsSection`, `FormRow` and `PageActions` and delegate
their paint to the same core.

`settingsSectionState({heading, description?, level?})` creates a named section
with a native heading (`h2` by default, configurable through `h6`). Content is
projected through its default slot. Heading and description are literal text.

`formRowState({heading, description?, error?, layout?, slim?, threeLine?, empty?})`
places text beside a projected field. `layout: 'auto'` stacks content when the
row's container is at most 500px wide. `'inline'` and `'stacked'` are explicit
alternatives. A `prefix` slot supports an app-owned icon. Supporting text follows
HA's 12px typography; two/three-line bodies occupy 72/104px including padding.
Descriptions and headings wrap. Error text is visible and announces as an alert.
Use `empty: true` for an informational row with no projected field. Its
heading and description span the row, and the optional prefix remains visible.

Each projected field must have its **own accessible label and error relation**.
The row's text does not label a control across a shadow root. The row does not
disable, validate, clone, relocate or intercept its fields. Native form ownership
and all accepted values remain with the fields and application.

`pageActionsState({label, sticky?})` names a wrapping action group. Ordinary Tab
navigation follows projected controls; there is no invented toolbar arrow-key
model. Sticky mode uses the containing scrollport and device safe-area inset.
Form actions must use the existing Button form contract, including an explicit
`form` owner when they are outside the form. There is no implicit save or routing.

For a bordered settings card like Home Assistant’s General settings, use
`cardState({title: 'Application name', actionsLayout: 'settings'})` on a
[Card](card-contract.md). Project the labeled field into the body and assign
`slot="actions"` to the submit Button. Put both inside the owning form, or
use the form’s ID on each detached control. The footer wraps multiple actions
at narrow widths. Use `PageActions` for a standalone action group or a sticky
footer outside the card.

### General settings page

Place the name, location and region cards in `.ha-settings-page` inside the
application's content area. Use `.ha-settings-fields` inside the body of the
region card. This keeps the page's spacing separate from each card's body
padding and lets the fields wrap as their translated labels grow.

```css
.ha-settings-page {
  box-sizing: border-box;
  display: grid;
  gap: var(--ha-space-6);
  inline-size: 100%;
  max-inline-size: calc(720px + 2 * var(--ha-space-4));
  margin-inline: auto;
  padding: var(--ha-space-7) var(--ha-space-4) 0;
}

.ha-settings-page > * {
  min-inline-size: 0;
}

.ha-settings-fields {
  display: grid;
  gap: var(--ha-space-4);
  min-inline-size: 0;
}
```

An application-supplied location preview can occupy a 200 px tall slot in the
location card. Its map, data and Edit action belong to the application. The
measured General settings page uses a 720 px card limit, 16 px gutters and
24 px gaps. Use the corresponding dimensions when targeting a Home Assistant
frontend with a different page layout. [General settings measurements](evidence/native-ui-kit.json)

Use a [RadioGroup with option cards](radio-contract.md#option-cards) for choices
with supporting text, such as the regional unit system. The application supplies
the available choices, accepted value and save behavior.

Use the [generic Picker](picker-contract.md#generic) for searchable time zone,
country, currency and language fields. Use `clearable: false` for an optional
field that should keep its current selection until another option is chosen.
The selected name appears in the closed field. Codes and translated names can
appear as supporting text or search aliases in the picker.

All three state records are frozen, reject unknown keys and bound their text.
Section/row/action labels are limited to 256 code units; descriptions/errors to
1,024. Updating a state preserves projected controls, values and focus. Hiding or
unmounting the application remains app-owned. No global listeners, observer,
theme persistence, Home Assistant runtime or household API is introduced.

The [CI run at `1b19ba2`](https://github.com/vypdev/ha-ui/actions/runs/47194439832)
passed the 54 independent settings-row comparisons, four installed bindings,
three production SSR shells and full catalog. The informational row adds 18
exact comparisons with the original component across three engines and both
themes. The [General settings evidence](evidence/native-ui-kit.json) records
the measured layout of all three original cards. Full-page pixel comparisons,
physical mobile and Companion checks are pending.
