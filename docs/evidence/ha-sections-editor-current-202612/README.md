# Sections tile editor: current geometry and feature gap

This receipt describes its pinned earlier archive. Later merged feature-menu and illustrated-choice work removed the control gap recorded below. The [live brightness follow-up](../ha-tile-feature-footer-202612/README.md) measures the newer editor at the agreed mobile sizes and desktop; full #229 acceptance remains open.

This is the ongoing comparison for [issue #229](https://github.com/vypdev/ha-ui/issues/229).
The original is an authenticated Home Assistant Sections dashboard in installed
Chrome; entity IDs, names, URL and full screenshots are deliberately excluded
from this record. The original's version was not independently rechecked in
this session. Earlier pinned editor evidence used Core 2026.12.1/frontend
20261125.5. No dashboard change was saved: each native draft was canceled.

The package side imports the exact Core `0.1.0` baseline archive SHA-256
`8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268`
and the locally packed corrected archive SHA-256
`ce023c9af72dd2b8d90f8d9ca2e11746575cc3ebb1331a39b4b7c4f9fd7f6af4`.
The archive marker was checked in the installed Chrome fixture. A synthetic
light tile with an explicit 6-column size was used on the package side. The
native light tile also had an explicit 6-column size. Their visible labels and
readings differ, so this is a **geometry comparison**, not a pixel match.

After #228 merged, the Action synchronized this branch with `develop` at
`85c642a570598c56b187c1909bc21ab041c8c937`. The combined Core archive
has SHA-256 `ae4ed0f7a7b91d8212094a9d45d9a5431d640ab58f222d0b2b940ddf0ed9d729`.
An extracted file comparison against the Chrome-measured corrected archive
finds only eight changed files: `src/cohort.ts`, its three compiled files,
`src/components/date-field.ts`, and its three compiled files. The compiled
Sections editor and theme stylesheet are byte-identical across those archives;
their hashes and the exact changed-path list are in the
[combined archive receipt](combined-archive.json). This supports carrying the
Sections geometry result to the synchronized source, without implying a new
Chrome raster capture of that combined archive.

The [native](native-light-geometry.json) and
[corrected packed](candidate-geometry-after.json) records cover Configuration,
Visibility and Layout at 390×723, 412×828, 412×514 and 1280×840 CSS pixels,
Spanish/dark/LTR, DPR 1. In all twelve pairs, the dialog, content, editor and
preview boxes differ by **at most 0.5 CSS px per coordinate**. Native and packed
mobile dialogs fill the viewport. The 0.5 px residual is the same panel-height
rounding seen in the prior 390×844 comparison; this run does not attribute it
to a component CSS rule.

The [nine baseline packed measurements](candidate-geometry-before.json) show a
stable desktop difference: the form and preview each occupied 498 px with a
12 px gap, while HA's form occupies 510 px and touches its 498 px preview.
The scoped desktop grid correction preserves the 12 px vertical gap in mobile
and gives the desktop form/preview the native 510/498 px widths. The component
browser test checks both arrangements. The prior [unmasked 390×844 raster
pair](../section-card-editor-193/comparison.json) remains an earlier state,
not evidence of current full-frame pixel equality.

The [brightness draft](feature-gaps.json) exposes a larger, **unresolved**
control gap. HA uses an Add feature menu and illustrated Below/Inline radio
options; the kit's reference editor uses a switch and combo box. The native
form is 683.49 px high, the kit's is 504.5 px, a 178.99 px difference.
Both previews nevertheless use 136 px for Below and 72 px for Inline at
412×828. The library needs a reusable HA-style feature editor composition
before this state can convey native parity; resizing the generic dialog would
hide the real difference.

Run `node docs/evidence/ha-sections-editor-current-202612/replay.mjs` to verify
the retained measurements and evidence hashes against the [receipt](receipt.json). The
fixture entry point is retained in [fixture](fixture/). Copy this revision's
`stories/` directory beside it, extract the named Core archive into
`node_modules/@vypdev/ha-ui`, and serve the fixture with Vite. Existing
Sections browser suites cover reorder, masonry and draft behavior, but this
receipt does not pair those states with current native paint. Light/RTL,
additional features, full unmasked screenshots and a synthetic original
fixture remain work for #229. Physical mobile and Companion remain outside
this Chrome result; the separate Chip focus pixel [#87](https://github.com/vypdev/ha-ui/issues/87)
stays deferred.
