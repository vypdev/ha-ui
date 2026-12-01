# Settings composition

Import the theme once, and register `registerSettingsSection`, `registerFormRow`
and `registerPageActions` from `@vypdev/ha-ui/settings` at the browser boundary.
The root and `settings-contracts` exports remain DOM-free. React, Vue, Angular
and Svelte export `SettingsSection`, `FormRow` and `PageActions` and delegate
their paint to the same core.

`settingsSectionState({heading, description?, level?})` creates a named section
with a native heading (`h2` by default, configurable through `h6`). Content is
projected through its default slot. Heading and description are literal text.

`formRowState({heading, description?, error?, layout?, slim?, threeLine?})`
places text beside a projected field. `layout: 'auto'` stacks content when the
row's container is at most 500px wide. `'inline'` and `'stacked'` are explicit
alternatives. A `prefix` slot supports an app-owned icon. Supporting text follows
HA's 12px typography; two/three-line bodies occupy 72/104px including padding.
Descriptions and headings wrap. Error text is visible and announces as an alert.

Each projected field must have its **own accessible label and error relation**.
The row's text does not label a control across a shadow root. The row does not
disable, validate, clone, relocate or intercept its fields. Native form ownership
and all accepted values remain with the fields and application.

`pageActionsState({label, sticky?})` names a wrapping action group. Ordinary Tab
navigation follows projected controls; there is no invented toolbar arrow-key
model. Sticky mode uses the containing scrollport and device safe-area inset.
Form actions must use the existing Button form contract, including an explicit
`form` owner when they are outside the form. There is no implicit save or routing.

All three state records are frozen, reject unknown keys and bound their text.
Section/row/action labels are limited to 256 code units; descriptions/errors to
1,024. Updating a state preserves projected controls, values and focus. Hiding or
unmounting the application remains app-owned. No global listeners, observer,
theme persistence, Home Assistant runtime or household API is introduced.

The observed959partial cohort passes all54whole original-row frames, four actual
compiled bindings, three production SSR shells and engines, and the213story/
512combination catalog. Full original section/action pages, real mobile/Companion
and the retained whole-family chain remain pending. Later source cohorts require
their own artifact qualification; source results alone do not establish parity.
