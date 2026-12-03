# Existing controls: native-kit cohort changes

The native-kit cohort preserves controlled values, literal Unicode, codepoint
bounds, IME composition, form association, validation, reset and restoration.
Its explicitly selected visual defaults follow the versioned HA reference.

## Narrow selector

A selector in a wrapping flex form needs enough intrinsic space for its value,
arrow and independent 44px clear target. Its logical minimum is
`min(100%, var(--vyp-ha-select-min-inline-size, 160px))`. This minimum deliberately
wins over a generic `min-width:0` host reset so the parent wraps the control
instead of allocating a few pixels to it. Customize the public variable on the
host when the application needs a different minimum.

Values ellipsize while labels retain HA wrapping. The minimum prevents the
character-wide label collapse; full names remain available in the native
accessible name and option list. Below 160px of owned container
space the clear action reflows below the trigger. It remains visible, keyboard
reachable and independently clickable. No action is clipped to hide overflow.
Use `min-width:0` on other flexible form children that contain long text.

## Textarea migration

The default is now **four rows, resize `none`**, matching `ha-textarea` in frontend
20261028.8. Applications needing the previous arrangement must set
`textAreaState({label: 'Notes', rows: 3, resize: 'vertical'})` explicitly.
`none`, `vertical`, `horizontal`, `both` and `auto` are closed validated values.

The label floats on focus, nonempty accepted content or a placeholder. It uses
14px resting / 10px raised text at scale 1, with HA's filled surface, underline,
disabled paint and error treatment. The native four-row content height is
89.59375px and the surface is 121.59375px in the independently measured
14px/1.6 Roboto reference context. Font scale and explicit overrides change those
measurements intentionally.

Auto resize grows with content and remeasures wrapping after container resize.
It caps the editable region at `--ha-textarea-max-height` (200px by default in
auto mode) and then scrolls. It shrinks again when content is removed. The
observer disconnects on unmount. Other modes retain native resize behavior,
with width contained by the host and an optional explicit height cap. CSS
resizing does not accept a proposed value on the application's behalf.

The existing `--ha-input-padding-bottom` hook remains supported; the more
specific `--ha-textarea-padding-bottom` takes precedence and defaults to zero.

The installed component was compared against Home Assistant Core 2026.11.3 in
Chromium, Firefox and WebKit. The light and dark captures cover 320 px and 400 px
fields in LTR and RTL, including hover, focus, errors, disabled and read-only states,
and short and wrapped help. Device keyboard and Companion verification remain open.
[Installed comparison](evidence/native-ui-kit.json)

An initial reference grid stretched some host boxes. The recorded surface dimensions
identify the canonical early measurements. [Original measurements](evidence/textarea-reference.json)

## Observed desktop browser zoom

The current compiled catalog was exercised in Chrome using the native browser
zoom menu at 200%, with Spanish/light/reduced-motion stories in a 360px-wide
container. The selector menu, pointer and keyboard selection, and independent
clear action worked; Space activated the compact icon command and the switch.
The clear and compact command targets remained 44px, and the switch target
remained 48 by 44px. The 864px CSS viewport had no horizontal document overflow.
Native Actual Size restored the browser to 100% after the check.

This observation is recorded separately in
[the native-kit ledger](evidence/native-ui-kit.json). It does not qualify real
zoom in other engines, RTL, long labels, dark mode, full application pages,
assistive technology or physical devices.
