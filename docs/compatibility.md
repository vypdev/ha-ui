# Compatibility and validation status

The native-kit branch extends the foundation controls with Settings and dashboard layouts,
specialized controls and Home Assistant presentation components. The same renderers power
the React, Vue, Angular and Svelte adapters. The [native-kit evidence](evidence/native-ui-kit.json)
records the tested installed journeys, reference comparisons and open gates for each cohort.

| Tool | Exact pin | Current use |
|---|---|---|
| Node | 24.20.0 | Local validation and CI |
| pnpm | 10.34.0 | Frozen workspace install |
| TypeScript | 6.0.3 | Strict contract/type declarations; compatible candidate for Angular compiler-cli 22.2.4 |
| Vite | 8.3.5 | Test transform toolchain |
| Lit | 3.3.3 | Internal shared navigation, text-field, button, select, checkbox, dialog, card, layout and feedback renderers |
| Vitest, browser provider and V8 coverage | 5.1.0 | Node and real Chromium; all four metrics globally and per authored runtime file |
| Storybook / Web Components / docs / a11y / Vitest addon | 10.6.5 | Real catalog with strict declaration-only compatibility patch |
| axe-core | 4.14.0 | All static locale/theme/width combinations |
| Playwright | 1.64.1 | Chromium 156.0.8078.4 component and clean packed-consumer tests |

The core preview package is `@vypdev/ha-ui`. Its manifest and the four adapter manifests
record the exact cohort version. The source contains the shared contracts and preview renderers above.
React 19.3.1, Vue 3.5.44, Angular 22.2.4 and Svelte 5.57.3 pass compiled Chromium fixtures
using actual packages. They remain preview pins until the complete component and delivery gates
pass. Production Next.js 16.4.5, Nuxt 4.6.4 and SvelteKit 3.1.1 verify the server shell and
explicit client mount in Chromium using the actual archives. Do not infer server component
rendering or support for other pins from these results.

The controlled navigation model requires kind, label, selected and items. Kind is navigation or panels;
selected is an existing enabled item ID or null. IDs use 1..128 ASCII letters, digits, underscore or
hyphen; accessible labels contain 1..256 Unicode code points without C0, DEL, C1 or unpaired surrogate values.
At most 64 items are accepted, without truncation. Navigation items require an explicit HTTP(S) or
relative application link; panel items omit links and use item IDs for named panel slots.
Disabled defaults to false. Labels and links retain their original values; snapshots are deeply frozen.
Invalid/extra fields, conflicting selection and unsafe or credential-bearing links raise the bounded
NavigationInputError with code invalid_navigation. This validates data, not authorization or rendering.

CI Check runs for each branch push to this repository with no path filter. Current gates are strict types, all implemented
tests, independent source-inventory coverage, architecture/CI contracts, compiled declarations, real Chromium component behavior, actual reproducible packed consumption with
a DOM-free contract and a compiled browser client, and the original pinned Copilot catalog validator.
The packed browser fixture exercises real links, panel slots, keyboard, live Spanish labels/theme,
and reduced motion. The four framework fixtures also exercise text field, button, checkbox,
select, dialog, card, layout and feedback behavior. The browser-engine checks described below cover specific journeys;
full cross-browser acceptance remains separate. The [server/client fixtures](framework-adapters.md#server-and-client-boundaries) cover the three named server frameworks.
The [catalog and static browser gates](storybook.md) describe the branch candidate and link to
the earlier public preview. Publication and application adoption for the native-kit candidate
remain open.

The clean package fixture derives its runtime-only graph and integrity records from the reviewed
workspace lock, binds the actual tarball's integrity, and installs offline with a frozen lock. A fresh
metadata cache is selected and verified; the lock must remain byte-identical. A separate unlocked
negative fixture must reproduce the missing-metadata failure. This prevents developer cache contents
from making package acceptance pass when a fresh hosted runner cannot resolve the same dependency.

See [framework bindings](framework-adapters.md) for the exact preview API, compilation and teardown evidence.

The core text field uses native ElementInternals in Chromium. Native form submission,
required/length/custom validation, disabled fieldsets, readonly, reset and controlled edits are
covered. Four field framework bridges pass; other controls, other engines and the full library
acceptance remain unverified. Angular Forms is pinned to 22.2.4 alongside Angular Core.

The core button's scoped acceptance uses a real hidden native submitter with the one visible shadow
renderer. Native DOM and installed-package tests cover actual FormData/validation/default Enter,
cancellation, fieldset/legend rules, busy focus, reset and stale connection/owner prevention. This
is the documented [button equivalence](button-contract.md), not universal HTMLElement submitter
support. Four button framework bindings pass actual compiled consumers; other engines remain pending. The field's Enter path now
clicks the actual default submitter, preserving native application cancellation.


The selector has a DOM-free closed value/options/validation policy and one form-associated shared
renderer. A filled single picker uses a native combobox button and a popover listbox. An explicit
multiple dropdown uses chips and a searchable modal; explicit lists use radio or checkbox rows.
Automatic mode keeps the earlier size projection. Typed requests, string FormData, reset,
validation, disabled owners and teardown retain the same public policy across all four bindings.
Independent HA comparisons cover 114 single picker, 90 multiple dropdown and 120 visible list
states. Compiled core form, scroll and list journeys run in Chromium, Firefox and WebKit; the
four installed framework bindings are checked in Chromium. See the [select contract](select-contract.md).

The [native dialog](dialog-contract.md) keeps application-owned open state and shares the button
renderer. Installed consumers verify projected content, cancellation, keyboard and focus return,
confirmation and teardown. The [visual record](visual-parity.md) identifies original HA states
and separates their measured paint from native hit target and accessibility checks.

## Browser behavior matrix

`pnpm test:engines` serves the compiled catalog at the Pages subpath and requires each
pinned Playwright browser: Chromium, Firefox and WebKit. Every run records exact versions,
platform and architecture in `test-results/browser-matrix.json`. It exercises narrow dark
Spanish navigation, real drag and keyboard activation in both directions, native form
reset and submission, typed selects, projected dialog/card/row actions, responsive grids
and feedback focus. It also compares the shared input's implicit Enter behavior directly
with native inputs in the same engine. Card and row actions follow the engine's native Tab
policy; Enter must work once the command has focus.

The full accessibility and pixel comparison matrix uses the Chromium pins listed in the
[reference records](visual-parity.md). The three-engine matrix verifies interactive behavior.
Adapter compiler and installed-app checks are reported separately.
