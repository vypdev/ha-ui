# Home Assistant native UI kit

- Status: Draft; implementation and acceptance pending
- Date: 2026-11-30
- Catalog capability ID: shared-ui-foundation
- Owners: vypdev maintainers; Efrain Espada
- Open product decisions: none; verification/review gates remain

## 1. Executive summary

Deliver a Bootstrap-like HA UI kit for integrated third-party applications. Exact HA reference colors are default; accessible adaptation is opt-in. Applications own accepted state and operations. This companion extends the existing shared-ui-foundation capability; all previous owner inventories remain required. Import foundation, register compatible components, bind inert data, compose pages, verify the context and release only with observed evidence.

## 2. Problem, current behavior, and evidence

The audit in https://github.com/vypdev/ha-ui/issues/46 records narrow-selector overflow, constructor-identity conflicts, missing disclosure semantics and missing whole-page/component families. The current 11-element core is partial. Original HA contrast limits also affect fidelity colors. Enabled-field disabled AX was not reproduced; retain native form helpers and keep human VoiceOver qualification pending. Baseline source is 22d32c217a0179c6496be6bc609374aefc015812; reference is HA Core 2026.11.3, frontend 20261028.8. These are observations and planned improvements, not as-built acceptance.

## 3. Actors, surfaces, and terminology

Third-party authors compose same-document panels/cards, iframe/Ingress apps or standalone applications. Users expect native HA visual/keyboard behavior. Maintainers own package contracts and evidence. A compatible cohort has an explicit reviewed registration contract; same package name alone is insufficient. Fidelity is measured similarity to a pinned original; contrast is an independent measurement. Publication is not installed app adoption.

## 4. Goals, non-goals, and fixed invariants

| Requirement | Behavior |
|---|---|
| HAUI-I46-R1 | Ship an opt-in versioned HA foundation: exact reference light/dark tokens and aliases, licensed fonts, typography, spacing, radii, borders, shadows, focus and reduced motion. Exact HA is default; accessible adaptation is explicit. Preserve host and consumer overrides with one precedence policy. |
| HAUI-I46-R2 | Independently built compatible copies coexist in both document load orders. Unknown or incompatible registrations fail clearly and preserve existing definitions. Specify the canonical-constructor usage contract; preserve DOM-free imports and explicit registration. |
| HAUI-I46-R3 | Repair selector containment and meaningful label/value visibility with long siblings at 320 and 360 CSS pixels, clear on/off, RTL, keyboard, zoom and popup reflow. Preserve all current selection modes, forms and lifecycle. |
| HAUI-I46-R4 | Expose a public disclosure API through the shared native focusable button and all four bindings, including expanded state and a real AX relation to the actual panel across Shadow DOM. Preserve toggle, loading and disabled semantics. |
| HAUI-I46-R5 | Match original HA textarea floating label, geometry, state styling and all five resize modes. Next cohort defaults to four rows and no resize; explicit three-row configurations remain supported. Preserve literal Unicode, codepoint limits, IME, controlled values, native forms, reset and restoration. |
| HAUI-I46-R6 | Provide public common primitives: switch, radio/group, interactive row/list, icon button, tooltip, menu, expansion, chips/badges, number, slider, date/time/range, toast/progress, data table and search/filter/actions. Each has core semantics, shared rendering, four thin bindings, original references and installed consumers. |
| HAUI-I46-R7 | Provide shell/header/toolbar/sidebar/drawer, embedded content mode, configuration sections/form rows/actions, responsive tables, list/detail and edit/confirmation patterns. Preserve plain Grid and add separate Sections placement with 12 columns/spans and reviewed masonry. Deliver three complete reference pages using only shipped styling/components. |
| HAUI-I46-R8 | Provide optional inert-data entity/area/icon pickers, tiles, headings/badges and domain presentation. Applications own authentication, HA API access, household operations, business policy, routing and persistence; components only render data and emit intents. |
| HAUI-I46-R9 | Demonstrate same-document, iframe/Ingress and standalone installed consumers with explicit bounded appearance/locale/direction snapshots, updates and teardown. Never read parent credentials or household state. Embedded mode does not duplicate the HA shell. |
| HAUI-I46-R10 | Qualify actual HA parity independently from contrast, package publication and app adoption. Retain independent build/version/font identities and licences, all baseline cases, strict architecture/typing and full per-file coverage. Test browser/locale/size matrix and explicitly retain unperformed human/device checks as pending gates. |
| HAUI-I46-R11 | Preserve existing contracts outside the explicit new-cohort visual defaults, all retained foundation/delivery cases and application boundaries. Document migration, rollback, supported versions, upstream drift, errors and evidence without claiming unexecuted acceptance or weakening existing gates. |

