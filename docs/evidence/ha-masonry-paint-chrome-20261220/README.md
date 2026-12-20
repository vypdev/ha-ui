# Paired Masonry Tile paint in installed Chrome

This continues [#229](https://github.com/vypdev/ha-ui/issues/229). The native side is a disposable synthetic Home Assistant Core **2026.12.2/frontend 20261125.5** Masonry dashboard, pinned by the image digest in [receipt.json](receipt.json). The kit side is the five-Tile [Masonry Storybook fixture](../../../stories/masonry.example.ts) from this change. Its `light.reading` state is on at brightness 140/255, and `sensor.power` reads 21.5 W. The five cards have matching labels, displayed values, MDI paths and active colors. No household data or account secrets are retained.

Installed **Google Chrome 159.0.8154.108** captured **40 unmasked Tile pairs**: five cards at **390×723, 412×828, 412×514 and 1280×840** CSS pixels (DPR 1), in light and dark themes. The [native](native-paint.ndjson) and [kit](kit-paint.ndjson) records and all [80 PNGs](samples/) are retained with SHA-256 hashes. The per-pixel comparison takes the largest RGBA channel difference; `>6` denotes pixels above that difference. Run [verify.mjs](verify.mjs) to check retained hashes, profile coverage and card geometry.

| Profile | Native and kit card rectangles | `>6` pixels across five cards |
| --- | --- | ---: |
| 390×723, light/dark | 5/5 exact per theme | 992 per theme |
| 412×828, light/dark | 5/5 exact per theme | 1,068 per theme |
| 412×514, light/dark | 5/5 exact per theme | 1,068 per theme |
| 1280×840, light/dark | 5/5 exact per theme | 1,068 per theme |

The Tile with a brightness feature now has a **56px top row** and a **350×42px slider** at the same coordinates as native HA at 390×723. The prior fixture enlarged the slider to 44px to compensate for a 54px top row. The [Core correction](../../../packages/core/src/components/dashboard.ts) fixes the row itself; the fixture now uses the native 42px feature height and visible handle. Light and dark card background, border color, radius and shadow also have matching computed values. Representative [native](samples/native-light-390x723-2.png) and [kit](samples/kit-light-390x723-2.png) brightness cards can be inspected directly.

The paint is **not pixel-exact**. Four plain cards have 136 pixels above 6 each, along rounded borders. The brightness card has 448 such pixels at 390px width or 524 at the wider viewports; 136 are the same border residual and most of the rest sit on slider corners and its handle. The brightness value maps to a slightly different fill endpoint in the kit. This evidence qualifies static card geometry and near-matched paint only. Gestures, live entity updates, focus, RTL, other Tile feature variants, whole-page paint, physical mobile and Companion remain in #229 or the broader acceptance plan. The one Chip focus pixel remains deferred in [#87](https://github.com/vypdev/ha-ui/issues/87).

## Replay

Use the [synthetic HA lab setup](../ha-sections-packed-chrome-20261220/README.md#replay) and its pinned image. Copy [masonry-paint.mjs](replay/masonry-paint.mjs) beside that lab's `lab.mjs` and `native-fixture.mjs` in a temporary `replay` directory with `playwright` installed. It writes PNGs into `../paint` and restores the original Sections board in `finally`. Run it from that directory and retain stdout as `native-paint.ndjson`. The lab account and `session.json` stay outside the repository.

Build Core and Storybook from this revision with `pnpm --filter @vypdev/ha-ui build` and `CI=true pnpm exec storybook build --output-dir build/storybook`, then serve the static Storybook on loopback port 6006 with `pnpm storybook:preview --host 127.0.0.1`. Copy [masonry-kit-paint.mjs](replay/masonry-kit-paint.mjs) beside `node_modules` in the same temporary replay directory, with the native PNGs in `../paint`. It writes kit PNGs there and prints `kit-paint.ndjson`. Both scripts use installed Chrome and the four viewports above. `pnpm exec vitest run --project browser tests/browser/masonry.test.ts` checks the same five-Tile rectangles in the source browser suite.
