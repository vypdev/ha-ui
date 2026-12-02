# Chip and Badge design under qualification

This additive `HAUI-NativeKit-I46-C028` implementation is in progress. Original
research and the initial pure contracts do not establish installed SDK parity.
Four bindings, independent comparisons, SSR, catalog and retained acceptance
gates remain required. The published Menu/Expansion evidence remains separate.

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

`badgeState` contains literal `id`, `value`, optional `label`, `kind: 'status'`
or `'action'`, `disabled`, `iconOnly`, `accessibleLabel` and `iconPath`. It does
not interpret entities, units or localization. Status is inert; action uses a
native button. Icon-only presentation requires both a decorative path and an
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
Chip commands preserve the original150ms/ease-out normal transition; explicit
zero motion and system reduction remain separately checked. Badge text keeps
visible overflow so the renderer preserves actual glyph ink at fractional
inline edges; literal data bounds do not clip that ink. Complete installed and
all-engine visual qualification is still pending.

The pinned [original chips](https://github.com/home-assistant/frontend/tree/20261028.8/src/components/chips)
mutate filter selection before dispatch and remove their own host after an
accepted removal. The SDK keeps those operations application-owned. The original
[badge](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-badge.ts)
uses a DIV with button semantics: native Enter/Space did not activate it in the
three-engine research. The SDK uses a real button. Both differences must remain
explicit in the future parity receipt.

All four adapter packages expose `Chip` and `Badge` using these same core
renderers. Explicit registration belongs at the client boundary. Chip uses
`onRequest`/`onIntent` in React and Svelte, and `request`/`intent` outputs in Vue
and Angular. Badge follows the shared command convention:
`onPressRequest`/`onPress`, or `pressRequest`/`press`. The request observer runs
before the accepted callback and may cancel it. Each binding snapshots the
validated detail before observation, rejects descendant intents and releases
its own subscriptions on unmount. These source-level journeys remain distinct
from clean installed-package and production SSR qualification.

Dashboard headings use `appearance: 'heading'` for inline status and
`appearance: 'heading-button'` for a 26 px command. Both use a 16 px icon.
The command appearance requires `kind: 'action'`. Set `--badge-color` to
color the icon or the command. The default `appearance: 'pill'` supplies
the 36 px dashboard badge.

Soft-disabled/elevated/filled chips, arbitrary nested content, chip-set toolbar
coordination, picture badges and HA entity presentation are outside this baseline.
Native 200% zoom, human VoiceOver, hardware touch, virtual keyboard and Companion
remain unperformed for this new family. No AA, publication or adoption claim is
made by this design increment.
