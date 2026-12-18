# Dashboard Sections

Use `registerSections()` from `@vypdev/ha-ui/sections` at the browser entry point.
The `sectionsState` factory is available from the package root or from
`@vypdev/ha-ui/sections-contracts` during server rendering. React, Vue, Angular,
and Svelte export `Sections` around the same custom element.

```ts
const dashboard = sectionsState({
  label: 'Dashboard',
  items: [
    {id: 'climate', columns: 6, compactColumns: 12, rows: 2},
    {id: 'lights', columns: 6, compactColumns: 12},
  ],
});
```

Project the climate card with `slot="climate"` and the lights card with
`slot="lights"`. Item IDs accept ASCII letters, numbers, underscores, and hyphens.
Each ID names a slot and must be unique within the layout. In Svelte, pass named snippets as the `cards` prop keyed by item ID. The item list controls
visual order, keyboard navigation, and screen reader order.

The section defaults to 12 tracks. Set `columns` to a multiple of 12 for a
wider section. Each card can span from one track to the full configured width,
which is also its default span. `compactColumns` inherits the card span up to
a maximum of 12. A section at 430 px or narrower uses 12 tracks and its compact
spans. A positive row span reserves that many grid rows and sets a
minimum height in 56 px units with the intervening gaps. With a span of zero,
the card occupies one grid row sized by its content. The component uses Home Assistant's
`--ha-section-grid-column-gap`, `--ha-section-grid-row-gap` and
`--ha-section-grid-row-height` tokens.

A Tile in a fixed grid row keeps the same vertical information spacing when
it is projected directly or through a wrapper, including a Svelte card snippet.

The default mode fits cards into rows. Set `layout: 'masonry'` to pack around
shorter cards. Placement follows the reading direction and starts subsequent
cards at the same or a later reading position. The layout recalculates when
its width or its content size changes. Projected controls keep their identity
and focus when the layout changes. Remove an item from the state to remove
its reserved space.

Set `hidden: true` on a card item when its visibility depends on application
state. The card gives up its space in either layout and leaves keyboard
navigation while hidden. The same slot and card stay mounted, so making the
card visible again restores its existing content state.

Home Assistant's [Sections grid](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/sections/hui-grid-section.ts) supplies the base metrics.
The ordered masonry mode uses the row span for the card's minimum height, then
places cards by their measured heights and preserves reading
order. It can leave gaps where a denser placement would move later content
ahead of earlier cards.

## Compose a dashboard

Use `registerSectionsView()` from `@vypdev/ha-ui/sections` and `sectionsViewState`
from the package root or `@vypdev/ha-ui/sections-contracts`. Use `SectionsView`
from the corresponding adapter in React, Vue, Angular or Svelte.

```ts
view.state = sectionsViewState({
  label: 'Home overview',
  maxColumns: 4,
  items: [
    {id: 'climate', rows: 2},
    {id: 'lighting', columns: 2},
    {id: 'garden'},
  ],
});
```

Project each `Sections` into the slot named by its item ID. Set the inner
`columns` to 12 times the requested view span. A section spanning four view
columns uses 48 tracks and drops to 36, 24 or 12 as the view fits fewer columns.
The view keeps a lower track count explicitly configured on a section. The
contract supports up to 128 view columns and 1536 inner tracks. Optional `header`
and `footer` slots span the view. In Svelte, pass section snippets keyed by item
ID in the `sections` prop and pass `header` and `footer` as snippets.

The view fits up to four section columns by default and centers them. Each
column is normally 320–500 px wide. A narrow container uses a single column
and reduces its side inset. Column count, row and column spans, and the set of
rendered sections are app-owned. Omit an item to remove its section from view.
Use `hidden: true` to keep a section mounted while excluding it from the grid
and from the responsive column count.

The default placement follows the item order. Set `layout: 'dense'` to let
later sections fill earlier visual gaps, as in Home Assistant. The item order
still defines keyboard navigation and assistive reading. Inner `Sections`
can use either card placement mode in both view layouts.

