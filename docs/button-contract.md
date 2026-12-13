# Shared button contract

This authored contract extends the retained foundation's button family. Other families, adapters,
compiled consumers and complete capability acceptance remain required until their own evidence passes.

`buttonState(unknown)` returns a frozen closed state: required inert `label` (1..256 Unicode code
points), `variant` (primary, neutral, danger, success, warning, plain, outlined or filled; default
neutral), `size` (small, medium, large or extra-large; default medium), boolean `loading` and
`iconOnly` (false), inert `loadingLabel` (1..512 points; default Working…), and controlled `pressed`
(true, false or null; default null). C0/DEL/C1 and unpaired surrogates are rejected in presentation
text. Extra own keys, invalid enums and nonboolean flags raise `ButtonInputError`, code/message
`invalid_button`, without echoing input. Labels and state never become HTML attributes or markup.

`vyp-ha-button` is explicitly registered by `registerButton()` from the client-only `/button`
entrypoint. `/button-contracts` stays DOM-free. Its `state` property uses the frozen contract.
`type` is button (safe default), submit or reset; `name` is inert text up to 128 points, empty allowed;
`value` is a literal well-formed string up to 16384 UTF-16 units, including newlines, empty allowed.
These three properties reflect validated attributes. `disabled` and `formNoValidate` are real boolean
properties with native presence-based attributes. `form` is a readonly owner; set the `form` ID
attribute to select an external form in the same tree. Unsupported per-button action/method/encoding/
target overrides belong on the owning form. No routing, permission, network or storage is added.

The one shadow renderer contains the visible native button. Decorative `leading` and `trailing`
slots are inert and excluded from the accessible name; the inert label supplies that name, including
icon-only mode. The button delegates focus/blur/click, preserves native Enter/Space activation,
shows a public-token focus outline, provides at least44 px targets and honors reduced motion.
Loading is aria-busy and aria-disabled, retains focus, exposes the localized status and blocks
activation. Disabled/disabled fieldsets use the native disabled state, including the first-legend
exception. Controlled pressed state changes only when the application supplies another state.

One cancelable, composed, bubbling `ha-press-request` carries frozen `{type}` detail. Synchronous native click
cancellation or custom request cancellation prevents the default action. Programmatic property
changes emit no intent. Direct host `click()` delegates to the rendered visible button; callbacks
from a detached old connection cannot submit/reset after remount. Applications set busy state
from the form submit handler after browser validation, or handle a type=button request themselves.

A shadow button cannot itself be an outer-form submitter. The component therefore owns one hidden
light-DOM native button, exposed as readonly `submitter` (null before first connection). This is the
real browser submitter, not the custom host. It mirrors type/name/value/form/disabled/formnovalidate,
creates no always-successful form value and receives native implicit activation. Visible activation
requests normal browser validation/submission through that native button; reset uses the normal
cancelable form reset operation. Exactly one native click and one request accompany an activation;
`SubmitEvent.submitter` and `FormData(form, submitter)` identify the exposed native button. Native
form APIs may be called directly and do not synthesize a press request. No universal HTMLElement
submitter or additional HTMLButtonElement API is promised. Framework bindings must preserve this
same equivalence and must not add another visual/form controller.

The painted surface is calibrated against the original HA button modules: small/medium/large
are 32/40/48px, with 14/14/16px Medium Roboto and line-height 1. Extra-large uses HA's public
56px height override with large typography. The native button remains at least 44px in both
axes, centering the smaller painted surface. Its full native area activates the same single
request. `part="surface"` exposes the painted boundary; `part="button"` remains the actual
native target. Visible keyboard focus and the controlled pressed indicator follow the surface.

Leading/trailing icons are 24px, with a 4px adjacent gap and 8px padding on the icon side.
Empty slots add no spacing. Loading keeps dimensions and focus, hides the content visually
and centers a local SVG spinner; its separate localized status remains available to assistive
technology. The spinner respects reduced motion. Long labels may grow vertically to preserve
readability; they are not silently clipped to the original fixed HA height.

