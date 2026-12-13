# Chip and Badge contract

Chip and Badge are public controls for `HAUI-NativeKit-I46-C028`. All four bindings
take the same controlled state and emit cancelable requests. The installed visual
matrix covers the measured forms of the controls in Chromium, Firefox and WebKit.

`chipState` produces a frozen literal record with `id`, `label`, `kind`,
`selected`, `disabled`, `removeOnly`, `removeLabel` and `iconPath`. Default
`kind: 'status'` is inert. `assist` is a command; `filter` exposes accepted
selection through a native button's `aria-pressed`; `input` has an independent
remove button and an optional primary command. `removeOnly` replaces that primary
command with text. Input chips require an explicit localized `removeLabel`.
The label and removal label are bounded to 256 Unicode characters. Decorative
SVG paths reuse the existing row validation. The record rejects unknown fields,
invalid mode combinations, malformed values and throwing accessors with a
bounded `invalid_chip` error.

`ha-chip-request` carries a frozen discriminated intent: `{id, kind: 'press'}`,
`{id, kind: 'select', selected}` or `{id, kind: 'remove'}`. It bubbles, is composed
and cancelable. Selection never mutates accepted state and removal never deletes
the host. The application owns the next state, collection changes and resulting
focus between chips. Logical horizontal arrows move between the native primary
and remove buttons; Tab exits that pair. Both buttons have `type="button"`.
If the accepted state removes the trailing action from a mounted chip, its
primary command becomes available again in the tab order.

`badgeState` contains literal `id`, `value`, optional `label`, `kind: 'status'`
or `'action'`, `disabled`, `iconOnly`, `accessibleLabel` and `iconPath`.
The app supplies the formatted text. The value follows the badge's inherited
text direction, as in Home Assistant. Status is inert. Action uses a native
button. Icon-only presentation requires both a decorative path and an
explicit accessible name. A text badge derives its name from visible content.
`ha-badge-request` carries frozen `{id}` with the same cancelable event boundary.
Malformed records produce `invalid_badge` without replacing the accepted state.

The measured original chips have 32px paint, and badges have 36px paint. The
original chip's label computes to 12.25px/17.5px with HA's 14px document root.
The candidate preserves that default independently of an unrelated app's root.
HA's chip labels keep their root-relative size when `--ha-font-size-scale`
changes the surrounding font tokens; the candidate must not multiply that
scale a second time. Assist-specific label, container, opacity, outline, spacing and shape aliases
resolve on the host as in the pinned originals. Explicit generic host chip and
button tokens override those aliases, including custom height and icon size.
Filter and Input selected aliases follow the same host precedence. The source
exploration covers those combinations without modifying the original styles.
Chip commands preserve the original 150ms ease-out transition. Explicit
zero motion and system reduction remain separately checked. Badge text keeps
visible overflow so the renderer preserves actual glyph ink at fractional
inline edges. The recorded installed matrix contains 156 Chip and 60 Badge
comparisons, each matching a whole original frame exactly. The Chromium/Linux
first Tab can vary by one or two pixels with default rasterization. The original
also changes those pixels after the pointer passes over the focused Chip and
leaves. The default matrix retains these native frames. The supplemental Linux
check requires an exact match to the original first Tab with partial
rasterization disabled in both pages. A separate exact check uses default
rasterization and returns to the focused chip with Shift+Tab followed by Tab.
That keyboard sequence compares one original frame against one installed frame,
with the pointer kept outside both chips. [Captured evidence](evidence/native-ui-kit.json)

An independent Chromium/Linux run compared the first focus and keyboard-only
reentry over six viewport and device-pixel-ratio profiles. Initial focus matched
at DPR 1.25 and 2 in every tested case. At DPR 1 the initial one- or two-pixel
variation remained with both viewport and root-element capture. Reentry matched
every case in both capture modes.

The qualification also compares the computed focus ring's color, style, width
and offset, and the focused button's bounds. In Chromium 156.0.8078.80 on Linux
ARM64, a plain HTML button reproduced the same one-pixel change at (28, 53).
Use the fixture at 960 × 400 CSS pixels and DPR 1 with `data-simple` on its HTML
root. Focus the previous button and send Tab, then move the pointer over the
focused button and back to (0, 0). The ring keeps its geometry while the pixel
changes from RGB (156, 156, 156) to (153, 153, 153). With full rasterization it
keeps the same value through both captures. [HTML and CSS reproduction](../tests/consumers/fixtures/chip/chromium-focus-repro.html)