The layout uses `--ha-view-sections-column-min-width`,
`--ha-view-sections-column-max-width`, `--ha-view-sections-column-gap`,
`--ha-view-sections-narrow-column-gap` and `--ha-view-sections-row-gap`. The
default side insets and column gaps are 32 px above 600 px of available width
and 8 px at 600 px or less. The row gap and inset are 24 px.
[Home Assistant Sections view](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/views/hui-sections-view.ts)

## Reorder a dashboard

Set `reorderLabel` on each movable card or section when the application enters
edit mode. At least two visible items with a label are needed. Drag a handle
onto another movable item, or activate both handles in succession. During a
drag, the grid shows the proposed order within the current section or the
current view. The projected nodes and keyboard reading order stay in place
until the app applies the request. The movement follows
`--vyp-ha-motion-duration` and snaps into position with reduced motion. With the
keyboard, activate a handle, use the arrows or Home and End to preview the
destination, then press Enter or Space to confirm. Escape cancels the preview.
Left and Right follow the reading direction. Supply `reorderInstructions`
along with localized item labels to translate the keyboard instructions.

`Sections` emits `ha-section-cards-reorder-request` for cards within its grid.
`SectionsView` emits `ha-sections-reorder-request` for sections within its view.
Each event is bubbling, composed, and cancelable. Its `detail.id` names the
source and `detail.items` is the proposed complete item array, including
hidden and fixed items in their original positions. Apply the accepted array
through `state` to update the layout and its reading order.

Hold the pointer within 30 CSS px of a scrollable edge to reach items outside
the current viewport. This works horizontally and vertically in scroll panes
and in the page. Ancestor panes follow the pointer when their edges overlap
and their CSS allows scroll chaining. While the pointer stays at the edge,
the preview updates as new cards or sections come into view. Releasing the
pointer or pressing Escape stops the scrolling.

A mouse or pen drag carries the rendered card or section with the pointer.
The dragged item keeps its space in the grid, and the same projected content
stays mounted while it moves. With touch, the grid shows the placement
placeholder and leaves the area under the finger clear. A canceled gesture
returns the content to the original slot without changing the app's state.

```ts
section.state = sectionsState({
  items: [
    {id: 'climate', columns: 6, reorderLabel: 'Move climate'},
    {id: 'lighting', columns: 6, reorderLabel: 'Move lighting'},
  ],
});
section.addEventListener('ha-section-cards-reorder-request', event => {
  if (event.composedPath()[0] !== section || event.defaultPrevented) return;
  section.state = sectionsState({...section.state, items: event.detail.items});
});
```

In React and Svelte, use `onReorderRequest`. In Vue and Angular, listen to
`reorderRequest`. These callbacks receive the original DOM event.

### Transfer a card to another section

Set `transferLabel` on at least two visible view items in edit mode, for example
`{id: 'kitchen', transferLabel: 'Move to kitchen'}`. Project one `Sections`
into each participating slot, either directly or through light-DOM wrappers.
A visible card with a `reorderLabel` can move across these sections, including
from a section with a single card and into an empty section.

Drag the card handle onto another section. Its grid or masonry layout opens
a space at the proposed insertion point. The space uses the card's spans,
including its compact span. For a fit-to-content card it uses the measured
height in the source section. Existing cards move visually during this
preview. The origin closes the gap as soon as the card enters another
section. The app keeps the original nodes and reading order until it accepts
the request. Moving out of the destination or pressing Escape restores the
origin and clears the destination. Releasing a stationary pointer uses the
insertion shown in the preview when reflow moves the section underneath it.
A drop onto the position of a movable card inserts before it.
A drop elsewhere in the destination section appends the card.
You can also activate the source handle with a tap, Enter or Space, then
activate a destination card handle or the section's destination button.
Use Tab or Shift+Tab to reach those controls and Escape to cancel.
Use localized `transferLabel` and `reorderInstructions` with localized card labels.

