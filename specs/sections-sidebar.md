# Add the Home Assistant dashboard sidebar to SectionsView

- Status: Draft
- Catalog capability: shared-ui-foundation

## 1. Executive summary

This companion adds an optional, application-projected sidebar to the existing SectionsView. On wide layouts it occupies the final logical grid column; on compact layouts it stacks below the main sections unless both localized panel labels enable an accessible two-option switch. Applications own visibility, selection, navigation, and history. With no sidebar configured, existing layouts and behavior remain intact.

## 2. Problem, current behavior, and evidence

### Problem

Application authors cannot compose the reported Home Assistant dashboard sidebar with the shared SectionsView. They need a responsive layout for their own sidebar cards that preserves existing sections, projected controls, keyboard access, and application-owned state across wide and compact screens.

### Current behavior

The existing SectionsView accepts a validated sections state and projects named section content, header, and footer. Its current contract reserves `header` and `footer` in the section ID namespace; an unconfigured sidebar slot must therefore preserve the existing namespace and behavior. See `packages/core/src/sections-contracts.ts` and `packages/core/src/components/sections.ts`. The current Svelte view projects the same header, footer, and named section slots and forwards existing reorder, transfer, and create requests in `packages/svelte/src/SectionsView.svelte`. The retained baseline and inventories remain owned by `specs/native-ui-kit.md`.

### Evidence and proposed delta

Issue #93 reports that the stock dashboard uses a final sidebar column when docked and hides the sidebar at the cited narrow viewports. Its reported comparison measured two 464 CSS px columns separated by 32 CSS px at a 1280 × 840 CSS px browser viewport, and 320 px columns at an available width of 736 px. It also reports compact stacking or opt-in panel switching, and supplies expected compact-switch geometry and reference viewport cases. These are issue-provided reference observations; candidate behavior remains to be verified against independent reference data.

The delta proposes an optional `sidebar` record with a caller-selected slot, optional hidden state, compact active panel, and compact labels. When configured, its slot follows the existing Sections ID policy: 1–64 ASCII characters, starts with an alphanumeric character, and continues with alphanumeric characters, `_`, or `-`; it must differ from `header`, `footer`, and item IDs. Validate those collisions only when the sidebar is supplied. The selected slot and visibility configuration must not invalidate previously legal section IDs when omitted.

The independent native comparison is reported as completed for Home Assistant Core 2026.12.0 and Frontend 20261125.4, using Chrome 158.0.8127.108 on macOS ARM64 across six CSS viewport sizes, two themes, Spanish LTR and Arabic RTL, and three sidebar configurations. The issue provides a geometry summary and a pinned external JSON reference identity. Candidate evidence and the pinned reference identity are prospective deliverables at `docs/evidence/ha-sections-sidebar-202612.json`; implementation and candidate acceptance are not established by the reported reference experiment.

## 3. Actors, surfaces, and terminology

| Actor | Goal | Entry point | Visible surfaces |
|---|---|---|---|
| Dashboard user | Read and operate dashboard cards in wide or compact layouts | Open the application dashboard or change viewport size | Main sections, sidebar cards, and—when enabled—a compact panel switch |
| Application developer | Compose dashboard content and own its state and navigation | Configure SectionsView and provide projected content | DOM API or React, Vue, Angular, and Svelte composition |
| Component maintainer | Preserve the shared contract and verify native comparison | Implement and review the companion | Core contract, browser and consumer fixtures, Storybook, and evidence |

**SectionsView** is the shared renderer for main section content and optional sidebar content. **Sidebar slot** is the caller-selected named projection point for sidebar cards. **Docked layout** shows main sections and sidebar together in separate logical columns. **Stacked layout** shows the main sections followed by the sidebar at full column width. **Compact switch mode** selects which panel is shown when compact labels for both panels are nonempty. **Projected content** is application-owned content passed into the component; the component preserves its mounted identity through layout changes. The application owns accepted selection and hidden state, routing, URL updates, and window history.

## 4. Goals, non-goals, and fixed invariants

### 4.1 Goals