No household API, credentials, device mutations, application authorization/business rules, persistence or private HA runtime imports belong in the presentation core. Keep one shared renderer and thin framework bindings. Preserve controlled state, native forms and existing cases; do not hide meaningful controls/text to pass layout checks.

## 5. Current versus proposed product journey

Current: authors copy catalog CSS, compose missing patterns and risk cross-bundle registration failure. Proposed: import the shipped theme, explicitly register the compatible cohort, bind app-owned data/intents, render the three page patterns in the chosen context, then verify independent visuals/semantics and packed consumers. Text equivalent: choose context -> apply appearance -> register -> compose -> operate through app handlers -> verify and review.

## 6. Functional behavior and state model

All interactive components receive validated bounded presentation state, render it and emit typed cancelable intents. Application acceptance supplies the next value; rejected/stale intent retains accepted state. Disabled, read-only, loading, empty, invalid and unavailable remain distinct. Registration never replaces existing definitions. Appearance updates are explicit and instance-scoped; teardown releases observers/listeners and restores focus where owned. No operation is persisted by the library.

## 7. User-facing configuration

Defaults: exact HA profile; standalone light/dark chosen explicitly or by documented system preference; embedded inherits host tokens without injecting a second shell. Accessible palette is explicit. Typography precedence: component override, HA semantic alias, supported legacy alias, versioned fallback; document exact aliases consistently. App owns locale and direction; examples cover EN/ES and RTL. Textarea next-cohort defaults change to four rows and no resize, superseding only the former visual default; explicit rows3 and all prior value/form limits remain supported. Invalid configuration preserves accepted state and uses bounded diagnostics.

## 8. Clean Architecture design

Pure contracts validate bounded presentation data and intent payloads without DOM/framework/application dependencies. Core Lit renderers/controllers own visuals, forms, focus and AX. Framework bindings only map lifecycle/properties/events/model bridges; no duplicated controls or styles. Optional HA presentation accepts inert supplied data, never private HA bundles or API clients. Application adapters own transport, appearance origin policy, routing and operations. Enforce boundaries by architecture, strict typing, server-import and packed-consumer checks.

## 9. UI/UX and content contract

Deliver configuration list with search/filters/actions, detail form with sections, and edit/confirmation dialog using shipped styles only. Show accepted state, validation and recovery actions without implementation details in user flows. Long EN/ES labels, RTL, focus/scroll, zoom and narrow layouts remain usable. Icons are decorative unless explicitly named. Tooltips supplement labels. Dialogs/menus restore focus. Embedded pages do not duplicate HA navigation. Literal supplied data never becomes executable markup.

## 10. Failure, recovery, and cleanup

Malformed state or incompatible registration leaves prior accepted UI/definition intact and emits bounded diagnostics without entered values. Rejected controlled edits preserve values and selection where appropriate. Loading/error/retry reflect app state without automatic domain operations. Closing a transient UI restores focus; disconnection cancels owned observers/listeners/positioning. Already accepted changes are never reported as lost because a later view update failed.

## 11. Security, permissions, and privacy

No credentials, auth, household fetch, device commands or persistence enter the core. Data stays inert and literal. Appearance snapshots are allowlisted/bounded and explicitly supplied; parent origin validation and transport remain application-owned. Do not inspect parent credentials/state or store private data in diagnostics/references. Captures use fictional data only. Existing namespace conflicts are compatibility diagnostics, not a security sandbox.

## 12. Observability and operational UX

Record source/cohort hashes, exact HA build, fonts, reference capture conditions and executed checks. Separate implementation, visual parity, contrast, publication and adoption states. Keep a maintained milestone/component acceptance checklist. No telemetry or hidden global persistence. Distinguish pending manual/device evidence from passed automation; avoid repeated status noise.

## 13. Compatibility, migration, rollout, and rollback

Retain existing pure imports, tags, controlled/forms contracts and Grid behavior. Ship reviewed additive families and explicit new-cohort textarea visual defaults with migration guidance. Compatible independent bundles reuse the canonical registration contract; incompatible/unknown cohorts preserve first registration and fail clearly. Test exact current framework peers before widening them. Roll out foundations, corrections, primitives/patterns and presentation/consumers in dependency order. Reverting package cohort/theme restores prior visuals; app data stays app-owned. Merge/publication/deployment remain distinct repository-governed operations.

## 14. Testing strategy and numeric budget

