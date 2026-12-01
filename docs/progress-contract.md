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
`--vyp-ha-progress-track` override the corresponding inherited colors. This first
public bar does not expose HA's decorative tip-image extension or a ring variant.

Label text is bounded to 256 code units and localized value text to 512; unknown
keys, malformed records and invalid numeric domains throw `invalid_progress`
without echoing the submitted data. Implementation, native visual comparison,
installed consumers and device acceptance are recorded separately. C035 remains
partial until its acceptance checks have actually run.

The current source campaign passes2,650tests in191files, including all four
source bindings, with100%global/per-file coverage across194runtime files and
strict typing with0errors/0warnings. These are source observations; current
progress native/installed/SSR/production catalog acceptance remains pending.
