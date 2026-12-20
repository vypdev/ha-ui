# Tile content form comparison, December 2026

Compared the current Home Assistant Tile card editor with the Sections card editor story in installed Chrome. Both were dark, Spanish, left-to-right, at device pixel ratio 1. The Home Assistant reference was a light Tile; the story uses a synthetic light. No dashboard changes were saved. The original issue is #229.

The paired measurements in `geometry.json` cover 390×723, 412×828 and 412×514. At all three sizes, Color, its helper, the two switch rows and the State content action have matching x/y and heights. The State content action width differs by less than 0.4 CSS px. The illustrated Vertical option differs by less than 0.1 CSS px vertically. The two switch controls are aligned on the right, with a 24 px visual row inside a 56 px host.

At 1280×840, HA uses two equal columns for Icon/Color and for the switches. Both columns and the spacing from Color through the illustrated option match. The full dialogs are centered differently, so desktop y values are compared relative to Color; `geometry.json` retains the absolute observations as well. The Name mode and name composition toolbar still differ in structure and appearance, and full-frame parity is not claimed.

The new select `actionLabel` is optional: the visible chip can say “Añadir” while the field and dialog retain the accessible name “Contenido del estado”. The Color helper exposes a styling part. The Storybook example has the HA helper text and responsive form layout. No private instance URL, entity ID or screenshot is retained.
