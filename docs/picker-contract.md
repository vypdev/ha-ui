# Generic, entity, area, icon and color pickers

Import the theme and call `registerPicker()` from `@vypdev/ha-ui/picker` in the
browser. React, Vue, Angular and Svelte expose `Picker` around
`<vyp-ha-picker>`. Use the pure package root or `@vypdev/ha-ui/picker-contracts`
to prepare this state on the server.

```ts
const state = entityPickerState({
  label: 'Entity',
  value: 'sensor.energy',
  options: [{
    id: 'sensor.energy',
    label: 'Energy meter',
    description: 'Utility room',
    domainLabel: 'Sensor',
    keywords: ['consumption'],
  }],
});
```

Use `areaPickerState` for area IDs such as `utility_room` and `iconPickerState`
for prefixed names such as `mdi:lightbulb`. `pickerState` accepts a `kind`
discriminant and the same fields. Entity IDs use the `domain.object_id` form.
Each entry must have a unique ID. Supply translated labels and descriptions
with the current `locale`. Stock interface messages are provided in English
and Spanish and can be overridden with `labels`. Use `labels.clearSearch`
for the accessible name of the search reset button.

The empty entity field uses Home Assistant's entity prompt in English,
Spanish, and Arabic. Area and icon fields display the supplied field label.
Set `labels.placeholder` to supply a different prompt. In standalone apps,
these three pickers use Roboto with the browser's script fallback, matching
Home Assistant's field metrics. Set `--ha-picker-font-family` or
`--vyp-ha-font-family` to use an integration's own font family.
For native Arabic raster comparisons, import `fonts-roboto.css`: it lets the
browser choose the same script fallback as Home Assistant. The optional
`fonts.css` registers a bundled Noto Sans Arabic face and can deliberately
render a wider placeholder. The [controlled font comparison](evidence/ha-picker-desktop-icon-fade-202612.json)
measures the difference with the same packed Core archive.

An entity option can carry its translated domain name as `domainLabel`.
It appears at the trailing edge of the result row and participates in search,
matching Home Assistant's entity list. Supply it from your entity metadata;
the picker does not infer a localized name from the ID. The accepted entity
keeps its selected fill and `aria-selected="true"` without a trailing check
mark. Entity rows with supporting text have a 65.6 px first row and a
66.6 px row after a divider, as recorded in the
[live Chrome entity comparison](evidence/ha-picker-entity-domain-202612.json).
An entity row with only a trailing domain label is 56 px high. In entity
and area pickers, a selected row reached through filtered keyboard navigation
uses the neutral active
fill and rounded corners in both light and dark themes; otherwise it keeps
the selected fill. The [current Entity and Area comparison](evidence/ha-picker-entity-area-current-202612.json)
records 120 synthetic browser profiles and 24 installed Chrome mobile profiles
against Core 2026.12.2. It establishes exact mobile search and row crops in
the bundled browsers, with small Chrome border and desktop popup raster differences
still open.
The [matched-catalog full-frame comparison](evidence/ha-picker-full-catalog-202612.json)
passes the native Entity and Area catalogs to the same packed Core archive.
All 72 bundled mobile viewport frames are exact and 96 of 120 bundled frames
are exact across three engines, two languages and two themes. The apparent
large desktop Entity popup gap in the previous one-option fixture was caused
by unequal opening catalogs, not a component change. Installed Google Chrome
retains small corner and shadow differences; Icon and authenticated Ingress
acceptance remain separate.
The domain label inherits `--secondary-text-color` from HA; a standalone
preview can set `--vyp-ha-picker-domain-color` without changing field text.
For a selected entity whose icon follows its live state, set
`--vyp-ha-picker-selected-icon-color` on the picker or an ancestor. The field
icon uses that color while the result list keeps its normal icon color. Update
the variable when the entity state changes; the picker does not infer a color
from an entity ID. Forced-colors mode uses the system text color.

