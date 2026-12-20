# Tile name order and restore against Home Assistant

Compared the authenticated Home Assistant Tile card editor with the `composition-sections--card-editor` Storybook story in installed Chrome, dark theme, Spanish, left to right, DPR 1. Both drafts were canceled without saving. The viewport overrides were cleared after testing.

In Home Assistant, adding Area and Floor after Device retains that selection order. Dragging Device after Area changes the preview name to Area, Device, Floor. Once the name differs from the default, the field shows a restore control. The library now retains the accepted array order, offers a pointer drag handle and keyboard movement, and restores the default Device name from the same field.

Home Assistant also shows the restore control after entering a nonempty custom name. It is absent when the custom input is empty. Restoring a custom name switches back to Composed with Device selected; the example follows that behavior and uses the selected entity's name as the empty custom field's placeholder.

At 390 × 723, 412 × 828, and 412 × 514 CSS pixels, installed Chrome displayed the ordered chips, Add action, and restore control within the field without horizontal clipping. A pointer drag of Device after Area updated the preview in the 390 × 723 viewport. Clicking restore returned the single Device chip and removed the restore control in the 412 × 514 viewport. The shorter viewport kept the editor footer visible. The same browser compared the Home Assistant control at 390 × 723 and 412 × 514.

The drag glyph remains 18 × 18 px, while its native button measures 44 × 44 px. A short-label browser case verifies that this target and the chip's Remove button do not overlap horizontally.

The shared select contract proposes a new ordered array; it does not mutate an application draft until the application accepts the request. Browser tests cover pointer and keyboard movement, accepted model order, form entry order, and the Tile editor's restore action. This evidence covers desktop Chrome with mobile viewport dimensions, not physical mobile devices or other browsers.