| Area | Minimum distinct cases | Behaviors/risks covered |
|---|---:|---|
| Foundation | 7 | Defined observable cases below. |
| Registration | 5 | Defined observable cases below. |
| Existing controls | 8 | Defined observable cases below. |
| Common primitives | 17 | Defined observable cases below. |
| Composition | 6 | Defined observable cases below. |
| HA presentation | 5 | Defined observable cases below. |
| Contexts | 5 | Defined observable cases below. |
| Qualification | 8 | Defined observable cases below. |
| Total | 61 | New distinct cases only; retain existing inventories separately. |

| Case ID | Area | Requirements | Scenario |
|---|---|---|---|
| HAUI-NativeKit-I46-C001 | Foundation | HAUI-I46-R1 | Clean installed package loads foundation CSS and licensed fonts; light and dark surfaces, typography and controls use the declared HA profile without catalog CSS. |
| HAUI-NativeKit-I46-C002 | Foundation | HAUI-I46-R1 | Embedded consumer inherits a valid host palette; explicit consumer overrides win and two themed subtrees remain independent. |
| HAUI-NativeKit-I46-C003 | Foundation | HAUI-I46-R1 | Body/heading/action font aliases and scale update every control consistently; missing font fallback and actual font-load evidence are recorded. |
| HAUI-NativeKit-I46-C004 | Foundation | HAUI-I46-R1 | Spacing/radius/border/shadow/icon-size tokens yield measured HA geometry while interactive hit targets remain usable. |
| HAUI-NativeKit-I46-C005 | Foundation | HAUI-I46-R1, HAUI-I46-R10 | Original-reference palette rest, hover, focus, active and disabled states are compared to independent HA captures; mismatches and upstream contrast limitations remain explicit. |
| HAUI-NativeKit-I46-C006 | Foundation | HAUI-I46-R1, HAUI-I46-R10 | Accessible opt-in profile measures text, focus and control contrast on actual light/dark backgrounds across interactions; custom themes receive no blanket AA claim. |
| HAUI-NativeKit-I46-C007 | Foundation | HAUI-I46-R1 | RTL, system and explicit reduced motion, visible keyboard focus and font scaling retain usable visuals without animation-dependent meaning. |
| HAUI-NativeKit-I46-C008 | Registration | HAUI-I46-R2 | Separate source-independent builds A then B mount and activate controls together in a normal document registry without a second-constructor conflict. |
| HAUI-NativeKit-I46-C009 | Registration | HAUI-I46-R2 | Separate source-independent builds B then A have the same successful coexistence and singular events. |
| HAUI-NativeKit-I46-C010 | Registration | HAUI-I46-R2 | An incompatible cohort produces a bounded diagnostic and leaves the first constructor, rendered UI and activation intact. |
| HAUI-NativeKit-I46-C011 | Registration | HAUI-I46-R2 | An unknown registration is rejected without replacement; documented canonical construction works after compatible reuse. |
| HAUI-NativeKit-I46-C012 | Registration | HAUI-I46-R2, HAUI-I46-R11 | Repeated explicit registration and nested component dependencies are idempotent; pure/root imports remain DOM-free in a new server process. |
| HAUI-NativeKit-I46-C013 | Existing controls | HAUI-I46-R3 | At 320px, long localized sibling plus selected clearable dropdown retains readable label/value and contained non-overlapping clear/arrow/trigger controls. |
| HAUI-NativeKit-I46-C014 | Existing controls | HAUI-I46-R3 | At 360px, same layout without clear retains nonzero meaningful text width and no horizontal overflow. |
| HAUI-NativeKit-I46-C015 | Existing controls | HAUI-I46-R3 | Empty/selected/required dropdown with long labels works in RTL, keyboard traversal and 200% zoom for both clear settings. |
| HAUI-NativeKit-I46-C016 | Existing controls | HAUI-I46-R3 | Resize/scroll updates popup placement while existing multiple/list modes, form values and teardown remain correct. |
| HAUI-NativeKit-I46-C017 | Existing controls | HAUI-I46-R4 | Core disclosure native button exposes expanded/collapsed state and an AX controls relation resolving to the actual external panel. |
| HAUI-NativeKit-I46-C018 | Existing controls | HAUI-I46-R4 | React, Vue, Angular and Svelte disclosure updates preserve relation, singular keyboard activation, disabled/loading state and stale-event rejection. |
| HAUI-NativeKit-I46-C019 | Existing controls | HAUI-I46-R5 | Original HA textarea empty/filled/placeholder/focus/invalid/disabled/read-only in both themes matches floating-label and four-row geometry with loaded fonts. |
| HAUI-NativeKit-I46-C020 | Existing controls | HAUI-I46-R5 | None, vertical, horizontal, both and auto resize behave within container/max-height bounds; explicit rows3, Unicode/IME, forms/reset/restore retain their contracts. |
| HAUI-NativeKit-I46-C021 | Common primitives | HAUI-I46-R6 | Switch renders HA geometry with switch semantics, controlled intent, disabled/fieldset and named form/reset behavior. |
| HAUI-NativeKit-I46-C022 | Common primitives | HAUI-I46-R6 | Independent radio and radio groups expose labels/legend, exclusive values, arrow navigation, form value and disabled recovery. |
| HAUI-NativeKit-I46-C023 | Common primitives | HAUI-I46-R6 | Interactive row/list supports links and actions with selected/focus/disabled states and independent secondary actions without nested controls. |
| HAUI-NativeKit-I46-C024 | Common primitives | HAUI-I46-R6 | Icon button has a required accessible name, HA toolbar geometry, decorative icon projection and usable hit target. |
| HAUI-NativeKit-I46-C025 | Common primitives | HAUI-I46-R6 | Tooltip opens on hover/focus, dismisses on Escape, exposes description and stays positioned in a narrow scrolling viewport. |
| HAUI-NativeKit-I46-C026 | Common primitives | HAUI-I46-R6 | Menu supports command/link items, disabled entries, arrows/Home/End/typeahead, outside dismissal and focus return. |
| HAUI-NativeKit-I46-C027 | Common primitives | HAUI-I46-R6 | Expansion exposes a real disclosure relation, controlled expansion, content focus order and independent actions. |
| HAUI-NativeKit-I46-C028 | Common primitives | HAUI-I46-R6 | Public chips and badges support inert status, selection and remove intents with accessible labels; not private select-only markup. |
| HAUI-NativeKit-I46-C029 | Common primitives | HAUI-I46-R6 | Number input validates finite value/bounds/step and localized display while preserving controlled requests and native forms. |
| HAUI-NativeKit-I46-C030 | Common primitives | HAUI-I46-R6 | Slider supports pointer, touch, arrows/Home/End, min/max/step, disabled state, current value and form behavior. |
| HAUI-NativeKit-I46-C031 | Common primitives | HAUI-I46-R6 | Date input handles valid/invalid leap dates, bounds and locale without unrequested timezone conversion. |
| HAUI-NativeKit-I46-C032 | Common primitives | HAUI-I46-R6 | Time input handles supported precision/step, limits, localized display and correction without changing literal accepted value. |
| HAUI-NativeKit-I46-C033 | Common primitives | HAUI-I46-R6 | Date range preserves start/end ordering, partial edits, bounds, localization and invalid-value recovery. |
| HAUI-NativeKit-I46-C034 | Common primitives | HAUI-I46-R6 | Toast exposes appropriate live status and recovery action, never removes essential information without an accessible path. |
| HAUI-NativeKit-I46-C035 | Common primitives | HAUI-I46-R6 | Determinate and indeterminate progress expose correct native/ARIA state, labels, theme and reduced-motion rendering. |
| HAUI-NativeKit-I46-C036 | Common primitives | HAUI-I46-R6 | Data table exposes sort, selection, groups, pagination, row actions and narrow presentation with stable keyboard semantics. |
| HAUI-NativeKit-I46-C037 | Common primitives | HAUI-I46-R6 | Search/filter/action pattern exposes query, clear, active filters, result count, loading/empty/error and typed intents without owning data fetch. |
| HAUI-NativeKit-I46-C038 | Composition | HAUI-I46-R7 | Standalone shell/header/sidebar/drawer works at desktop/tablet/phone widths, including keyboard overlay dismissal, scroll and focus return. |
| HAUI-NativeKit-I46-C039 | Composition | HAUI-I46-R7, HAUI-I46-R9 | Embedded page renders content/header/actions without a second HA sidebar or navigation shell. |
| HAUI-NativeKit-I46-C040 | Composition | HAUI-I46-R7 | Configuration sections, form rows, descriptions/errors and action bar preserve density, long labels and mobile reflow. |
| HAUI-NativeKit-I46-C041 | Composition | HAUI-I46-R7 | Sections placement supports 12-column spans and reviewed masonry with stable DOM reading order; original plain Grid stays compatible. |
| HAUI-NativeKit-I46-C042 | Composition | HAUI-I46-R7 | Configuration list filters and actions navigate to a detail form with sections and back through app-owned routing using shipped components. |
| HAUI-NativeKit-I46-C043 | Composition | HAUI-I46-R7 | Edit/confirmation reference dialog handles validation, pending/error/retry, long content, focus trap and return in standalone and embedded layouts. |
| HAUI-NativeKit-I46-C044 | HA presentation | HAUI-I46-R8 | Entity picker renders app-supplied grouped/searchable entity data and disabled/unavailable states; selection is only an intent. |
| HAUI-NativeKit-I46-C045 | HA presentation | HAUI-I46-R8 | Area picker renders inert area metadata, empty/missing data and controlled selection with bounded labels. |
| HAUI-NativeKit-I46-C046 | HA presentation | HAUI-I46-R8 | Icon picker uses the documented safe icon/path projection and search contract; arbitrary data does not become executable markup. |
| HAUI-NativeKit-I46-C047 | HA presentation | HAUI-I46-R8 | Tiles/headings/badges render state, units, selection and unavailable presentation using original visual references. |
| HAUI-NativeKit-I46-C048 | HA presentation | HAUI-I46-R8, HAUI-I46-R11 | Domain presentation emits bounded intents; test instrumentation proves no authentication, household API, device operation or persistence is performed by the core. |
| HAUI-NativeKit-I46-C049 | Contexts | HAUI-I46-R9 | Installed same-document consumer receives explicit appearance/locale/direction changes and unmounts without leftover listeners or observers. |
| HAUI-NativeKit-I46-C050 | Contexts | HAUI-I46-R9 | Installed iframe/Ingress consumer accepts an app-validated allowlisted appearance snapshot without parent credentials/state access. |
| HAUI-NativeKit-I46-C051 | Contexts | HAUI-I46-R9 | Standalone installed consumer runs its three reference pages with versioned default theme and no HA runtime/server dependency. |
| HAUI-NativeKit-I46-C052 | Contexts | HAUI-I46-R9 | Malformed, unsupported or stale appearance updates preserve the last accepted state and yield bounded diagnostics under the documented update policy. |
| HAUI-NativeKit-I46-C053 | Contexts | HAUI-I46-R9, HAUI-I46-R11 | Two independent instances retain separate accepted state/events, focus and locale through remount and teardown in supported contexts. |
| HAUI-NativeKit-I46-C054 | Qualification | HAUI-I46-R6, HAUI-I46-R7, HAUI-I46-R8, HAUI-I46-R9, HAUI-I46-R10 | Packed core and all four bindings exercise each new public family, theme assets and three pages through actual installed artifacts. |
| HAUI-NativeKit-I46-C055 | Qualification | HAUI-I46-R2, HAUI-I46-R9, HAUI-I46-R10, HAUI-I46-R11 | Next.js, Nuxt and SvelteKit verify new export server-import, client registration and hydration boundaries, not only framework interoperability. |
| HAUI-NativeKit-I46-C056 | Qualification | HAUI-I46-R10 | Chromium, Firefox and WebKit check 320/360/768/1280px, light/dark, EN/ES, RTL, 200% zoom, focus and scroll; report distinct cases separately from repeated matrix runs. |
| HAUI-NativeKit-I46-C057 | Qualification | HAUI-I46-R10 | Independent HA references identify upstream revision/build, capture context, fonts, device scale, states and intentional differences; authored screenshots cannot be their own originals. |
| HAUI-NativeKit-I46-C058 | Qualification | HAUI-I46-R10 | Real touch/virtual keyboard and Companion contexts receive explicit device/human evidence; absent execution stays pending and blocks the corresponding claim. |
| HAUI-NativeKit-I46-C059 | Qualification | HAUI-I46-R10, HAUI-I46-R11 | All retained baseline/delivery/field/textarea cases and strict full global/per-file coverage and architecture/typing gates remain enabled and pass. |
| HAUI-NativeKit-I46-C060 | Qualification | HAUI-I46-R10, HAUI-I46-R11 | Catalog ownership/generated view, docs, public exports, examples, licences and source-to-artifact identities agree under the original pinned SDK validator. |
| HAUI-NativeKit-I46-C061 | Qualification | HAUI-I46-R10, HAUI-I46-R11 | Documented cohort migration/rollback preserves accepted app state; supported peers widen only with evidence and publication/deployment/adoption are separate observed receipts. |

