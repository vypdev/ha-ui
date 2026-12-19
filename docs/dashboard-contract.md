# Dashboard presentation

Import the shared theme. Call `registerTile()`, `registerTileFeatures()`, `registerHeading()` and
`registerStateDisplay()` from `@vypdev/ha-ui/dashboard` in the browser as
needed. React, Vue, Angular and Svelte expose `Tile`, `TileFeatures`, `Heading` and
`StateDisplay`. Prepare state on the server with the package root or
`@vypdev/ha-ui/dashboard-contracts`.

```ts
const display = stateDisplayState({
  locale: 'es-ES',
  state: {kind: 'number', value: 21.5, unit: '°C', precision: 1},
});
const temperature = tileState({
  id: 'sensor.study_temperature',
  label: 'Temperatura del despacho',
  display,
  iconPath: 'M6 4H18V20H6Z',
  iconLabel: 'Ajustar temperatura',
  actionable: true,
});
```

## Tiles and actions

Set `layout` to `horizontal` or `vertical`. In Sections, the tile fills
the space reserved by its row span. Vertical tiles in grid rows with a
specified span reserve the same space for their text whether or not a
secondary state is shown.

`active` applies `--tile-color` or the theme's `--state-icon-color`.
An inactive or unavailable state uses its corresponding icon token. When
a tile has an icon, an unavailable state also draws the orange 16 px status
indicator. The accompanying state text supplies the accessible status. An
icon command requires a bounded `iconPath` and an `iconLabel`. That
independent action draws a circular background under the icon. Set
`selected` to a boolean for a controlled toggle or omit it for an ordinary
command. To disable the commands, set `disabled`.

Project an app-owned image as `<img slot="icon" alt="" src="…">` to show an
entity picture inside the existing icon surface. Keep `iconPath` as the
fallback. The tile crops the picture to the icon size and retains the icon
action and availability badge. The tile name and icon action label provide
the accessible names when the picture is present.

The main and icon buttons emit cancelable `ha-tile-request` events with
`{kind: 'tile', id}` or `{kind: 'tile-icon', id}`. Set `gestures` for the
main button and `iconGestures` for the icon. Each accepts `hold` and
`doubleTap` flags. A configured gesture adds `gesture: 'hold'` or
`gesture: 'double-tap'` to the intent. The app maps each intent to its action.
A press held for at least 500 ms fires on release. When double tap is enabled,
the first pointer tap waits up to 250 ms for the second tap. Enter and Space
activate the ordinary command immediately. Provide a separate keyboard action
when a gesture exposes a command that the ordinary buttons cannot reach.

Set `iconTap: false` to route ordinary activation on the icon to the main
command while keeping its configured gestures independent. With no icon
gestures, the icon becomes decorative. With no main command (`actionable: false`),
only the enabled gestures can emit commands. The four framework adapters forward
the same intent. The [Home Assistant action handler](https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/lovelace/common/directives/action-handler-directive.ts)
defines the reference timings.

Put features below the Tile in `<vyp-ha-tile-features position="bottom">`.
For HA's inline arrangement, project the first feature into the Tile's
`inline-features` slot and put the rest in
`<vyp-ha-tile-features position="inline">`. The wrapper lays out one remaining
feature at full width or two per row; the last feature spans both columns
when its row has no partner. It follows the inherited `--column-gap` and
works in RTL. React and Svelte call the named input `inlineFeatures`;
Vue uses the `inlineFeatures` slot; Angular uses the native slot attribute.
Each adapter also exports `TileFeatures` with `position` and projected
children. Projected controls keep their own actions and focus targets.
The [HA feature layout](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/common/feature-layout.ts)
and [feature grid](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/hui-card-features.ts)
define the reference arrangement.

### Cover controls

Register `vyp-ha-cover-controls` with `registerCoverControls()` from
`@vypdev/ha-ui/cover-controls`. Use the same element in any Tile slot,
including the slots exposed by all four framework adapters.

Assign `coverControlsState({id, phase, position, actions, assumed, deviceClass, labels})`
to its `state` property. Map `phase` from the cover state and `position` from
`current_position`. Use `null` when the integration omits the percentage.
Set unsupported actions to `false`. Each action defaults to supported.
Set `assumed` from `assumed_state` and provide translated labels for
`group`, `open`, `stop` and `close` as needed. Use `other` for standard
up/down icons. Awnings, curtains, doors and gates have their own icons.

