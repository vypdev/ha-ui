# Tile temperature gradient and entity bounds

This incremental comparison for [#229](https://github.com/vypdev/ha-ui/issues/229) used an unsaved light Tile in installed Google Chrome against Home Assistant Core 2026.12.2/frontend 20261125.5. The native card draft was canceled and dashboard edit mode was exited. No private entity identifier, full screenshot, or remote URL is retained.

The observed native `hui-light-color-temp-card-feature` exposed a 2000–6535 K range. Its 42 px cursor slider had an unknown current value (`aria-valuetext="Desconocido"`) and therefore no visible cursor. The native gradient custom property was:

```css
#ff890e 0%, #ff9d42 10%, #ffae67 20%, #ffbc85 30.000000000000004%, #ffc99d 40%, #ffd4b2 50%, #ffdec4 60.00000000000001%, #ffe7d4 70%, #fff0e2 80%, #fff7ef 90%, #fffffb 100%
```

The official [temperature feature](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/hui-light-color-temp-card-feature.ts) reads the entity's Kelvin bounds, falling back to 2700–6500 K. Its [color conversion](https://github.com/home-assistant/frontend/blob/20261125.5/src/common/color/convert-light-color.ts) and [11-stop gradient](https://github.com/home-assistant/frontend/blob/20261125.5/src/dialogs/more-info/components/lights/light-color-temp-picker.ts) determine the rail colors. Core now exports `colorTemperatureGradient` and the Kelvin defaults from `@vypdev/ha-ui/light-color` so integrations can build the rail from entity data. The Tile example accepts `temperatureMinKelvin` and `temperatureMaxKelvin`, uses those defaults, and handles `temperature: null` as an unknown value without a cursor or a fabricated Kelvin reading. A measured 2000–6535 K case generates exactly the native property above. Invalid bounds fall back to the official defaults, and an out-of-range value is clamped for display and slider input.

The browser test checks custom bounds, unknown cursor, fallback and clamping; the gradient test checks the observed native stops and a wider warm-to-cool range. Installed Chrome checked the example at 390×723, 412×828 and 412×514: the control measured 151/162/162×42 px, its cursor 10.5×42 px, and none of the frames had horizontal document overflow. The local example draft was canceled and the temporary viewport overrides were cleared.

The installed Chrome example uses its separate sample light and default range. The exact color/property match is for the observed 2000–6535 K entity range; this receipt does not claim a whole-frame raster match or physical mobile/Companion acceptance. The Chip focus pixel [#87](https://github.com/vypdev/ha-ui/issues/87) remains deferred.
