# Radio and radio group

Status: the default independent Radio and RadioGroup are locally qualified for
HAUI-I46-R6 / HAUI-NativeKit-I46-C022. Strict source checks, full per-file coverage,
four clean installed bindings and 150 exact original/installed frames pass in
three engines. The common-primitives milestone remains partial; the evidence
record separately identifies remote results and unperformed checks.

`@vypdev/ha-ui/radio-contracts` exports bounded immutable presentation state.
`@vypdev/ha-ui/radio` exports `HaRadio` and explicit `registerRadio()`;
`@vypdev/ha-ui/radio-group` exports `HaRadioGroup` and
`registerRadioGroup()`, which also registers the compatible radio dependency.
Use the returned canonical constructors when constructing elements directly.
Root contract imports remain independent of DOM registration.

## Independent radio

`radioState({label})` accepts description, error, required, labelHidden and
requiredMessage. Text limits and literal Unicode follow the existing switch
presentation contract; the default required message is “Select this option.”
The model ports are `checked`, `defaultChecked`, literal string `value`, `name`
and `disabled`, with native external `form` ownership and fieldset behavior.

Accepted `checked=true` unchecks compatible SDK peers with the same nonempty
name, form owner and host root. Empty names are independent. Changing a name,
owner, root or connection updates membership and the single Tab entry. This
coordination is necessary because the real native inputs live in separate
Shadow Roots. It covers this compatible SDK cohort; unrelated native inputs
do not join the SDK peer set.

A checked disabled peer satisfies the group's required constraint, as specified
for native HTML radios, while contributing no successful form entry. Arrow
navigation skips disabled peers and wraps. Up/Left move to the previous enabled
option; Down/Right move to the next, including RTL, matching the pinned HA
reference. From an empty group, navigation uses the first enabled option as
the origin. Space selects without toggling a checked radio off.

`ha-radio-request` carries a frozen `{checked, reason}` snapshot. Reasons are
change, reset, restore and autocomplete. Unhandled or canceled requests retain
the accepted selection. Programmatic writes emit no request. A native canceled
click is reconciled after the browser's rollback; disconnection cancels that
owned timer and releases peer membership.

For related React, Vue, Svelte or explicit Angular checked bindings, derive every
checked prop from one application selection and update that selection in the
request handler. Two separate Boolean application models do not express one
exclusive choice. Angular Forms instead uses a shared `string | null` model,
like native radio CVAs: each radio's `value` identifies its selection. Accessors
of the same FormControl update together; nullable/nonnullable defaults and
updateOn change/blur/submit remain Angular-owned.

## Radio group

`radioGroupState({label, options})` adds one labeled group. Options use distinct
string, finite number or Boolean values and bounded labels; arrays contain at
most 256 options. The source regression exercises that full limit through
selection, disabled-option recovery and native form data. `orientation` is vertical by default or horizontal with
wrapping. Description, error, required, requiredMessage, unavailableMessage
and emptyMessage are explicit presentation settings. Required markers are
decorative; native/ARIA required state carries their meaning without adding an
asterisk to the accessible name. A real legend names the radiogroup; every
option reuses `HaRadio` and its native input.

The group owns one `value` / `defaultValue` of type string, number, Boolean or
null, one name and one successful native form entry. Its internal radios do not
duplicate outer-form entries. `ha-radio-group-request` carries frozen
`{value, reason}` with the same four reasons. The application supplies the next
accepted value. All four bindings expose typed value requests and callbacks;
Angular RadioGroup CVA preserves the scalar type.

A removed or disabled accepted option remains the application value, becomes
unavailable, displays no checked option and contributes no form entry. Explicit
selection of an enabled option recovers the group. This deliberately improves
on the pinned original, which can retain and submit its old value with no
checked option. No substitute is silently accepted. Invalid configuration and
stale events preserve the accepted model and use `invalid_radio` diagnostics.

### Option cards

Use the card appearance for settings such as the unit system.

```ts
const settings = radioGroupState({
  label: 'Unit system',
  appearance: 'cards',
  columns: 2,
  options: [
    {label: 'Celsius, kilograms', description: 'Metric', value: 'metric'},
    {label: 'Fahrenheit, pounds', description: 'US customary', value: 'us_customary'},
  ],
});
```

The grid uses up to three columns and automatically uses fewer when there are
fewer options. Set `columns: 1` for narrow containers with long option labels.
Card labels stay on one line and retain their full accessible name when they
ellipsize. Up to 512 characters of literal option description wrap underneath
and are exposed as the accessible description. Clicking the card selects its
native radio. Arrow keys, controlled requests, typed values and form semantics
are shared with the other radio group appearances.

The text card appearance follows the selector used in the regional settings for
Home Assistant 20261028.8. Disabling the group fades the indicator and copy
together while retaining the accepted selection. The disabled indicator also
keeps its own opacity layer, as in the original. The disabled cards match in
Firefox and WebKit across the tested 360px and 1280px views and both themes.
Chromium retains small raster differences. [Upstream option cards](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-select-box.ts) · [Comparison](evidence/native-ui-kit.json)

## Appearance and evidence

The shared radio paints the original 20px circle, 2px border, 0.7 dot scale,
control margins, 0.5 disabled opacity and HA radio-option color hooks. Native
targets reserve at least 44px. The group exposes the original required-marker
hooks, option spacing and both orientations. Exact HA theme tokens are default;
contrast and the explicit accessible profile remain separate qualifications.

[The reference record](evidence/ha-radio-reference.json) retains the two official
frontend 20261028.8 source hashes and six original-only engine/direction probes
separately from installed qualification. Eleven independent and fourteen group
states, each in two themes and three engines, produce 150 exact whole frames.
These include keyboard focus, hover, disabled state, required markers, horizontal
layout, long labels, RTL, scale and color hooks. Geometry, styles, native targets
and raw image identities remain independently recorded. Captures use matching
296px cards, loaded reference fonts and explicit zero-motion tokens; no masking
or pixel modification is applied.

The original radio-button appearance is outside this default-circle receipt.
Real 200% zoom, VoiceOver, physical touch, virtual keyboard and Companion remain
unperformed for this new family. Earlier real-zoom observations of the selector,
Switch and IconButton do not qualify radios.


The full 150 original/installed receipts in
[the reference evidence](evidence/ha-radio-reference.json) use standard local JSON
pointers into `sharedValues` to avoid repeating measurement objects. Only
`stateReceipts` is encoded. Recursively expand each pointer and verify its value
against the SHA-256 key, then omit `evidenceEncoding` and `sharedValues`. Python
`json.dumps(value,ensure_ascii=False,indent=2)` plus a final newline reproduces the
recorded expanded document byte hash. The canonical document hash is also
recorded. Independent reconstruction was byte-identical to the complete evidence
at `447425789e72c9d6afc7618f5f5c33f1dc3b87a8`; no record, image hash, behavior
observation or limitation was removed. This representation changes no renderer,
archive, test, comparison threshold or qualification result.
