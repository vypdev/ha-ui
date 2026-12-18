# Progress

Register `registerProgress` from `@vypdev/ha-ui/progress` at the browser boundary.
Create frozen state with `progressState` from the DOM-free `progress-contracts`
entry. Every framework exports `Progress` with the same `state` property.

`progressState({label, value?, max?, valueText?, loading?})` requires a nonempty
accessible name. `value: null` (the default) means indeterminate progress. A known
value must be finite and between zero and `max`, inclusive. The positive finite
maximum defaults to 100. The visual fill normalizes the accepted domain, while
ARIA preserves the actual value and maximum. `valueText` is app-supplied localized
spoken text; it never replaces the literal numeric state. Text stays inert.

The unknown state omits `aria-valuenow`. `loading` adds HA's activity highlight to
known progress without inventing a new value or completing an operation. System
reduced motion and inherited `--vyp-ha-motion-duration: 0ms` retain a static
striped unknown state. The indicator and highlight consume the common motion
override without a global observer, timer or persistence. The tested Chromium,
Firefox and WebKit engines support the CSS math used for that static fallback.

The component is passive: no request event, successful form field, navigation,
authentication, network access or operation ownership. An application should show
its operation label and recovery controls alongside the progress bar. Changing
state updates the existing native ARIA surface; unmount/remount introduces no
listeners or polling.

Native hooks include `--ha-progress-bar-indicator-color`,
`--ha-progress-bar-indicator-background`, `--ha-progress-bar-track-color`,
`--ha-progress-bar-track-height`, `--ha-progress-bar-border-radius` and
`--ha-progress-bar-animation-duration`. Explicit `--vyp-ha-progress-color` and
`--vyp-ha-progress-track` override the corresponding inherited colors.

Set `--ha-progress-bar-indicator-highlight-image` to an image or CSS gradient
to display a decorative marker at the determinate value. The optional
`--ha-progress-bar-indicator-highlight-width` and
`--ha-progress-bar-indicator-highlight-height` each default to twice the
track height. The marker follows Home Assistant's endpoint placement in LTR
and RTL. It also appears while known progress is loading and disappears
when the value is unknown. The marker is hidden from assistive technology,
ignores pointer input and follows the shared reduced-motion settings.

Label text is bounded to 256 code units and localized value text to 512; unknown
keys, malformed records and invalid numeric domains throw `invalid_progress`
without echoing the submitted data.

The [CI run at `1b19ba2`](https://github.com/vypdev/ha-ui/actions/runs/47194439832)
passed 48 installed comparisons against the independent HA progress bar across
Chromium, Firefox and WebKit. It also checked the static reduced-motion state,
the absent numeric value for unknown progress and the actual value, maximum and
spoken text after a state update. The four installed bindings, three production
SSR shells and production catalog passed in that run. Physical mobile and
Companion acceptance remain pending.

The [exact `0.1.0` production candidate browser matrix](evidence/production-progress-browser-summary.json)
compares Core archive SHA-256 `5597e32aad6b1ed5f4452d09751aa7dd7eaf0318c33a03e674b1f778fdaa4e7b`
with the verified Home Assistant Core 2026.12.1/frontend 20261125.5 original.
It found 1,408 exact unmasked full-fixture RGBA pairs across installed Google
Chrome, Chromium, Firefox and WebKit at 390 × 723, 412 × 828, 412 × 514 and
1280 × 840 in standalone and cross-origin iframe contexts. The pairs include
light/dark, LTR/RTL, 11 states and 768 visible known-value markers. Eight
additional standalone RTL edge captures differ because the original extends
scroll width by 24–38 px while the candidate contains it at 0 px. The matrix
also checks live state transitions and reduced motion. A newer frontend,
authenticated Ingress for this component, physical touch and Companion remain
separate acceptance scopes.