These 61 new cases are a minimum distinct inventory, not repeated theme/framework executions. Retain all foundation/delivery and other companion cases. Full global and per-authored-file coverage, strict checks, packed consumers, SSR and all existing browser/catalog gates remain mandatory. Independent HA captures are the originals; fixture output cannot establish its own parity. Human/device checks stay pending until actually performed.

## 15. Documentation and discoverability

Keep public contracts, foundation imports, token precedence, contexts, component examples, migration, limitations, reference build and verification evidence discoverable in the existing component/framework/visual guides and README. The new companion itself is the only new file identity fixed at preparation; additional implementation file identities will be declared exactly as create during normal linked-branch design updates before adding/citing them. Do not invent filenames to present future implementation as existing evidence.

| Path | Change |
|---|---|
| specs/native-ui-kit.md | create |
| specs/catalog.json | update |
| specs/CATALOG.md | update |
| specs/README.md | reference |
| specs/shared-ui-foundation.md | reference |
| specs/shared-ui-framework-delivery.md | reference |
| specs/numeric-text-field.md | reference |
| specs/multiline-textarea.md | reference |
| README.md | update |
| docs/component-library.md | update |
| docs/framework-adapters.md | update |
| docs/visual-parity.md | update |
| docs/textarea-contract.md | update |
| packages/core/package.json | update |
| packages/core/src/components/button.ts | update |
| packages/core/src/components/select.ts | update |
| packages/core/src/components/textarea.ts | update |
| packages/core/src/components/layout.ts | update |
| stories/catalog-frame.ts | update |
| tests/storybook/static.test.ts | update |
| tests/storybook/textareas.ts | update |

