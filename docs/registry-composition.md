# Registry composition

Import the theme and the registry stylesheet in the document that renders the
registry. The stylesheet is included in the Core tarball and applies the same
composition to the shared elements used by DOM, React, Vue, Angular and Svelte.
Use [the theme contract](theme.md) to choose which fonts to load.

```ts
import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/registry.css';
```

Add `data-vyp-ha-registry` to the root element. Put
[the appearance snapshot](appearance-contract.md) on that same root. In an
iframe, load the styles inside the frame. An application that renders the
registry inside its own Shadow DOM also loads the styles into that shadow root.

```html
<div data-vyp-ha-registry class="vyp-ha-registry-viewport">
  <vyp-ha-app-shell>
    <div class="vyp-ha-registry-content" data-vyp-ha-registry-standalone>
      <vyp-ha-data-table class="vyp-ha-registry-device-list" data-vyp-ha-registry-list>
      </vyp-ha-data-table>
    </div>
    <vyp-ha-button slot="floating-actions"></vyp-ha-button>
  </vyp-ha-app-shell>
</div>
```

Register the elements and supply their [shell](shell-contract.md),
[table](data-table-contract.md) and [button](button-contract.md) state.
`vyp-ha-registry-viewport` gives the root a viewport-height background.
`data-vyp-ha-registry-standalone` marks the content of a standalone shell
so the floating action stays visible as the list or detail scrolls. Leave that
attribute off the content when Home Assistant provides the enclosing viewport.
Apply `vyp-ha-registry-directional-icon` to an icon that should mirror in RTL,
such as the back arrow or the sidebar toggle.

| View | Composition |
| --- | --- |
| List | Apply `vyp-ha-registry-device-list` to the table and set `data-vyp-ha-registry-list` while the list is the active view. The table owns search, columns, selection and row intents. |
| Detail | Set `data-vyp-ha-registry-device-detail` on the shell and place the detail in `vyp-ha-registry-device-detail`. Use `vyp-ha-registry-columns` for the flex row of direct column `div` elements. The application supplies the card groups and their reading order. |
| Editor | Place the form in a [shared dialog](dialog-contract.md) and apply `vyp-ha-registry-device-fields vyp-ha-registry-editor-fields` for spacing and the compact field layout. |
| Brand chooser | Apply `vyp-ha-registry-brand-dialog` to the dialog, add shared search filters and place the results in `vyp-ha-registry-brand-results`. |

The application owns the registry records, navigation, dialog state, actions and
persistence. The [registry example](../examples/consumers/native-ui-kit) shows
the list, detail, and editor using this package entrypoint with local fixture data.

## Visual verification

An installed-package replay compared 102 scenarios for each view against
Home Assistant Core 2026.12.0 and Frontend 20261125.4. The list passed 99
scenarios and the detail passed all 102. The editor passed 101 on the initial
capture. The remaining light Firefox editor at 768px matched the whole frame
in three repeats after the dialog settled.

Each of the three light Chromium lists at 1280px has three search-icon pixels
one RGB level above the comparison limit of six. The browser recorded identical
SVG path and paint commands with the same screen geometry and background.
Repainting the icon, disabling partial rasterization, and running without the
GPU retained the same difference in the tested controls. The installed registry
also passed search, navigation and editing in three engines as a standalone
page, in the same document, and in a separately served iframe.
[Comparison results](evidence/ha-registry-current-visual.json)

### December 2026 standalone comparison

A package built from `0f59981` rendered the same Demo device list, AC device
page, and editor as Home Assistant Core 2026.12.0 and Frontend 20261125.4.
Chromium, Firefox and WebKit each ran both themes with Spanish (LTR) and
Arabic (RTL) at widths of 320, 390, 768, 871 and 1280 CSS px. The 60 browser
profiles produced 180 unmasked, whole-viewport image comparisons.

| View | Pixel-identical | Passed the comparison tolerance | Largest changed share |
| --- | ---: | ---: | ---: |
| Device list | 12 / 60 | 60 / 60 | 0.267% |
| Device detail | 20 / 60 | 60 / 60 | 0.181% |
| Editor and background | 20 / 60 | 60 / 60 | 0.119% |

Every Firefox detail and editor frame was pixel-identical. Every editor
interior was also pixel-identical across the three engines. The bounds and
initial name-field focus matched in all 60 profiles, and cancelling returned
focus to the opener in the installed application.

The fixture's neutral Backup icon produced a peak difference of 161 levels
per channel. With the same Backup artwork in both applications, the peak
list difference dropped to six. Chromium also loaded byte-identical Roboto
Regular, Medium and Bold in both languages in the 871 px light run.

The results apply to the standalone Demo pages and CSS viewports in this
matrix. [Embedding and appearance](appearance-contract.md) have separate
verification. Physical mobile and Companion remain pending for this revision.
[Comparison profiles and inputs](evidence/ha-registry-whole-page-202612.json)