- **HAUI-I93-R1:** Add an optional validated sidebar contract while preserving existing dashboard inputs and legal section IDs when the sidebar is not configured.
- **HAUI-I93-R2:** At widths that fit multiple columns, reserve the final logical column for the sidebar, limit its own sections to 12 tracks, and recalculate main-section spans. Verify LTR and RTL. At one column, stack both panels at full column width when either compact label is missing or blank. When explicitly hidden, release sidebar space at every width.
- **HAUI-I93-R3:** When both compact labels are available, provide a named, accessible two-option radio switch. Arrow keys move focus; Space, Enter, and touch activate the option. Preserve projected node identity and values through switching, hiding, and resizing; retain focus on a visible control when possible and otherwise move it within the dashboard. The application owns navigation and window history.
- **HAUI-I93-R4:** Expose the same composition through core, React, Vue, Angular, and Svelte; validate installed consumers, default dashboard layout, existing reordering and masonry, and compare the Storybook composition at the specified CSS viewports against independent reference data in Chrome.

### 4.2 Non-goals

- Adding a global application-shell navigation sidebar or duplicating Home Assistant navigation.
- Owning authentication, data fetching, visibility evaluation, card behavior, persistence, routing, URL changes, or browser history.
- Replacing the existing Sections contract, reordering, masonry, or framework adapter ownership established by `specs/native-ui-kit.md` and the retained shared UI owners.

### 4.3 Fixed product and safety invariants

- Sidebar configuration is optional. Its absence preserves the existing no-sidebar path and legal section IDs; collision checks involving its slot apply only when it is explicitly configured.
- Sidebar content is caller-projected and remains mounted across switching and responsive reflow. The component emits a typed, bubbling, composed `ha-sections-view-panel-change` request with `detail.panel` only for explicit activation in compact switch mode. The caller accepts the request by updating `activePanel`; applying state, responsive reflow, and focus changes do not emit selection requests.
- Docked and stacked layouts show both panels while the sidebar is visible and preserve the caller’s compact selection for later. Hiding the sidebar releases its layout space at all widths.
- Core renders supplied content and emits bounded intents; it does not couple to private Home Assistant runtime or application routing and persistence. Existing owning contracts and cases remain in force.

| Requirement | Behavior |
| --- | --- |
| HAUI-I93-R1 | An additive sidebar contract validates its projection and preserves existing dashboard inputs. |
| HAUI-I93-R2 | Reserve a logical sidebar column on wide screens and a full-width stacked panel when compact without labels. Release its space when explicitly hidden. |
| HAUI-I93-R3 | Show an accessible compact switch with stable projected nodes, correct focus and application-owned window history. |
| HAUI-I93-R4 | Exercise all shipping consumers and demonstrate the composition against independent native layout evidence. |

## 5. Current versus proposed product journey

