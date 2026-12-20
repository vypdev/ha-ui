# Sections Tile editor: packed Chrome comparison

This continues [#229](https://github.com/vypdev/ha-ui/issues/229). The reference is a disposable, synthetic Home Assistant Core **2026.12.2** installation with frontend **20261125.5**, pinned by digest in [receipt.json](receipt.json). It contains a single Sections tile for `light.reading` (on, 55%) and a `sensor.power` reading of 21.5 W. No private dashboard, token or account is in this evidence. The candidate is the packed Core archive built from this PR; the baseline is the exact Core archive from the green CI run at `abc07732114e6eab4f7fbb469f04d70a4d031aaa`. Both archives are retained in [packages](packages/).

Installed Google Chrome 159.0.8154.108 captured **48 full, unmasked dialog pairs**: Configuration, Visibility and Layout, in English and Spanish, light and dark themes, at 390×723, 412×828, 412×514 and 1280×840 CSS pixels (DPR 1). The [baseline](baseline-exact-matrix.json) uses the matching pre-change stories; the [candidate](final-matrix.json) uses this PR's stories. The dialog bounds match in every pair; the largest coordinate difference in the candidate is 0.015625 CSS px. Pixel comparisons use the largest RGBA channel difference per pixel. The `>6` count drops from **88,955 to 25,974** in light mode and **40,788 to 18,474** in dark mode. All 48 pairs improve or remain equal for `>6` pixels. One dark Configuration pair has three additional pixels with a channel difference of at most 6. The remaining paint differences are mainly tab text antialiasing and the Layout helper text.

The paired fixture opts into the exact HA presentation profile; Storybook's light default retains its accessible profile. The change matches the Spanish empty visibility copy, scopes the missing scroll cue to the Sections editor, and matches its Layout option padding, weight and helper size. The generic dialog retains its default scroll cue. Representative native and packed PNGs for three viewport/theme profiles are in [samples](samples/). `node docs/evidence/ha-sections-packed-chrome-20261220/verify.mjs` validates all 53 retained hashes and the matrix totals.

The [paired interaction trace](candidate5-journeys-matrix.json) confirms 6×1 → 6×2 → 6×1 recommended sizing after vertical and horizontal changes, and creates then cancels a numeric visibility condition on both sides. A difference remains: after returning to the original orientation, native HA leaves **Save** enabled while the example disables it. #229 remains open for that behavior, further feature states, RTL where directly comparable, masonry and the rest of the full acceptance. Physical mobile, Companion and the [Chip focus pixel](https://github.com/vypdev/ha-ui/issues/87) remain outside this Chrome result.

## Replay

The [replay](replay/) directory contains the synthetic HA configuration, onboarding code and Chrome capture script. Run it in a temporary directory, using Node 24, pnpm 10, Docker and installed Chrome. Start a fresh Core container from the receipt's digest with a loopback-only mapping of a chosen host port to container port 8123. Copy `replay/configuration.yaml` into its mounted `/config` directory. Put the host port in `replay/port` and run `node replay/setup-lab.mjs` after onboarding is available. That script creates only a disposable local account and writes `session.json` beside itself; neither file belongs in this repository.

Install the replay's locked dependencies, copy this revision's `stories/` tree into `replay/app/stories/`, and extract the candidate archive into `replay/node_modules/@vypdev/ha-ui` with `--strip-components=1`. Remove `replay/node_modules/.vite` after changing an archive because Vite caches its dependencies by package version. Then run:

```sh
EDITOR_ENGINES=chrome EDITOR_LANGUAGES=en,es EDITOR_THEMES=light,dark \
  EDITOR_SIZES=390x723,412x828,412x514,1280x840 EDITOR_SERIES=final \
  node replay/editor-matrix.mjs
```

For the baseline, replace the extracted archive with `packages/baseline-vypdev-ha-ui-0.1.0.tgz`, clear Vite's cache, and replace only `section-card-editor.example.ts` and `tile-visibility.ts` in the copied stories with their `git show abc07732114e6eab4f7fbb469f04d70a4d031aaa:stories/<file>` versions. Run the same command with `EDITOR_SERIES=baseline-exact`. All native drafts are canceled or discarded by resetting the synthetic dashboard; no reference change is saved.