## 16. Acceptance scenarios

Given a clean install, a standalone app renders coherent HA pages without copying catalog CSS. Given two compatible separately built apps, both mount in either order; an incompatible third preserves them. Given a narrow form, selector text and controls remain contained and usable. Given disclosure, AX resolves the actual panel through every binding. Given multiline editing, HA visuals and all prior Unicode/forms semantics hold. Given supplied HA data, presentation emits intents without device access. Given embedded/iframe/standalone contexts, appearance updates and teardown remain explicit and isolated. All concrete boundaries are defined by the 61-case inventory.

## 17. Requirements traceability

| Requirement | Cases |
|---|---|
| HAUI-I46-R1 | HAUI-NativeKit-I46-C001, HAUI-NativeKit-I46-C002, HAUI-NativeKit-I46-C003, HAUI-NativeKit-I46-C004, HAUI-NativeKit-I46-C005, HAUI-NativeKit-I46-C006, HAUI-NativeKit-I46-C007 |
| HAUI-I46-R2 | HAUI-NativeKit-I46-C008, HAUI-NativeKit-I46-C009, HAUI-NativeKit-I46-C010, HAUI-NativeKit-I46-C011, HAUI-NativeKit-I46-C012, HAUI-NativeKit-I46-C055 |
| HAUI-I46-R3 | HAUI-NativeKit-I46-C013, HAUI-NativeKit-I46-C014, HAUI-NativeKit-I46-C015, HAUI-NativeKit-I46-C016 |
| HAUI-I46-R4 | HAUI-NativeKit-I46-C017, HAUI-NativeKit-I46-C018 |
| HAUI-I46-R5 | HAUI-NativeKit-I46-C019, HAUI-NativeKit-I46-C020 |
| HAUI-I46-R6 | HAUI-NativeKit-I46-C021, HAUI-NativeKit-I46-C022, HAUI-NativeKit-I46-C023, HAUI-NativeKit-I46-C024, HAUI-NativeKit-I46-C025, HAUI-NativeKit-I46-C026, HAUI-NativeKit-I46-C027, HAUI-NativeKit-I46-C028, HAUI-NativeKit-I46-C029, HAUI-NativeKit-I46-C030, HAUI-NativeKit-I46-C031, HAUI-NativeKit-I46-C032, HAUI-NativeKit-I46-C033, HAUI-NativeKit-I46-C034, HAUI-NativeKit-I46-C035, HAUI-NativeKit-I46-C036, HAUI-NativeKit-I46-C037, HAUI-NativeKit-I46-C054 |
| HAUI-I46-R7 | HAUI-NativeKit-I46-C038, HAUI-NativeKit-I46-C039, HAUI-NativeKit-I46-C040, HAUI-NativeKit-I46-C041, HAUI-NativeKit-I46-C042, HAUI-NativeKit-I46-C043, HAUI-NativeKit-I46-C054 |
| HAUI-I46-R8 | HAUI-NativeKit-I46-C044, HAUI-NativeKit-I46-C045, HAUI-NativeKit-I46-C046, HAUI-NativeKit-I46-C047, HAUI-NativeKit-I46-C048, HAUI-NativeKit-I46-C054 |
| HAUI-I46-R9 | HAUI-NativeKit-I46-C039, HAUI-NativeKit-I46-C049, HAUI-NativeKit-I46-C050, HAUI-NativeKit-I46-C051, HAUI-NativeKit-I46-C052, HAUI-NativeKit-I46-C053, HAUI-NativeKit-I46-C054, HAUI-NativeKit-I46-C055 |
| HAUI-I46-R10 | HAUI-NativeKit-I46-C005, HAUI-NativeKit-I46-C006, HAUI-NativeKit-I46-C054, HAUI-NativeKit-I46-C055, HAUI-NativeKit-I46-C056, HAUI-NativeKit-I46-C057, HAUI-NativeKit-I46-C058, HAUI-NativeKit-I46-C059, HAUI-NativeKit-I46-C060, HAUI-NativeKit-I46-C061 |
| HAUI-I46-R11 | HAUI-NativeKit-I46-C012, HAUI-NativeKit-I46-C048, HAUI-NativeKit-I46-C053, HAUI-NativeKit-I46-C055, HAUI-NativeKit-I46-C059, HAUI-NativeKit-I46-C060, HAUI-NativeKit-I46-C061 |

