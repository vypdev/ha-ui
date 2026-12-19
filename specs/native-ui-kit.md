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

## Proposed change: Add Home Assistant cover position to Tile

- Status: Draft
- Catalog capability: shared-ui-foundation

### 1. Executive summary

This update adds a cover-position feature to the existing shared UI foundation contract at `specs/native-ui-kit.md`. An app can compose a capability-gated Tile position control with Open/Stop/Close, using the shared Control slider’s opt-in inverted presentation while retaining semantic values and app-owned commits. Existing requirements and cases in the immutable owner remain in force.

### 2. Problem, current behavior, and evidence

Issue [#52](https://github.com/vypdev/ha-ui/issues/52) reports that the Tile catalog has Open/Stop/Close but no position feature, and the shared Control slider has no inverted fill. The requested outcome is a 0–100 semantic opening percentage, Home Assistant-compatible reversed pointer and painted geometry, and independent composition and ordering of the two cover features. These are issue-reported constraints for the proposed change; this draft does not claim implementation evidence or acceptance. Retain the immutable owner’s existing current-behavior evidence and cases. The approved delta cites existing source paths for the slider and contracts, Tile configuration and editor examples, contract and browser tests, and slider/dashboard documentation; their presence in the inventory does not by itself establish their contents or verification results.

### 3. Actors, surfaces, and terminology

Third-party app authors configure and compose the Tile; users operate it; maintainers own shared component contracts and verification. A position-capable cover is a cover with the Home Assistant `set_cover_position` capability. The position control displays opening percentage from 0 to 100. Open/Stop/Close are independent actions. The app owns accepted state and service calls; the shared UI renders values, previews interaction, and emits committed intents. Inline placement puts the first enabled feature inline and remaining enabled features below; bottom placement puts enabled features below. Vertical layout keeps features below.

### 4. Goals, non-goals, and fixed invariants

Add three focused outcomes under the existing Slider and Tile ownership; preserve every existing owner requirement and case. The slider’s inverted option is opt-in. It mirrors pointer mapping and painted track, grip, and tooltip while preserving semantic keyboard, accessibility, form values, and accepted commits. Tile position is configurable only for covers supporting set-position and composes independently with Open/Stop/Close in inline and bottom modes. Closed, unknown, or omitted position readings display zero; open readings round to integer percent. Unavailable controls are disabled. The UI emits an accepted position intent; only the application performs the service call. Keep configuration, preview state, and persisted dashboard state appropriately isolated, and retain existing Tile YAML round-tripping. Verify reversed coordinates against independent original measurements in LTR and RTL, keyboard and pointer behavior, cancellation and commit counts, feature placement, capability and state handling, compatibility, and app-owned commits. Retain strict coverage, build, and Storybook gates; physical device checks are evidence only when actually performed. Non-goals: the component does not authenticate, access Home Assistant APIs, perform device operations, or own application persistence. Existing shared-ui-foundation boundaries and all unrelated requirements remain unchanged.

| Requirement | Behavior |
| --- | --- |
| HAUI-I52-R1 | An optional inverted Control slider mirrors its pointer and painted geometry while retaining semantic keyboard and form values and accepted commits. |
| HAUI-I52-R2 | Tile offers a capability-gated cover position feature that composes independently with Open/Stop/Close in inline and bottom modes. |
| HAUI-I52-R3 | Verify the new behavior against independent original measurements and retain strict coverage, build and Storybook tests. |

### 5. Current versus proposed product journey

This additive delta extends the retained Tile and Slider journey in `specs/native-ui-kit.md`. An app can configure a position-capable cover, compose its position control independently with Open/Stop/Close, and keep both the preview and accepted position in app-owned state. The slider emits a commit proposal; the app decides whether to accept it and whether to call `set_cover_position`. The shared library does not perform device operations. The preview updates locally and does not change dashboard state when its value changes. `stories/tile-configuration.ts` is the existing configuration and preview surface.

### 6. Functional behavior and state model

Add an opt-in inverted mode to the existing Control slider. It reverses the painted track, grip, tooltip, and pointer-to-position mapping to match Home Assistant cover position while keeping the semantic value in the normal 0–100 range. Native range values, accessible values, form values, Home and End, and keyboard direction retain their established semantic behavior; RTL follows the locale. The visual geometry and pointer mapping must agree at 0, 25, and 100 against independent Home Assistant measurements. Existing slider configuration and regular slider defaults continue to normalize as before. The current state and intent contracts are defined in `packages/core/src/slider-contracts.ts`, and rendering and gesture handling live in `packages/core/src/components/slider.ts`.

Dragging previews values and commits once when the gesture ends; keyboard repeats likewise produce a single accepted commit. Cancellation and disabled input commit nothing. Preserve the existing controlled-state and cancelable-intent flow: the application supplies the accepted value. These observable behaviors are covered by HAUI-CoverPosition-I52-C001, HAUI-CoverPosition-I52-C002, and HAUI-CoverPosition-I52-C003.

Add a Tile cover-position feature gated by the cover's set-position capability. Keep its configuration independent from Open/Stop/Close, and clear incompatible settings when the selected entity changes domain. Closed or unknown covers and covers with omitted position present zero; open readings round to an integer percentage. Disable the position control when the entity or control is unavailable. An accepted value remains an application decision and only the application invokes the Home Assistant service. Preserve existing Tile YAML round-tripping, and ensure the new options save and reload independently. HAUI-CoverPosition-I52-C004, HAUI-CoverPosition-I52-C005, and HAUI-CoverPosition-I52-C007 define these behaviors.

When both cover features are enabled, bottom placement displays them below the Tile in configured order. Inline placement puts the first enabled feature in the inline slot and the remaining feature below. Vertical layout keeps features below. HAUI-CoverPosition-I52-C006 defines the placement behavior. Existing dashboard guidance describes the slots and app-owned cover intents in `docs/dashboard-contract.md`; the slider contract is documented in `docs/slider-contract.md`.

### 7. User-facing configuration

Expose cover position as an optional feature in the existing Tile editor, gated by the selected cover's set-position capability. Keep its setting independent from the existing Open/Stop/Close setting, and preserve each setting through preview edits, save, and reload. The editor preview may show changing position values without mutating dashboard state. Keep the existing inline and bottom feature-placement choice, applying the defined ordering when both cover features are enabled; vertical layout keeps them below. Preserve existing configuration and YAML compatibility. These editor and round-trip expectations are specified by HAUI-CoverPosition-I52-C004, HAUI-CoverPosition-I52-C006, and HAUI-CoverPosition-I52-C007. The current editor and preview are implemented in `stories/tile-configuration.ts`.

### 8. Clean Architecture design

Extend the existing pure slider state contract with an opt-in inversion setting, validating it alongside the current bounded slider presentation data. Implement only the visual and pointer-coordinate inversion in the shared core renderer; preserve semantic values, native range accessibility and form behavior, and existing controlled commit bindings. Framework adapters continue to forward the same slider state and commits. The app maps an accepted position commit to its service operation; neither the core component nor the Tile preview owns transport or persistence. `packages/core/src/slider-contracts.ts`, `packages/core/src/components/slider.ts`, and `docs/slider-contract.md` are the relevant contract, renderer, and public documentation.

Compose the position control through the existing Tile feature slots and keep its configuration and preview state in the existing Tile example. Verify that an app can consume the same slider state and commit through existing framework bindings, and that strict checks, retained regression cases, coverage, build, and Storybook gates are exercised. Record physical-device checks only when performed. HAUI-CoverPosition-I52-C008 defines this qualification outcome; it does not make an unperformed device check a passing result.

### 9. UI/UX and content contract

The optional cover-position control presents semantic opening percentage from 0 to 100. Inverted Control rendering reverses the painted track, grip, tooltip, and pointer-coordinate mapping to match the independent Home Assistant reference in both LTR and RTL; the input value and accessible value remain semantic. Home and End reach semantic endpoints, and arrow direction follows the locale. Drag and keyboard-repeat previews update controlled presentation state; an accepted gesture commits once, while cancellation and disabled input commit nothing. Preserve the existing slider interaction and form contract in `docs/slider-contract.md`.

Offer cover position only for a cover with set-position capability. Keep it independently configurable from Open/Stop/Close. Closed, unknown, and omitted-position readings present zero; open readings round to integer percent. Disable unavailable controls. Feature ordering follows the existing Tile placement choices: when both are enabled, below placement puts both below; inline placement puts the first enabled feature inline and the remainder below; vertical layout keeps features below. Preserve existing labels, accessible naming, focus behavior, and responsive operation. The editor and YAML round-trip both settings independently, and preview edits do not change dashboard state. Feature requests and accepted values remain app-owned; apply only accepted position through the application adapter for `set_cover_position`. The composition contract is documented in `docs/dashboard-contract.md`.

### 10. Failure, recovery, and cleanup

Invalid or incompatible slider configuration retains the existing accepted state and normalization behavior. Pointer cancellation, disabled input, or rejected controlled proposals do not commit a cover position; stale or canceled previews must not be presented as accepted. When the entity is unavailable, disable position interaction and do not emit a commit. If the application rejects or fails to apply an accepted request, the application retains responsibility for reporting its state and recovery; the shared control performs no automatic service call or retry. Switching the Tile editor to a non-cover clears incompatible cover settings, while preserving valid existing configuration and independently valid features. Closing or disconnecting UI follows the retained owner cleanup contract for focus, listeners, and positioning.

### 11. Security, permissions, and privacy

The slider and Tile receive inert presentation state and emit typed requests only. They do not authenticate, access Home Assistant APIs, issue service calls, or persist entity state. The application validates capability and authorization and owns any adapter that maps an accepted position to `set_cover_position`. Keep preview values isolated from dashboard state, avoid placing private entity data in diagnostics, and preserve the retained owner’s bounded-state and literal-data rules.

### 12. Observability and operational UX

Expose the accepted semantic percentage to the input’s accessibility and form semantics even when its visual direction is inverted. Keep preview values distinguishable from accepted values through the existing controlled-state contract. Applications own operational reporting of request success, rejection, or unavailability; the component emits no hidden telemetry and makes no claim that a service operation succeeded. Verification compares track, grip, and tooltip at 0, 25, and 100 against independent original measurements in LTR and RTL, and checks pointer mapping, keyboard direction/endpoints, commit counts, cancellation, and disabled behavior. Preserve the retained strict, coverage, build, and Storybook gates; physical device checks are evidence only when actually performed.

### 13. Compatibility, migration, rollout, and rollback

This is additive to the existing shared slider and Tile contracts. Existing Tile YAML and defaults continue to normalize and round-trip; the new position option and Open/Stop/Close remain independently represented. Existing applications retain ownership of accepted state and service operations, and existing regular slider behavior remains unchanged. Add the option only for capability-qualified covers; changing the configured entity to another domain clears incompatible settings. Keep inline and bottom composition compatible with existing feature placement, with vertical layout placing features below. Update the slider and dashboard contracts and the Tile editor, preview, and YAML behavior together. Rollback removes the optional feature while preserving existing Tile configuration and app-owned data; no migration or persisted device change is introduced by the component.

### 14. Testing strategy and numeric budget

Retain the existing 61-case inventory and its coverage, build, browser, catalog, and Storybook gates. Add eight distinct cases for this delta, for a minimum of 69 total; repeated theme or browser runs do not add cases. The new cases cover inverted-slider semantics and geometry, pointer and keyboard commit behavior, capability-gated Tile configuration, cover state normalization, independent feature placement, YAML compatibility, and app-owned commits. Use independent original Home Assistant measurements for the reversed coordinates at 0, 25, and 100 in LTR and RTL; authored output is not its own reference. Preserve strict coverage and all retained regression cases. The selected package declares `pnpm check`, `pnpm test`, `pnpm build`, and `pnpm test:storybook`; `pnpm test` includes coverage, while the Storybook test is a separate script. These declarations establish available invocations, not execution or acceptance. The precise added checks and their results remain to be verified during implementation. Do not claim physical-device or Companion results unless recorded when performed. Relevant existing test locations include `tests/contracts/slider.test.ts`, `tests/browser/slider.test.ts`, `tests/tile-configuration.test.ts`, and `tests/browser/section-card-editor.test.ts`.

| Area | Minimum distinct cases | Behaviors/risks covered |
|---|---:|---|
| Slider | 3 | Observable scenarios in the case inventory. |
| Tile | 4 | Observable scenarios in the case inventory. |
| Qualification | 1 | Observable scenarios in the case inventory. |
| Total | 8 | Distinct inventory cases; repeated executions do not add cases. |

| Case ID | Area | Requirements | Scenario |
| --- | --- | --- | --- |
| HAUI-CoverPosition-I52-C001 | Slider | HAUI-I52-R1 | An inverted Control slider retains the normal semantic 0–100 form and accessibility value. Existing configuration and all regular slider defaults still normalize. |
| HAUI-CoverPosition-I52-C002 | Slider | HAUI-I52-R1, HAUI-I52-R3 | At 0, 25 and 100 the track, grip and tooltip match the reversed coordinates of the independent HA reference in LTR and RTL. Pointer positions map to those semantic percentages. |
| HAUI-CoverPosition-I52-C003 | Slider | HAUI-I52-R1 | Home and End reach the semantic endpoints, and arrow direction follows the locale. Drag previews and keyboard repeats commit once, while cancellation and disabled input commit zero times. |
| HAUI-CoverPosition-I52-C004 | Tile | HAUI-I52-R2 | The position control is configured only for a cover with the set-position capability. Open/Stop/Close may be enabled independently. Switching to another domain clears incompatible settings. |
| HAUI-CoverPosition-I52-C005 | Tile | HAUI-I52-R2 | Closed and unknown covers, or covers with omitted position, show zero. Open readings round to integer percent, unavailable controls are disabled, and only the application applies an accepted position. |
| HAUI-CoverPosition-I52-C006 | Tile | HAUI-I52-R2, HAUI-I52-R3 | Both features may be below in order. With inline placement the first enabled feature is inline and the remainder is below. Vertical keeps features below. |
| HAUI-CoverPosition-I52-C007 | Tile | HAUI-I52-R2 | Existing Tile YAML round-trips. Adding, saving and reloading the new feature preserves both options independently, with preview value changes isolated from the dashboard. |
| HAUI-CoverPosition-I52-C008 | Qualification | HAUI-I52-R1, HAUI-I52-R2, HAUI-I52-R3 | An app consumes the same slider state and commits via the existing framework bindings. Strict checks, retained regression cases and the existing coverage/Storybook gates are exercised; physical device checks are recorded only when performed. |

### 15. Documentation and discoverability

Extend the existing slider and dashboard public contract documentation with the inverted Control option, its semantic value and commit behavior, the cover-position adapter contract, capability gating, feature ordering, and YAML/editor compatibility. Keep examples aligned with implementation and contract tests. The selected owner already identifies the slider and dashboard contract guides; the proposed update inventory also names `docs/slider-contract.md`, `docs/dashboard-contract.md`, `stories/tile-configuration.ts`, and `stories/section-card-editor.example.ts`. Their navigation and final links must be generated from the declared inventory and selected publication directory. The inventory declares updates to existing files; it does not establish that the proposed behavior is implemented.

| Path | Change |
| --- | --- |
| specs/native-ui-kit.md | update |
| packages/core/src/components/slider.ts | update |
| packages/core/src/slider-contracts.ts | update |
| stories/tile-configuration.ts | update |
| stories/section-card-editor.example.ts | update |
| tests/contracts/slider.test.ts | update |
| tests/browser/slider.test.ts | update |
| tests/tile-configuration.test.ts | update |
| tests/browser/section-card-editor.test.ts | update |
| docs/slider-contract.md | update |
| docs/dashboard-contract.md | update |

[specs/native-ui-kit.md](native-ui-kit.md) · [packages/core/src/components/slider.ts](../packages/core/src/components/slider.ts) · [packages/core/src/slider-contracts.ts](../packages/core/src/slider-contracts.ts) · [stories/tile-configuration.ts](../stories/tile-configuration.ts) · [stories/section-card-editor.example.ts](../stories/section-card-editor.example.ts) · [tests/contracts/slider.test.ts](../tests/contracts/slider.test.ts) · [tests/browser/slider.test.ts](../tests/browser/slider.test.ts) · [tests/tile-configuration.test.ts](../tests/tile-configuration.test.ts) · [tests/browser/section-card-editor.test.ts](../tests/browser/section-card-editor.test.ts) · [docs/slider-contract.md](../docs/slider-contract.md) · [docs/dashboard-contract.md](../docs/dashboard-contract.md)

### 16. Acceptance scenarios

The inverted Control slider keeps semantic 0–100 values for forms and accessibility while reversing pointer mapping and painted track, grip, and tooltip geometry against independent Home Assistant measurements at 0, 25, and 100 in both directions. Home and End reach semantic endpoints, arrows follow locale direction, and a drag or keyboard repeat previews changes and commits once; cancellation and disabled input commit nothing. These observable refinements are defined by HAUI-CoverPosition-I52-C001, HAUI-CoverPosition-I52-C002, and HAUI-CoverPosition-I52-C003.

A Tile exposes position only for a cover with set-position capability. Open/Stop/Close remains independently selectable; switching domain clears incompatible settings. Closed, unknown, and omitted position read as zero; open readings round to integer percent, unavailable controls are disabled, and only the application applies an accepted position. Both features can be ordered below, or the first enabled feature can occupy inline placement with the remainder below; vertical layout keeps features below. Existing YAML round-trips, both options persist independently through save and reload, and preview edits do not change dashboard state. These refinements are defined by HAUI-CoverPosition-I52-C004, HAUI-CoverPosition-I52-C005, HAUI-CoverPosition-I52-C006, and HAUI-CoverPosition-I52-C007. An app consumes the same slider state and commits through existing framework bindings; strict checks, retained regression cases, coverage, and Storybook gates are exercised, with physical device evidence recorded only if performed, as defined by HAUI-CoverPosition-I52-C008.

### 17. Requirements traceability

HAUI-I52-R1 is exercised by HAUI-CoverPosition-I52-C001, HAUI-CoverPosition-I52-C002, HAUI-CoverPosition-I52-C003, and HAUI-CoverPosition-I52-C008: together they verify semantic values, reversed measured geometry and pointer mapping, keyboard and commit behavior, and consumption through framework bindings. HAUI-I52-R2 is exercised by HAUI-CoverPosition-I52-C004, HAUI-CoverPosition-I52-C005, HAUI-CoverPosition-I52-C006, HAUI-CoverPosition-I52-C007, and HAUI-CoverPosition-I52-C008: together they verify capability gating, independent features, state normalization, placement, persistence, preview isolation, and app-owned application. HAUI-I52-R3 is exercised by HAUI-CoverPosition-I52-C002, HAUI-CoverPosition-I52-C006, and HAUI-CoverPosition-I52-C008: these cover independent original measurements, placement behavior, and retained strict, coverage, build, and Storybook verification expectations. Existing case definitions and ownership remain as retained in `specs/native-ui-kit.md`; these delta cases do not replace them.

| Requirement | Cases |
|---|---|
| HAUI-I52-R1 | HAUI-CoverPosition-I52-C001, HAUI-CoverPosition-I52-C002, HAUI-CoverPosition-I52-C003, HAUI-CoverPosition-I52-C008 |
| HAUI-I52-R2 | HAUI-CoverPosition-I52-C004, HAUI-CoverPosition-I52-C005, HAUI-CoverPosition-I52-C006, HAUI-CoverPosition-I52-C007, HAUI-CoverPosition-I52-C008 |
| HAUI-I52-R3 | HAUI-CoverPosition-I52-C002, HAUI-CoverPosition-I52-C006, HAUI-CoverPosition-I52-C008 |

### 18. Implementation sequence

1. Extend the existing shared slider contract and renderer with an opt-in inverted Control mode. Preserve the semantic 0–100 value, native form and accessibility values, controlled-state behavior, and existing accepted-commit contract. Verify regular defaults and configuration normalization remain compatible. The retained owner is `specs/native-ui-kit.md`; the planned implementation references are `packages/core/src/slider-contracts.ts` and `packages/core/src/components/slider.ts`.
2. Add independent slider contract and browser coverage for reversed track, grip, tooltip, and pointer coordinates at 0, 25, and 100 in LTR and RTL, using independent Home Assistant reference measurements. Check semantic keyboard endpoints and locale arrow direction; previews and keyboard repeats commit once, while cancellation and disabled input commit zero times. Planned test paths are `tests/contracts/slider.test.ts` and `tests/browser/slider.test.ts`.
3. Add the capability-gated cover-position Tile option alongside independently configurable Open/Stop/Close controls. Keep the application as the owner of accepted position and service calls. Define closed, unknown, omitted, and unavailable readings, integer rounding for open readings, disabled unavailable controls, incompatible-domain cleanup, and feature ordering for inline and bottom placements. Keep vertical features below. Planned composition and editor updates are `stories/tile-configuration.ts` and `stories/section-card-editor.example.ts`; planned Tile and editor coverage is `tests/tile-configuration.test.ts` and `tests/browser/section-card-editor.test.ts`.
4. Check existing Tile YAML round-tripping and that adding, saving, and reloading position preserves both feature options independently. Confirm preview changes do not mutate dashboard state. Document the slider and dashboard contracts in `docs/slider-contract.md` and `docs/dashboard-contract.md`, and qualify that consumers use the same slider state and commit through existing framework bindings.
5. Integrate with the retained owner’s existing cases and gates. Strict checks, retained regression cases, coverage, build, and Storybook outcomes remain required; do not treat structural counts as semantic completeness or report physical-device checks as performed unless evidence records them. The concrete invocation and prerequisites for SDK specification/catalog validation remain unverified in this selected source view.

### 19. Definition of Done

- [ ] All three added requirements have concrete acceptance evidence and reciprocal mappings to the cases that exercise them; every case lists only requirements it actually exercises. Preserve all existing owner requirements and cases, including the 61 retained cases, without changing their definitions. The eight distinct additions retain their supplied identities and assertions; for example, `HAUI-CoverPosition-I52-C002` checks independent reference geometry and pointer mapping across the specified values and directions.
- [ ] The inverted slider retains semantic form, accessibility, keyboard, and accepted-commit behavior while only its painted and pointer geometry is reversed; regular slider defaults and configuration remain compatible.
- [ ] Tile position is gated by cover domain and set-position capability, composes independently with Open/Stop/Close, and satisfies the specified unavailable-state, rounding, placement, ordering, YAML, and preview-isolation behavior. Only the application applies an accepted position.
- [ ] Strict checks, retained regression coverage, build, Storybook tests, and the specified coverage outcomes pass. Independent original measurements support parity claims; device checks are recorded as pending unless actually performed. A command declaration alone is not evidence that a check ran or passed.
- [ ] The specification satisfies the required format; internal and cross-document consistency is checked; reciprocal catalog ownership, paths, and evidence agree with the generated view. The concrete invocation and prerequisites for SDK specification/catalog validation remain unverified here; no unverified invocation is a required step.
- [ ] Keep publication and ownership constraints in invariants and validation evidence, not as additional product goals or invented cases. Structural counts and reciprocal mappings establish inventory consistency only; they do not prove behavioral completeness or executed acceptance. Keep the capability proposed/partial until actual full acceptance is evidenced.

### 20. References and decisions

- Issue: https://github.com/vypdev/ha-ui/issues/52. This delta updates the immutable selected owner at `specs/native-ui-kit.md`, revision `97edc49602d902e54b8b3a34a0b8bf6b674bc091`; the existing owner and its cases remain authoritative.
- Upstream references supplied with the issue: [Tile cover position](https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/lovelace/card-features/hui-cover-position-card-feature.ts), [slider rendering and input](https://github.com/home-assistant/frontend/blob/20261125.4/src/components/ha-control-slider.ts), and [Tile feature layout](https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/lovelace/card-features/common/feature-layout.ts). Treat these as behavioral references for independent comparison; they are outside the selected repository source.
- Decisions: extend the existing shared Control slider with an opt-in inverted rendering mode; retain semantic percentage, keyboard, accessibility, form, and commit contracts; gate cover position on set-position capability; keep position and Open/Stop/Close options independent; and leave service calls and accepted state with the application. Use the supplied independent measurements and preserve the specified inline/bottom feature ordering.
- The supplied implementation and evidence paths are prospective updates, not claims about installed behavior: `packages/core/src/components/slider.ts`, `packages/core/src/slider-contracts.ts`, `stories/tile-configuration.ts`, `stories/section-card-editor.example.ts`, `tests/contracts/slider.test.ts`, `tests/browser/slider.test.ts`, `tests/tile-configuration.test.ts`, `tests/browser/section-card-editor.test.ts`, `docs/slider-contract.md`, and `docs/dashboard-contract.md`.
- Physical mobile/Companion qualification and existing focus reference differences remain outside this bounded delta and stay subject to the overall library acceptance gates.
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

## Proposed change: Add HA-style illustrated choices for Tile feature editing

- Status: Draft
- Catalog capability: shared-ui-foundation

### 1. Executive summary

This update adds an HA-style illustrated choice control to the shared native UI kit and a Tile editor consuming example. The retained owner remains `specs/native-ui-kit.md` at immutable revision `3f9fcf665ebc9297252ffab803af9abf9f1551c8`; this delta does not replace its existing contract or cases. Full Tile parity acceptance remains in issue #229.

### 2. Problem, current behavior, and evidence

The issue describes a Tile feature editor reference with a brightness switch and feature-position combo box, while Home Assistant uses an Add feature menu, a removable feature row, and illustrated Bottom/Inline choices. It reports that at 412×828 the native brightness form measures 683.49 CSS px versus 504.5 CSS px in the packed reference. Current RadioGroup card options do not accept illustrations. The broader visual qualification and current native Chrome measurements at 390×723, 412×828, and 412×514 remain with #229. These measurements and current-behavior claims come from the issue narrative; selected-source implementation evidence was not inspected.

### 3. Actors, surfaces, and terminology

The shared control is a controlled, exclusive choice control implemented in Core and exposed through thin React, Vue, Angular, and Svelte bindings. It is intended for third-party applications that need HA-style visual choices without copying private Home Assistant internals or replacing accessible controls with ad hoc markup. The Tile editor is a native-kit reference consuming example; the application owns its draft state, and entity data stays inert.

### 4. Goals, non-goals, and fixed invariants

Goals are to provide labelled illustrated choices with descriptions and optional light and dark images, native SelectBox geometry and behavior, RTL support, disabled states, and keyboard interaction; and to demonstrate the control in a Tile editor with an Add feature menu, removable feature row, and illustrated Bottom/Inline selector. Selection is exclusive only. This extends the shared radio-group family; it does not add multiple selection.

The consuming application supplies the active light or dark appearance explicitly and may update it while the control is mounted. In dark appearance, use `src_dark` when available; otherwise reuse the single supplied image. Do not query private Home Assistant theme state. Images are decorative and have empty alternative text. If an optional image is absent or fails to load, hide it while keeping the label, description, selection control, and usable card visible.

Expose one radio-group label and named radio options. Keep each option's label and description available to assistive technology. Use native radio semantics with arrow keys and Space; announce an accepted selection through control state. A canceled or stale request retains the prior accepted value. A disabled whole control leaves the tab order and does not request selection. A disabled option is skipped during keyboard selection. If an accepted value becomes disabled, keep it visibly selected with disabled styling until the application supplies another accepted value; do not silently select another option or submit the disabled value as a form entry.

The Tile editor remains a consuming reference example, and #229 retains full Tile parity acceptance.

| Requirement | Behavior |
| --- | --- |
| HAUI-I231-R1 | Provide a reusable controlled illustrated choice control in Core and React, Vue, Angular, and Svelte bindings, supporting exclusive selection, labels, descriptions, optional light and dark images, native SelectBox geometry and behavior, RTL, disabled states, and keyboard interaction. |
| HAUI-I231-R2 | Provide a Tile editor consuming example with application-owned draft state, an Add feature menu, a removable feature row, and illustrated Bottom and Inline choices. |

### 5. Current versus proposed product journey

Today, the native-kit Tile editor reference presents feature position as a combo box alongside a brightness switch. The proposed reference adds an “Add feature” menu, a removable feature row, and illustrated “Bottom” and “Inline” choices. At 412×828, the issue reports a 683.49 CSS px native brightness form versus a 504.5 CSS px packed reference. These measurements motivate the delta; full Tile parity and the broader visual qualification remain in issue #229.

An application opens the Tile editor and owns the draft. It adds a feature from the menu, changes its placement using the illustrated exclusive choices, and removes the feature from its row. The shared control exposes accepted selection state; the consuming application decides whether and when to apply edits. Entity data remains inert. The consuming reference is exercised at 390×723, 412×828, and 412×514.

### 6. Functional behavior and state model

Extend the shared radio-group family with a controlled illustrated choice control in Core and thin React, Vue, Angular, and Svelte bindings. Options have a label, description, and optional light and dark images. Selection is exclusive. Match native SelectBox geometry and selection, disabled, keyboard, and RTL behavior.

The application supplies the accepted value and active light or dark appearance, and may update appearance while the control is mounted. In dark appearance, use `src_dark` when available; otherwise use the single supplied image. Images are decorative and have empty alternative text. If an image is missing or fails to load, hide it and keep the label, description, selection control, and usable card visible.

Expose one radio-group label and named radio options. Keep each option’s label and description available to assistive technology. Use native radio semantics, arrow keys, and Space. Reflect and announce only the accepted selection. A canceled or stale request retains the prior accepted value. A disabled whole control leaves the tab order and does not request selection; a disabled option is skipped during keyboard selection. If the accepted value becomes disabled, keep it visibly selected with disabled styling until the application supplies another accepted value. Do not silently select another option or submit the disabled value as a form entry.

The Tile consuming example composes shared components for its Add feature menu and removable feature row, and uses the illustrated control for Bottom and Inline placement. The application owns the draft and applies accepted edits. Keep full Tile parity acceptance in #229. The shared-control behavior and bindings are verified by HAUI-NativeKit-I231-C001; the consuming form and its three viewport sizes are verified by HAUI-NativeKit-I231-C002.

### 7. User-facing configuration

The consuming application configures the option set, labels, descriptions, optional light and dark image sources, controlled accepted value, disabled states, and active appearance. The control does not infer private Home Assistant theme state. The application can update appearance without remounting. In dark appearance, prefer the dark source when provided and fall back to the single image otherwise. Image failure does not disable or remove an option. Tile placement offers the exclusive Bottom and Inline choices; draft ownership and application remain with the consuming application.

### 8. Clean Architecture design

Add illustrated choices to the existing shared radio-group capability: Core owns reusable selection semantics and the framework bindings remain thin adapters for React, Vue, Angular, and Svelte. Keep accepted-value state controlled by the consumer. Appearance, option content, and disabled state enter through the public control contract; selection requests return to the consumer, which accepts or cancels them. Keep entity data inert.

The native-kit Tile editor is a consuming reference, not a second owner of selection policy. Compose the shared control with shared menu and removable-row components, while the application owns draft state and applies accepted edits. Preserve the existing native-kit contract and cases; this is an additive delta to `specs/native-ui-kit.md`.

### 9. UI/UX and content contract

The control presents one labeled radio group of exclusive illustrated choices. Each option exposes its label and description to assistive technology; its image is decorative and has empty alternative text. Use native radio semantics, arrow keys, and Space. Keep the control controlled: user interaction requests a selection, while the application-provided value remains authoritative. If a request is canceled or stale, retain the previously accepted value. Apply native SelectBox geometry and behavior, including RTL layout and visible focus and disabled states. An absent or failed image is hidden while the label, description, selection control, and usable card remain visible. In light appearance, use the light image; in dark appearance, use `src_dark` when supplied and otherwise reuse the single image. The consuming application supplies and may update appearance while the control is mounted; do not read private Home Assistant theme state. A disabled whole control leaves the tab order and does not request selection. A disabled option is skipped during keyboard selection. If an accepted value becomes disabled, keep it visibly selected with disabled styling until the application provides another accepted value; do not silently select another option or submit the disabled value as a form entry. These refinements belong to the retained native-kit contract and the new shared-control case, HAUI-NativeKit-I231-C001.

The Tile reference consuming form uses application-owned draft state, an Add feature menu, a removable feature row, and illustrated Bottom and Inline choices in place of the feature-position combo box. The consuming form should be evaluated at 390×723, 412×828, and 412×514. Its broader visual parity remains governed by issue #229. The reference composition is covered by HAUI-NativeKit-I231-C002.

### 10. Failure, recovery, and cleanup

If an image is missing or fails to load, hide it without breaking the option card or obscuring its accessible label and description. A stale or canceled controlled-selection request leaves the last accepted value intact. The application remains responsible for draft updates and recovery in the Tile reference; removing a feature row or changing its position must not transfer draft ownership to the shared control. Do not silently replace an accepted option that becomes disabled.

### 11. Security, permissions, and privacy

Keep entity data inert in the Tile reference and leave draft ownership with the consuming application. The control receives the active appearance explicitly and must not query private Home Assistant theme state. Decorative images carry no alternative text; labels and descriptions remain exposed through the radio group and named options.

### 12. Observability and operational UX

Selection feedback is the accepted controlled value rendered by the radio state. Preserve the prior accepted value when an interaction request is canceled or stale. Image failure is handled locally by hiding the image while retaining a usable choice. No additional operational telemetry is required by this delta.

### 13. Compatibility, migration, rollout, and rollback

Publish the reusable illustrated choice control in Core and the React, Vue, Angular, and Svelte bindings as thin adapters. The Tile editor remains a native-kit reference consuming example; full Tile parity acceptance stays with #229. This is an exclusive-selection extension of the shared radio-group family, not a multiple-selection control. The immutable retained owner remains `specs/native-ui-kit.md`; this delta adds the controlled illustrated-choice contract and consuming example.

### 14. Testing strategy and numeric budget

Count the two supplied cases: one shared-control case and one Tile reference case, for a total of two. Check that the shared control exposes exclusive selection, labels and descriptions, optional light and dark imagery, RTL, disabled behavior, keyboard interaction, and bindings for React, Vue, Angular, and Svelte. Check the Tile reference at 390×723, 412×828, and 412×514, including app-owned draft state, the Add feature menu, a removable feature row, and illustrated Bottom/Inline choices. Full Tile parity acceptance remains in #229.

| Area | Minimum distinct cases | Behaviors/risks covered |
|---|---:|---|
| shared control | 1 | Observable scenarios in the case inventory. |
| Tile reference | 1 | Observable scenarios in the case inventory. |
| Total | 2 | Distinct inventory cases; repeated executions do not add cases. |

| Case ID | Area | Requirements | Scenario |
| --- | --- | --- | --- |
| HAUI-NativeKit-I231-C001 | shared control | HAUI-I231-R1 | Verify Core selection, images, theme, RTL, disabled and keyboard behavior, and the React, Vue, Angular, and Svelte bindings. |
| HAUI-NativeKit-I231-C002 | Tile reference | HAUI-I231-R1, HAUI-I231-R2 | Verify the Tile consuming form at 390×723, 412×828, and 412×514 with the application owning the draft, Add feature menu, removable feature row, and illustrated Bottom/Inline selector. Keep full Tile parity acceptance in #229. |

### 15. Documentation and discoverability

Update the owning `specs/native-ui-kit.md` with the reusable illustrated choice control and its Tile consuming example. The Tile editor remains a native-kit reference example; #229 retains full Tile parity acceptance. Keep entity data inert and draft state application-owned. Expose one radio-group label and named radio options; labels and descriptions remain available to assistive technology, while images are decorative. The consuming application supplies and can update light or dark appearance. In dark appearance, use `src_dark` when available and otherwise reuse the supplied image. If an image is missing or fails to load, hide it while keeping the card and its usable controls visible. Whole-control disabled state removes it from tab order; disabled options are skipped for keyboard selection. If an accepted value becomes disabled, keep it visibly selected with disabled styling until the application provides another accepted value; do not silently select a replacement or submit the disabled value. A canceled or stale request retains the prior accepted value. The specification provides format, consistency, and reciprocal ownership outcomes in its publication constraints; concrete verification invocation remains unverified.

| Path | Change |
| --- | --- |
| specs/native-ui-kit.md | update |

[specs/native-ui-kit.md](native-ui-kit.md)

### 16. Acceptance scenarios

Verify the shared control in Core and the React, Vue, Angular, and Svelte bindings. Exercise exclusive selection, labels and descriptions, optional light and dark images, appearance changes while mounted, RTL, disabled control and option behavior, and radio keyboard interaction using arrow keys and Space. Confirm accepted selection is reflected in control state, while canceled or stale requests retain the prior accepted value. Confirm absent or failed decorative images do not hide the label, description, selection control, or usable card.

Verify the Tile reference form at 390×723, 412×828, and 412×514. Confirm the application owns draft state, an Add feature menu is available, a feature row can be removed, and the feature-position selector presents illustrated Bottom and Inline choices. Keep full Tile parity acceptance in #229.

### 17. Requirements traceability

`HAUI-I231-R1` is exercised by the shared-control behavior and by the Tile reference’s illustrated selector. `HAUI-I231-R2` is exercised by the Tile reference behavior covering application-owned draft state, the Add feature menu, removable feature row, and illustrated Bottom/Inline choices. The two supplied cases jointly cover both requirements; the shared-control case covers R1, and the Tile reference case covers R1 and R2.

| Requirement | Cases |
|---|---|
| HAUI-I231-R1 | HAUI-NativeKit-I231-C001, HAUI-NativeKit-I231-C002 |
| HAUI-I231-R2 | HAUI-NativeKit-I231-C002 |

### 18. Implementation sequence

1. Extend the shared radio-group family with a controlled illustrated choice contract in Core, then expose it through the React, Vue, Angular, and Svelte bindings. Preserve exclusive accepted-value state and native SelectBox geometry, selection, disabled, and keyboard behavior. Keep the application responsible for accepted values and draft state; do not make the control or Tile example own entity data.
2. Add focused shared-control coverage for labels, descriptions, optional light and dark decorative images, explicit appearance changes, RTL, whole-control and option disabled behavior, keyboard selection, canceled or stale requests, and all four bindings. Confirm a missing or failed image leaves the option usable and its text available, and that disabled accepted values remain visibly selected until the application supplies another value.
3. Compose the Tile reference example from shared components: an Add feature menu, removable feature row, and illustrated Bottom/Inline selector. Keep draft state application-owned and exercise the consuming form at 390×723, 412×828, and 412×514. Retain the current owner and its acceptance cases; full Tile parity and the broader visual qualification remain with issue #229.
4. Check the specification’s requirement-to-case mappings and consistency with its owner and generated catalog view. The concrete invocation and prerequisites for the SDK specification/catalog validation remain unverified in this selected source view. Do not treat a declared command or structural inventory counts as proof that validation ran or that behavior is accepted.

### 19. Definition of Done

- [ ] The controlled illustrated choice control provides exclusive selection in Core and React, Vue, Angular, and Svelte bindings, with labels, descriptions, optional light/dark images, native SelectBox geometry and behavior, explicit appearance updates, RTL, disabled states, and keyboard interaction.
- [ ] Missing or failed decorative images do not remove or disable an option. The radio group and options expose accessible names and descriptions; arrow keys and Space follow native radio behavior. Canceled or stale requests retain the prior accepted value. A disabled whole control leaves the tab order; a disabled option is skipped; an already accepted value that becomes disabled stays visibly selected until the application provides another accepted value, and is not submitted as a form entry.
- [ ] The Tile reference consuming example keeps draft state with the application and provides the Add feature menu, removable feature row, and illustrated Bottom/Inline selector at 390×723, 412×828, and 412×514. Full Tile parity acceptance remains in issue #229.
- [ ] `HAUI-NativeKit-I231-C001` and `HAUI-NativeKit-I231-C002` have concrete acceptance evidence and reciprocal mappings to the requirements they exercise. Existing owner requirements and cases remain authoritative; inventory counts and mappings establish structural consistency only, not behavioral completeness or executed acceptance.
- [ ] The specification satisfies the required format; internal and cross-document consistency is checked; reciprocal catalog ownership, paths, and evidence agree with the generated view. The concrete invocation and prerequisites for SDK specification/catalog validation remain unverified in this selected source view; no unverified invocation is a required step.

### 20. References and decisions

- Issue: https://github.com/vypdev/ha-ui/issues/231. This delta updates the immutable selected owner at `specs/native-ui-kit.md`, revision `3f9fcf665ebc9297252ffab803af9abf9f1551c8`; the existing owner and its cases remain authoritative.
- Related issue: https://github.com/vypdev/ha-ui/issues/229 owns full Tile parity acceptance and the broader visual qualification.
- Decisions: add exclusive illustrated choices to the shared radio-group family; publish the control through Core and the four framework bindings; require the consuming application to provide and update light/dark appearance explicitly; use `src_dark` when available in dark appearance and otherwise reuse the single image. Images are decorative, with empty alternative text. The application owns the Tile draft and accepted selection. Keep entity data inert and do not query private Home Assistant theme state.
- Follow-up outside this delta: complete the full Tile parity acceptance in issue #229.
