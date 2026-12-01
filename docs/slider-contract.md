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

The cancelable `ha-slider-request` carries a numeric `value` and an
`input`, `reset`, `restore` or `autocomplete` reason. Supply the accepted
value in response. Bounds and step clamp the displayed and submitted
number to its nearest valid increment. At an equal distance the slider
uses the increment toward the maximum. An off-step maximum maps to the
last valid increment. The default reset proposal is the lower bound,
unless `defaultValue` is set. Use `name` and the optional HTML `form`
attribute for form submission. A disabled slider or disabled fieldset
omits the value from form data.

Shared variables include `--ha-slider-track-size`, `--ha-slider-track-color`,
`--ha-slider-indicator-color`, `--ha-slider-thumb-color` and the Home
Assistant tooltip tokens. Parts are `control`, `input`, `track`, `indicator`,
`thumb`, `marker`, `hint` and `tooltip`.