## 18. Implementation sequence

First foundations/coexistence, then reproduced selector/disclosure/textarea corrections, then common primitives and composition, then HA presentation and installed reference consumers. Add contract, shared renderer, all bindings, meaningful tests, original references and docs per increment. Run full retained gates and original SDK catalog validation before review. A green first slice does not complete later milestones.

## 19. Definition of Done

Every requirement and new case has observed acceptance evidence, with all prior inventories retained. Architecture, strict typing, complete coverage, packed/SSR/browser/catalog checks pass. Three full pages and all contexts use shipped components/theme. Independent HA visuals, contrast and upstream identities are reviewed separately. No unperformed manual/device, publication or adoption gate is represented as passed. Specification format, internal/cross-document consistency and reciprocal catalog ownership/paths/generated view pass their checks. Keep the capability proposed/partial until its actual full acceptance.

## 20. References and decisions

Issue and audit observations: https://github.com/vypdev/ha-ui/issues/46 ; related narrower feedback: https://github.com/vypdev/ha-ui/issues/45 . Official frontend reference: https://github.com/home-assistant/frontend/tree/20261028.8 . Retained owners are identified in the section 15 verified path table. Decisions: exact HA default with explicit accessible adaptation; one shared implementation; app-owned operations; separate Sections contract; four-row/no-resize next-cohort textarea default with explicit rows3 retained; compatible bundle coexistence without blindly accepting arbitrary constructors. No later milestone is dropped.