The focused outline can also change when Chromium paints a nearby rectangle
outside it. The standalone probe sends one trusted Tab and keeps focus and the
pointer stationary across both captures. In the tested software-rendered Linux
and macOS Chromium builds, three of four light runs per platform changed the
same pixel. The light and dark outlines stayed exact with full rasterization.
Run the probe with `node tests/consumers/reproduce-chromium-focus.mjs`. Add
`--windowed` under Xvfb to use the Linux windowed configuration. Pass
`--executable /path/to/chrome` to test a specific build and record its revision.
Use `--device-scale-factor` with `1`, `1.25`, `1.5` or `2` to set the
browser raster scale and verify the resulting physical screenshot dimensions.
The probe keeps the CSS viewport at 960 × 400.
[Adjacent repaint evidence](evidence/native-ui-kit.json)

Add `--compare-document-extent` to compare two fresh first-Tab captures with
document heights of 400 and 480 CSS pixels, hidden scrollbars and the same
960 × 400 viewport. Each capture receives one trusted Tab. The same light
HTML button changed a single pixel at (28, 53) in all four Linux SwiftShader
runs with default rasterization. All eight captures matched their counterpart
with full rasterization. The original Home Assistant Chip also varied with
document height while its viewport, bounds and focus style stayed equal.
[First-Tab document extent evidence](evidence/native-ui-kit.json)

The windowed Linux ARM64 comparison repeated the first Tab with the pinned
Chromium and the tested Chrome for Testing Stable and Beta builds. The first
frame matched in 1, 2 and 4 of 16 comparisons respectively. Every original
matched its repeat. After pointer exit, all 48 original and installed pairs
matched. The full-raster diagnostic also matched every pair on the first Tab.
The default first-Tab variation remains open. [Browser version evidence](evidence/native-ui-kit.json)

A later installed-package run compared the whole viewport after the first Tab
on Linux in windowed and headless Chromium. With default rasterization, each
launch matched 8 of 8 original frames in a scrollable document, 8 of 8 inside
a container whose content fit and 8 of 8 inside a container with vertical
overflow. A fitted root document still differed by one or two pixels in all
eight variants per launch. Extending the document beneath the viewport made
the original Chip itself change those pixels while preserving its measured
outline and position. The full-raster diagnostic matched all 64 pairs. Physical
Linux GPU testing remains open. [Scroll container evidence](evidence/native-ui-kit.json)

A repeat with the current packed core used Chromium's raster scale at 100%,
125%, 150% and 200%. The CSS viewport stayed fixed for each case. Each scale
included 16 comparisons across both themes, a long narrow label and RTL.

| Raster scale | Exact on the first Tab | Exact after pointer exit | Most changed physical pixels on the first Tab |
| --- | ---: | ---: | ---: |
| 100% | 2 of 16 | 16 of 16 | 2 |
| 125% | 7 of 16 | 16 of 16 | 51 |
| 150% | 4 of 16 | 16 of 16 | 2 |
| 200% | 4 of 16 | 16 of 16 | 2 |

In all 47 unequal first-Tab pairs, the installed frame exactly matched the
original's own frame after pointer exit. The focus bounds and computed outline
matched throughout. In the 125% HTML-only control, painting a nearby rectangle
changed up to 48 pixels of the focused outline while focus and the pointer
stayed in place. All 48 scaled first-Tab pairs matched with full rasterization
enabled for diagnosis. The default first-Tab difference and physical Linux
GPU behavior remain open. [Raster scale evidence](evidence/native-ui-kit.json)

The first-Tab difference also appears in windowed Chromium. On Linux ARM64
with software rasterization, Headless Shell matched 2 of 32 first frames,
full headless Chromium matched 12 of 32, and windowed Chromium under Xvfb
matched 13 of 32. The original matched a fresh repeat of itself in every case.
Unequal frames differed by at most two pixels and three levels per color
channel. The same plain HTML control reproduced the one-pixel change after
pointer exit in all three modes. [Launch-mode evidence](evidence/native-ui-kit.json)

A separate first-Tab comparison covered the root document and same-origin and
cross-origin iframes. Headless Chromium matched all 24 first frames. Windowed
Chromium matched 17 of 24, with at most one changed pixel per frame. The two
iframe differences matched the original chip's own change after hover exit.
All 24 windowed frames matched after pointer exit. [Frame evidence](evidence/native-ui-kit.json)

A windowed replay at 125% used Chromium 156 on Linux ARM64 with SwiftShader.
It compared full viewport pixels in light and dark after the first trusted
Tab, after pointer exit and after returning with Shift+Tab followed by Tab.

| Window system | Exact first Tab | Exact after pointer exit | Exact after keyboard reentry |
|---|---:|---:|---:|
| X11 | 12 of 16 | 16 of 16 | 16 of 16 |
| Wayland with headless Weston | 13 of 16 | 13 of 16 | 16 of 16 |
| Wayland with Weston on Xvfb | 13 of 16 | 16 of 16 | 16 of 16 |