An area option can carry its translated floor name as `floor`. The picker
shows it under the area name in the list and in the selected field, and
includes it in search. The field keeps its accessible name when the area
and floor occupy the two visible lines. Supply the floor from your area's
metadata and continue to use the area ID as the accepted value.
The Area Storybook example supplies `floor` for each option and sorts the
localized labels. A selected area uses the host's
`--ha-color-fill-primary-quiet-resting` and has no trailing check mark,
matching the [live Chrome area comparison](evidence/ha-picker-area-floor-202612.json).

Set `allowAddArea: true` to show the Home Assistant action for adding an
area. A new search term supplies a suggested name to the application's
form. The unfiltered action and a search for an existing area open the
form with an empty name. English, Spanish and Arabic use the Home Assistant
action texts. Use `labels.addArea` and `labels.addAreaSuggestion` to provide
your own labels. In a suggestion label, `{name}` is replaced by the literal
search text.

The cancelable `ha-area-picker-add-request` event carries `suggestedName`
as text or `null`. A veto keeps the picker open with its search intact.
React and Svelte expose `onAddAreaRequest`, Vue exposes `@add-area-request`,
and Angular exposes `(addAreaRequest)`. Handle the event to open the form.
After the user saves, add the returned area to `options` and set `value`
to its ID. Until then the picker keeps the accepted selection.

The value is an ID or `null`. If an accepted ID is missing from the current
data, the field shows a warning and keeps the accepted value. Entity and
area pickers use the Home Assistant message in English, Spanish and Arabic.
The missing entity ID stays visible. When an entity is present, a description
equal to its ID appears in the results. The selected field shows the name
and any contextual description. For a missing area, the field keeps the ID
in its accessible description and displays it on hover.
Unavailable options show their status and can still be selected. To prevent
selection, set the option's `disabled` flag. Set `required` to hide the clear
control. An empty field marks its prompt as required. A selected area or icon
marks its inline label when shown. Set `clearable: false` to hide clear for
an optional field, and `disabled` to disable the picker. Disabled entity and
area fields keep their warning when the accepted item is missing. Application
forms can use the accepted state to decide whether to save.

The UI emits a cancelable `ha-picker-request` with `kind`, `value` and
`reason` (`select` or `clear`). React and Svelte call `onRequest` followed
by `onIntent` if the event was accepted. Vue and Angular expose `request`
and `intent`. A canceled selection keeps the picker open. Update state
after accepting a request.

The search compares identifiers, labels, descriptions, groups and keywords.
Entity search also compares translated domain labels.
It ignores case and diacritics. Entity, area, generic and color pickers allow
near matches, rank results by relevance and require every search term to
match. An exact entity identifier appears first. Icon results use Home
Assistant's ordering by name segment, name, identifier and alias, with
natural identifier order for ties. Application labels and supporting text
remain searchable. Supply a local 24-unit `iconPath`
if you want a preview. This accepts the kit's bounded SVG path grammar.
The renderer places that string in the `d` attribute of a decorative path.
All labels are literal text.

Pass `suggestedIcons: ['mdi:lightbulb', 'mdi:door']` to an icon picker to
show suggestions in that order. The remaining catalog appears underneath
in natural identifier order (for example, `mdi:battery-2` before
`mdi:battery-10`), regardless of the supplied array order. An unfiltered icon
catalog without suggestions uses the same order. Searching shows one list from
the full supplied catalog. The [full-MDI Chrome scroll comparison](evidence/ha-picker-full-mdi-scroll-202612.json)
matches all 7,447 ordered IDs against HA and has pixel-exact visible list crops
at the start and three aligned scroll positions in the tested mobile viewports.
An identifier supplied only as a suggestion remains selectable while the
search is empty. Set `labels.suggestedIcons` and `labels.allIcons` to
translate the section headings.
The accepted icon option keeps `aria-selected="true"` without a trailing
check mark, matching the native icon list.

