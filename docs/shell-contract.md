# Application shell

Register `registerAppShell()` from `@vypdev/ha-ui/shell` in the browser.
`shellState` is available as a pure factory from the package root or
`@vypdev/ha-ui/shell-contracts`. The four framework packages export
`AppShell`.

Provide a page title and a context. Use `standalone` for an independent app
with its own navigation. Use `embedded` for content inside a Home Assistant
page or Ingress frame. Embedded mode renders the title, toolbar and page
without an additional navigation column. Use only one main landmark at the
integration boundary.

The default slot holds the page. The `sidebar` slot holds destinations,
`leading` holds a page-specific leading action such as a back button, and
`actions` holds toolbar actions. Use the corresponding props in React or
snippets in Svelte, named slots in Vue, and native slot attributes in Angular.
Links and route selection belong to the application.
Project a `vyp-ha-list` of links for theme-aware navigation rows and current
page styling in the docked sidebar and drawer.

Use `::part(main)` to style the surface behind the header, content and section
navigation. `::part(content)` styles the content area itself. Each surface
can inherit the application's theme variables.

Use the `floating-actions` slot for page actions such as Add device. The
shell places them at the logical bottom end and accounts for the safe-area
insets and compact bottom navigation. Set `--ha-shell-min-block-size` to
anchor the actions at the bottom of shorter pages. A scrollable child such
as a data table can reserve space after its last row so the action does not
obscure it. The shell supplies the button shadow token. React uses the
`floatingActions` prop, Svelte the `floatingActions` snippet, Vue the
`floating-actions` slot and Angular the native slot attribute. The reference
registry opens a brand chooser built from `Dialog`, `SearchFilters` and
`List`. The app supplies `deviceBrands`, chooses how to match the names and
passes the selected integration into its existing save callback. The reference
catalog uses the standard `List` limit of 256 entries.

Set `compactToolbar: true` on a page that starts with a `DataTable` using
integrated search. At 870 px or less, the search field and the standalone
drawer toggle share the header row. The page title stays available to
assistive technology. Project the primary compact command through the table's
`search-action` slot and project the wide command through the shell's `actions`
slot. The shell selects the command location and table presentation using its
own breakpoint. The desktop controls stay on one horizontally scrollable row
when a docked sidebar leaves limited space. The wide toolbar uses the sidebar
palette, a normal-weight title and a 12 px inline inset. Ordinary pages use the
standard title and toolbar layout. [Data table contract](data-table-contract.md)