Listen for the bubbling, composed, cancelable `ha-cover-request` event.
Its detail contains the entity `id` and the requested `action`.
The app decides whether to execute the command and supplies the next state.
The [Home Assistant cover feature](https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/lovelace/card-features/hui-cover-open-close-card-feature.ts)
defines which actions appear and when they are enabled.

### Cover position

Use the Control slider when a `cover` entity advertises
`SET_POSITION` in `supported_features` (bit 4). Pass the localized position
label and `sliderState({label, locale, appearance: 'control', inverted: true,
showHandle: true, unit: '%'})`. Supply an integer opening percentage as the
accepted `value`. Round `current_position` and clamp it to 0–100. Closed,
unknown and unavailable covers use 0, as does a missing reading. Set
`disabled` when the cover is unavailable.

Listen for `ha-slider-commit` to request `cover.set_cover_position` with
`{entity_id, position: event.detail.value}` through your application's Home
Assistant connection. Supply the updated value when the application accepts
it. The app can show progress while Home Assistant confirms the reading.

Position and Open/Stop/Close may appear independently or together. With
inline placement, put the first feature in `inline-features` and the remainder
in a `TileFeatures` wrapper with `position="inline"`. Place both in order in
the wrapper with `position="bottom"` for bottom
placement and for vertical Tiles. Match the color to the Tile by setting
`--control-slider-color` and `--control-slider-background`. The original
position feature uses the open-state tint for a closed cover.
[Slider contract](./slider-contract.md) · [Home Assistant position feature](https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/lovelace/card-features/hui-cover-position-card-feature.ts)

### Light color temperature

Use the Cursor slider for a light's Kelvin feature. Import
`colorTemperatureGradient`, `DEFAULT_MIN_KELVIN` and `DEFAULT_MAX_KELVIN`
from `@vypdev/ha-ui/light-color`. Supply the entity's
`min_color_temp_kelvin` and `max_color_temp_kelvin`, falling back to those
defaults, then set `--control-slider-background` to the generated gradient.
Pass the same bounds to `sliderState({label, min, max, unit: 'K',
appearance: 'cursor'})`. Set `valueKnown: false` when the light has no
`color_temp_kelvin` reading; the rail remains visible without a cursor.
Set `disabled` for an unavailable light. The application handles the
`ha-slider-request` intent and supplies the next accepted value.

The helper reproduces Home Assistant's eleven color stops for the supplied
range. The [Tile comparison receipt](evidence/ha-tile-temperature-gradient-202612/README.md)
records an exact 2000–6535 K gradient observed in installed Chrome. The
shared Slider and Tile slots work through all four framework adapters.

### Light favorite colors

Register `vyp-ha-favorite-colors` with `registerFavoriteColors()` from
`@vypdev/ha-ui/favorite-colors`, then place it in a Tile feature slot.
React, Vue, Angular and Svelte expose `FavoriteColors` with a controlled
`state`, `request` and accepted `intent` callbacks or outputs. Prepare its
state with `favoriteColorsState({colors, label, actionLabel, disabled})` from
`@vypdev/ha-ui/favorite-colors-contracts`. Pass resolved `#RRGGBB` colors in
the light's favorite order and translated labels. The adapter does not read
the entity registry or operate the light.

The component observes its available width and renders only the leading
colors that fit with a 32 px minimum button and 8 px gap, matching Home
Assistant's Tile feature. Each button remains 42 px high by default and
emits a bubbling, cancelable `ha-favorite-color-request` containing
`{index, color}`. The application maps that request to the corresponding
favorite color and supplies any accepted light state. A disabled feature
emits no request. The [Chrome comparison](evidence/ha-tile-favorite-colors-202612/README.md)
records the tested 6- and 12-column cases. [Official HA feature](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/hui-light-color-favorites-card-feature.ts)
defines the visible-count rule.

## Headings and badges