For editors that accept typed icon values, use
`iconPickerState({label: 'Icon', allowCustomValue: true, options})`.
The last search result offers the entered text, such as `local:porch`
or `Back arrow`. A disabled catalog identifier stays disabled.
The usual cancelable request carries the accepted value. A literal without
the `namespace:name` format also carries `custom: true`. Keep
`allowCustomValue` enabled when reflecting a literal in the controlled state.
The result and the selected field display the value as text. Supply a local
`iconPath` in the option catalog to show a preview.

When an exact identifier is both a catalog match and the typed-value action,
the two rows share that identifier. If it is the accepted value, both expose
`aria-selected="true"`, as in Home Assistant's icon picker; they remain separate
actions so an application can accept either row. The [live exact-identifier
observation](evidence/ha-picker-icon-exact-selection-202612.json) records the
native and Storybook states at the three requested Chrome mobile viewports.

The Icon Storybook example enables `allowCustomValue`, including the native
search hint for a typed identifier. The search placeholder consumes
`--ha-color-neutral-60` from the host theme. Standalone previews can supply
that token to reproduce HA's placeholder color; the [live Chrome comparison](evidence/ha-picker-search-palette-202612.json)
records the remaining corner raster differences separately.

In its compact layout the picker uses the Home Assistant bottom sheet backdrop.
Theme it with `--ha-bottom-sheet-scrim-color` and
`--ha-bottom-sheet-scrim-backdrop-filter`.

The picker accepts up to 15,000 supplied entries, renders a scroll window,
and connects the active option to the search input. Entity, area and icon
pickers center the accepted option when opened if the list can scroll that far.
A suggested icon aligns with the bottom of the list as the section headings
settle after a font change. Scrolling or moving to another option releases that
alignment. The first Down Arrow starts at the accepted option when enabled,
or at the first available option. Up Arrow waits until an option is active.
Home and End reach the first and last available options. Page Up and Page Down skip disabled entries and leave
keyboard focus in the search field. Enter selects the active or sole enabled
option. In entity, area and icon pickers with several options, it also confirms
the accepted option if it follows the first row and no option is active.
Escape closes. Clicking the search-clear control or activating it with Space
preserves the accepted selection, clears the query and returns focus to the
search input while the surface stays open. In entity, area and icon pickers,
activating that control with Enter closes the surface and restores focus to
the field, matching the native keyboard behavior. Long entity, area and icon
lists scroll back to the accepted option.
An empty catalog and a query with zero matches show distinct status messages.
Entity and area pickers use the Home Assistant messages in English, Spanish
and Arabic. In an entity or area `labels.noMatches` message, `{term}` shows
the trimmed search text in bold and quotation marks. Long terms are truncated
visually while the full text remains available to assistive technology. Text
entered by the user stays literal.
The 40 px search control uses the same text inset and clear target in both
reading directions as the Home Assistant picker. Its default search text and
action labels are available in English, Spanish and Arabic. The icon search
also localizes the hint for entering a custom value. In forced colors, the
compact sheet uses a system border and the clear button uses the system
button border. The browser resolves the resting search outline and the
active option outline for entity, area and icon pickers. These options
use the system text color for their icons.
The list shows a short fade at an edge when more options are available in
that direction. The fades update when the list scrolls, filters or resizes.

The field uses a 56 px minimum height. Entity fields show the label above
the field. Area, icon and color fields show the label inside the field.
Single-line options are 48 px high before an entity divider, except entity
rows with a trailing domain label, which are 56 px high. Supporting text
gives entity rows about 66 px, area and icon rows 64 px, and color rows
approximately 66 px.
Wide viewports use an anchored surface that keeps its opening height
when the list is filtered. Near the viewport edge, the scrollable list
fits within the visible part of that surface so every option can be reached.
At 870 CSS px or less, or below 501 CSS px of
height, the picker uses a bottom-sheet dialog with a 600 px width cap and
at least 48 px above the sheet. The search and scrollable options respect
physical left, right and bottom safe-area insets in both reading directions.
The picker chooses its surface when it opens and keeps that surface until it
closes, matching the native Home Assistant picker when the viewport crosses
the breakpoint during a search. Resizing cancels an in-progress sheet drag
without discarding the query.
The unfiltered list also includes a scrollable spacer after its final option.
The shadow spans the viewport, including when the sheet is narrower than the viewport. The sheet handle, Escape and backdrop
dismiss the dialog. A downward swipe from the handle or from the list at
its top also closes the sheet. Short or canceled drags return the sheet
to its resting position. While the sheet is open, scrolling stays inside
the sheet and the page behind it keeps its position. A touch that starts
in a scrolled list scrolls the list, and dismissing the sheet preserves
the accepted selection.
The application supplies the registry data and owns any Home Assistant
operations.

