# Tile name composition against Home Assistant

Compared the Tile card editor in the authenticated Home Assistant instance and the `composition-sections--card-editor` Storybook story in installed Chrome. Both were dark, Spanish, left to right, DPR 1. The dialogs were opened and Content was expanded before measurement. Drafts were canceled without saving.

The composed mode now uses the same visible Name row, 32 px segmented buttons, 56 px chip field, selected Device chip with drag glyph, and Add action. The example offers Floor, Area, Device, and Entity. Its initial selection is Device, as in the reference. The custom mode uses the same input and following Icon field positions.

The selected Composed segment paints `rgb(0, 154, 199)` with white text in both implementations; the unselected Custom segment paints `rgb(0, 46, 62)` with `rgb(55, 200, 253)` text. Both have a transparent 1 px border in the measured dark theme.

`geometry.json` records browser rectangles in CSS pixels. The three mobile viewports match the measured x/y/width/height of the name container, selected chip, Add action, and Icon field. The composed button's painted first segment also matches; its native hit target remains 44 px in the library. On desktop, the field's layout relative to the Name row matches, while the whole dialog in the Storybook fixture starts 11.5 px lower because its overall height differs from the Home Assistant dialog.

This checks the name form composition and behavior, not full dialog pixel parity. At this comparison's revision the example did not support dragging selected name parts; the [subsequent ordering comparison](../ha-tile-name-order-202612/README.md) covers that behavior. The Home Assistant reference has richer labels and metadata than the synthetic Storybook entity.
