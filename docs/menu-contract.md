# Menu: command and link baseline

This increment implements `HAUI-NativeKit-I46-C026`. Source, clean installed
packages, all four compiled bindings and the retained catalog gates pass locally.
Matching-head remote qualification and human/device checks remain separate.

`menuState` is a DOM-free factory. `registerMenu` explicitly installs
`vyp-ha-menu` and its compatible shared Button/IconButton dependencies. The
package root and contract entrypoints do not register elements.

```ts
import '@vypdev/ha-ui/theme.css';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {registerMenu} from '@vypdev/ha-ui/menu';

registerMenu();
const menu = document.createElement('vyp-ha-menu');
menu.state = menuState({
  label: 'Application actions',
  items: [
    {id: 'edit', label: 'Edit'},
    {id: 'details', label: 'Details', href: '#details'},
    {id: 'remove', label: 'Remove', danger: true},
  ],
});
menu.addEventListener('ha-menu-request', event => {
  menu.state = menuState({...menu.state!, open: event.detail.open});
});
menu.addEventListener('ha-menu-select', event => {
  // The application decides which operation each item id represents.
  if (event.detail.kind === 'action') handleCommand(event.detail.id);
});
document.querySelector('#application-actions')!.append(menu);
```

Use the existing standalone/embedded theme scopes. Standalone applications may
opt into the separately shipped local fonts. Embedded same-document controls
inherit their HA host variables; iframe appearance bridges remain a separate
native-kit milestone.

## Accepted state and intents

The closed state contains `label`, `items`, `open`, `disabled`, `placement` and
`trigger`. Defaults are closed, enabled, `bottom-start` and the shared icon
trigger. `trigger: 'button'` uses the shared text button. Place a decorative icon
in `slot="trigger-trailing"` to show it beside the label. The trigger retains
its accessible name from `label`. The four supported placements are
`bottom-start`, `bottom-end`, `top-start` and `top-end`.

The label is bounded to 256 Unicode characters. There must be 1–256 items with
unique ids. Items reuse the existing interactive-row validation for literal
labels, safe navigation hrefs, disabled state, current destination and decorative
SVG paths. `danger` is an explicit boolean. At most one navigation destination
may be current. Factories read each property once and produce deeply frozen
records; sparse arrays, unknown fields, invalid values and throwing accessors
fail with the bounded `invalid_menu` error.

Set `separatorBefore: true` on an item to start a new visual group. The
separator has no focus target. A link can set `navigationChevron: true` to
show a decorative chevron that follows the current text direction. Each
direction uses its matching Material Design Icons path. The path follows
direction changes while the menu stays open.

For mutually exclusive commands, set `checked` to `true` or `false`. These
commands expose `menuitemradio` and announce the accepted choice. At most one
command can be checked. The application updates the checked state when it
accepts a choice.

An optional `description` adds up to 256 Unicode characters of accessible
context to a menu item. The visible label and typeahead use `label`.

`ha-menu-request` carries `{open, reason}`. Reasons are `trigger`, `keyboard`,
`escape`, `outside`, `blur`, `select` and `unavailable`; opening is valid only for
trigger or keyboard requests. `ha-menu-select` carries `{id, kind}` where kind
is `action` or `navigation`. Both events bubble, cross the composed boundary and
are cancelable. Rejecting selection also prevents the native link activation and
its close request. Visibility changes only when the application supplies the
next accepted state.

React, Vue, Angular and Svelte expose `openRequest`/`openChange` and
`selectRequest`/`select` through their established callback/output conventions.
Observers run before accepted callbacks; callback details are validated and
frozen before an observer can mutate external event data. Bindings ignore
requests originating in descendants and release their own listeners on unmount.

## Native interaction and ownership

The actual native trigger has `aria-haspopup="menu"`, accepted expanded state
and an element relation to the actual owned menu across its nested ShadowRoot.
It has no toggle-button `aria-pressed` semantics. Commands are native buttons;
navigation destinations are native anchors. Labels remain visible contents.

ArrowDown/ArrowUp open at the first/last enabled item. Vertical arrows wrap and
skip disabled entries; Home/End reach either edge and scroll that item into view.
Typeahead is case/accent insensitive, supports repeated initials and expires
after 1,000ms, matching the original HA delay. Its buffer is bounded to 256 characters. Enter/Space activate once.
Escape returns focus to the actual trigger without scrolling the surrounding
page. Keyboard movement scrolls the menu itself, including when a wider frame is
embedded in a narrow host. Menus in same-origin frames fit their width and inline
position to the visible area of the embedding page and its clipping containers.
Outside pointer and Tab dismissal leave outside focus alone. All-disabled menus
expose a focusable menu surface.
[Clipped frame focus evidence](evidence/ha-menu-clipped-focus.json)

The menu retains keyed native items during reconciliation. Removed or disabled
links lose their old href synchronously, including before a modified click can
use it. Valid modified link clicks retain browser navigation without issuing an
application selection or close request, following the shared interactive-row
contract. Focus recovers to an enabled item without reopening the same popover.
Hiding an unavailable anchor requests closure; disconnected controls emit no
new component intents. Timers, viewport/scroll listeners and observers are owned
and released by the renderer. ResizeObserver delivery coalesces into one owned
frame outside the observer callback; retired callbacks cannot reposition a new
session.

The icon trigger uses HA's 48px geometry. The text trigger retains its larger
native hit target and anchors the popup to its visible `::part(trigger-surface)`.
The top-layer popup uses document coordinates, bounded viewport placement and
chosen-side safe-area constraints. Repositioning preserves user scroll offsets.
The standard menu item is 40px, matching HA; the local
`--vyp-ha-menu-item-min-height` hook can increase it.

## Reference and remaining limits

The comparison runtime uses unmodified frontend `20261028.8` Dropdown and
DropdownItem sources with the official frozen dependencies. Its source hashes,
strict compiler receipt and licences are retained independently. The SDK has no
HA/WebAwesome runtime, router, authentication, storage or household connection.

The baseline covers commands, links and visual separators. HA checkbox/radio menu items,
submenus and arbitrary custom item contents are not claimed by this increment.
The [cohort-bound evidence](evidence/ha-menu-reference.json) records 96 exact
unmasked whole frames across three engines and two themes, native keyboard and
focus behavior, real document/ShadowRoot scrolling and production SSR in Next.js,
Nuxt and SvelteKit. The full local campaign passes 2,499 source tests, all ten
installed phases, twenty-tag coexistence and 416 catalog accessibility cases.
Actual desktop Chrome at 320 px in Spanish/dark also passes. Desktop Safari 27.2
passed eight cases per width at native 200% zoom and 320 and 360 CSS px, in both
a shared document and an iframe served from a separate origin. The matrix covered
English, Spanish, both themes and both directions. The menu stayed within the
viewport, skipped the disabled command and returned focus after Escape and command
activation. The neighboring integration stayed operable after the active
integration was removed from the shared document.
[Native Safari evidence](evidence/native-ui-kit.json)

Native Safari at 200% in authenticated Supervisor Ingress, hardware touch,
virtual keyboard and Companion remain pending.
Human VoiceOver verification is deferred.
