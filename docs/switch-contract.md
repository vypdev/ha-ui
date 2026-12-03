# Binary switch

`vyp-ha-switch` presents one controlled binary setting. The native checkbox has
`role="switch"`, an explicit accepted `aria-checked` value and no mixed state.
The shared renderer owns its native input; React, Vue, Angular and Svelte expose
thin bindings around it. The current public family passes
HAUI-NativeKit-I46-C021 through all four actual installed bindings and independent
original HA comparisons in Chromium, Firefox and WebKit. The full common-primitives
milestone remains in progress.

```ts
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {registerSwitch} from '@vypdev/ha-ui/switch';
registerSwitch();
const control = document.createElement('vyp-ha-switch');
control.state = switchState({label: 'Enable household alerts'});
control.name = 'alerts';
control.checked = false;
control.addEventListener('ha-switch-request', event => {
  if (!event.defaultPrevented) control.checked = event.detail.checked;
});
```

Import the shipped `theme.css` on an explicit owned root and optionally import
`fonts.css`, following [the appearance contract](theme.md). Standalone defaults
are versioned against frontend 20261028.8. Embedded controls inherit the host's
HA semantic variables. The switch imports no HA or Web Awesome runtime and
performs no network, haptic, persistence or device operation.
The catalog explicitly chooses the accessible profile for its examples. The
exact profile retains HA's colors; its small danger text measured 4.4:1 over the
catalog's `#fafafa` background. Original comparisons use the exact profile,
matching capture motion and card surroundings, and retain every raw frame.

`switchState` requires a nonempty label (maximum 256 code points). Optional
`description` and `error` are inert text up to 512 code points; `required` and
`labelHidden` are strict booleans. A hidden label retains an explicit native
accessible name, for use beside an app-owned settings row. `requiredMessage`
is localized by the caller and defaults to “Turn on this switch.” Unknown keys,
including a checkbox's `indeterminate` flag, fail with `invalid_switch` before
changing accepted state. Configuration snapshots and event details are frozen.

The current `checked` value is property-only. `defaultChecked` reflects the
`checked` attribute and follows pristine state; an explicit app write makes the
model dirty. `name` is bounded presentation text; `value` is a literal submission
payload (default `on`, maximum 16,384 UTF-16 units, well-formed Unicode). An
unchecked or disabled control contributes no successful form entry. Required
validation depends on the accepted boolean, with linked help and custom errors.
External form ownership, disabled fieldsets and their first legend use native
ElementInternals semantics.

Every `ha-switch-request` bubbles, crosses shadow boundaries and is cancelable.
Its closed detail is `{checked, reason}`, where reason is `change`, `reset`,
`restore` or `autocomplete`. A request does not accept itself. Cancellation or an
unhandled request retains the previous boolean, including after the browser
rolls back a canceled native click. Programmatic configuration writes emit no
request. Reset proposes the current default; restore accepts only `true`/`false`
serialized text. The application or framework owns acceptance and persistence.

Space uses native activation. ArrowLeft requests off in LTR and on in RTL;
ArrowRight reverses that mapping, including repeated directional requests.
Direction is inherited from the standard `dir` attribute. Modified, synthetic
and already canceled directional keys do not request a value. Enter follows the
original switch: it does not activate or add an implicit-submit bridge.

The painted track is 48×24 px and the thumb is 18×18 px by default. The native
input has a separate minimum-44px hit target. Its row reserves that height in
normal flow, so consecutive controls have no overlapping targets. This differs
from HA's compact 24px row with a 40px pseudo target; help follows the reserved
row and therefore has additional spacing. Paint and typography are compared
independently, and complete screenshots retain that documented layout difference.
The macOS qualification's 16 states in both themes and three engines produce 96 comparisons: 192
unmasked paint regions match exactly, as do 90 whole frames. The six hint frames
retain the documented row-flow difference. See the
[reference receipts](evidence/ha-switch-reference.json) for the capture context
and exact per-state results. These automated checks do not qualify real touch,
VoiceOver, Companion or actual browser zoom.
Linux Chromium also shows a small original-only raster variation: two identical
HA renderers differ in the hovered checked border by one RGB level across at
most 61 light / 37 dark pixels. The reference record preserves a 60-comparison
self-check and raw image identities. The measured bound applies only to the
hovered, checked track and its enclosing frame. Dimensions, alpha and labels
remain exact.

Chromium 156 on Linux ARM64 also produces two exact native renderings of the
dark, unchecked keyboard-focus crop, depending on preceding hover states. The
test still requires the complete frame to match. For this crop it can replay
both histories on fresh pages. The original and installed captures must match
exactly in each replay, and each initial crop must match one of those native
captures. The record includes the original CI images and the two replay
histories. [Native UI kit evidence](evidence/native-ui-kit.json)

Original `--ha-switch-*` color,
border, geometry, marker, shadow and disabled-opacity hooks remain available.
Only the track is dimmed to the measured HA default of 0.3 when disabled; its
label uses `--disabled-text-color`. Keyboard focus paints the track outline.
Reduced motion follows the explicit foundation profile and system preference.
Caller-provided errors are an authored library addition; original comparisons
report that difference and the larger target explicitly.

React and Svelte expose `checked` with `onCheckedRequest`/`onCheckedChange`; Vue
uses `modelValue`/`update:modelValue` and the original `checkedRequest` event.
Angular supports `checked`/`checkedChange`, reactive forms and ngModel, preserving
its model reset and updateOn policy. Every binding validates and snapshots a
request before callbacks and removes subscriptions on teardown. Registration is
explicit at the application's client boundary; pure contracts are DOM-free.