The latest [visual comparison](evidence/ha-picker-current-202612.json)
uses Home Assistant Core 2026.12.2 and Frontend 20261125.5. It records field,
search and result measurements in Chrome, Firefox and WebKit, including
forced colors, keyboard focus and the remaining Chrome border differences.
The [focused search-input comparison](evidence/ha-picker-input-baseline-202612.json)
records an exact desktop Chrome raster after aligning the input baseline with
the live picker. Its three mobile viewport checks still show a small,
variable search-corner difference; the full picker raster matrix remains open.
The [current icon-sheet comparison](evidence/ha-picker-icon-fade-202612.json)
records 36 synthetic mobile profiles against Core 2026.12.2. Retaining the
native lower fade while filtering reduces changed whole-frame pixels from
100,506 to 698; 30 frames are exact. Chrome's search-corner and the desktop
popup-shadow differences remain outside this compact-sheet correction.
The desktop popup prefers HA's quiet border, then an application border
override, Web Awesome's surface border and the legacy divider, before using
the light or dark HA fallback. Its medium shadow uses the HA token or a
matching color-scheme fallback. A live
Chrome comparison of the light icon picker in the Labels dialog confirmed the
resolved border and shadow. A [dark desktop comparison](evidence/ha-picker-desktop-popup-202612.json)
of the live area editor and current source-built Storybook confirmed the same
popup background, border and shadow, plus the same focused-search palette,
height and corner radius. Their host field widths and catalog lengths differ,
so this does not establish a whole-frame raster match.
This aligns the standalone Storybook surface without declaring the full popup
frame pixel-exact. The three compact Chrome viewports keep a full-width sheet
without horizontal overflow in both schemes.
The [live icon comparison](evidence/ha-picker-custom-icon-202612.json) matches
the dark Spanish desktop popup and unfiltered Chrome mobile sheets when their
public icon paths, labels, fonts and theme are identical. In a filtered icon
search for a bare name such as `abacus`, the native custom-value row reserves
a 24 px icon slot. The kit uses the same slot, placing its text 56 px from the
row edge; this row has an exact raster match at all three compact Chrome
viewports. A later [current Core comparison](evidence/ha-picker-custom-icon-slot-202612.json)
also covers identifiers with an unknown namespace. HA gives those values no
icon box, so their row text begins 32 px from the edge and their accepted
field text begins 24 px from the field edge. The native MDI and HA icon
prefixes retain the slot, and a matching supplied catalog path can paint its
icon. The full-catalog sweep and authenticated Ingress evidence are recorded
below.
The [current desktop icon comparison](evidence/ha-picker-desktop-icon-fade-202612.json)
keeps the filtered popup list at its original height and retains the native
8 px lower fade. In 24 desktop browser profiles, the unmasked whole-frame
difference fell from 53,292 to 3,908 pixels; all Firefox and WebKit frames
in the 60-profile matrix are exact. The three compact Chrome viewports keep
their existing row, field, focus and selection geometry. Strict desktop
Chromium raster and installed Chrome corner paint remain nonexact in the
later current-candidate comparison.
The [packed known-icon panel comparison](evidence/ha-picker-known-icon-full-panel-202612.json)
aligns the two visible `mdi:abacus` rows after an exact search against Core
2026.12.2/frontend 20261125.5. All 60 bundled-browser and 20 installed
Google Chrome profiles accept the same ID, return focus and match field,
search-input and custom-row bounds. Forty-six bundled whole frames are exact;
all 36 bundled mobile custom rows are exact. In installed Chrome the 12
custom rows at 390 × 723, 412 × 828 and 412 × 514 are exact, while no complete
Chrome frame is. Repeated desktop Chrome reference captures changed by two
or three pixels; the remaining focused-search border pixel can differ by up
to 36 RGB levels. The dark desktop custom-row text differs only by one RGB
level. This is a filtered known-ID journey, so the complete native MDI
catalog, suggestions, unfiltered scrolling and authenticated Supervisor
Ingress still require acceptance.
The [live full-MDI Chrome comparison](evidence/ha-picker-full-mdi-live-chrome-202612.json)
fed the packed Core picker the 7,447 names, SVG paths, tag keywords and aliases
from HA's pinned MDI 7.4.47 package. The live HA picker exposed the same 7,447
IDs. For `user`, all 191 icon IDs and their order matched; both pickers added a
separate custom command. A multiword search for `home automation` returned the
same single catalog icon, and `End` plus selection accepted `mdi:zodiac-virgo`
in both. In installed Chrome the compact panel and first-row bounds matched
at 390 × 723, 412 × 828 and 412 × 514. This live comparison did not record
the remote frontend version, compare every unfiltered row's raster, or run the
kit inside Supervisor Ingress. A subsequent read of the remote About page
confirmed Core 2026.12.2/frontend 20261125.5. The native unfiltered virtual
scroll extent was one CSS pixel taller; the catalog and raster limits remain
in #95.
The [paired full-MDI PNG matrix](evidence/ha-picker-full-mdi-raster-202612.json)
used the same complete catalog in isolated HA 2026.12.2 and a packed consumer
in installed Chrome. After allowing the native opening feedback to settle,
all visible unfiltered icon rows rendered identically in 16 Spanish/Arabic,
light/dark and mobile/desktop profiles. The search prompt, field, input and
first filtered row bounds matched, and all 16 selections accepted
`mdi:abacus` and returned focus. All 12 filtered mobile first rows were pixel
exact. The unfiltered full frames still differed by 2–315 mobile pixels or
6–10 desktop pixels, concentrated outside the icon rows; no complete Chrome
frame was exact. An earlier one-pixel desktop popup edge claim compared HA's
inner combo box with the kit's outer panel. The actual outer border boxes match
in all 32 archived desktop profiles for the known-icon matrix and all four
desktop profiles for the full-MDI matrix. Search border/text differences remain
visible in Chrome. The later [exhaustive full-MDI sweep](evidence/ha-picker-full-mdi-exhaustive-202612.json)
compares every unfiltered catalog row at one installed Chrome mobile viewport.
The [authenticated Supervisor Ingress comparison](evidence/ha-picker-ingress-chrome-202612.json)
used the same packed Core archive in a disposable Home Assistant OS 18.4 VM
with Core and Supervisor 2026.12.2. The stock app panel served the reference
app inside its protected iframe. Installed Chrome passed the Area and Icon
journeys at 390 × 723, 412 × 828, 412 × 514 and 1280 × 840; a synthetic
Entity picker from the same package passed inside that frame too. All four
profiles selected Patio and preserved it through a live light/en/LTR to
dark/es/RTL change, then selected known and custom icon IDs and an entity ID.
The eight addon assets matched
their hashes, the uncredentialed Ingress URL returned 401, and there were no
page errors or horizontal overflows. This confirms representative picker
behavior and mobile-sheet geometry in authenticated Ingress; it does not
establish whole-frame raster parity with native HA there.
The [current packed-candidate qualification](evidence/ha-picker-final-candidate-202612.json)
replays Entity, Area and Icon against Core 2026.12.2/frontend 20261125.5 in
180 bundled-browser profiles and 60 installed-Chrome profiles, covering five
viewport sizes, Spanish LTR and Arabic RTL, and both themes. Closed-field,
search and first-result geometry match throughout; selection, active state and
focus return pass the respective journeys. The installed Chrome mobile
Entity/Area and Icon first-result crops are exact in all 36 cases. Complete
Chrome frames retain small border, text, fade and host-background raster
differences, recorded without masks. An [exhaustive Chrome mobile sweep](evidence/ha-picker-full-mdi-exhaustive-202612.json)
compares 745 aligned list PNG pairs and covers every one of the 7,447 MDI IDs
with zero changed pixels. Home Assistant renders `mdi:home-assistant` with a
branded SVG rather than the standard MDI path: applications that need the
native icon should supply that path in the option's `iconPath`. With the MDI
path supplied instead, that icon alone changed 208 pixels; with the native
path supplied, its row is exact. The kit preserves the supplied path.