`headingState({id, label})` creates an `h2` title. A subtitle defaults
to `h3`. Set `level` to 2 through 6 to fit the surrounding hierarchy.
Project a kit `Badge` or an app-owned badge in the default slot. Use
`appearance: 'heading'` for inline status or `'heading-button'` for the
26 px action badge. Badges stay in one row and scroll horizontally when
space runs out. The fade shows which end has more badges. The row supports
touch scrolling and mouse dragging, including when all badges are passive.
With a mouse or trackpad, the resting heading uses the Home Assistant title
basis, `150px` by default. In a narrow row, focusing the rail or one of its
badges gives the rail more room until focus leaves. With a coarse primary
pointer, the extra room is present from the start for touch interaction.
The heading title stays within the row when the container is narrower than
its configured title basis.
Focus the row and use Left or Right to scroll in that physical direction in
LTR or RTL. A mouse drag continues when its first movement crosses
the edge of the badge row. An actionable heading contains a native button and
emits a cancelable `ha-heading-request` with `{kind: 'heading', id}`. Projected
badges remain outside that button. React and Svelte call `onRequest` and then `onIntent`
when the request is accepted. Vue and Angular expose `request` and
`intent` in the same order. The app supplies accepted selection and
availability and owns routing and device operations.

## States and units

`StateDisplay` and the tile use the same formatter, which is also exported
as `formatStateDisplay`. Supply a finite number, literal text, a boolean,
a timestamp, or an unknown or unavailable state. Without an explicit precision, the
formatter preserves the numeric reading, including small nonzero values.
Supply `precision` to round to a fixed number of decimal places or retain
trailing zeros. The formatter uses the locale for digits, decimal separators
and the space before a percent sign. Degrees join
directly and other units use a nonbreaking space. Tiles display the value
and unit in the tile's reading direction. The secondary text occupies a single
line and shows an ellipsis when its width is constrained. The full string
remains in the accessible tile action. The application supplies the value and
its unit. English and Spanish availability and binary labels can be overridden
so the application can show domain-specific wording.

Use `content` to display an ordered list of up to 16 values joined by ` · `.
Keep `state` as the accepted entity reading so the tile can show its availability.
Each timestamp uses epoch milliseconds. The format can be `relative`, `total`,
`date`, `time`, or `datetime`. A `{type, style}` format accepts `short` and `long`.
`total` shows the elapsed or remaining quantity without tense. Relative and
total values update once a second in a connected tile or standalone display.
Pass `now` to use an explicit clock reading for server rendering or replay.

Absolute formats use `locale` and the optional `timeZone` and `clock` settings.
The clock accepts `12` or `24` and defaults to the language preference. Relative
calendar boundaries use the browser's local day and the locale's start of week.
Set `firstWeekday` from 0 for Sunday through 6 for Saturday to match a host override.
[Home Assistant tile time formats](https://www.home-assistant.io/dashboards/tile/)

```js
const display = stateDisplayState({
  locale: 'es', timeZone: 'Europe/Madrid', clock: '24',
  state: {kind: 'binary', value: true},
  content: [
    {kind: 'binary', value: true},
    {kind: 'timestamp', value: Date.UTC(2026, 11, 7, 9, 15, 24), format: {type: 'time', style: 'long'}},
  ],
});
```

In an RTL tile, an English temperature with the logical text `21.5 °C` can
appear as `C° 21.5` when read from the left edge. Home Assistant Frontend
`20261125.4` and the kit produced the same order in Chromium, Firefox and WebKit.
[Native tile info](https://github.com/home-assistant/frontend/blob/20261125.4/src/components/tile/ha-tile-info.ts)

The live HA Overview in Spanish dark mode measured a 56 px horizontal tile,
a 36 px icon surface and a 16 px section heading. The shared renderer uses
those dimensions. An actionable icon has an independent 44 px hit target.
Tile glyphs use inline vertical alignment within the icon surface, matching
the placement of Home Assistant's SVG icon.
Tile name and state use Home Assistant's primary and secondary tile typography
variables, including 0.1 px and 0.4 px letter spacing respectively. The
reference sources are the [tile container](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/tile/ha-tile-container.ts),
[tile icon](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/tile/ha-tile-icon.ts),
[tile info](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/tile/ha-tile-info.ts),
[heading card](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/cards/hui-heading-card.ts)
and [number and unit formatter](https://github.com/home-assistant/frontend/blob/20261028.8/src/common/number/format_number.ts).
