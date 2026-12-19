# Tile feature layout, frontend 20261125.5

## Reference and scope

On 2026-12-19, the installed Chrome browser displayed an unsaved Tile editor draft
in Home Assistant Core 2026.12.2/frontend 20261125.5. The card used four light
features in this order: brightness, hue, color temperature and favorite colors.
It was Spanish, light theme and LTR at 412 × 828 CSS px. The draft was canceled.
The original placed brightness beside the Tile name, hue and temperature on
the next row, and favorite colors across both columns. This agrees with the
[feature position algorithm](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/common/feature-layout.ts)
and [feature grid](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/hui-card-features.ts)
at that exact frontend revision.

| Feature | Original Chrome at 412 × 828 | Built kit at 412 × 828 |
| --- | --- | --- |
| Inline brightness | x 222, width 162, height 42 | x 222, width 162, height 42 |
| Hue | x 28, width 162, height 42 | x 28, width 162, height 42 |
| Temperature rail | x 223, width 161, height 42 | x 223, width 161, height 42 |
| Favorite colors host | x 28, width 356, height 42 | x 28, width 356, height 42 |

The compiled Storybook kit also rendered at 390 × 723 and 412 × 514 in the
installed Chrome profile. Both 412 px viewports kept the measured widths;
the 390 px viewport used 151 and 150 px columns with a 334 px final row.
No horizontal page overflow occurred. The automated browser test repeats
these three viewports, checks the single remaining feature and bottom
placement, and verifies the column order in RTL. The four framework fixture
tests project two features through their public `TileFeatures` bindings.

This receipt qualifies the feature layout only. It does not claim the entire
editor sheet, every Tile feature state, themes, or whole page pixels match.
The separate Chip focus pixel tracked by issue #87 remains deferred.