Headless Weston reported no hover capability, so pointer movement there
left the Chip background unchanged. With default rasterization, each
unequal pair differed by one physical pixel in RTL. The 24 first frames
at 150% and the 24 first frames at 125% with full rasterization matched.
The minimal HTML button also changed outline pixels on keyboard reentry
with default rasterization. To run that control, pass `--compare-keyboard-reentry`
and `--ozone-platform x11` or `--ozone-platform wayland` with `--windowed`
on Linux. Physical GPU qualification remains open.
[Window system evidence](evidence/ha-chip-linux-windowing.json) · [CSS hover capability](https://www.w3.org/TR/mediaqueries-4/#hover)

The current installed archive reproduced the difference after two trusted Tabs
in a fresh window, including with three animation frames between presses.
Chromium used ZeroCopy when the compositor ran in software. With the same
Mesa llvmpipe driver and CPU rasterization, the installed Chip matched the
original with OneCopy in all 12 comparisons. With composition disabled,
Chromium used ZeroCopy and all six comparisons differed by one pixel on first
focus. Every pair matched after pointer exit. The recorded Blink paint clips
and computed focus rings agreed for the measured Assist control.
[Raster provider evidence](evidence/native-ui-kit.json)

At DPR 1, the document height affects the first-Tab result. In a 400 px
viewport, paired 480 px documents matched on the first Tab across all the
tested positions. Both the viewport and root captures matched. When the
document fit the viewport, some pairs still differed by one or two pixels
with the same computed focus style and bounds. [Document-height evidence](evidence/native-ui-kit.json)

An earlier replay compared the first Tab across all four
Assist variations in both themes and four surrounding repaint sequences.
Chromium/Linux matched 2 of 32 original frames with default rasterization and
32 of 32 with full rasterization. The default differences affected at most two
pixels and three levels per color channel. A one-pixel marker shown and removed
after focus left each captured frame identical to its own first frame in this
run. Two prototype focus rings built with a rounded border differed from the
original in every comparison, reaching 240 changed pixels with ordinary paint
and 743 with a separate compositing layer. The native outline remains in use.
[Current focus ring evidence](evidence/native-ui-kit.json)

The installed correction matches Home Assistant on the first Tab in all eight
windowed Chromium/Linux comparisons at DPR 1 and all eight at DPR 2. At DPR 1.25,
seven of eight first frames matched. The remaining dark RTL frame differs by
one pixel, with a peak of two RGB levels per channel. All 24 pairs matched after
pointer exit. The correction seeds a paint item below ordinary color-channel
precision before the first focus and uses the existing native outline. The
keyboard reentry check still compares the whole frame with the original.
[First-Tab correction evidence](evidence/native-ui-kit.json)

Two DPR 1.25 retests found the same one-pixel difference in both RTL themes.
The LTR icons matched throughout. Seven alternative paint positions and sizes
kept the dark RTL difference, including a centered item that matched light RTL.
[Fractional-scale retest](evidence/native-ui-kit.json#L14662)

The installed outline also matched the original's post-hover frame on the
first Tab in all eight cases in Chromium 156 and Chrome Canary 161 on Linux.
With default rasterization, the original's first frame differed from that
repaint by up to two pixels and three levels per color channel. Both browsers
matched on the first frame with full rasterization. CSS paint-isolation and
compositing experiments produced no reliable improvement.
[Windowed comparison and replay results](evidence/native-ui-kit.json)

At DPR 1.25 in windowed Chromium on Linux ARM64, Assist Chip matched all 28
first-Tab frames with the 10 px radius measured in the Home Assistant Entities
toolbar. Set `--ha-assist-chip-container-shape: 10px` on the toolbar to use
that shape. The comparison covered both themes, equal physical positions in
LTR and RTL, and a long label at a 320 px viewport.

The 16 px pill with default rasterization matched 8 of 24 first-Tab frames.
Moving the RTL Chip to the left margin produced up to 54 changed pixels with
a three-level maximum RGB difference, while focus geometry stayed equal.
All 24 pairs matched after pointer exit and keyboard reentry. All 12 controls
using full rasterization matched on the first Tab. The default 16 px first
frame and physical GPU qualification remain open.
[Fractional-scale measurements](evidence/ha-chip-fractional-first-tab.json)

The December replay used Chromium's Page zoom setting in a fresh desktop
profile. The 16px Assist Chip matched all 16 first-Tab comparisons at each of
100%, 150% and 200%, and 12 of 16 at 125%. All four differences were the same
RTL pixel in light and dark, with a peak of two RGB levels per channel. The
same pixel changed when only the display scale was set to 1.25. In each
unequal pair the installed first frame was identical to Home Assistant's frame
after pointer exit. Both full-raster diagnostics and every keyboard reentry
matched exactly. The 10px radius used in Entities matched all 16 first-Tab
frames at 125% with default rasterization. The replay used SwiftShader and
leaves physical Linux GPU behavior open.
[Page zoom evidence](evidence/ha-chip-native-page-zoom.json)

The same physical pixel also varies in the standalone HTML button at 125%
Chrome Page zoom. Its RTL bounds match the original Assist Chip in a
960 × 400 CSS-pixel viewport. The probe opens a fresh Chrome profile, uses
native Page zoom and compares 1200 × 500 RGBA pixels before and after
Shift+Tab and Tab. The pointer stays outside the button throughout.

```sh
xvfb-run -a -s '-screen 0 2200x1300x24' node tests/consumers/reproduce-chromium-focus.mjs \
  --windowed --ozone-platform x11 --page-zoom 1.25 --rtl --compare-keyboard-reentry
```

With Chromium 156.0.8078.80 on Linux ARM64 and software rasterization, all
eight native button comparisons changed exactly pixel (1014, 67). Light
changed from RGB (154, 154, 154) to (156, 156, 156) and dark from
(149, 149, 149) to (147, 147, 147). The computed outline and geometry
stayed equal. All eight comparisons matched exactly with full rasterization.
In a separate replay of the packed SDK and pinned Home Assistant 20261028.8,
three of 16 default first-Tab pairs differed at that same pixel by the same
two RGB levels. All 16 pairs matched after pointer exit and after keyboard
reentry. The exact first-frame discrepancy remains tracked in
[#87](https://github.com/vypdev/ha-ui/issues/87).

The pinned [original chips](https://github.com/home-assistant/frontend/tree/20261028.8/src/components/chips)
mutate filter selection before dispatch and remove their own host after an
accepted removal. The SDK keeps those operations application-owned. The original
[badge](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-badge.ts)
uses a DIV with button semantics: native Enter/Space did not activate it in the
three-engine research. The SDK uses a real button. The installed behavior
receipts record these differences.

All four adapter packages expose `Chip` and `Badge` using these same core
renderers. Explicit registration belongs at the client boundary. Chip uses
`onRequest`/`onIntent` in React and Svelte, and `request`/`intent` outputs in Vue
and Angular. Badge follows the shared command convention:
`onPressRequest`/`onPress`, or `pressRequest`/`press`. The request observer runs
before the accepted callback and may cancel it. Each binding snapshots the
validated detail before observation, rejects descendant intents and releases
its own subscriptions on unmount. The compiled adapters exercise these journeys
from the packed packages.

Dashboard headings use `appearance: 'heading'` for inline status and
`appearance: 'heading-button'` for a 26 px command. Both use a 16 px icon.
The command appearance requires `kind: 'action'`. Set `--badge-color` to
color the icon or the command. The default `appearance: 'pill'` supplies
the 36 px dashboard badge.

## Chip toolbar

Call `registerChipSet()` from `@vypdev/ha-ui/chip-set` at the client boundary.
It also registers the individual Chip. Place the chips directly inside
`<vyp-ha-chip-set aria-label="Area filters">` or use `ChipSet` in React, Vue,
Angular or Svelte. The group exposes a named toolbar and wraps its children at
the available width with the Home Assistant spacing token.

Tab enters at one enabled chip and leaves for the next control. Left and Right
follow the reading direction and wrap around the group. Home and End reach the
ends. An input chip keeps its separate remove command. Hidden, disabled and
inert status chips are skipped. The group manages chip `tabindex` while mounted
and restores the original attributes when the chips leave the toolbar. Selection
and removal still use the existing application-owned `ha-chip-request` intent.

Soft-disabled/elevated/filled chips, arbitrary nested content, picture badges
and HA entity presentation are outside this baseline.
The installed controls passed 32 desktop keyboard journeys with native 200%
tab zoom in Chromium and Firefox, including a 320 px viewport and RTL.
Desktop Safari passed 24 additional trusted keyboard journeys at native 200%
Page Zoom with app widths of 320, 360 and 400 px. The matrix covered English,
Spanish, LTR, RTL and both themes. Every journey preserved the draft and the
vetoed removal, and the focus outline had at least 12 px of horizontal
clearance. [Safari zoom evidence](evidence/native-ui-kit.json)
The official Android and iOS Companion apps passed the protected Chip and
Badge Ingress journey in an emulator and simulator, respectively. In both
apps, tapping a visible software key entered the draft text. The application
retained the draft and the selected Filter Chip when the parent switched from
English light LTR to Spanish dark RTL. Input Chip removal was vetoed and the
status Badge remained inert.
Physical Companion testing remains open. Human VoiceOver is deferred.
[Companion evidence](evidence/native-ui-kit.json)
