# Dashboard presentation

Import the shared theme. Call `registerTile()`, `registerHeading()` and
`registerStateDisplay()` from `@vypdev/ha-ui/dashboard` in the browser as
needed. React, Vue, Angular and Svelte expose `Tile`, `Heading` and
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

Set `layout` to `horizontal` or `vertical`. `active` applies the active
icon paint. Set `selected` to a boolean for a controlled toggle or omit it
for an ordinary command. An unavailable state uses the unavailable icon
paint. To disable the commands, set `disabled`. A passive tile has no main
command. An icon command requires a bounded `iconPath` and an `iconLabel`.

The main and icon buttons emit cancelable `ha-tile-request` events with
`{kind: 'tile', id}` or `{kind: 'tile-icon', id}`. Project features under
the tile through the default slot. Use the `inline-features` slot beside
the main content. React and Svelte call the named input `inlineFeatures`.
Vue uses the `inlineFeatures` slot. Angular uses the native slot attribute.
Projected controls keep their own actions and are separate focus targets.

## Headings and badges

`headingState({id, label})` creates an `h2` title. A subtitle defaults
to `h3`. Set `level` to 2 through 6 to fit the surrounding hierarchy.
Project a kit `Badge` or an app-owned badge in the default slot. An
actionable heading contains a native button and emits a cancelable
`ha-heading-request` with `{kind: 'heading', id}`. Projected badges remain
outside that button. React and Svelte call `onRequest` and then `onIntent`
when the request is accepted. Vue and Angular expose `request` and
`intent` in the same order. The app supplies accepted selection and
availability and owns routing and device operations.

## States and units

`StateDisplay` and the tile use the same formatter, which is also exported
as `formatStateDisplay`. Supply a finite number, literal text, a boolean,
or an unknown or unavailable state. Precision is optional and affects
only the displayed number. The formatter uses the locale for digits,
decimal separators and the space before a percent sign. Degrees join
directly and other units use a nonbreaking space. The application supplies
the value and its unit. English and Spanish availability and binary labels
can be overridden so the application can show domain-specific wording.

The live HA Overview in Spanish dark mode measured a 56 px horizontal tile,
a 36 px icon surface and a 16 px title. The shared renderer uses those
dimensions. An actionable icon has an independent 44 px hit target. The
reference sources are the [tile container](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/tile/ha-tile-container.ts),
[heading card](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/cards/hui-heading-card.ts)
and [number and unit formatter](https://github.com/home-assistant/frontend/blob/20261028.8/src/common/number/format_number.ts).
