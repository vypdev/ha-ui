# Tooltip contract

`tooltipState({content, open:false, placement:'top', disabled:false})` validates a
closed immutable snapshot. Content is literal, nonempty supplemental help of at
most 1024 Unicode codepoints. A tooltip supplements an existing visible or
accessible control name. Essential instructions and actions belong in persistent
content; tooltip content cannot contain interactive markup.

Import the DOM-free contracts from the package root or `/tooltip-contracts`.
Import `registerTooltip` from `/tooltip` and explicitly register
`vyp-ha-tooltip` at the application's browser boundary. Use the canonical
constructor returned by registration. Compatible independent bundles retain the
same registration policy as other core families.

The default slot contains the application's named trigger. One direct native
child is discovered before focus; composed pointer/focus events discover an
actual native control inside a custom element. The optional `anchor` property
accepts that actual descendant `HTMLElement`, or `null` to return to discovery.
An external anchor or a node from another document is rejected. Repeated `null`
assignments preserve a valid event-discovered target; accepting a visibility or
content update cannot erase the native target of a projected shared button.
Stale composed event paths cannot bind a control its owner moved outside.
Explicit anchors configured before connection still observe availability after
connection. Wrapping multiple
independent controls requires an explicit anchor or separate tooltips.

`ha-tooltip-request` is bubbling, composed and cancelable. Its frozen detail is
`{open, reason}`. Hover requests opening after HA's 350ms delay; focus requests
opening immediately. Leaving both trigger and tooltip requests closure after
150ms. The actual gap between trigger and popup remains hoverable through a
bounded geometric bridge, including slow pointer travel. Blur, Escape, pointer
press, keyboard click, outside pointer and an unavailable anchor request
closure. The application supplies a new accepted `state.open`; observing or
canceling a request does not accept it. Press/Escape suppress reopening until
the pointer leaves or focus leaves. Tooltip never moves keyboard focus.

The owned literal surface is a real `role=tooltip` element in the common light
DOM ancestry. A same-tree native target uses an owned `aria-describedby` token. Element
reflection connects a target inside Shadow DOM to the actual same description
element in its ancestry. The original dependency adds help through
`aria-labelledby`; this SDK preserves the control name and supplies a separate
description, as required by the tooltip contract. Existing description elements are
preserved. Cleanup removes only the owned relation and restores an unchanged
original IDREF attribute; application changes are retained. The public readonly
`descriptionElement` exposes the actual element for integration diagnostics.
Modern element-reference reflection is required; unsupported explicit targets
produce the bounded `tooltip_description_requires_element_reflection` error.

The native manual popover stays in the top layer. The positioning controller
owns resize/scroll listeners, visual-viewport listeners and ResizeObservers. It
flips and clamps twelve placements within the visible viewport with an 8px gap
and inset, including CSS zoom and RTL alignment. Fitting help retains the
original non-scrolling paint; scrolling is enabled only for actual overflow.
An unnecessary Chromium scroll paint layer changed dark glyphs by one RGB
level, so this was corrected in the renderer rather than hidden by a tolerance.
Serialized CSS dimensions preserve the original centered subpixel placement
when font scale is fractional. Resize delivery coalesces into an owned frame
outside ResizeObserver notification; retired observers and queued frames cannot
reposition a new session. Disconnection cancels frames, timers,
observers, the popover and the owned description relation. No parent state,
credentials, storage, household API or private HA runtime is read.

The pinned original is frontend 20261028.8. Its WebAwesome body currently paints
padding `.25em .5em`; the HA `--wa-tooltip-padding` declaration does not override
that rule. The body's font weight also inherits 400 in the default reference;
HA's declared WebAwesome font-weight variable does not change it. Both effective
values were measured in the separate original browser runtime. The shared
renderer follows those effective defaults. `--vyp-ha-tooltip-font-weight` is an
explicit consumer override. Clean-installed qualification passes 96 exact whole-frame comparisons (sixteen
states, both themes, three engines), including twelve placements, long RTL help,
fractional font scale, real keyboard opening and narrow hover opening. The same
installed archives pass real 20px scrolling within an application ShadowRoot,
320px viewport resize, native descriptions and teardown. Four actual compiled
framework adapters preserve controlled visibility, cancellation, disabled state,
Spanish help and remount ownership.

The actual Chromium accessibility backend confirms the unchanged native control
name and its supplemental description for plain and shipped custom buttons.
The pinned original instead exposes the help through `aria-labelledby`, replacing
the trigger name; that behavior is an explicit semantic difference. The source
runner's string-IDREF-only matcher cannot resolve every reflected element relation,
so native backend evidence is recorded separately.

Static axe results retain zero violations and the `color-contrast`/`bgOverlap`
incompletes from the overlapping top-layer surface. An incomplete result is not a
contrast pass. Independently measured opaque foreground/background pairs exceed
4.5:1 in both themes and profiles. Native desktop Chrome zoom at 200% also keeps
all Spanish help visible, Escape preserves focus, and Enter activates the primary
example command. The browser was restored to 100%. Human VoiceOver, hardware
touch, virtual keyboard, Companion and the complete future zoom matrix remain
pending.

See [the cohort-bound evidence](evidence/ha-tooltip-reference.json). Its readable
summaries contain the archive identities, actual ratios and checker limits. Full
state receipts use standard local JSON pointers into `sharedValues`. Recursively
expand only `stateReceipts`, verify each referenced value against the SHA-256 of
its sorted compact JSON, omit `evidenceEncoding` and `sharedValues`, and serialize
with Python `json.dumps(value,ensure_ascii=False,indent=2)` plus a newline. The
recorded expanded and canonical hashes verify lossless reconstruction of all 96
frames; no comparison record is discarded.
