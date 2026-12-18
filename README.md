# Home Assistant UI

Shared presentation components for Home Assistant applications, including Gateway and Domus.

The native-kit preview includes shared controls, settings and dashboard layouts, and Home Assistant
pickers, tiles and state displays. React, Vue, Angular and Svelte bindings use the same renderers.
The [reference application](examples/consumers/native-ui-kit) composes a registry list, device
detail and editor using the public library.
[Registry composition](docs/registry-composition.md) documents the stylesheet
that these views import from the installed Core package.

[Visual comparisons](docs/visual-parity.md) retain their original reference versions.
The current [qualification snapshot](docs/qualification-0.1.0.md) distinguishes those historical
captures from the Home Assistant 2026.12 comparisons, installed consumers and pending gates.
Chromium, Firefox and WebKit exercise compiled consumers; Chrome also covers 390 × 723,
412 × 828 and 412 × 514 mobile viewports. Production Next.js, Nuxt and SvelteKit fixtures
verify the server and client boundary. The three reference pages also run in a standalone
app, the same document and a separately served iframe; authenticated Supervisor Ingress has
separate evidence. Physical-device checks and VoiceOver are deferred.

[Core `0.1.0-next.7`](https://www.npmjs.com/package/@vypdev/ha-ui/v/0.1.0-next.7) and the
React, Vue, Angular and Svelte adapters are published. The `v0.1.0` GitHub Release is a draft;
none of the five stable packages has been published. Stable publication waits for independent
Gateway and Domus acceptance of the exact production candidate. Application adoption is a
separate gate. The [public Storybook](https://vypdev.github.io/ha-ui/) is available; use the
[qualification snapshot](docs/qualification-0.1.0.md) for version-specific evidence and limits.

Use Node 24.20.0 and the package manager pinned in package.json:

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
pnpm exec playwright install --with-deps chromium --only-shell
pnpm exec playwright install --with-deps firefox webkit
pnpm test
pnpm build
pnpm test:package
pnpm test:ssr
pnpm storybook:build
pnpm test:storybook
pnpm test:engines
```

The contract validates controlled navigation or panel inputs without reading browser globals,
choosing application routes or accepting rendering callbacks. See the
[component guide](docs/component-library.md), [compatibility status](docs/compatibility.md),
[framework bindings](docs/framework-adapters.md), [adoption guide](docs/migration.md), [source provenance](docs/provenance.md), [foundation](specs/shared-ui-foundation.md),
[delivery companion](specs/shared-ui-framework-delivery.md) and [capability catalog](specs/CATALOG.md).
[Issue #7](https://github.com/vypdev/ha-ui/issues/7) retains all 64 baseline cases and six delivery
refinements. Clean checks on this increment do not complete that scope.

The [native UI kit increment](specs/native-ui-kit.md) is in progress. Its
[versioned theme and optional licensed fonts](docs/theme.md) ship through explicit
CSS exports; embedded roots inherit the host palette. Exact HA and accessible
profiles are distinct. [Independent compatible bundles](docs/component-cohort.md)
reuse canonical registrations. Review the [selector/textarea migration](docs/native-controls.md)
when moving to the new cohort. The [61-case evidence record](docs/evidence/native-ui-kit.json)
records independent comparisons, installed consumers and pending qualification.

The binary [Switch primitive](docs/switch-contract.md) adds controlled switch semantics,
all four bindings and an owned native target row. The current increment passes
independent original/installed comparisons in three engines, with the larger target
and hint spacing explicitly recorded. The common-primitives milestone remains in progress.

The named [IconButton primitive](docs/icon-button-contract.md) reuses the native
command renderer with HA toolbar paint, decorative icon projection and inset
focus. The current increment passes 96 exact original/installed comparisons and
all four compiled bindings. Its compact target and supported plain variant are
explicit; specialized icon-toggle/group variants remain separate work.

Independent [Radio and RadioGroup](docs/radio-contract.md) add native exclusive
selection and a real group legend, with controlled values, forms and all four
bindings. Their default appearances pass 150 exact original/installed frames
across three engines. Disabled-option recovery and larger native targets are
explicit differences; radio-button appearance remains unqualified.


[InteractiveRow and List](docs/interactive-row-contract.md) add current HA density,
native action/link targets, controlled current/pressed state and independent
secondary commands. All four installed bindings and 180 exact original/installed
frames pass. Their native title/help and compact target flow are explicit;
whole-sidebar and settings-page composition remain separate work.


[Tooltip](docs/tooltip-contract.md) adds controlled hover/focus help with actual
native descriptions, viewport positioning and owned cleanup. All four compiled
bindings and 96 exact original/installed frames pass in three engines. Narrow
ShadowRoot scrolling and a desktop Spanish/dark example at real 200% zoom are
recorded; human/device qualification remains pending.

[Menu](docs/menu-contract.md) and [Expansion](docs/expansion-contract.md) add
controlled command/link menus and a native
disclosure with a real region, retained application forms and independent
secondary actions. Their four bindings share the core renderers. Source, clean
installed packages, independent-original comparisons, production SSR and catalog
checks pass locally. Matching-head remote and human/device qualification remain
separate. Actual desktop Spanish/dark320px and native Chrome200% checks pass
for these two examples; the complete device/zoom matrix remains open.

[Chip and Badge](docs/chip-badge-contract.md) provide inert status, controlled filter
selection, independent localized removal and native badge commands through all four
bindings. The evidence records the exact native-frame comparisons and the remaining
first-Tab Assist Chip raster difference in Chromium on Linux.

[Settings composition](docs/settings-contract.md) adds shared settings sections,
responsive form rows and native form action groups in all four bindings. Installed
comparisons match the retained native settings-row captures. Whole-page comparison
and device checks remain open.

[Progress](docs/progress-contract.md) provides passive known and unknown values,
localized accessible text and static reduced-motion presentation through all four
bindings.

The composition layer includes a responsive application shell and a
12-track Sections layout. The appearance controller applies an explicit
theme, locale and direction to an integration root.

- [Application shell](docs/shell-contract.md)
- [Dashboard Sections](docs/sections-contract.md)
- [Appearance snapshots](docs/appearance-contract.md)

[Date field](docs/date-field-contract.md) provides a controlled civil date with an adaptive calendar and native form submission.
[Time field](docs/time-field-contract.md) provides localized, segmented civil time with exact form serialization.
[Date range field](docs/date-range-field-contract.md) adds an adaptive calendar with presets and optional civil times.
[Data table](docs/data-table-contract.md) provides controlled sorting, grouping, selection and pagination with a compact layout.
[Search and filters](docs/search-filters-contract.md) adds a search field, adaptive filter panel and app-owned actions around the table or other results.
[Entity, area and icon pickers](docs/picker-contract.md) use application-provided data and a shared adaptive search panel.
[Dashboard tiles, headings and states](docs/dashboard-contract.md) compose independent actions, badges and localized values.
[Number field](docs/number-field-contract.md) adds a native numeric control
with app-controlled edits, units, bounds, decimal steps and form submission.
[Slider](docs/slider-contract.md) adds a horizontal range control with a
controlled value, keyboard and touch input, and native form ownership.
[Toast](docs/toast-contract.md) adds live status, a recovery action and
controlled dismissal in a viewport or notification stack.
