# Slider

Register `registerSlider()` from `@vypdev/ha-ui/slider` at the browser entry
point. Use `vyp-ha-slider` directly or the packaged `Slider` in React, Vue,
Angular and Svelte. Create presentation state with `sliderState` from the
pure package root or `@vypdev/ha-ui/slider-contracts`.

The slider accepts one finite value and validated bounds. Defaults are 0,
100 and a step of 1. The native range provides focus and accessibility
semantics, with Home Assistant's arrow, Home, End and Page key behavior. Use
`size: 's'` for a 16 px thumb, or `size: 'm'` for 20 px. The 4 px track and
32 px input height follow the HA form slider. Markers are optional and
render for grids with up to 100 intervals.

The layout follows the host direction. Pointer and touch gestures use the
whole track and keep capture until release or cancellation. The optional
visible tooltip follows keyboard focus and dragging, with app-provided
localized `valueText` also exposed on the native range.

Use `appearance: 'control'` in the feature slot of a tile. The control fills
the available width and its 40 px track follows the Home Assistant control
slider. Use `showHandle: true` to reserve space for the grip at the start of
the brightness or volume range.

Use `appearance: 'scrubber'` for hue from 0 to 360°. Its centered window stays
fixed while a repeating rainbow track moves underneath it; pointer dragging
is relative and wraps at the hue boundary. Use `appearance: 'cursor'` for a
gradient such as saturation or color temperature. Its white grip occupies
one quarter of `--control-slider-thickness` and follows the accepted value.
The cursor and background gradient reverse in RTL. Set
`--control-slider-background` to the gradient and
`--control-slider-thickness: 42px` for the Tile feature size.

For a cover position use `appearance: 'control'`, `inverted: true`,
`showHandle: true` and `unit: '%'`. The pointer value decreases from left
to right in LTR and increases from left to right in RTL. At 0% the fill spans
the control. At 100% the grip remains at the logical start. Keyboard,
accessibility and form values follow the opening percentage. Home sets 0,
End sets 100 and the horizontal increase key is Right in LTR or Left in RTL.

Apply `--control-slider-color`, `--control-slider-background`,
`--control-slider-background-opacity`, `--control-slider-thickness` and
`--control-slider-border-radius` for host overrides. Vertical touch motion can
scroll the containing page. The control previews an allowed gesture until it
ends. The application supplies the accepted value.

Supply `locale` and `unit` for a localized reading such as `40%`. `valueText`
can provide a custom announcement. The tooltip uses the same text.

Set `valueKnown: false` when the initial reading is unknown. The control
omits the fill or cursor, handle and form value and announces
`unknownValueText` when provided. The numeric value still gives keyboard
editing a valid starting point. Set `valueKnown: true` when the application
accepts a reading.

The cancelable `ha-slider-request` carries a numeric `value` and an
`input`, `reset`, `restore` or `autocomplete` reason. Supply the accepted
value in response. Bounds and step clamp the displayed and submitted
number to its nearest valid increment. At an equal distance the slider
uses the increment toward the maximum. An off-step maximum maps to the
last valid increment. The default reset proposal is the lower bound,
unless `defaultValue` is set. Use `name` and the optional HTML `form`
attribute for form submission. A disabled slider or disabled fieldset
omits the value from form data.

`ha-slider-commit` reports the last allowed input proposal when the pointer is
released, the keyboard gesture ends with key release or blur, or the native
input completes a change. Listen to `onValueCommit` in React and Svelte or
`valueCommit` in Angular and Vue to apply the final value. A canceled gesture
or a wholly vetoed edit produces no commit. The input requests remain available
while the gesture is in progress.

Shared variables include `--ha-slider-track-size`, `--ha-slider-track-color`,
`--ha-slider-indicator-color`, `--ha-slider-thumb-color` and the Home
Assistant tooltip tokens. Parts are `control`, `input`, `track`, `indicator`,
`thumb`, `marker`, `scrubber-track`, `scrubber-window`, `cursor-thumb`, `hint`
and `tooltip`.