The view emits one bubbling, composed, cancelable
`ha-section-card-transfer-request` with the frozen detail
`{cardId, fromSectionId, toSectionId, beforeCardId}`. A null
`beforeCardId` requests an append. In React and Svelte, use
`onTransferRequest`. In Vue and Angular, use `transferRequest`.
When accepting, update both layouts and the card's slot projection in the
same app state change. Keep form drafts keyed by card ID or move the existing
DOM node. The integration owns any persistence and can adapt the card's size
to the new section. A destination must have space for another item and use a
different ID for each of its existing cards.

### Create a section

Set `createSection` in `sectionsViewState` to expose the create button at the
end of the grid. Both labels are localized by the app. A view with one
participating section can already accept its movable cards at this destination.
The button uses `--ha-view-sections-row-height` and `--ha-view-sections-row-gap`
for its minimum height, which defaults to 108 px.

```ts
view.state = sectionsViewState({
  createSection: {label: 'Create section', dropLabel: 'Move card to a new section'},
  items: [{id: 'climate', transferLabel: 'Move to climate'}],
});
```

Activate the button to request a section without a card. Drag a card handle
onto the button, or activate the handle and then the button with a second tap
or the keyboard, to request a section containing that card. Escape cancels the
selection. Provide localized `reorderInstructions` on the inner `Sections`
when the app supplies its own instructions for this interaction.

`ha-section-create-request` bubbles across shadow boundaries and is cancelable.
Its frozen detail is `{type: 'empty'}` or `{type: 'card', cardId, fromSectionId}`.
In React and Svelte, use `onCreateRequest`. In Vue and Angular, use
`createRequest`. For a card request, add the new section and move the card's
state and projection in one update. The integration chooses the new ID,
title and any initial heading, and owns persistence. It can start a section
configuration flow for an empty request. If the new section participates in
card transfers, the view moves keyboard focus to the card's new handle when
the app applies the change synchronously and focus remains available.

## Dashboard sidebar

Pass `sidebar` to `sectionsViewState()` to project a separate dashboard column.
The application supplies the slot content and owns its visibility and selection.
For example, project `<vyp-ha-sections slot="dashboard-side">` next to the named
main sections.

```ts
const state = sectionsViewState({
  label: 'Home overview',
  maxColumns: 3,
  items: [{id: 'main', columns: 2}],
  sidebar: {
    slot: 'dashboard-side',
    contentLabel: 'Main',
    sidebarLabel: 'Side cards',
    activePanel: 'content',
  },
});

view.state = state;
view.addEventListener('ha-sections-view-panel-change', event => {
  view.state = {...view.state, sidebar: {...view.state.sidebar!, activePanel: event.detail.panel}};
});
```

The sidebar docks in the final logical column and uses 12 tracks. At a single
column, omit either compact label to stack the full-width panels. Supplying two
nonempty labels enables the compact selector. Arrow keys move focus in the
radio group. Space, Enter and touch request selection. The group uses the view's
label when supplied. Set `hidden: true` to release the sidebar's space at any
width. A visible selector leaves room below the active panel and accounts for
`--safe-area-inset-bottom`.

The slot follows the same ID policy as the main sections. Use 1–64 ASCII letters,
digits, underscores or hyphens, starting with a letter or digit. Choose a slot
other than `header`, `footer` or a current section ID. The labels accept up to
256 characters of presentation text. `activePanel` defaults to `content`.

The typed `SectionsViewPanelChangeEvent` bubbles across shadow boundaries.
Projected cards stay mounted and retain their state through layout changes.
Only explicit selection of another panel emits the event. Update `activePanel`
to accept it. The application controls the URL and history. React and Svelte
expose `onPanelChange`, Vue exposes `@panel-change`, and Angular exposes
`(panelChange)`. React, Vue and Angular use a projected child with the configured
slot name. Svelte accepts the content as the `sidebar` snippet.

The default selector uses the shared accent tokens. Override
`--ha-sections-view-switch-selected-background` and
`--ha-sections-view-switch-selected-color` to adapt the active option to the
host palette. See the [Chrome layout comparison](evidence/ha-sections-sidebar-202612.json).

## Card-size picker

