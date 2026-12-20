# Dialog contract

Register the client-only `vyp-ha-dialog` through the `@vypdev/ha-ui/dialog` entrypoint.
The DOM-free `@vypdev/ha-ui/dialog-contracts` entrypoint validates inert display state and
typed requests. The dialog contains a native modal, a titled header, scrollable body, and
optional footer actions. It uses the shared button renderer for its own controls.

The application owns the boolean `open` property. An acknowledged request closes the dialog
when the consumer sets `open` to false. A programmatic update is silent. The native modal
keeps background content inert while open. On close or disconnect, it restores the previously
focused control if it is still connected. The default slot accepts ordinary application
content, including a visible enabled control marked `autofocus`. The footer slot replaces the
default Cancel and Confirm actions. Set `titleSlot: true` to replace the title text with
content from the `title` slot. That content still names the dialog. Use `header-actions`
for controls alongside the title.

Set `initialFocus: 'surface'` to focus the named modal when it opens. The input
and other controls remain reachable in the normal Tab order. The registry editor
uses this option so text entry starts when the user moves focus to the Name field.
Omitting the option or setting `initialFocus: 'auto'` uses the ordinary autofocus
behavior, including any eligible projected control marked `autofocus`.

`dialogState` requires a title (1–256 Unicode points). Optional subtitle and description
allow up to 256 and 1,024 points. The title names the native modal; the description is
visible and associated with the modal. Text renders as inert content. Width presets are
small, medium, large and full. A standard dialog uses the HA full-screen presentation on
a narrow or short viewport; an alert retains a centered surface. Alert uses the
`alertdialog` role and is intended for an interruption that requires a response.

Set `presentation: 'adaptive'` to use the native configuration pattern. At widths of
870 px or less, or heights of 500 px or less, the modal sits at the bottom with rounded
top corners and a scrollable body. The same modal and projected controls stay mounted
when the viewport crosses the breakpoint, preserving focus and input. This presentation
uses a plain Cancel button and the theme's `--ha-box-shadow-l` in both layouts.
Set `allowModeChange: false` to keep the layout selected at opening until the dialog
closes. The next opening chooses its layout from the current viewport. The registry
device editor uses this behavior to match Home Assistant when the viewport changes
with an editor open. A retained standard dialog can still become full screen on a
narrow or short viewport, and a retained bottom sheet keeps its footer in view when
the keyboard reduces the available height.
An explicit `--dialog-box-shadow` still takes precedence. The sheet draws the
shadow around the rectangular modal and applies the top corner radius, background
and surface filter to its contents.
An unguarded sheet shows a centered drag handle. A downward swipe from the header
or the top of the body proposes `cancel`. Interactive controls and scrolled content
retain their own gestures. An unacknowledged swipe returns the sheet to its resting
position. `--ha-bottom-sheet-handle-color` styles the handle.

The modal editor uses a transparent backdrop with `brightness(68%)`. Use
`--ha-dialog-scrim-backdrop-filter` to override the filter and
`--mdc-dialog-scrim-color` to override the color. An editor in an iframe
applies the backdrop within that frame. The host page keeps its own paint
and controls.
In sheet mode, `--ha-bottom-sheet-scrim-backdrop-filter`,
`--ha-bottom-sheet-scrim-color` and `--ha-bottom-sheet-surface-backdrop-filter`
take precedence over their dialog equivalents.

Close, Cancel and Confirm use localized labels. Close and Cancel have English defaults;
an empty Cancel or Confirm label hides that action. Confirm supports primary and danger
tones. `pending` displays an announced busy state and blocks confirmation; a disabled
confirmation is also unavailable. `guardDismiss` hides the sheet handle and blocks
swipe, Escape, backdrop and native dismissal while leaving explicit actions available
to the consumer.

The cancelable, composed and bubbling `ha-dialog-request` carries a frozen
`{action}` for `confirm`, `cancel`, `close`, `escape`, `scrim`, or `native`.
A pointer must start and finish on the backdrop to request scrim dismissal.
Canceled or unacknowledged requests retain the open model. A slotted form that closes
the native dialog requests `native`; the renderer reconciles the native state with the
still-current controlled value. The renderer performs no application command and makes
no decision about whether a confirmation succeeded.

Long content scrolls within the body. The header and footer stay visible; the edges show
when more content is available. Those cues honor reduced motion.
The footer keeps its generic `10px 16px 14px` padding by default; a composed editor can
set `--dialog-footer-padding` on the dialog to match a different HA footer, as the
Sections Tile editor does with `12px 16px 16px`.
`--dialog-scroll-fade-color` changes only the dialog body's scroll cue; the
Sections Tile editor uses `transparent` because the native editor has no cue
above its fixed footer in the short mobile sheet.

When a native keyboard reduces the visual viewport at normal zoom, an adaptive
sheet fits above the keyboard and keeps its header and footer available. The
body remains scrollable, and a projected `vyp-ha-field` keeps its painted text
and editing area at the regular size while Safari opens the keyboard. In the
iPhone simulator, the installed registry editor kept both actions above the
iOS keyboard, accepted a name change and returned focus to Edit. The dark,
Spanish RTL case discarded its draft from the same visible footer.
[iOS Safari measurements](evidence/native-ui-kit.json)

An adaptive sheet inside a same-origin iframe also fits the part of its frame
that the host viewport leaves visible. Frame borders and padding count toward
the position of the embedded content. The viewport check accepts a scale within
0.005 of 1 because Android WebView can report a fractional value at default zoom.
Keep the iframe sized to its host panel
as in the [Home Assistant app-panel source](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/app/ha-panel-app.ts#L2204-L2253).

For a separate origin, let the host resize its iframe to the visible area. The
following host recipe uses a wrapper with a stable position in the panel. Give
the wrapper `display: flow-root` and its normal panel height, then give the
iframe `display: block` and `height: 100%` in CSS. The adjustment keeps the title
and actions inside the visible area as Safari scrolls to the focused control.

```js
function fitEmbeddedPanel(frameSlot, frame) {
  const viewport = window.visualViewport;
  const listeners = new AbortController();
  const { signal } = listeners;

  function fit() {
    if (viewport && Math.abs(viewport.scale - 1) <= 0.005 && window.innerHeight - viewport.height > 1) {
      const top = frameSlot.getBoundingClientRect().top;
      frame.style.marginBlockStart = `${Math.max(0, -top)}px`;
      frame.style.height = `${Math.max(0, viewport.height - Math.max(0, top))}px`;
    } else {
      frame.style.removeProperty('margin-block-start');
      frame.style.removeProperty('height');
    }
  }

  viewport?.addEventListener('resize', fit, { signal });
  viewport?.addEventListener('scroll', fit, { signal });
  window.addEventListener('scroll', fit, { signal, capture: true });
  fit();
  return () => {
    listeners.abort();
    frame.style.removeProperty('margin-block-start');
    frame.style.removeProperty('height');
  };
}
```

The iPhone simulator verified save in the same-origin frame and discard in
the separately hosted frame. Both actions restored focus to the edit control
and preserved the enclosing page's URL. [Framed Safari measurements](evidence/native-ui-kit.json)

All four framework packages export `Dialog`. Register the shared element at the client
boundary before mounting. React and Svelte use `onRequest` and `onAction`; Vue emits
`request` and `action`; Angular exposes `dialogRequest` and `dialogAction`. The first
callback receives the cancelable native event. The second receives the validated action only
if the request was accepted by that callback. The app then updates `open`. React and
Svelte accept children and a footer prop, Vue uses its default and footer slots, and
Angular projects content with an optional native `slot="footer"` attribute.