`--vyp-ha-button-height` overrides HA's `--ha-button-height`/`--button-height` and size defaults.
`--vyp-ha-button-radius` overrides HA's radius. Typography/spacing and semantic HA colors are
inherited through public tokens, with existing library overrides taking precedence. The neutral
variant maps to HA neutral/outlined; primary/danger/success/warning map to their accent tone,
and plain/outlined/filled map to HA brand with that appearance. No native form, validation or
request contract changes with this visual calibration. See [visual parity](visual-parity.md).

The catalog declares accessible accent overrides for its light/dark demonstration palette.
Original HA token colors are calibrated independently; exact token fidelity does not establish
contrast acceptance of arbitrary host palettes. The original reference and the demonstration
palette are recorded distinctly. No private HA or Web Awesome runtime is imported.

The four thin [framework bindings](framework-adapters.md#button-binding-contract) preserve this
contract through their own typed property, event and projection APIs. They add no visual renderer
or form controller. Source-browser and independently installed compiled consumers verify them.


Native `HTMLFormElement.requestSubmit(submitter)` and `reset()` run their standard form
algorithms without synthesizing a click on the auxiliary button. They therefore do not emit
`ha-press-request`. A trusted activation of the visible control emits one request before its
single native effect. An actual click on the auxiliary submitter, including implicit Enter,
emits its own single cancelable request; its handler must preserve that behavior. The source
regressions and separate compiled Chromium/Firefox/WebKit probe count requests, auxiliary clicks
and actual form effects independently. See the [requestSubmit method](https://html.spec.whatwg.org/multipage/forms.html#dom-form-requestsubmit)
and [form reset algorithm](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#resetting-a-form).

Icon-only hides the label without discarding projected content. Either leading or trailing
projection can supply the icon. When both slots are supplied, the painted control can widen
so both remain visible; the ordinary one-icon/no-icon target remains square. Empty or removed
projections release their spacing after updates and reconnects.

The OS reduced-motion preference bounds surface transitions to at most 1ms, following
HA's effective reduced duration; an explicit zero-duration host token remains zero.
Spinner motion stops completely. The compiled gate verifies this outside catalog styles.

## Legacy Home Assistant themes

Some embedded light themes provide only `--primary-color`. With
`rgb(24, 188, 242)`, enabled `outlined` and `filled` labels measured 2.21:1
and 1.93:1 on their resting surfaces. The minimum for normal text is 4.5:1.
[WCAG 2.2 contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

Import `@vypdev/ha-ui/theme.css` and opt in on your integration's root. Set
`data-vyp-ha-theme` to `light` or `dark` to match the host color scheme and
update it when the host changes.

```html
<section data-vyp-ha-context="embedded"
         data-vyp-ha-theme="light"
         data-vyp-ha-profile="accessible">
  <!-- Integration controls -->
</section>
```

For a custom palette, set the HA semantic tokens on the integration's root.
The foreground must meet the contrast minimum on every surface the variant uses.

| Variant | Foreground | Resting surface | Hover surface | Active surface |
| --- | --- | --- | --- | --- |
| `outlined` | `--ha-color-on-primary-quiet` | Inherited backdrop | `--ha-color-fill-primary-normal-resting` | Inherited backdrop |
| `filled` | `--ha-color-on-primary-normal` | `--ha-color-fill-primary-normal-resting` | `--ha-color-fill-primary-normal-hover` | `--ha-color-fill-primary-normal-active` |
| `plain` | `--ha-color-on-primary-normal` | Inherited backdrop | `--ha-color-fill-primary-normal-resting` | `--ha-color-fill-primary-quiet-active` |

This example keeps the host's accent and scopes a readable light palette to a
root with class `my-integration` on a white backdrop.

```css
.my-integration {
  --ha-color-on-primary-quiet: #005582;
  --ha-color-on-primary-normal: #005582;
  --ha-color-fill-primary-normal-resting: #def6fc;
  --ha-color-fill-primary-normal-hover: #c5edf9;
  --ha-color-fill-primary-normal-active: #b5e5f4;
  --ha-color-fill-primary-quiet-active: #eff9fe;
}
```

The installed-package check measures the enabled variants at rest, on hover,
during activation and with keyboard focus. Explicit `--vyp-ha-*` component
overrides take precedence. Check the effective colors if you use those overrides
or a different backdrop.

## Controlled disclosure

The optional `expanded: boolean | null` and `controlsId: string` state members
add disclosure semantics without changing controlled `pressed` state. The factory
normalizes omitted members to `null` and `''`; existing manually typed states can
omit them. Supply `expanded` and a nonempty `controlsId` together. The identifier
is inert, at most 128 Unicode points, and contains no whitespace or control
characters. It is an ID, not a CSS selector. Invalid pairs raise the same bounded
`invalid_button` diagnostic before accepted state changes.

```ts
const panel = document.querySelector<HTMLElement>('#integration-details')!;
button.state = buttonState({
  label: 'Integration details', expanded: false, controlsId: panel.id,
});
button.addEventListener('ha-press-request', event => {
  if (event.defaultPrevented) return;
  const expanded = !button.state.expanded;
  button.state = buttonState({...button.state, expanded});
  panel.hidden = !expanded;
});
```

The native focusable button exposes `aria-expanded` and an
`ariaControlsElements` reference to the actual panel in the host's owning
Document or ShadowRoot. The application supplies a unique ID in that tree.
The component does not copy an outer-tree ID into its internal shadow scope.
Late insertion, replacement and ID changes update the reference; removing or
unmounting clears it. An unresolved ID has no target until a matching panel
exists. Moving the host into another tree resolves only that tree's target.

The application owns panel visibility, focus movement and contents. Canceling a
request prevents its accepted callback; loading/disabled states retain the
relation and block activation. State updates emit no extra request. React, Vue,
Angular and Svelte receive these same members through their existing `state`
prop/input and use their accepted `onPress`/`press` callback to supply new state.
They add no independent disclosure controller.

This feature requires native ARIA element-reference reflection. Invoking
disclosure without it throws `button_disclosure_requires_element_reflection`
before replacing accepted state; ordinary commands and toggles remain available.
The qualified engine versions are recorded in the native-kit evidence, rather
than an inferred promise for older browsers. Chromium qualification also checks
the actual AX `controls` related node against the external panel's DOM backend
identity; DOM attributes alone do not establish that relation. A collapsed hidden
panel can be omitted from an engine's exposed AX tree while the live element
reference remains valid. Human assistive-technology qualification stays separate.

## Selection groups

Register `vyp-ha-button-toggle-group` through the client-only
`@vypdev/ha-ui/button-toggle-group` entrypoint. The DOM-free
`@vypdev/ha-ui/button-toggle-group-contracts` entrypoint normalizes a group label,
options and appearance settings. The component uses the shared Button renderer
for each native button.

Set `state` to `buttonToggleGroupState({label, options, size?, variant?,
activeVariant?, fullWidth?, nowrap?, disabled?})`. An option has a unique
`value`, an accessible `label`, an optional `iconPath` and an optional disabled
flag. Values can be strings, numbers or booleans. Choose small or medium and use
the brand, neutral, success, warning or danger palette. The default active
palette follows the group's palette.

Set `value` to the accepted option's value, or `null` for no selection. A native
click or keyboard activation emits the cancelable, bubbling, composed
`ha-button-toggle-request` with a frozen `{value}` detail. The application accepts
the request by setting `value`. Programmatic changes are silent, and the button
for the accepted value exposes `aria-pressed="true"`. The group uses ordinary
button Tab order and preserves the native minimum 44 px hit target.

The small icon presentation follows the observed HA 46 × 32 px paint with a
1 px separation. Corner rounding follows the document direction. Full width
shares the available space, and the no-wrap mode keeps any scrolling inside
the group. The shared motion and focus styles apply to each button.

[Home Assistant reference](https://github.com/home-assistant/frontend/blob/da96e343e71a4b6eebcff664a3e6b1eedcc91d48/src/components/ha-button-toggle-group.ts)

The Storybook text example uses the existing `accessible` theme profile for contrast at rest,
on hover and during activation. The icon example uses the original Home Assistant palette.