Register `registerSectionSizePicker()` from `@vypdev/ha-ui/sections`. Use
`SectionSizePicker` in React, Vue, Svelte, or Angular to render the same element.
The picker emits a bubbling, composed, cancelable `ha-section-size-request` with
`{size, precise, reason}`. The application controls the accepted state and can
listen through `onRequest` in React and Svelte or `request` in Vue and Angular.

```ts
import {registerSectionSizePicker} from '@vypdev/ha-ui/sections';
import {sectionSizePickerState} from '@vypdev/ha-ui/sections-contracts';

registerSectionSizePicker();
const picker = document.createElement('vyp-ha-section-size-picker');
picker.state = sectionSizePickerState({size: {columns: 6, rows: 2}});
picker.addEventListener('ha-section-size-request', event => {
  if (event.defaultPrevented) return;
  const {size, precise} = event.detail;
  picker.state = sectionSizePickerState({...picker.state, size, precise});
});
container.append(picker);
```

The preview defaults to 12 columns and eight rows. It accepts the same column
multiples of 12 as Sections and up to 24 rows, with optional per-card numeric
limits. Columns usually move in groups of three until precision is enabled.
Rows move in single steps. Both axes support arrow keys, Home, End, Page Up and
Page Down. Pointer dragging previews the selection and sends a request on
release. Clicking the preview chooses both dimensions. The picker mirrors
its horizontal axis and preview in right-to-left layouts. Supply localized
`labels` when building a translated editor.

Set `size.columns` to `'full'` and `size.rows` to `'auto'` to lock the corresponding
axes and display their automatic sizes. `autoRows` controls the estimated height
shown. Map `'full'` to the actual section track count and `'auto'` to `rows: 0`
when updating a `SectionItem`. The catalog's [Card Size story](../stories/sections.stories.ts)
shows how to compose the picker with recommended size, height and width switches
and remember custom values across those switches.