The [exact-archive Supervisor Ingress replay](evidence/ha-picker-ingress-final-core-202612.json)
installed the current Core archive (SHA-256 `23c0372d20e878af43dc3fc3ddd8fd5f604434be30c6d7e83286c641a060afd2`)
in a fresh HA OS 18.4 VM with Core 2026.12.2 and Supervisor 2026.12.4.
Installed Chrome passed the Area, known and custom Icon, and synthetic Entity
journeys at 390 × 723, 412 × 828, 412 × 514 and 1280 × 840. All 32 served
asset hashes matched, the anonymous Ingress URL returned 401, and each live
light/en-GB/LTR to dark/es/RTL transition preserved selection without page
errors or horizontal overflow. This qualifies the packed archive inside the
protected iframe; native whole-frame raster parity inside Ingress remains a
separate visual acceptance check.

An earlier live comparison also isolated a forced-colors difference: HA outlines
every interactive icon row with a 2 px system-text border and 4 px radius.
Applying that style to every entity, area and icon row made the two filtered
icon rows [pixel-exact at 390 × 723 DPR 1](evidence/ha-picker-custom-icon-202612.json)
and left 5 and 13 changed pixels at the two 412 px Chrome viewports at DPR 2.
The full forced-colors matrix remains part of #95.

## Generic