## Home Assistant progress indicator tip theming

### 1. Executive summary

Extend the existing Home Assistant presentation capability with the native themed indicator tip on determinate Progress bars. The implementation and theme contract belong to the shared core, so React, Vue, Svelte, Angular and direct DOM consumers use the same result.

### 2. Problem, current behavior, and evidence

The published prerelease ignores three native theme properties. An installed consumer compared with the pinned Home Assistant component in Chromium, Firefox and WebKit matches all 480 frames without an image, while all 576 frames with a determinate image omit the native tip. The 1,056 pairs cover macOS and Linux ARM64, standalone and a separate-origin iframe.

### 3. Actors, surfaces, and terminology

A theme author supplies the tip image and optional dimensions. An application supplies the existing immutable Progress state. A determinate bar has a known numeric value. Loading adds an activity highlight. Indeterminate progress has no numeric value.

### 4. Goals, non-goals, and fixed invariants

| Requirement | Behavior |
|---|---|
| HAUI-I62-R1 | An installed Progress bar honors the three native CSS indicator tip properties with native paint and normalized placement in LTR and RTL, preserves numeric ARIA and reduced motion, and hides the decorative marker while progress is indeterminate. |

The existing ring scope, adapter API, state normalization and progress lifecycle remain outside this extension.

### 5. Current versus proposed product journey

Applying an existing Home Assistant theme to an integrated surface shows the same themed tip at the same determinate positions. Updating the theme or direction on an existing instance updates its appearance. Switching to unknown progress removes the tip.

### 6. Functional behavior and state model

Position the image on the normalized determinate value divided by the maximum. Reproduce the pinned stock endpoint clamping and the actual RTL placement, including known loading progress. Respect system reduced motion and zero inherited duration. Preserve value and maximum in the existing ARIA surface.

### 7. User-facing configuration

Read the inherited CSS properties `--ha-progress-bar-indicator-highlight-image`, `--ha-progress-bar-indicator-highlight-width` and `--ha-progress-bar-indicator-highlight-height`. Default to no image. Each unset dimension defaults independently to twice the current track height, which is 24 CSS pixels with the stock 12-pixel track. A custom image applies to the bar only through its theme.

### 8. Clean Architecture design

The shared core renders and positions a decorative marker with CSS and the same normalized percentage as the track. Contain its layout so marker positioning cannot introduce scroll overflow. Keep the track clipping, the state model and the framework bindings intact.

