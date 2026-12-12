# Settings composition

Import the theme once, and register `registerSettingsSection`, `registerFormRow`
and `registerPageActions` from `@vypdev/ha-ui/settings` at the browser boundary.
The root and `settings-contracts` exports remain DOM-free. React, Vue, Angular
and Svelte export `SettingsSection`, `FormRow` and `PageActions` and delegate
their paint to the same core.

`settingsSectionState({heading, description?, level?})` creates a named section
with a native heading (`h2` by default, configurable through `h6`). Content is
projected through its default slot. Heading and description are literal text.

`formRowState({heading, description?, error?, layout?, slim?, threeLine?, empty?})`
places text beside a projected field. `layout: 'auto'` stacks content when the
row's container is at most 500px wide. `'inline'` and `'stacked'` are explicit
alternatives. A `prefix` slot supports an app-owned icon. Supporting text follows
HA's 12px typography; two/three-line bodies occupy 72/104px including padding.
Descriptions and headings wrap. Error text is visible and announces as an alert.
Use `empty: true` for an informational row with no projected field. Its
heading and description span the row, and the optional prefix remains visible.

Each projected field must have its **own accessible label and error relation**.
The row's text does not label a control across a shadow root. The row does not
disable, validate, clone, relocate or intercept its fields. Native form ownership
and all accepted values remain with the fields and application.

`pageActionsState({label, sticky?})` names a wrapping action group. Ordinary Tab
navigation follows projected controls; there is no invented toolbar arrow-key
model. Sticky mode uses the containing scrollport and device safe-area inset.
Form actions must use the existing Button form contract, including an explicit
`form` owner when they are outside the form. There is no implicit save or routing.

For a bordered settings card like Home Assistant’s General settings, use
`cardState({title: 'Application name', actionsLayout: 'settings'})` on a
[Card](card-contract.md). Project the labeled field into the body and assign
`slot="actions"` to the submit Button. Put both inside the owning form, or
use the form’s ID on each detached control. The footer wraps multiple actions
at narrow widths. Use `PageActions` for a standalone action group or a sticky
footer outside the card.

### General settings page

Import the layout stylesheet alongside your theme.

```ts
import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/settings.css';
```

Place the name, location and region cards in `.ha-settings-page` inside the
application's content area. Use `.ha-settings-fields` in the region card body.
The layout reads `--ha-content-width-narrow` and `--ha-content-gutter` from the
surrounding application. Its standalone defaults are 720 px and 16 px.

Place the application's map in `.ha-settings-location-preview` to give the
location card a 200 px preview with clipped corners. The application supplies
the zone, map provider and Edit action. A native Home Assistant integration can
link to `/config/zone/edit/zone.home` when the host exposes that route. A separate
application can provide its own Zones view and save handler.

For a Zones view, put a map and a list inside `.ha-settings-zone-layout` under
`.ha-settings-zone-page`. The map takes the available space beside a 250 px list.
At a container width of 600 px or less the list takes the full width. In a
medium [Dialog](dialog-contract.md), `.ha-settings-zone-fields` contains the name
field, a 400 px map in `.ha-settings-zone-map`, a
`.ha-settings-zone-coordinates` group for the two coordinates, and the radius
field. The coordinates stack when the dialog content is 400 px wide or less.

The [General settings composition](../stories/settings-general.example.ts)
shows the Zones workflow with an offline Leaflet demo and application-owned
coordinates. The location editor looks up sample addresses, places the result
on the map, and keeps the radius field and map handle synchronized. The handle
accepts drag and arrow-key input. Home name belongs to its own settings card.
The recipe keeps the location draft on save errors and updates the general
settings preview after a successful save.
The example also shows independent name and region saves and the confirmation
for converting units of existing entities. The package stylesheet accepts an
application-provided map element without adding a mapping runtime or tile service.
[General settings measurements](evidence/native-ui-kit.json) · [Home Assistant zone editor](https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/config/zone/dialog-home-zone-detail.ts)

Use a [RadioGroup with option cards](radio-contract.md#option-cards) for choices
with supporting text, such as the regional unit system. The application supplies
the available choices, accepted value and save behavior.

Use the [generic Picker](picker-contract.md#generic) for searchable time zone,
country, currency and language fields. Use `clearable: false` for an optional
field that should keep its current selection until another option is chosen.
The selected name appears in the closed field. Codes and translated names can
appear as supporting text or search aliases in the picker.

All three state records are frozen, reject unknown keys and bound their text.
Section/row/action labels are limited to 256 code units; descriptions/errors to
1,024. Updating a state preserves projected controls, values and focus. Hiding or
unmounting the application remains app-owned. No global listeners, observer,
theme persistence, Home Assistant runtime or household API is introduced.

The [CI run at `1b19ba2`](https://github.com/vypdev/ha-ui/actions/runs/47194439832)
passed the 54 independent settings-row comparisons, four installed bindings,
three production SSR shells and full catalog. The informational row adds 18
exact comparisons with the original component across three engines and both
themes. The [General settings evidence](evidence/native-ui-kit.json) records
the measured layout of all three original cards. A replay against Frontend
20261125.4 compared the complete cards in three engines at 360 and 1728 CSS
pixels in English light and Spanish dark. All 36 card widths and heights
matched. The captured cards still differ in text and paint, with the largest
differences in the map preview. The installed workflow passed in Chromium,
Firefox and WebKit and in simulated iPhone WebKit.
[Settings workflow evidence](evidence/ha-settings-installed-workflow.json)

### Application cards

Use the existing settings stylesheet to arrange a catalog of linked Cards.
The grid fits its container, with 16 px gutters and gaps and a minimum column
width of 336 px where space permits. The native link provides one focus stop
and owns the destination. Supply the link name, description, icon, state and
tags in the application markup. Use `aria-labelledby` to link the accessible name to the visible summary and footer.

```html
<section class="ha-settings-app-grid" aria-label="Applications">
  <a class="ha-settings-app-card" href="/apps/backups" aria-labelledby="backups-summary backups-footer">
    <vyp-ha-card>
      <div class="ha-settings-app-card-summary" id="backups-summary">
        <span class="ha-settings-app-card-icon" aria-hidden="true">
          <img src="/icons/backups.png" alt="">
        </span>
        <div class="ha-settings-app-card-copy">
          <h2 class="ha-settings-app-card-title">Backups</h2>
          <p class="ha-settings-app-card-description">Restore saved settings.</p>
        </div>
      </div>
      <div class="ha-settings-app-card-footer" id="backups-footer">
        <span class="ha-settings-app-card-status" data-tone="running">Running</span>
        <div class="ha-settings-app-card-tags">
          <span class="ha-settings-app-card-tag">Experimental</span>
        </div>
      </div>
    </vyp-ha-card>
  </a>
</section>
```

Omit the footer when there is no state or tag. Use `data-tone="running"` or
`data-tone="pending"` for the indicator and provide the state in text. Keep other
interactive controls outside the link. Titles and descriptions stay available
to assistive technology when they are visually shortened. The same CSS works
with the Card bindings in all four adapters.

[Application cards in Storybook](https://vypdev.github.io/ha-ui/?path=/story/composition-application-cards--default) · [Home Assistant reference](https://github.com/home-assistant/frontend/blob/da96e343e71a4b6eebcff664a3e6b1eedcc91d48/src/panels/config/apps/components/supervisor-apps-card-content.ts)