Today, `SectionsView` composes app-projected sections with optional header and footer content; its existing grid, responsive placement, reordering, and masonry behavior form the retained baseline in `specs/native-ui-kit.md` and `docs/sections-contract.md`. This companion adds an optional app-projected dashboard sidebar, following the composition described in [issue #93](https://github.com/vypdev/ha-ui/issues/93).

With no sidebar configured, the existing journey and layout remain unchanged. When configured and visible, the sidebar occupies the final logical column on wide layouts. In a one-column layout, it stacks below the main sections unless both compact labels are nonempty; when both are supplied, a compact two-option control lets the user choose the visible panel. Explicitly hiding the sidebar releases its layout space at every width. The application supplies the sidebar content, visibility, labels, and accepted panel state, and remains responsible for navigation and history.

The native comparison baseline records two 464 CSS px columns with a 32 px gap at 1280 × 840, two 320 px columns at 736 × 840 available width, and a compact transition at 735 px. At compact reference viewports, the grid is one 374 px column at 390 × 723 and one 396 px column at 412 × 828 and 412 × 514. The reference compact switch footprint is 280 × 56 px with two 131 × 44 px options. The measurements are planning evidence; candidate parity remains to be demonstrated against the independent reference data.

## 6. Functional behavior and state model

The caller may omit `sidebar` entirely to retain the current behavior. When supplied, its `slot` follows the Sections ID policy: 1–64 ASCII characters, starting with `[A-Za-z0-9]` and continuing with `[A-Za-z0-9_-]`. It must differ from `header`, `footer`, and every section `id`; validate these collisions only when the sidebar is supplied, so existing legal section IDs remain valid. `hidden`, when supplied, is boolean and defaults to false. Compact labels follow the existing presentation text policy and 256-character bound. If either label is omitted or blank, one-column mode stacks both panels instead of showing the switch.

When visible in a docked multi-column layout, reserve the final logical grid column for the sidebar, clamp its own section content to 12 tracks, and recalculate main-section spans. Respect LTR and RTL logical direction. In a single-column layout, stack main and sidebar content at full column width unless both compact labels enable panel switching. Explicit hiding removes the sidebar's reserved space at all widths. Preserve the caller's compact selection while docked or stacked, where both panels are shown.

In compact switch mode, a named two-option radio control selects `content` or `sidebar`. `activePanel` is caller-controlled and defaults to `content`. Arrow keys move radio focus; Space, Enter, and touch activate the focused option. Activation emits a typed, bubbling, composed `ha-sections-view-panel-change` event with `detail.panel`; the caller accepts the request by updating state. Applying state, resizing, or responsive reflow emits no selection event. Keep projected nodes mounted and preserve their identity and values while switching, hiding, or resizing. Keep focus on a visible projected control when possible; if reflow hides its panel, move focus into the remaining dashboard UI. The web application owns URL changes and window history.

Exercise contract validation and preservation of existing inputs; wide logical-column geometry and span recalculation; compact stacking, switch geometry and interaction; explicit hidden-space release; projected-node identity and focus through state and responsive changes; and the app-owned history boundary. Compare Chrome candidate rendering with the independent reference at 1280 × 840, both sides of the 735/736 px boundary, and 390 × 723, 412 × 828, and 412 × 514 CSS px, across the stated themes, locales, directions, and sidebar configurations. The source reference profile is 72 measurements; it is not candidate acceptance evidence.

## 7. User-facing configuration

The sidebar is optional and has no effect on a dashboard that omits it. Recommended configuration supplies a unique `slot`, leaves `hidden` false or omitted, supplies both localized compact labels when a compact panel switch is desired, and sets `activePanel` to `content` or `sidebar` (default `content`). The application owns the visibility and active-panel state and accepts panel-change requests by updating that state.

A meaningful alternative is to omit one or both compact labels: on a one-column layout the panels stack, while a visible sidebar still docks on wide layouts. Setting `hidden: true` hides the sidebar and releases its space at all widths. Invalid slot collisions, a nonboolean `hidden`, invalid panel values, or labels outside the presentation text policy are rejected by the contract; omitted or blank compact labels select stacking rather than switching. These choices do not configure routing, URL updates, or history, which remain application-owned.

## 8. Clean Architecture design

Keep the existing Sections contract and cases in `specs/native-ui-kit.md` intact; this companion defines only the additive sidebar behavior. Extend the pure, framework-neutral state validation and event contracts, with no DOM, framework, router, or application dependencies. Existing implementation boundaries include `packages/core/src/sections-contracts.ts`, `packages/core/src/components/sections.ts`, and `packages/core/src/index.ts`; preserve the shared core renderer as the single owner of layout, compact control semantics, focus, and projected-node lifecycle.

Expose the same composition through the existing React, Vue, Angular, and Svelte bindings. Adapters translate framework properties and the typed panel-change event using their established event conventions; they do not duplicate layout policy or rendering. Relevant current binding entrypoints include `packages/react/src/layout.ts`, `packages/vue/src/layout.ts`, `packages/angular/src/layout.ts`, and `packages/svelte/src/SectionsView.svelte`. Keep `packages/core/src/cohort.ts` compatibility behavior consistent with the additive contract. Applications own supplied card content, accepted visibility and panel state, navigation, and history; the core performs no authentication, data fetching, persistence, or private router coupling.

Validate the contract and behavior in `tests/contracts/sections.test.ts` and `tests/browser/sections.test.ts`; exercise the installed consumers through `tests/consumers/dashboard-fixture.ts`, `tests/consumers/frameworks.ts`, and their framework fixtures. Demonstrate the composition in `stories/sections.stories.ts` and `stories/sections.example.ts`, document the public contract in `docs/sections-contract.md`, and retain candidate plus pinned reference evidence in `docs/evidence/ha-sections-sidebar-202612.json`. Consumer coverage must establish that Core and all four adapters expose the same composition, preserve the default dashboard layout, reordering, and masonry, and that Chrome comparison uses the independent native measurements. Structural inventory consistency alone does not establish semantic completeness or executed acceptance.

## 9. UI/UX and content contract

### 9. UI/UX and content contract

The sidebar is caller-projected dashboard content. It follows the existing SectionsView hierarchy: main sections remain in item order, with optional header and footer; the sidebar occupies the final logical column when docked. Existing no-sidebar layouts retain their current presentation. See `docs/sections-contract.md` for the retained Sections and SectionsView contract.

When the view fits multiple columns, reserve the final logical column for the sidebar, clamp its own section content to 12 tracks, and recalculate main-section spans. Layout follows the reading direction in LTR and RTL. At one column, stack main and sidebar content at full width unless both compact labels are nonempty; with both labels, show one panel at a time. One omitted or blank label selects stacking. Explicitly hidden sidebar state releases its space at every width.

In compact switch mode, expose a named two-option radio control using the caller’s labels. Arrow keys move radio focus; Space, Enter, and touch activate the focused option. Match the reference geometry, including viewport safe-area clearance. Docked and stacked layouts show both panels and retain the compact selection for a later reflow. Projected controls keep their identity and values through switching, hiding, and resizing. Keep focus on the visible control where possible; if its panel becomes hidden, move focus to an appropriate remaining dashboard control.

The native comparison recorded in the issue reports two 464 CSS px columns with a 32 px gap at a 1280 × 840 viewport, two 320 px columns at 736 px available width, and a single 500 px column at 735 px. It reports single columns at 390 × 723, 412 × 828, and 412 × 514, plus a 280 × 56 px compact switch with safe-area clearance. Treat these as comparison targets from the issue’s cited Home Assistant Frontend revision, not as evidence already present in the selected tree. Record candidate and pinned reference evidence in `docs/evidence/ha-sections-sidebar-202612.json` for acceptance.

Acceptance exercises projection and explicit slot collision behavior in HAUI-SectionsSidebar-I93-C001; docked sizing, logical direction, stacking, and hidden-space release in HAUI-SectionsSidebar-I93-C002 and HAUI-SectionsSidebar-I93-C003; compact radio interaction, geometry, projected-node stability, and focus in HAUI-SectionsSidebar-I93-C004 and HAUI-SectionsSidebar-I93-C005; and consumer composition and independent visual comparison in HAUI-SectionsSidebar-I93-C006 and HAUI-SectionsSidebar-I93-C007.

## 10. Failure, recovery, and cleanup

### 10. Failure, recovery, and cleanup

Invalid optional sidebar configuration must fail through the existing Sections input-validation contract without changing an already accepted view. When configured, its slot must satisfy the existing ID policy, differ from `header`, `footer`, and every item ID; these collision checks apply only when the sidebar is supplied. `hidden` is boolean and defaults to false. Compact labels follow the existing presentation-text policy and 256-character bound. Preserve valid existing section IDs, including `sidebar`, on the no-sidebar path. Contract coverage is HAUI-SectionsSidebar-I93-C001.

If a compact label is missing or blank, use stacked layout rather than rendering an unlabeled switch. A responsive transition must not unmount projected controls or lose their values; if the focused panel becomes unavailable, restore focus within the remaining dashboard UI. The application owns selection state and accepts explicit compact selection requests by updating that state. It owns navigation and window history; responsive reflow and state application do not create navigation events. Verify these outcomes in HAUI-SectionsSidebar-I93-C003, HAUI-SectionsSidebar-I93-C004, and HAUI-SectionsSidebar-I93-C005.

On component disconnection, clean up only listeners, observers, and other resources owned by the component, consistent with the retained owner contract. No automatic retry or application mutation is appropriate for this presentation-only composition.

## 11. Security, permissions, and privacy

### 11. Security, permissions, and privacy

The sidebar displays caller-projected content and caller-provided labels. It adds no authentication, data fetching, storage, visibility evaluation, or private router coupling to Core. The application remains responsible for authorization, URL changes, and history. Treat labels and event detail as inert data; do not interpret them as markup or executable content. Follow the retained Sections security boundary in `specs/native-ui-kit.md`.

The optional configuration is bounded and validated: slot IDs use the existing ASCII ID policy and labels use the existing presentation-text limit. A collision is a configuration error, not an authorization decision. No additional permission or private-data collection is introduced by this delta.

## 12. Observability and operational UX

### 12. Observability and operational UX

This composition has no background operation, remote service, or business mutation to report. Surface invalid configuration through the existing input-validation behavior and preserve the application’s last accepted state. Do not add telemetry, hidden persistence, or navigation history management.

Acceptance evidence must distinguish automated contract/browser and installed-consumer results from human visual comparison. For the independent comparison, record the candidate measurements and pinned reference identity, viewport, theme, locale, and direction in `docs/evidence/ha-sections-sidebar-202612.json`. The issue supplies reference geometry and identifies the external Home Assistant Frontend 20261125.4 source; that candidate evidence file is a prospective create declaration, not a verified existing file. Structural inventory counts do not establish semantic completeness or that acceptance has run.

## 13. Compatibility, migration, rollout, and rollback

### 13. Compatibility, migration, rollout, and rollback

This is an additive optional sidebar configuration and projection on SectionsView. Omitting it preserves the existing view behavior and valid section IDs. When supplied, its slot is checked against `header`, `footer`, and item IDs; do not reserve `sidebar` globally. Keep existing application-owned section state, reordering, and masonry behavior intact. The retained Sections baseline and inventories remain in `specs/native-ui-kit.md`.

Expose the same composition through Core, React, Vue, Angular, and Svelte. In compact switch mode, explicit activation emits the typed bubbling and composed `ha-sections-view-panel-change` event with `detail.panel`; the application accepts it by updating `sidebar.activePanel`, whose allowed values are `content` and `sidebar`, defaulting to `content`. Preserve the selection while docked or stacked layouts show both panels. Support the existing adapter event conventions and verify actual installed packages and the default dashboard, reordering, and masonry composition under HAUI-SectionsSidebar-I93-C006.

Compare the installed Storybook composition with independent reference data in Chrome at 1280 × 840, the 735/736 px boundary, and 390 × 723, 412 × 828, and 412 × 514 CSS viewports under HAUI-SectionsSidebar-I93-C007. The issue identifies Google Chrome 158.0.8127.108 on macOS ARM64 and a 72-profile reference experiment; selected-tree inspection does not establish that the proposed candidate evidence file is present. Record and review evidence before claiming parity. A rollback removes the optional composition while retaining existing application data and the established no-sidebar path.

## 14. Testing strategy and numeric budget

The minimum is seven distinct new cases; repeated viewport, theme, locale, direction, or framework runs add evidence without becoming new case identities. The budget covers the validated optional contract, wide and compact geometry, hidden-space release, accessible panel switching, projected-node and focus stability, all five shipping consumers, and independent reference comparison. Retain the existing Sections and delivery inventories and their coverage obligations in their owning specifications. Use deterministic contract and browser fixtures; assert observable geometry, semantics, focus, event ownership, and stable projected values rather than relying on snapshots alone. The six native viewport geometries and the 72-profile reference dataset described in the issue are planning evidence, not candidate acceptance. Record candidate and pinned reference evidence in the declared evidence artifact; an unperformed comparison remains pending. The exact invocation and prerequisites for the original SDK specification and catalog validation remain unverified in this selected source. Publication acceptance must establish that the specification satisfies the required format, internal and cross-document consistency is checked, and reciprocal catalog ownership, paths, and evidence agree with the generated view. These are publication outcomes, not additional product cases.

| Area | Minimum distinct cases | Behaviors/risks covered |
|---|---:|---|
| Contract | 1 | Observable scenarios in the case inventory. |
| Browser behavior | 4 | Observable scenarios in the case inventory. |
| Installed consumers | 1 | Observable scenarios in the case inventory. |
| Independent comparison | 1 | Observable scenarios in the case inventory. |
| Total | 7 | Distinct inventory cases; repeated executions do not add cases. |

| Case ID | Area | Requirements | Scenario |
| --- | --- | --- | --- |
| HAUI-SectionsSidebar-I93-C001 | Contract | HAUI-I93-R1 | The optional sidebar configuration validates and freezes its slot, visibility, and complete compact labels. Existing legal section IDs remain valid unless the caller explicitly configures a colliding slot. |
| HAUI-SectionsSidebar-I93-C002 | Browser behavior | HAUI-I93-R2 | At widths that fit multiple columns, reserve the final logical column for the sidebar, clamp its own sections to 12 tracks, and recalculate the main sections' spans. Verify LTR and RTL. |
| HAUI-SectionsSidebar-I93-C003 | Browser behavior | HAUI-I93-R2 | With one column and without compact labels, main and sidebar content stack at full column width. Explicitly hiding the sidebar releases its space at all widths. |
| HAUI-SectionsSidebar-I93-C004 | Browser behavior | HAUI-I93-R3 | With both compact labels, one visible panel is selected through a named two-option radio control. Arrow keys move focus and Space/Enter or touch activates an option. Test the reference geometry and safe-area clearance. |
| HAUI-SectionsSidebar-I93-C005 | Browser behavior | HAUI-I93-R3 | Projected controls keep their identity and values while switching, hiding or resizing. Focus stays with the visible control when possible and falls back within the dashboard if its area is hidden. The web application owns navigation and window history. |
| HAUI-SectionsSidebar-I93-C006 | Installed consumers | HAUI-I93-R4 | Core, React, Vue, Angular, and Svelte expose the same composition. Validate actual installed packages, default dashboard layout, and existing reordering and masonry. |
| HAUI-SectionsSidebar-I93-C007 | Independent comparison | HAUI-I93-R4 | The installed Storybook demonstrates the new composition. Compare 1280 × 840, the 735/736 px boundary, and 390 × 723, 412 × 828, and 412 × 514 CSS viewports against independent reference data in Chrome. |

## 15. Documentation and discoverability

Document the caller-projected sidebar journey, recommended no-sidebar default, configuration validation, compact labels and selection, event handling, keyboard and touch interaction, responsive geometry, RTL behavior, and the application’s ownership of navigation and window history. Keep setup and framework usage discoverable alongside the Sections contract in `docs/sections-contract.md`, and explain the shared composition and adapter event conventions in the existing framework and component guidance. The Storybook example and story should make docked, stacked, compact-switch, and hidden states inspectable. Keep candidate measurements and the pinned independent reference identity in the declared evidence artifact; distinguish measured native facts from candidate results. The seven case definitions and their requirement links are retained in the host-owned inventory; do not duplicate navigation or inventory tables in this prose. Preserve `specs/native-ui-kit.md` as the existing Sections baseline and its case inventory unchanged. The SDD, implementation, consumer fixtures, tests, stories, contract documentation, and evidence artifact are prospective create/update declarations from the supplied path inventory, not claims that those files already exist. Concrete validation invocation and prerequisites remain unverified.

| Path | Change |
| --- | --- |
| specs/sections-sidebar.md | create |
| packages/core/src/sections-contracts.ts | update |
| packages/core/src/components/sections.ts | update |
| packages/core/src/index.ts | update |
| packages/core/src/cohort.ts | update |
| packages/react/src/layout.ts | update |
| packages/vue/src/layout.ts | update |
| packages/angular/src/layout.ts | update |
| packages/svelte/src/SectionsView.svelte | update |
| packages/svelte/src/types.ts | update |
| tests/contracts/sections.test.ts | update |
| tests/browser/sections.test.ts | update |
| tests/consumers/dashboard-fixture.ts | update |
| tests/consumers/frameworks.ts | update |
| tests/consumers/fixtures/react/client.ts | update |
| tests/consumers/fixtures/vue/client.ts | update |
| tests/consumers/fixtures/angular/client.ts | update |
| tests/consumers/fixtures/svelte/Consumer.svelte | update |
| stories/sections.stories.ts | update |
| stories/sections.example.ts | update |
| docs/sections-contract.md | update |
| docs/evidence/ha-sections-sidebar-202612.json | create |

[specs/sections-sidebar.md](sections-sidebar.md) · [packages/core/src/sections-contracts.ts](../packages/core/src/sections-contracts.ts) · [packages/core/src/components/sections.ts](../packages/core/src/components/sections.ts) · [packages/core/src/index.ts](../packages/core/src/index.ts) · [packages/core/src/cohort.ts](../packages/core/src/cohort.ts) · [packages/react/src/layout.ts](../packages/react/src/layout.ts) · [packages/vue/src/layout.ts](../packages/vue/src/layout.ts) · [packages/angular/src/layout.ts](../packages/angular/src/layout.ts) · [packages/svelte/src/SectionsView.svelte](../packages/svelte/src/SectionsView.svelte) · [packages/svelte/src/types.ts](../packages/svelte/src/types.ts) · [tests/contracts/sections.test.ts](../tests/contracts/sections.test.ts) · [tests/browser/sections.test.ts](../tests/browser/sections.test.ts) · [tests/consumers/dashboard-fixture.ts](../tests/consumers/dashboard-fixture.ts) · [tests/consumers/frameworks.ts](../tests/consumers/frameworks.ts) · [tests/consumers/fixtures/react/client.ts](../tests/consumers/fixtures/react/client.ts) · [tests/consumers/fixtures/vue/client.ts](../tests/consumers/fixtures/vue/client.ts) · [tests/consumers/fixtures/angular/client.ts](../tests/consumers/fixtures/angular/client.ts) · [tests/consumers/fixtures/svelte/Consumer.svelte](../tests/consumers/fixtures/svelte/Consumer.svelte) · [stories/sections.stories.ts](../stories/sections.stories.ts) · [stories/sections.example.ts](../stories/sections.example.ts) · [docs/sections-contract.md](../docs/sections-contract.md) · [docs/evidence/ha-sections-sidebar-202612.json](../docs/evidence/ha-sections-sidebar-202612.json)

## 16. Acceptance scenarios

1. Given a valid existing Sections configuration without a sidebar, when it is rendered, then existing legal section IDs and dashboard inputs remain valid and the layout follows the existing no-sidebar behavior. When an optional sidebar is supplied, its slot, visibility, and complete compact labels validate and freeze; reject collisions with `header`, `footer`, or section IDs only in this configured case. This is exercised by HAUI-SectionsSidebar-I93-C001.
2. Given a visible sidebar and a width that fits multiple columns, when the dashboard lays out its sections, then the sidebar occupies the final logical column, its own sections are clamped to 12 tracks, main-section spans recalculate, and the arrangement mirrors correctly in LTR and RTL. HAUI-SectionsSidebar-I93-C002.
3. Given a one-column layout with either compact label missing or blank, when the dashboard becomes compact, then main and sidebar content stack at full column width. When the application explicitly hides the sidebar, its space is released at every width. HAUI-SectionsSidebar-I93-C003.
4. Given both nonempty compact labels and a visible sidebar, when compact mode is shown, then a named two-option radio control selects one visible panel. Arrow keys move focus; Space, Enter, and touch activate the selected option. The reference control footprint and viewport safe-area clearance are verified. HAUI-SectionsSidebar-I93-C004.
5. Given projected controls in either panel, when the panel is switched, hidden, or resized, then nodes retain identity and values. Focus remains on a visible control when possible and otherwise moves within the remaining dashboard UI. Explicit compact activation emits the typed bubbling, composed `ha-sections-view-panel-change` request with `detail.panel`; state application and responsive reflow do not emit it. The caller accepts the request by updating `sidebar.activePanel` and owns URL changes and history. HAUI-SectionsSidebar-I93-C005.
6. Given each supported consumer, when the composition is installed and used, then core, React, Vue, Angular, and Svelte expose equivalent behavior while the default dashboard layout, reordering, and masonry remain valid. HAUI-SectionsSidebar-I93-C006.
7. Given the installed Storybook composition and independent native reference data, when Chrome compares 1280 × 840, the 735/736 px boundary, and 390 × 723, 412 × 828, and 412 × 514 CSS viewports, then recorded candidate geometry can be reviewed against the reference profiles. The native reference is not represented as a candidate pass. HAUI-SectionsSidebar-I93-C007.

## 17. Requirements traceability

HAUI-I93-R1 is exercised by HAUI-SectionsSidebar-I93-C001, which validates the additive contract and preserves existing dashboard inputs. HAUI-I93-R2 is exercised by HAUI-SectionsSidebar-I93-C002 for docked logical-column geometry and span recalculation, and HAUI-SectionsSidebar-I93-C003 for compact stacking and hidden-space release. HAUI-I93-R3 is exercised by HAUI-SectionsSidebar-I93-C004 for accessible compact selection and reference control geometry, and HAUI-SectionsSidebar-I93-C005 for projected-node identity, focus recovery, and application-owned history. HAUI-I93-R4 is exercised by HAUI-SectionsSidebar-I93-C006 for installed consumer composition and retained layout behavior, and HAUI-SectionsSidebar-I93-C007 for the independent native comparison. Relevant existing Sections evidence is in `packages/core/src/components/sections.ts`, `packages/core/src/sections-contracts.ts`, `tests/contracts/sections.test.ts`, `tests/browser/sections.test.ts`, `stories/sections.stories.ts`, and `docs/sections-contract.md`; these citations describe selected-tree files, not proof that the prospective sidebar behavior is implemented. Retain baseline inventories in their owning specification.

| Requirement | Cases |
|---|---|
| HAUI-I93-R1 | HAUI-SectionsSidebar-I93-C001 |
| HAUI-I93-R2 | HAUI-SectionsSidebar-I93-C002, HAUI-SectionsSidebar-I93-C003 |
| HAUI-I93-R3 | HAUI-SectionsSidebar-I93-C004, HAUI-SectionsSidebar-I93-C005 |
| HAUI-I93-R4 | HAUI-SectionsSidebar-I93-C006, HAUI-SectionsSidebar-I93-C007 |

## 18. Implementation sequence

Implement the additive contract and shared composition first, retaining the existing no-sidebar path and every Sections behavior owned by `specs/native-ui-kit.md`. Validate the optional sidebar slot only when configured: it must follow the existing section ID policy, differ from `header`, `footer`, and item IDs, and preserve legal existing IDs otherwise. Then implement the shared responsive layout and typed panel-change request, followed by equivalent DOM, React, Vue, Angular, and Svelte projections. Keep visibility and accepted panel state application-owned; preserve projected nodes while switching or reflowing, and keep routing and window history in the application. Add the contract and browser coverage, installed consumer compositions, Storybook example, user contract documentation, and candidate comparison evidence. Retain the existing reordering, masonry, and framework behavior.

The existing Sections baseline is documented in `specs/native-ui-kit.md`; its current implementation and tests are identified in `packages/core/src/components/sections.ts`, `packages/core/src/sections-contracts.ts`, `tests/contracts/sections.test.ts`, and `tests/browser/sections.test.ts`. Existing framework layout bindings are in `packages/react/src/layout.ts`, `packages/vue/src/layout.ts`, and `packages/angular/src/layout.ts`; Svelte projection is in `packages/svelte/src/SectionsView.svelte`. These references establish the current source surfaces, not completion of the proposed sidebar behavior.

## 19. Definition of Done

- [ ] The optional sidebar contract validates and freezes its slot, visibility, labels, and panel selection; existing legal section IDs remain valid unless a configured sidebar slot collides (`HAUI-SectionsSidebar-I93-C001`).
- [ ] Wide layouts reserve the final logical column for sidebar content, clamp sidebar sections to 12 tracks, and recalculate main-section spans in LTR and RTL. Compact one-column layouts stack at full width when either label is blank or omitted; explicitly hidden sidebar content releases its space at every width (`HAUI-SectionsSidebar-I93-C002`, `HAUI-SectionsSidebar-I93-C003`).
- [ ] With both compact labels, the selected panel is operable through a named two-option radio control using arrow-key focus and Space, Enter, or touch activation. Candidate geometry and safe-area clearance are compared with the reference. Projected controls retain identity and values across switching, hiding, and resizing; focus remains with visible controls where possible and otherwise moves within the dashboard. Only explicit compact activation requests a typed bubbling, composed panel-change event; the application owns accepted state and URL/history changes (`HAUI-SectionsSidebar-I93-C004`, `HAUI-SectionsSidebar-I93-C005`).
- [ ] Core, React, Vue, Angular, and Svelte consumers demonstrate the same composition against installed packages, preserving default dashboard layout, reordering, and masonry (`HAUI-SectionsSidebar-I93-C006`).
- [ ] The installed Storybook demonstrates the composition and Chrome candidate results are compared with independent reference data at 1280 × 840, both sides of the 735/736 px boundary, and 390 × 723, 412 × 828, and 412 × 514 CSS px (`HAUI-SectionsSidebar-I93-C007`). The issue records the native measurement context and reference geometry; this draft has not executed a candidate comparison.
- [ ] All four requirements map to concrete cases in the retained inventory; each case maps only to requirements it exercises. Retain the owning specification’s cases and existing path operations unchanged.
- [ ] Required publication outcomes are observed: the specification satisfies the required format; internal and cross-document consistency is checked; reciprocal catalog ownership, paths, and evidence agree with the generated view. The catalog currently registers `shared-ui-foundation` in `specs/catalog.json`, but this draft has not been published or validated against a generated view. `pnpm run validate:specifications` is not declared in the selected root `package.json`; the documented original SDK procedure in `docs/component-library.md` requires an externally provisioned reviewed SDK checkout and absolute target root. Its concrete invocation prerequisites and successful execution for this draft remain unverified. Catalog path agreement alone does not establish semantic completeness or product acceptance.

## 20. References and decisions

Issue #93: https://github.com/vypdev/ha-ui/issues/93. Selected immutable source revision: `d90872f08ece15e25ba4d5efc91f637bef76d930`.

The retained Sections owner is `specs/native-ui-kit.md`; the established Sections contract and file inventory are described in `docs/component-library.md` under Sections (C041). The catalog owner and registered evidence are in `specs/catalog.json`. The issue cites the Home Assistant Frontend `20261125.4` Sections view source at https://github.com/home-assistant/frontend/blob/20261125.4/src/panels/lovelace/views/hui-sections-view.ts#L190-L232 and records a separate Chrome measurement with 72 profiles. Its supplied reference JSON identity is SHA-256 `99723fa7d51ace428ef8ad80cfc3db6cb1d73a1b51b68637cf92e73e86f7de81`; this draft has not independently read or verified that external artifact. Candidate evidence is prospective at `docs/evidence/ha-sections-sidebar-202612.json`.

Decisions: sidebar content remains caller-projected; sidebar configuration is optional and additive; the app owns visibility, accepted panel state, navigation, and history; the no-sidebar path and existing Sections contracts remain intact. One blank or omitted compact label selects stacking. Independent native reference measurements and candidate implementation acceptance remain separate evidence.
