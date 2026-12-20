# Tile brightness feature: packed Chrome comparison

This continues [#229](https://github.com/vypdev/ha-ui/issues/229). The reference is the disposable synthetic Home Assistant Core **2026.12.2** installation with frontend **20261125.5** from the [previous Sections comparison](../ha-sections-packed-chrome-20261220/README.md), pinned to its recorded image digest. It contains one `light.reading` tile (on, 55%). The reference has no personal dashboard or account data. The baseline is the exact Core archive from merged [PR #247](https://github.com/vypdev/ha-ui/pull/247), at `23f823e96cd4aca0b9b49473278f6592db81cd4e`; this comparison's candidate is the [packed Core archive](packages/candidate-vypdev-ha-ui-0.1.0.tgz). The paired example uses the exact HA presentation profile.

Installed **Google Chrome 159.0.8154.108** captured the full Tile editor after adding **Brillo de la luz**, in Spanish, light and dark themes, at **390×723, 412×828, 412×514 and 1280×840** CSS pixels (DPR 1). The replay registers the packaged Tile feature wrapper, which is needed for the real control width. Before each screenshot it resets the native and candidate scroll containers to the top, so [paint.json](paint.json) compares the same visible region; all 24 unmasked native, baseline and candidate screenshots are retained in [samples](samples/). The native screenshot is byte identical across the two runs for each viewport and theme. A pixel counts as `aboveSix` if its maximum RGBA channel difference exceeds 6.

| Theme | Baseline `aboveSix` | Candidate `aboveSix` | Reduction |
| --- | ---: | ---: | ---: |
| Light | 36,551 | 13,950 | 61.8% |
| Dark | 24,689 | 12,657 | 48.7% |

All eight pairs improve. The scoped changes use HA's loud primary fill/on-color for the Save button, the active tile color for the brightness slider, and HA's 16px normal-weight feature label with secondary grip/remove icons. The default Storybook light profile retains its accessible palette. Run `node docs/evidence/ha-tile-brightness-chrome-20261220/verify.mjs` to check the retained hashes and matrix totals.

## Remaining differences

An immediate post-click probe initially suggested a **412×514 scroll difference** while HA's expansion animation was still running. After allowing the animation to settle, the [paired scroll trace](scroll-stable.json) shows matching dialog body scroll offsets, scroll heights and viewport heights at all three stages: expanded, feature menu open and Brightness selected. The [replay script](replay/scroll-anatomy.mjs) records the hierarchy and waits 500 ms after each interaction. The paint screenshots still reset both scroll containers to the top to compare the same visible region.

Native HA leaves Save enabled after an orientation choice is reverted; the example disables it. The synthetic light supports only Brightness and Toggle, whereas the Storybook sample offers five light features. Future menu parity comparisons need matching light capabilities. These remain in #229 alongside RTL, masonry and broader acceptance. The [Chip focus pixel](https://github.com/vypdev/ha-ui/issues/87) stays deferred. Physical mobile and Companion were not tested.

## Replay

Use the [previous replay fixture](../ha-sections-packed-chrome-20261220/replay/) and its setup instructions, installed in a temporary directory. Copy this evidence's [feature-probe.mjs](replay/feature-probe.mjs) beside its `lab.mjs` and [package-page.ts](replay/package-page.ts) into `app/`. The page fixture registers `registerTileFeatures`, `registerRadioGroup` and `registerButtonToggleGroup`. Use its pinned Docker image and synthetic configuration; run `setup-lab.mjs` to create a disposable session. Keep `session.json` out of the repository.

Extract [the baseline archive](../ha-sections-packed-chrome-20261220/packages/candidate-vypdev-ha-ui-0.1.0.tgz) into `replay/node_modules/@vypdev/ha-ui` with `--strip-components=1`, and copy `stories/tile-configuration.ts` from commit `23f823e96cd4aca0b9b49473278f6592db81cd4e` into `replay/app/stories/`. For the candidate, extract this evidence's packed archive and copy this PR's `stories/tile-configuration.ts` there. Remove `replay/node_modules/.vite` after changing an archive because both packages have the same version. For each archive, run the following for `FEATURE_SIZE` set to each of `390x723`, `412x828`, `412x514`, `1280x840` and `FEATURE_THEME` set to `light`, `dark`:

```sh
FEATURE_SIZE=390x723 FEATURE_THEME=light node replay/feature-probe.mjs
```

The script writes native and packaged PNGs beside itself and prints the `PAINT` counts. Do not set the optional `FEATURE_*_COLOR` or `FEATURE_ROW_TEXT` exploratory flags when reproducing this matrix. The script resets the synthetic dashboard at the end and saves no native draft.

To reproduce the settled scroll trace, copy `replay/scroll-anatomy.mjs` into the same temporary replay directory and run `node replay/scroll-anatomy.mjs` with the candidate archive and story installed. It prints a JSON record for each native and candidate stage; the `body` values in `scroll-stable.json` are `[scrollTop, scrollHeight, clientHeight]`.