The control sizes follow the card layout editor measured in Home Assistant
20261125.4. The preview is 242 px tall with eight rows. Each axis is 36 px thick
and separated from the preview by an 8 px gap. [Grid size picker source](https://github.com/home-assistant/frontend/blob/20261125.4/src/components/ha-grid-size-picker.ts)

## Card editor dialog

Register `registerSectionCardEditor()` from `@vypdev/ha-ui/sections`. The resulting
`vyp-ha-section-card-editor` uses the large Home Assistant dialog with a
side-by-side preview on desktop and a stacked preview on narrow viewports. It
provides Configuration, Visibility and Layout tabs and keeps projected fields
mounted when switching tabs or opening the optional code view.

Create display state with `sectionCardEditorState()`. Set `picker` to the card's
recommended dimensions and its per-card limits, using `sectionSizePickerState()`.
The current custom dimensions go in `size`. Set `size: null` for the recommended
mode. The editor initially hides custom controls in that mode. Switching to
custom controls reveals the default dimensions. The first size change proposes
an override. Resetting to recommended proposes `size: null`. Turning off full
width or automatic height restores the card's defaults.

The Tile example computes its recommended size from the draft orientation and
the placement of controls such as light brightness. It recommends six columns
and one row for a horizontal Tile without controls. It adds one row for vertical
orientation and one row for controls below the Tile. The example keeps custom
dimensions in the draft and applies the current card limits to the preview and
size picker. The shared editor uses the dimensions supplied through `picker`
and manages the responsive placement of the preview.

Project the integration's own controls into the `configuration`, `visibility`,
`preview`, `code` and `help` slots. Set `codeEnabled` when you supply a code
editor. Use the title to expand the dialog or Ctrl/Command+Shift+Y to switch
between the visual and code views. The
app provides the preview and owns its edit model, including parsing code and
applying visibility rules. The Layout tab contains the reusable size picker.
The `help` slot accepts an application-owned link or action. The Tile story
links to Home Assistant's Tile documentation. Set
`--app-header-selection-bar-color` to follow a host theme's tab indicator;
the editor otherwise uses HA's primary palette. The selected tab text uses a
contrast-safe color in the accessible light profile.

Listen for the cancelable, bubbling `ha-section-card-editor-request`. Its detail
is either `{type: 'layout', size}` or `{type: 'dialog', action}`. Update the draft
on layout requests. Set `dirty: true` once the draft changes and `saveDisabled: true` while the
draft is invalid. The backdrop leaves a dirty draft open. Set `pending: true` during a save to show the busy state and block
repeat confirmations. The app closes the dialog by setting `open` to false after
accepting Save, Cancel, or another dismissal. Set `guardDismiss` to intercept
Escape and backdrop dismissal. The editor returns focus to the launcher on
close. A new opening starts on `initialPanel`, which defaults to Configuration.

React and Svelte expose `SectionCardEditor` with `onRequest`. Vue and Angular
expose `request`. React passes the projected views as props, Svelte as snippets,
Vue as named slots, and Angular through HTML slot attributes. The
[Card Editor stories](../stories/sections.stories.ts) show draft previews, layout,
editable visibility conditions, and a projected code editor.

The [tile configuration example](../stories/tile-configuration.ts) composes the
entity picker with three disclosures for content, interactions, and features.
It uses the integration's inventory to resolve the tile name, icon, entity
picture and availability of features. Configuration changes update the draft
preview. Save accepts the draft and Cancel restores the previously accepted
configuration. The example uses simulated entities and actions and applies the
accessible theme profile to the editor. The interaction menu adds or removes
hold and double tap for the main button and icon independently. Their actions
start at Default (None). The light supports Toggle and the sensor exposes
More info through the main button by default. Integration apps provide the
current entity states and handle the tile and feature requests.

The Content disclosure lets users choose the state, last change, last update and
brightness or cover position in display order. With no explicit selection,
the example shows brightness for lights, state and position for covers, and
the formatted state for a sensor. When the selected content yields no values,
the example uses the localized entity state. Selecting a timestamp reveals the
five time formats and the style field for explicit formats. The visual and code views share the
`state_content` and `time_format` draft, including the string and structured YAML forms.

## Visibility editor

Register `registerVisibilityEditor()` from `@vypdev/ha-ui/visibility`. Mount
`<vyp-ha-visibility-editor slot="visibility">` inside the card editor, or
use it on a page. Prepare its view state with `visibilityEditorState()` from
`@vypdev/ha-ui/visibility-contracts`. Pass the available condition types as
`options` and give each row a stable `id`, label, status text, and expansion
state. Supply the alert as a `notice` through `summary` when the panel needs an
overall status. Put each form in the slot named `condition-` followed by its row
ID. The same element can be projected into a row for a logical group.

Handle the cancelable `ha-visibility-request` event and return accepted changes
through `state`. A menu move or a keyboard move uses `type: 'move'` on the
editor that owns the row. Press Space or Enter on the move handle and then Up
or Down to reorder siblings. Alt+Up and Alt+Down also move a row. Escape exits
keyboard reordering and keeps each accepted change.

A pointer drop emits one `type: 'reorder'` request from the outer editor.
`source` is the path of row IDs ending in the moving condition. `destination`
is the path to the receiving group, or `[]` for the outer list. `index` is the
insertion position after removing the source. A condition can enter or leave
an open group. A row-sized preview opens at the insertion position, and the
neighboring rows slide into place. The transition defaults to 150 ms and
respects both `--vyp-ha-motion-duration` and reduced-motion preferences.
The system's reduced-motion preference also opens group disclosures immediately
so their drop zones are available as soon as the group expands.
Release outside a destination or press Escape during the drag to restore the
layout without a request. Apply a cross-group move to the application draft
in one update so the condition and its subtree travel together.

Keep the same row ID through field updates and reordering. Within a group this
keeps the existing fields mounted. Across groups, render the fields from the
same controlled draft values in the receiving slot. The application owns the
condition schema, validates the draft, and supplies evaluation status from its
Home Assistant connection or local data. Disable Save on the surrounding card
editor when a rule is invalid.

The [Mosaico example](../stories/tile-visibility.ts) includes entity state,
numeric thresholds or attributes, screen sizes, civil time and weekdays,
viewer selection, zone targets, templates, solar boundaries, zone membership,
device conditions, and nested `and`, `or`, and `not` groups.
Screen rules use the current frame's media queries and update after a resize.
Time rules use the browser's local clock. The viewer and location controls use
sample users and zones, with separate results for passive and active zones.
Use the authenticated viewer, person, and zone registry from your application
when composing these controls for a connected integration.

The example's code view reads YAML or JSON and writes Home Assistant's
`visibility` rules as YAML. It accepts legacy `entity` and location names,
normalizes solar offsets to seconds, and preserves imported device capability
fields. The sample evaluates literal Boolean templates and uses fixed solar
times and a small registry. Saving applies visibility to the sample dashboard
and leaves the draft preview available while editing.

To preview a legacy location rule, call `migrateLegacyLocationCondition()` from
`@vypdev/ha-ui/visibility-contracts` with its `locations` and optional `away`,
plus a record of registered zone entity IDs and their configured friendly names.
Use `undefined` for names unavailable in the current connection state. The helper
uses the native active-zone match mode and retains unresolved names as target
IDs. Keep the saved rule until the user actually edits a location field, and
let them review unresolved targets before saving.

The Template condition in the example uses the CodeMirror Jinja editor. Search,
replacement, undo and redo work in the inline and expanded views. Both views
edit the same condition draft and keep its selection and history when switching.

### Live visibility in a connected application

Use `compileHomeAssistantVisibility()` and `watchHomeAssistantVisibility()` from
`@vypdev/ha-ui/visibility-live` with the application's authenticated Home
Assistant connection. The plan groups server rules into `subscribe_condition`
requests and combines their results with the viewer's screen, user, time, view
columns and location. The watcher emits `unknown` when the required replies
are pending. A decisive local rule can settle the result earlier. Template
diagnostics accompany the result.

```ts
import {compileHomeAssistantVisibility, watchHomeAssistantVisibility} from '@vypdev/ha-ui/visibility-live';

const screen = matchMedia('(min-width: 700px)');
const plan = compileHomeAssistantVisibility([
  {condition: 'screen', media_query: screen.media},
  {condition: 'state', entity_id: 'input_boolean.show_controls', state: 'on'},
]);
const live = watchHomeAssistantVisibility({
  plan,
  connection: hass.connection,
  evaluateClient: rule => rule.condition === 'screen' ? screen.matches : undefined,
  onResult: ({visibility}) => { tile.hidden = visibility !== 'visible'; },
});
screen.addEventListener('change', live.refresh);

// When the card is removed, or its rules or connection change:
screen.removeEventListener('change', live.refresh);
await live.dispose();
```

Call `refresh()` when frame measurements or other local inputs change. Use a
new watcher when replacing the plan or connection. For a dashboard draft, the
planner accepts a predicate that keeps additional leaves local. This lets a
preview use synthetic entity states while the installed dashboard uses Home
Assistant. The older `testHomeAssistantCondition()` and
`subscribeHomeAssistantCondition()` helpers in `visibility-contracts` remain
available for individual server commands. Home Assistant requires an
administrator for `test_condition`. [Core WebSocket commands](https://github.com/home-assistant/core/blob/2026.11.3/homeassistant/components/websocket_api/commands.py) · [Native mixed evaluation](https://github.com/home-assistant/frontend/blob/20261125.4/src/common/condition/split.ts)

In an Ingress app, create the media query in the embedded document so that it
tracks the app's available width. Pass an authenticated Home Assistant
connection to the watcher and dispose the watcher when the app unmounts or
replaces its rule plan. The same-origin Supervisor panel can also provide the
document for the independent appearance observer.
The authenticated acceptance fixture exercises server changes, frame width,
viewer changes, theme, locale, direction and subscription cleanup together.
[Appearance contract](appearance-contract.md) · [Ingress acceptance evidence](evidence/ha-ingress-visibility.json)