Set `headerLayout: 'detail'` for a device, service or settings detail page.
The heading keeps its full accessible name and displays up to two lines in a
header sized by `--header-height`. The title inset follows the shell's container
width. Project the back link or button through `leading` and page commands
through `actions`. At compact widths the app's leading action provides navigation.
At wide widths the standalone sidebar remains available. Use this layout with
`drawerOpen`, `compactToolbar`, `compactToolbarLeading` and `subpageNavigation`
unset or false. The same `state` property works in all four framework bindings.
[Home Assistant detail header](https://github.com/home-assistant/frontend/blob/20261028.8/src/layouts/hass-subpage.ts)

Set `compactToolbarLeading: true` with `compactToolbar` to keep the `leading`
slot visible at compact widths. The shell reserves 52 px at inline start
and gives the leading control the space normally used by the drawer trigger.
Project a named control with a 48 px target. The registry example projects an
ordinary link to the Integrations section and puts Reset view in the overflow.

Set `subpageNavigation: true` to project section links through
`slot="section-navigation"`. The same links appear in the wide header and
in a sticky bottom bar at 870 px or less. Set `appearance="settings"` on
`vyp-ha-tabs` and use navigation state with real link destinations and one
current page. The settings appearance puts labels beside their icons in the
header and below them in the bottom bar. The application supplies the links,
handles route changes, and may combine the slot with the compact table toolbar.
React uses the `sectionNavigation` prop, Vue the `section-navigation` slot,
Svelte the `sectionNavigation` snippet and Angular the native slot attribute.
Use `--ha-shell-min-block-size: 100dvh` to fill an Ingress frame while keeping
the embedded shell free of a second main landmark. The bottom bar respects the
host safe-area variables and browser safe-area insets.
[Home Assistant settings navigation](https://github.com/home-assistant/frontend/blob/20261028.8/src/layouts/hass-tabs-subpage.ts)

Standalone mode docks the sidebar above 870 px of available container width.
At 870 px or less, it moves the same navigation into a native modal dialog.
The shell remeasures the container when the viewport changes, including during
browser page zoom, so mounted pages transition at the same breakpoint.
The threshold matches Home Assistant's
[narrow viewport](https://github.com/home-assistant/frontend/blob/20261028.8/src/layouts/home-assistant-main.ts#L52-L54).
Changing the layout preserves the projected nodes. The application accepts
`ha-shell-request` by updating `drawerOpen`. The close button and a horizontal
swipe toward the dock edge request `dismiss`. The swipe respects the reading
direction and preserves vertical scrolling. Toggle, Escape, and backdrop taps
carry their own reason. A primary press must start and finish on the backdrop
to dismiss the drawer. The drawer stays modal through release so the same tap
cannot activate an underlying control. On dismissal the modal returns focus
from the drawer to the toggle, including when a projected navigation link has
focus. Hidden or detached shells release the modal.
The `drawer-trigger` part exposes the native toggle for page-level styling.
When an accepted navigation closes the drawer and changes the page, the
reference app awaits `shell.updateComplete` before focusing the destination.
This lets the native dialog release the page for keyboard interaction.

Supply `sidebarTitle` to give the standalone navigation a visible title and a
scrolling body. The optional `sidebar-footer` slot holds a fixed group of links
or commands. The app can place a toggle in `sidebar-control` and update
`sidebarCollapsed` to switch the docked navigation between 256 px and 56 px.
Both docked widths include the physical left safe-area inset, following Home
Assistant's layout in either reading direction. The dock uses
`--safe-area-inset-left` with the browser inset as a fallback. Set
`--ha-sidebar-expanded-width` and `--ha-sidebar-collapsed-width` for custom base
widths. An explicit `--ha-sidebar-width` gives the expanded dock its total
width, including any inset accounted for by the host.
The compact modal drawer displays the full labels, a title inset by 20 px, and
the close control by default. Set `drawerCloseButton: 'focus-visible'` to match
the Home Assistant drawer heading at rest. The title receives initial focus,
and pressing Tab reveals the close button. Escape, backdrop activation, and
swipe still dismiss the drawer through the controlled request.
Sidebar lists use 240 px rows at the full 256 px drawer
width. The drawer adds the inline-start safe-area inset to the title and lists
and takes it out of the available row width. React and Svelte accept
`sidebarControl` and `sidebarFooter`. Vue and Angular use the named slots.

Use `listState({appearance: 'sidebar', ...})` to display Home Assistant's 40 px
navigation rows with 44 px interaction targets and an accepted current page.
In the collapsed shell the captions are visually clipped while the native links
retain their accessible names and navigation behavior.
The device detail example uses its existing back action as the leading control.

Set `sidebarCount` on a row with display `text` and a localized `description`,
such as `7` and `7 new notifications`. The pill moves from the end of the row
to the icon when the sidebar is collapsed. The collapsed pill sits on the
upper-right side of the icon in both reading directions, as in Home Assistant.
The accessible description stays associated with the same link or command.
Update the row state when the application accepts a new count. Use a short
display value that fits above the rail icon and put the full localized count in
`description`.

A footer row can display its profile through `sidebarAvatar`. Supply
`initials` and optionally an `image` URL from the app's origin. The 32 px
avatar displays initials while the image loads and on load failure. Loaded
portraits fill the avatar from the top left. Transparent pixels show the row
surface. The row label identifies the profile and a projected `leading` slot
takes precedence over the avatar. The application supplies the profile data
and destination.

Supply localized labels for the navigation landmark and open/close buttons.
Host appearance follows the surrounding theme variables, including
`--header-height`, `--ha-sidebar-width`, and Home Assistant's header and sidebar
paint variables. The docked sidebar's translucent divider blends with the
surrounding page surface. The modal drawer paints a continuous edge and uses
`--ha-box-shadow-l` for its elevation, with `--wa-shadow-l` as a fallback.
Its backdrop uses `--wa-color-overlay-modal` with Home Assistant's `#00000040`
default. An application can override its backdrop
locally with `--ha-dialog-scrim-color`.

The local Home Assistant overview measured a 56 px header token and a
256 px expanded sidebar token. The production shell uses those defaults.
Whole-page visual comparison, real mobile and Companion behavior remain
part of the integration acceptance.

## Device detail composition

The registry detail example composes Cards, Interactive Rows, Switches, Lists,
and Dialogs. Supply the active `controls` and `sensors` collections on
`registration.detail`. Rows use the formatted value or an independent switch.
Rows can link to an application destination or open the example information
dialog. Main entities appear first. Disabled entities have a separate disclosure.
The example accepts a switch change into its in-memory model. Pass
`onEntityToggle(deviceId, entityId, checked)` to observe or veto that change.

Group existing links under `relatedItems.automation`, `relatedItems.script`, and
`relatedItems.scene`. The `related` collection supplies the separate Add to
dialog. Omitted update, activity, and Visit destinations hide their controls.
The application supplies the data and destinations through the same view in
standalone, framed, and embedded contexts.

Supply `registryCatalog.areas` to share area IDs and labels across the registry
filters, device detail and editor. An area can include an icon path and an
optional `href` for the detail header. For a device with `registration.detail`,
use `integrationLogo` in the header and `integrationIcon` in the integration link.
The registry list also displays `integrationIcon` in the device row. Each image
uses a same-origin `light` image and accepts an optional `dark` image. The
light image serves as the fallback when the dark asset fails.

A device can supply `parentDeviceId` and `viaDeviceId` for records in the same
app-provided device list. The header and area filters use the device's direct
`area`, or the direct area of its parent when the device has no assignment.
The editor always loads and saves the direct `area`. Clearing it restores the
inherited area. The Info card links to the parent or bridge when its record is
present. A bridge can provide location context in the list without assigning
its area to the device header.

For multiple integrations, supply `Device.integrations` with an entry `id`,
filter `domain`, `label` and `href`, plus optional `icon` and `logo` artwork.
`primaryIntegrationId` moves the matching entry to the front and selects the
header logo and registry-row icon. The remaining entries keep their input
order. The list shows every entry's label and filters by all their domains.
Each integration gets a separate link inside the Info card. An empty array
represents a device without integrations. Single-integration consumers can
continue to pass `registration.detail.integration`, `integrationLogo` and
`integrationIcon`.

`Device.toolbarActions` populates the device header's overflow menu with
application-supplied labels, optional icons and destinations. The application
can group actions with `separatorBefore` and show a link's directional
chevron with `navigationChevron`. Handle commands through
`onDeviceToolbarAction(deviceId, actionId)` and
return `false` to keep the menu open. Commands require that callback. Links use
their declared destinations, and a device with no available actions omits the
menu. The shared menu provides keyboard navigation and restores trigger focus
on Escape or command acceptance.
