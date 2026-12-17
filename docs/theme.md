# Versioned Home Assistant appearance

The opt-in foundation targets Home Assistant frontend **20261028.8**, observed on
Core **2026.11.3**. It ships independently of Storybook and requires no HA server.

```ts
import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts-roboto.css'; // optional, document-wide font registration
import {registerButton} from '@vypdev/ha-ui/button';
registerButton();
```

```html
<main data-vyp-ha-context="standalone" data-vyp-ha-theme="light">
  <!-- application-owned controls and content -->
</main>
```

`standalone` installs the versioned palette, typography, geometry and aliases on
that root. Omitted theme means light; `dark` selects dark and `system` follows
`prefers-color-scheme`. Changing the attribute updates that subtree immediately.
Nested standalone roots can choose different themes. The sheet has no document
reset, viewport sizing, direction reset, navigation, scroll lock or persistence.
Use ordinary `dir` and `lang` attributes on each owned root.

A scrolling standalone root uses the pinned HA scrollbar width and theme color.
Apply the standalone attributes to `html` when the application owns document
scrolling. Apply them to the scroll container when the page owns a separate
scrolling region.

The standalone active cover role, `--state-cover-active-color`, uses
`--blue-color` in light and dark themes. This role follows Home Assistant
frontend 20261125.5, shipped with Core 2026.12.1.
[Home Assistant state colors](https://github.com/home-assistant/frontend/blob/20261125.5/src/resources/theme/color/color.globals.ts)

For a same-document integration, use `data-vyp-ha-context="embedded"`. It inherits
host tokens and does not replace the host palette. Import `theme.css` for root
font and color presentation. Leave font registration to the host when HA already supplies it.
An iframe needs its own stylesheet and explicitly supplied appearance. It cannot
inherit custom properties through its frame boundary.

The reference consumer accepts `?locale=ar` and opens right to left by default.
Add `&dir=ltr` to override the direction. Embedded consumers use the language and
direction supplied by their appearance snapshot. Application labels, including
picker and table labels, are supplied through the component contracts.

## Overrides

Foundation selectors have zero specificity. Normal application selectors and
inline styles on the same root win. Variables inherit normally; a nested root
with its own standalone defaults intentionally starts a new theme. Put overrides
on that root or on the target control rather than on a more distant ancestor.

Control paint resolves explicit `--vyp-ha-*` overrides first, then its semantic
HA/WA token, then documented legacy aliases and a standalone fallback. A semantic
HA token wins over its legacy alias when both are supplied. Existing component
specific shape/surface hooks retain their precedence.

Font family resolves `--vyp-ha-font-family` first. The action and heading roles
then use `--ha-font-family-action` and `--ha-font-family-heading`, and caption
roles use the existing MDC caption family. The shared fallbacks are
`--ha-font-family-body`, then `--primary-font-family`, then `Roboto, Noto, sans-serif`.
Entity, area, and icon pickers also check `--ha-picker-font-family` before
inheriting the picker host font. The standalone picker default is
`Roboto, Noto, sans-serif`, matching the current Home Assistant computed family
for its icon search and result rows. `Noto` remains a fallback when Roboto has
the requested glyph.
The existing card header family hook remains available. `--ha-font-size-scale`
scales the shipped size tokens; setting `--ha-font-size-m` directly overrides that
size. Set family aliases on the owned root to affect all its controls.

```css
.my-integration {
  --ha-font-family-body: Roboto, sans-serif;
  --ha-font-size-scale: 1.15;
  --vyp-ha-button-radius: 8px;
}
```

## Fidelity and contrast

Exact HA is the default profile. Its original colors include low-contrast button
combinations. Exact visual matching is therefore a separate result from contrast
qualification; neither a custom theme nor the default receives a blanket WCAG claim.

`data-vyp-ha-profile="accessible"` explicitly selects darker light-theme primary,
danger and success surfaces, readable warning text, invalid field labels/control
borders and stronger focus colors.
Its dark theme uses light blue with dark foreground on loud primary surfaces.
The accessible profile also maps the legacy `--text-primary-color` alias to
`--ha-color-on-primary-loud`, so controls using that alias receive the same
readable foreground. Explicit consumer overrides still win.
When using this profile embedded, explicitly supply `data-vyp-ha-theme` to identify
the host palette. It adjusts semantic colors and retains the raw reference palette.
The `--vyp-ha-invalid-label` role preserves HA loud-danger label paint by default
and uses readable danger text in the accessible profile. An explicit
`--vyp-ha-danger` override remains authoritative. The corresponding field
placeholder role adapts neutral hint text for the accessible profile; explicit
`--vyp-ha-placeholder` still wins. Text and invalid labels are checked on both
resting and hovered form surfaces. Actual state/background
measurements determine the supported contrast claim.

For an embedded light theme with a legacy accent, see the scoped profile
example and the foreground and surface tokens for each variant.
[Legacy Home Assistant button themes](button-contract.md#legacy-home-assistant-themes)

`data-vyp-ha-motion="reduced"` disables smooth scrolling and pauses local spinners.
System reduced motion applies regardless of the attribute. Status labels remain
available when animation is paused. No animation is needed to understand state.

## Assets and drift

`fonts-roboto.css` registers the four unmodified Roboto WOFF2 faces from
`roboto-fontface@0.10.0`, the same dependency used by the reference. It lets the browser choose
its platform fallback for scripts outside those faces, as observed in the installed Home Assistant
Arabic sidebar. The standalone reference uses this sheet. `fonts.css` registers the same Roboto
faces and also supplies the reviewed Noto Sans Arabic Regular TTF for apps that want a bundled
Arabic fallback.

Both imports register fonts for the entire document. The build verifies all five complete byte
hashes against the existing locked dependency and reviewed catalog asset. Run `pnpm fonts:generate`
before serving source files directly. Normal check and build commands prepare them. Direct serving
must preserve both stylesheets and the `styles/fonts` directory. Fonts use `swap`. Wait for
`document.fonts.ready` and compare against Home Assistant on the same platform when fallback type
faces are involved.

[Source and asset identities](evidence/theme-reference.json) and packaged NOTICE /
licences accompany the sheet. Two dangling upstream dark aliases have explicit
fallback targets (`neutral-00` to black and `ha-color-90` to neutral-90). Other
reference tokens remain unchanged. No upstream component runtime is included.
Changes to reference version, geometry or palette require independent HA captures
and new qualification. Updating package metadata alone does not establish parity.

Revert the complete package cohort and its CSS together to restore prior visuals;
application state remains owned by the application. Do not mix incompatible
component cohorts in one custom-element registry; see [registration](component-cohort.md).

Keyboard qualification uses native Tab traversal in Chromium/Firefox and
Option-Tab for WebKit on macOS, matching the platform's full-item navigation.
The native target must actually receive keyboard focus and expose its visible
ring; the check is not replaced by a forced CSS focus state. See
[Apple's Safari keyboard reference](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac).

The selector caption retains its legacy MDC family override ahead of the body
fallback. Without that override it follows the shared body alias. The original serializes its default caption family as `Roboto`; the SDK
serializes the body fallback chain `Roboto, Noto, sans-serif`. The loaded first
face remains Roboto. Retained originals require the same caption glyph geometry
and raster bounds for this explicit family-chain adaptation. Other scripts and
custom font substitutions need their own reference evidence.

Installed fallback qualification blocks all five font downloads in Chromium,
Firefox and WebKit. The fixture records five rejected loads and five `FontFace`
error states, then checks visible fallback labels, contained text, 44px targets,
native form values and a singular clear intent. This proves usable fallback in
the recorded contexts; fallback screenshots do not prove Roboto visual parity.
`FontFaceSet.check()` alone does not establish that a requested web font loaded;
see the [CSS Font Loading check semantics](https://drafts.csswg.org/css-font-loading/#dom-fontfaceset-check).