### 9. UI/UX and content contract

The marker may paint beyond the track height. The marker is hidden from assistive technology and does not receive pointer input or focus. Known progress retains its accessible label, numeric value, maximum and optional app-supplied value text. Unknown progress omits the numeric value.

### 10. Failure, recovery, and cleanup

With the default theme or a missing image resource the established track is still visible. Switching the theme, removing the image or unmounting the element requires no listener or timer cleanup. A cropped or scrolled consumer must retain its prior scroll dimensions at either determinate endpoint.

### 11. Security, permissions, and privacy

Only CSS supplied by the existing application theme can supply the image. No new JS parsing, permissions, credentials, data collection, user-supplied markup or application network calls are required.

### 12. Observability and operational UX

Record the published or packed archive digest, pin of the original frontend, browser and context for comparisons. Report painted differences with retained representative evidence. No runtime logging is needed.

### 13. Compatibility, migration, rollout, and rollback

Include the hook with the existing Progress family in a matching five-package prerelease. Existing consumers use the same state and markup entry points. Rollback uses the previous matched package set and its theme styles.

### 14. Testing strategy and numeric budget

| Area | Minimum distinct cases | Behaviors/risks covered |
|---|---:|---|
| Common primitives | 1 | Observable scenarios in the case inventory. |
| Total | 1 | Distinct inventory cases; repeated executions do not add cases. |

| Case ID | Area | Requirements | Scenario |
|---|---|---|---|
| HAUI-NativeKit-I46-C062 | Common primitives | HAUI-I62-R1 | Compare installed and pinned original progress tips at start, intermediate values and completion with default and custom dimensions in both directions. Verify independent dimension defaults after changing the track height. Check known loading, unknown progress, theme updates, normal and reduced motion, numeric ARIA and layout containment. |

Retain the existing progress coverage in HAUI-NativeKit-I46-C035. Run installed comparisons in Chromium, Firefox and WebKit and exercise live theme, direction and state changes without remounting. Include standalone and cross-origin frames in the reference qualification. Repeated executions across browsers and appearances keep one distinct case.

### 15. Documentation and discoverability

| Path | Change |
|---|---|
| specs/native-ui-kit.md | update |
| packages/core/src/components/progress.ts | update |
| packages/core/src/cohort.ts | update |
| tests/browser/progress.test.ts | update |
| tests/consumers/progress-visual.ts | update |
| docs/progress-contract.md | update |
| tests/original-controls/upstream/components/progress/ha-progress-bar.ts | reference |

[specs/native-ui-kit.md](native-ui-kit.md) · [packages/core/src/components/progress.ts](../packages/core/src/components/progress.ts) · [packages/core/src/cohort.ts](../packages/core/src/cohort.ts) · [tests/browser/progress.test.ts](../tests/browser/progress.test.ts) · [tests/consumers/progress-visual.ts](../tests/consumers/progress-visual.ts) · [docs/progress-contract.md](../docs/progress-contract.md) · [tests/original-controls/upstream/components/progress/ha-progress-bar.ts](../tests/original-controls/upstream/components/progress/ha-progress-bar.ts)

Document the three theme hooks, default size, state visibility and accessible behavior in the Progress contract.

### 16. Acceptance scenarios

Given a determinate value and a themed image, the original and the installed component agree on the image and placement within the tested range. Given a change of state, locale direction or appearance, the mounted bar updates with the same label and numeric semantics. Given indeterminate progress or an unthemed display, the existing appearance remains. At either endpoint the containing application does not acquire a scrollbar from the decoration.

### 17. Requirements traceability

| Requirement | Cases |
|---|---|
| HAUI-I62-R1 | HAUI-NativeKit-I46-C062 |

### 18. Implementation sequence

Keep the reference source fixed. Add the CSS decoration in the core render path, build the shared artifact, assert semantics in the browser fixture, qualify installed comparisons, then document the theme contract and retain the evidence.

### 19. Definition of Done

Complete strict checks, existing progress scenarios, the new installed case and cross-engine comparisons on the exact candidate. Keep the earlier specification and acceptance evidence. The open device and Companion acceptance conditions for the wider kit remain separate work.

### 20. References and decisions

Reference Home Assistant Core 2026.12.1 and frontend 20261125.5 at commit `da96e343e71a4b6eebcff664a3e6b1eedcc91d48`, Web Awesome version 3.14.0-ha.2 and source blob `734f1146cb81d14b9cca9002e8beca7830b72562`. The unmodified original defines placement, including its RTL behavior. Containment protects the embedding application's layout.