`genericPickerState` supports application-defined values such as IANA time
zones, ISO country and currency codes, and language tags. Supply unique text
IDs of up to 255 UTF-16 code units along with each localized option label.

```ts
const timeZone = genericPickerState({
  label: 'Time zone',
  value: 'Europe/Madrid',
  clearable: false,
  options: [
    {id: 'Europe/Madrid', label: 'Madrid', description: 'Europe/Madrid', keywords: ['CET']},
    {id: 'UTC', label: 'UTC'},
  ],
});
```

The empty field shows its label unless a placeholder is supplied. The closed
field shows the accepted option's primary label. Supporting text remains in the
search results. An option with `iconPath` shows its supplied icon. An unavailable
selection still shows its status. The application supplies the lists and keeps
the accepted value in its form model.

## Color

`colorPickerState({label: 'Color', value: 'primary'})` supplies the named Home
Assistant palette in English or Spanish. Preset IDs remain stable as theme
variables change. A color option can provide a palette alias or a six-digit
hexadecimal `color` and an optional icon. Pass `options` to supply a separate
palette.

Enter an opaque browser-supported CSS color in the search to preview and
select it. The picker sends a canonical six-digit sRGB identifier in the
existing request. The accepted custom color remains available when the
picker is reopened. The result uses literal supporting text and a
decorative circular swatch. A valid custom color stays selectable below the
status message when no preset matches.

The interaction and layout reference is Home Assistant frontend 20261028.8.
[Shared picker](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-generic-picker.ts),
[entity picker](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/entity/ha-entity-picker.ts),
[area picker](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-area-picker.ts),
[icon picker](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-icon-picker.ts) and
[color picker](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-color-picker.ts).
