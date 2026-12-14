# Shared component library

The current source implements controlled forms, commands, navigation, feedback and layouts,
including Settings sections, an application shell and dashboard Sections. The optional Home
Assistant presentation components add entity, area and icon pickers, tiles and state displays.
Installed consumers exercise React, Vue, Angular and Svelte bindings. Production Next.js, Nuxt
and SvelteKit shells verify the server/client boundary. The
[native-kit evidence](evidence/native-ui-kit.json) records the verified states, candidate revisions,
remaining visual differences and device checks.

Core and the four framework adapters are published at `0.1.0-next.7`. The `v0.1.0`
GitHub Release is a draft and stable npm publication awaits separate Gateway and Domus
acceptance of the exact production candidate. The [qualification snapshot](qualification-0.1.0.md)
lists current visual results, mobile viewports and open gates. The
[public Storybook](https://vypdev.github.io/ha-ui/) is available; application migrations remain
separate work.
The [primary Draft](../specs/shared-ui-foundation.md),
[capability catalog](../specs/CATALOG.md) and [feature issue #7](https://github.com/vypdev/ha-ui/issues/7)
hold the proposed contract and pending acceptance gates.

## Intended use

One Lit implementation exposes DOM components. Apps choose direct Lit/HTML use or a React,
Vue, Angular or Svelte adapter. The package names are `@vypdev/ha-ui` and the corresponding
`-react`, `-vue`, `-angular` and `-svelte` packages. Navigation exports and exact preview evidence
are in the [framework guide](framework-adapters.md).
A consumer installs only its own framework binding. Framework-native forms, events, complex values,
content projection and teardown require compiled tests, not just custom-element declarations.

```text
One core -> selected framework binding -> app-owned pages and workflows
         -> shared production-backed Storybook
```

Text equivalent: One core supplies the same visual behavior to a chosen framework and the catalog.
Gateway and Domus retain separate page composition, domain rules, data, permissions and routes.
Their shared navigation pattern is the upper HA-style dashboard bar. Domus still chooses household
sections such as Overview, Tasks, Calendar, Shopping, Inventory, Family and Settings as they become real.

## Components and catalog

The [shared Storybook](storybook.md) uses production components with EN/ES, light/dark,
narrow/wide, keyboard and reduced-motion examples. CI retains reviewable PR artifacts.
No private HA bundles, parent-frame DOM, storage, credentials or API access belong in this package.

## Compatibility and adoption

See the [compatibility record](compatibility.md) for tested versions, peers and
export boundaries. The production SSR fixtures verify server shells with
client-mounted controls. They do not establish universal server rendering or
hydration of Shadow DOM, nor acceptance of untested framework versions.

The first navigation preview exercises the proposed DOM contract and reviewed Gateway dashboard
geometry. It does not establish broad extraction or a supported framework cohort. Before extending
extraction to additional families, verify the packed consumers for Lit/DOM and all four adapters,
retain the Gateway source/license baseline and MIT/asset notices, and extract behavior once. Actual Gateway and
Domus migrations happen under their own admitted repository work, using the same reviewed cohort.
Retire local duplicates only after equivalent app, recovery, locale and accessibility journeys pass.
Core/adapter publication, Storybook delivery and each app's acceptance are distinct gates.

## Quality and release

All authored behavior starts with tests and requires 100% supported statements, branches, functions
and lines globally and per module, with independent source inventory and executable architecture
constraints. The primary Draft allocates 64 distinct minimum cases. CI Check must aggregate
all required implemented checks on every PR head; the initial CI now validates all implemented source; broader browser support, adapter and adoption gates remain pending.
Record exact toolchain, source, lock, package digests and framework/browser results. Verify npm
publication rights before any publish. Preserve one tested previous app/cohort rollback and all user
data and original-operation recovery. Never overwrite an existing package version after partial delivery.

## Catalog validation

Bootstrap uses the unchanged original Copilot catalog SDK from the official source revision
`3e7ceea08e6131360e026937d1c0cc1b120472e0` used by the installed Action at preparation time.
The following three source files were byte-verified against that revision in an existing checkout:

| Original SDK file | SHA-256 |
|---|---|
| src/infrastructure/specification_catalog_validator.cjs | 7de4c036e5dee6477581502984d02037e6fd3bd3fa2f2434ef4dc862666365b1 |
| src/infrastructure/specification_catalog_publication.cjs | 92d31ff9a9ff7a9f8491dc492ccf7e1b039ba5d6ff0da43e7f252111b7e76d5b |
| src/domain/specification_catalog_path_policy.cjs | bb97e2432d97c61b5cc123adcdb43acc49f01d3bb52693d372c37829133ab139 |

These are external tool identities, not copied files or ha-ui implementation paths. No Copilot
source, generated workflow or installed resource is modified. For this bootstrap, use a reviewed
read-only Copilot checkout and an absolute target root. `COPILOT_SOURCE_ROOT` and `HA_UI_ROOT` below
are operator-selected absolute paths; the three files must match the verified source before use.
From the ha-ui repository, run with Node 24 or newer:

```bash
export HA_UI_ROOT="$PWD"
export COPILOT_SOURCE_ROOT="/absolute/path/to/reviewed/copilot"
node -e 'const path = require("node:path"); const sdk = require(path.join(process.env.COPILOT_SOURCE_ROOT, "src/infrastructure/specification_catalog_validator.cjs")); sdk.main(["--write"], process.env.HA_UI_ROOT);'
node -e 'const path = require("node:path"); const sdk = require(path.join(process.env.COPILOT_SOURCE_ROOT, "src/infrastructure/specification_catalog_validator.cjs")); sdk.main([], process.env.HA_UI_ROOT);'
```

Generation writes only the target generated index. Validation checks actual path/cardinality and
index agreement; it does not establish semantic completeness, native feature admission, implemented
behavior or release readiness. Do not run an absolute SDK CLI without the explicit target root:
its default root belongs to the external tool checkout. CI reads the same original SDK at its exact pinned revision; it validates rather than regenerates the index.
The local procedure above remains available for catalog maintenance. Do not invent or weaken a replacement
validator to turn missing evidence into acceptance.

## Next transition

Native issue #7 published the delivery companion on its exact managed branch before implementation.
Complete the component renderers, actual framework adapters/consumers, Storybook and staged delivery
acceptance on that branch, retaining all 64 baseline and six companion cases. The first source
contract and green incremental tests do not establish a complete component library or app adoption.

## First component contract: controlled upper navigation

Import `HaTabs` and `registerTabs` from `@vypdev/ha-ui/tabs`; call registration only at the
client boundary. It defines `vyp-ha-tabs` explicitly, preserves pre-upgrade property values,
allows repeated calls with the same constructor and rejects another installed constructor.
The root and contracts entrypoints stay DOM-independent. The component entrypoint is intended for clients. Lit may install its own DOM shim when imported
on a server; ha-ui does not define a tag there and rejects registration even with that shim. No server-rendered
Shadow DOM or framework hydration support is claimed.

Set the `state` property to the validated `NavigationState` contract. It is property-only;
serialized object attributes and HTML-string rendering are unsupported. Assignment validates
and snapshots before replacing the previous state. No programmatic assignment emits intent.
Each user action emits one cancelable, bubbling, composed `ha-selection-request` CustomEvent,
with frozen `{kind, id}` detail. Apps own selected state and routes. Canceling intent prevents
the original link navigation; unmodified accepted navigation retains the native anchor default.
Modified link clicks retain browser behavior and do not emit a selection request. Disabled
links have no target or tab stop. Stale DOM events during a pending state replacement are rejected.

Navigation renders a labeled `nav` with links and `aria-current=page`. Panels render a labeled
horizontal `tablist`, native button tabs and actual same-shadow-root labeled `tabpanel` sections.
Panel item IDs name light-DOM slots. Inactive panel wrappers are hidden, including slotted focus
targets. Arrow keys skip disabled tabs and wrap; Home/End move focus. RTL reverses horizontal
arrows. Activation is manual through native Enter/Space/click, while Tab follows normal focus
order. Null selection keeps a keyboard entry without silently selecting a panel.

The common dashboard bar uses the measured HA text-tab geometry: 56px targets, 14px Medium
Roboto with a 1.6 line height, 16px horizontal padding and a 2px current indicator. The inner
content uses 18px top and 14px bottom padding; inactive items retain the header text color at
0.8 opacity, with another 0.5 factor for disabled content. Keyboard focus uses HA's gray 2px
ring inset by 5px. The header surface/text inherit `--app-header-background-color` and
`--app-header-text-color` before the ordinary card/text fallbacks. Domus still owns its sections
and layout. Local icon-only, icon-and-text and mixed items use the same renderer; overflow affordances and full installed-app visual acceptance remain required.
Public CSS tokens are `--vyp-ha-font-family`, `--vyp-ha-border`, `--vyp-ha-surface`,
`--vyp-ha-tab-padding`, `--vyp-ha-text-secondary`, `--vyp-ha-text`, `--vyp-ha-tab-indicator-color`,
`--vyp-ha-focus-ring`, `--vyp-ha-tab-border` and `--vyp-ha-primary`. The focus ring inherits HA's `--wa-focus-ring`; the
indicator inherits `--app-header-selection-bar-color`/`--ha-tab-indicator-color` before current text.
The bar border inherits `--app-header-border-bottom`, falling back to a 1px
`--vyp-ha-border`/`--divider-color` rule. `--vyp-ha-tab-border` overrides the full border.
Defaults inherit the corresponding HA theme variables where available. Overrides update live;
no global styles, network, storage, timers or animation are introduced. Exposed shadow parts are
`bar`, `item`, `content`, `icon`, `label` and `panel`. The `content` part owns the visible focus ring;
links/buttons retain the actual keyboard focus and semantics. Navigation binding and packed browser evidence are in the [framework guide](framework-adapters.md);
forms, other families and the complete framework/client boundary matrix remain separate gates.

The interaction model follows [WAI-ARIA APG tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)
and uses Lit's documented [reactive properties](https://lit.dev/docs/components/properties/)
and [events](https://lit.dev/docs/components/events/).

### Local navigation icons and labels

Each item may supply `iconPath`, an inert local SVG path command string in a fixed `0 0 24 24`
view box, and `showLabel`, which defaults to true. A missing/null path retains text-only display.
A hidden visible label requires an icon; the nonempty `label` is always required and remains the
native link/tab's accessible name. Icon-only controls also expose the label as a native hover title.
The SVG is decorative, not focusable, and contains only the controlled path attribute. It adds no
independent keyboard target or event subscription. Routes, selection and cancellation stay unchanged.

The contract bounds path data to 16,384 characters, an initial M/m and local SVG command/number
characters. This is a lexical data boundary, not a general SVG geometry parser. Consumers provide
reviewed path geometry; no HTML, URLs, external images, icon-name lookup, HA registry or application
API is part of the input. The same immutable state passes through all four framework bindings.
No binding draws a second icon or installs another framework or an icon pack.

Measured HA icon tabs use 24px glyphs and a 56px target. Their content has 16px top/12px bottom
padding, with an 8px logical icon/text gap when text is shown. Text-only padding and geometry are
preserved. `--vyp-ha-tab-icon-size` and `--vyp-ha-tab-icon-gap` override the size and gap; the defaults
inherit `--mdc-icon-size` and `--ha-space-2`. Fill and path opacity inherit HA's `--icon-primary-color`
and `--icon-primary-opactity` (the upstream variable spelling), with currentColor/1 fallbacks.
Names, visibility, path data and theme overrides update on the same live control without an intent.

## Controlled text field

The second shared family is a single-line text field. `textFieldState` validates immutable presentation
configuration: label, optional description/placeholder/error, required/readOnly, UTF-16 min/max
lengths and localized required/short/long messages. `textFieldValue` accepts well-formed single-line
strings up to 16,384 UTF-16 units; it preserves literal text and does not log values. Form names are
bounded inert text. Invalid input has the bounded `invalid_field` diagnostic.

`vyp-ha-field` is a form-associated element with one visible shadow input, an actual label and
linked help/error text. Its state object and value are properties. Name, disabled and readonly have standard
host attribute semantics; the value attribute supplies defaultValue for initial/reset behavior.
Current value is never reflected into HTML. Explicit client registration and properties assigned
before upgrade follow the same cohort rules as navigation.

Values remain controlled by the application. A typed, cancelable, composed `ha-value-request`
requests input/reset/restore/autocomplete changes; assigning a value does not emit one. A controller
accepts by assigning value, or rejects by leaving it unchanged/canceling. The field retains accepted
form state and restores the caret when an asynchronously accepted request matches the proposal.
Composition must not emit partial text or overwrite a newer application value. Native form reset
and state-restoration callbacks use that same controlled protocol; framework form bridges must
acknowledge it using their own model APIs, including Angular's value accessor.

ElementInternals supplies form ownership, name/value submission, disabled fieldsets and constraint
validation. The readonly host attribute bars validation and makes the native input non-editable.
The public form/labels/validity APIs, focus, blur, custom validity, reset, reparenting and keyboard
submission are exercised in actual Chromium forms. Import `HaTextField` and `registerField` from
`@vypdev/ha-ui/field`, and call registration at the explicit client boundary. Import the pure
contracts from `@vypdev/ha-ui/field-contracts`; these require no DOM globals or DOM types. The
field is text-only. React, Vue, Angular and
Svelte text-field bindings and native form-model bridges pass the pinned compiled consumers; other
control families and their bridges remain required. Browser state-restoration callbacks are exercised
explicitly; automatic history restoration, real device IME behavior and other engines remain
unverified. No complete family matrix or product acceptance is claimed.

The implementation follows the [HTML custom-element form contract](https://html.spec.whatwg.org/dev/custom-elements.html)
and [form control infrastructure](https://html.spec.whatwg.org/dev/form-control-infrastructure.html).


The standard `form` attribute supports an external form owner. `disabled` is a boolean attribute:
`disabled="false"` still disables the field. `readOnly` projects the immutable state's readOnly
flag and reflects `readonly`. Invalid name/default attributes are restored before their bounded
error is reported; current values are never included in diagnostics. Removing a text attribute
retains its absence. Programmatic values participate in required/min/max/custom validation.
Native form validation reveals linked errors as well as field-level checkValidity/reportValidity.
An application can cancel Enter in its key handler; a deferred submit checks that the owner is
unchanged and that the field is still enabled. It preserves the first native default submitter,
including its name/value and disabled state. With no submitter, multiple blocking fields prevent
implicit submission, including disabled, readonly and hidden text blockers. A disabled unnamed
native proxy lets the browser count each shared field when Enter starts on another native input;
the shared algorithm skips that tracked proxy and counts its owner once. It contributes no form
data or current value. Synthetic key events do not trigger submission. See the
[field contract](field-contract.md) for the native differential and original HA visual reference.

The native input has a real associated label and delegates focus through an external label too.
The core owns all field markup, 56px minimum height, 16px padding, focus/error treatment and live
HA theme inheritance. Field tokens additionally include `--vyp-ha-field-radius` and
`--vyp-ha-danger` and `--vyp-ha-placeholder`; shadow parts are `field`, `control`, `label`, `input`, `help` and `error`. Controlled
reset requires the application to acknowledge the request, just like a normal edit. Cancellation
does not undo a value explicitly assigned by application code. This preview stores no values,
performs no network calls and grants no application permission.

`fieldValueDetail` is available from the DOM-independent field-contracts entrypoint. It validates
exactly value and reason, accepting input/reset/restore/autocomplete only, snapshots the bounded
text value and freezes the result. Framework model bridges validate before invoking app observers
and use that snapshot after them. FieldValueReason and FieldValueDetail types are also DOM-free.

A readonly field keeps its reflected `readonly` attribute and successful form value, while the
browser excludes it from constraint validation. Stored validity flags and the ElementInternals
validation message remain inspectable; they do not imply that the control blocks submission.
Changing back to editable immediately restores normal required/length/custom validation. Five
source-browser and independently installed-core cases verify actual form submissions for required
empty, too-short, too-long, state-error and custom-error values. This follows the HTML Standard's
[readonly FACE contract](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-element-conformance)
and [ElementInternals validationMessage getter](https://html.spec.whatwg.org/multipage/custom-elements.html#dom-elementinternals-validationmessage).

## Native-form button

The [button contract](button-contract.md) defines the real core API, states, decorative slots,
typed cancellation and exposed native submitter. The direct packed consumer checks native browser
submission/validation, name/value inclusion, default Enter, disabled behavior, busy focus and reset.
React/Vue/Angular/Svelte button exports and actual installed compiled consumers pass alongside
navigation and text-field bindings. The catalog uses the actual
shared button in field forms and has twelve button stories, including all eight visual variants.


## Typed single/multiple select

The [select contract](select-contract.md) defines the shared selector and its pure policies.
It preserves string/number/boolean model values and frozen arrays, including distinct 1 and "1"
options. Null is unselected. Missing/disabled options and mode mismatches preserve the model as an
explicit invalid selection; no replacement is invented. Successful FormData entries remain strings
and follow option order. Keyboard preview/commit, labels, localized errors, focus, validation, external form
owners, disabled fieldsets, reset and explicit typed restoration are exercised.

All four [framework bindings](framework-adapters.md#select-binding-contract) delegate to that same
renderer. Angular includes its value-accessor/validator bridge and documented native-validation form
opt-in. The catalog has thirteen select stories covering dropdowns, visible lists, required,
disabled/error, missing/disabled options, empty lists, cancellation and Spanish dark/narrow content. Other families,
framework SSR, broader browser engines and full application adoption remain required.

The single `size=1` control now uses the shared HA filled picker and a separate combobox/listbox
popup. The multiple dropdown uses chips and a searchable modal. Explicit lists use native radio
or checkbox rows; automatic mode retains the size-based projection.
The [independent original references](evidence/ha-select-reference.json) cover filled/empty,
placeholder, hover/focus, disabled/required/error/help, narrow/long labels, RTL, optional clear and
menu pointer/keyboard states. The current five-package cohort and four compiled framework consumers
pass. All 114 original-state comparisons across three platform/architecture targets satisfy exact computed styles, 0.1px geometry and the
documented selector-only nearly-identical raster bounds; existing exact visual gates also pass.
Twelve catalog form journeys and nine compiled ordinary/shadow/slotted scroll cases pass across
Chromium, Firefox and WebKit. The [acceptance receipt](evidence/shared-ui-foundation.json)
records this scope separately from the remaining component and application work.

## Native modal dialog

The [dialog contract](dialog-contract.md) defines the application-owned open property, named
content and footer projection, and typed confirm, cancel and dismissal requests. The dialog uses
the browser's modal top layer and the same shared button renderer. The catalog includes standard
and alert surfaces, controlled cancellation, pending confirmation and long content. Installed
framework consumers exercise focus return and teardown, while the [visual gate](visual-parity.md)
compares the compiled dialog with the original Home Assistant modules.

## Controlled checkbox and visual acceptance

The [checkbox contract](checkbox-contract.md) defines the boolean model, independent mixed flag,
closed request snapshots, successful entries, validation and reset/restoration semantics. React,
Vue, Angular and Svelte bindings use the one core renderer, including Angular Forms integration.
The catalog adds eleven checkbox stories and the exact locally bundled HA Roboto font files.

The [HA visual-equivalence procedure](visual-parity.md) is a required review gate for every family.
A matching functional API or 100% coverage does not establish appearance. Checkbox measurements
are scoped to the actual recorded HA states. Text-only navigation controls now have their own
measured baseline; icons and overflow affordances still require review. Buttons, text fields and
selects still require direct comparison and correction before acceptance. This work precedes further
visual families and application adoption, so those apps do not adopt an uncalibrated visual layer.


### Narrow navigation and local panels

Both modes share the same 56px horizontally scrolling bar. `scrollStartLabel` and
`scrollEndLabel` accept optional nonempty localized text, with English defaults. They name
native paging buttons; paging, focus reveal and mouse panning never request a selection.
Buttons use the measured HA gradients and local Font Awesome chevrons. RTL uses logical
start/end paging and negative native scroll offsets. Resize, content/font geometry and
ancestor direction/style changes update the available edges without moving document scroll.

Programmatic selection reveals its destination without moving focus. A newer keyboard focus
wins over a deferred initial reveal and stays clear of the arrow overlays. Labels wider than
the viewport align their logical start. Paging respects system reduced motion and the public
`--vyp-ha-motion-duration:0ms` override. Pointer movement must exceed one CSS pixel before it
pans; modified input and keyboard activation retain their native behavior. Disconnect and
navigation-kind replacement retire observers, scheduled work and window gesture listeners.

A focused arrow that reaches its edge remains present with `aria-disabled="true"` until blur.
This deliberate accessibility exception preserves focus; the original HA component removes
the focused arrow. Other resting, hover and focus visuals use the original measured geometry.

## Card surface

The [card contract](card-contract.md) defines a DOM-free title, a native heading level and the
standard or raised surface. Body and optional actions are ordinary projected content, so the
application owns layout inside the card, form participation, command callbacks and navigation.
The [catalog](storybook.md) covers narrow and right-to-left content and compares the compiled
renderer with the original HA card. Rows and grids provide the surrounding collection layout.

## Rows and responsive grids

The [layout contract](layout-contract.md) defines passive list rows with native application
actions and CSS grid tracks with fixed, responsive or square cells. These components compose
with cards and keep their children in source order as the container changes width.
The [catalog](storybook.md) shows ordinary text rows, narrow and right-to-left examples,
and card grids that respond to their own container.

## Feedback surfaces

The [feedback contract](feedback-contract.md) covers inline notices, error announcements,
empty states and loading. The application owns each update and any projected action. The
renderer keeps the action outside the live announcement so that a native control retains its
form, keyboard and focus behavior. No application service or timer runs inside the component.

### Separate multiline control

The bounded `vyp-ha-textarea` increment belongs to the existing shared foundation.
Its [public contract](textarea-contract.md) and [native companion](../specs/multiline-textarea.md)
preserve all existing owner requirements and cases. Package validation, reviewed
cohort publication and actual Domus #157 adoption remain separately evidenced gates.

## Native UI kit implementation

The selected [native UI kit specification](../specs/native-ui-kit.md) adds 61
acceptance cases to the retained foundation and delivery inventories. Work proceeds
through foundations and coexistence, existing control corrections, common primitives,
page composition, optional HA presentation, and installed consumer qualification.
An implemented first increment does not complete the remaining families or contexts.

The following exact file identities are declared before their implementation. They
extend the existing capability; the selected specification and its inventories remain
unchanged. The evidence record distinguishes planned, executed, and pending checks.
The [independent-bundle contract](component-cohort.md) documents canonical construction,
compatibility diagnostics and qualification of separately built applications.

| Path | Change |
|---|---|
| packages/core/src/cohort.ts | create |
| packages/core/src/components/registration.ts | create |
| tooling/component-cohort.mjs | create |
| tests/component-cohort.test.mjs | create |
| tests/contracts/component-registration.test.ts | create |
| tests/consumers/coexistence.ts | create |
| tests/consumers/browser-environment.ts | create |
| tests/consumers/fixtures/coexistence/client.ts | create |
| tests/consumers/fixtures/coexistence/index.html | create |
| docs/component-cohort.md | create |
| docs/evidence/native-ui-kit.json | create |

See the [versioned appearance contract](theme.md) and [existing control migration](native-controls.md).

The foundation increment publishes scoped static assets. Host appearance is inherited in
embedded mode; standalone mode deliberately installs the versioned reference defaults.

| Path | Change |
|---|---|
| packages/core/styles/theme.css | create |
| packages/core/styles/fonts.css | create |
| packages/core/styles/fonts-roboto.css | create |
| packages/core/LICENSES/Roboto-Apache-2.0.txt | create |
| packages/core/LICENSES/Noto-Sans-Arabic-OFL-1.1.txt | create |
| docs/theme.md | create |
| docs/evidence/theme-reference.json | create |
| tests/theme-assets.test.mjs | create |
| tests/browser/theme.test.ts | create |
| tests/consumers/foundation.ts | create |
| tests/consumers/fixtures/foundation/client.ts | create |
| tests/consumers/fixtures/foundation/index.html | create |

The existing-control corrections retain all form and editing contracts; only the
selected native-kit visual defaults change in the next cohort.

| Path | Change |
|---|---|
| tests/browser/select-containment.test.ts | create |
| tests/browser/textarea-parity.test.ts | create |
| docs/native-controls.md | create |
| docs/evidence/textarea-reference.json | create |

CSS export declarations are shipped for strict installed TypeScript consumers.

| Path | Change |
|---|---|
| packages/core/styles/theme.d.ts | create |
| packages/core/styles/fonts.d.ts | create |

The foundation/correction increment also updates these existing owned identities.
All changes remain inside the selected companion's retained foundation contract.

| Path | Change |
|---|---|
| packages/core/src/components/field.ts | update |
| packages/core/src/components/button.ts | update |
| packages/core/src/components/tabs.ts | update |
| packages/core/src/components/select.ts | update |
| packages/core/src/components/select-chips.ts | update |
| packages/core/src/components/checkbox.ts | update |
| packages/core/src/components/textarea.ts | update |
| packages/core/src/textarea-contracts.ts | update |
| packages/core/src/components/card.ts | update |
| packages/core/src/components/dialog.ts | update |
| packages/core/src/components/feedback.ts | update |
| packages/core/src/components/layout.ts | update |
| packages/core/src/index.ts | update |
| packages/core/package.json | update |
| packages/core/NOTICE | update |
| tests/contracts/textarea.test.ts | update |
| tests/browser/textarea.test.ts | update |
| tests/storybook/textareas.ts | update |
| tests/consumers/packed.test.ts | update |

The production SSR shells now load the same shipped foundation assets.

| Path | Change |
|---|---|
| tests/consumers/ssr/fixtures/next/app/layout.jsx | update |
| tests/consumers/ssr/fixtures/next/app/page.jsx | update |
| tests/consumers/ssr/fixtures/nuxt/app/app.vue | update |
| tests/consumers/ssr/fixtures/sveltekit/src/routes/+page.svelte | update |
| tests/consumers/ssr/journey.mjs | update |

| Path | Change |
|---|---|
| tests/storybook/select-visual.ts | update |

The approved R1 font-alias policy extends the selector caption fallback chain.
The retained visual check records that finite metadata difference and requires a
loaded Roboto face plus original caption glyph geometry and unchanged raster
bounds. Captured originals and raster tolerances remain unchanged.

The disclosure increment uses the existing shared button and all four bindings.
These exact additional identities are declared before implementation.

| Path | Change |
|---|---|
| tests/browser/button-disclosure.test.ts | create |
| tests/consumers/framework-disclosure.ts | create |
| tests/consumers/disclosure.ts | create |
| packages/core/src/button-contracts.ts | update |
| tests/contracts/button.test.ts | update |
| tests/browser/button-framework-fixture.ts | update |
| tests/consumers/frameworks.ts | update |
| tests/consumers/fixtures/react/client.ts | update |
| tests/consumers/fixtures/vue/client.ts | update |
| tests/consumers/fixtures/angular/client.ts | update |
| tests/consumers/fixtures/svelte/Consumer.svelte | update |
| tests/consumers/foundation.ts | update |
| tests/consumers/fixtures/foundation/client.ts | update |
| docs/button-contract.md | update |

| Path | Change |
|---|---|
| stories/button.example.ts | update |
| stories/button.stories.ts | update |

Font binaries are generated package outputs, avoiding duplicate tracked copies of
already pinned inputs. The build verifies all five complete byte hashes before
writing any output. Roboto comes from the existing frozen registry dependency;
Noto comes from the existing reviewed catalog asset. This retains offline package
loading and the same public relative URLs, with source and licence provenance.
Files under `packages/core/styles/fonts/` are generated package outputs; the
reviewed generator and tests below own their source identity.

| Path | Change |
|---|---|
| tooling/theme-assets.mjs | create |
| tests/theme-assets-generator.test.mjs | create |
| package.json | update |
| .gitignore | update |
| tests/theme-assets.test.mjs | update |


Independent originals for new families are built from unmodified HA source in an
isolated, frozen test-only dependency workspace. Generated reference/candidate
images remain verification outputs. Existing archived originals and all visual
thresholds remain unchanged. Production packages import none of this runtime.

| Path | Change |
|---|---|
| tests/original-controls/package.json | create |
| tests/original-controls/pnpm-workspace.yaml | create |
| tests/original-controls/pnpm-lock.yaml | create |
| tests/original-controls/.npmrc | create |
| tests/original-controls/tsconfig.json | create |
| tests/original-controls/assets.d.ts | create |
| tests/original-controls/index.html | create |
| tests/original-controls/entry.ts | create |
| tests/original-controls/fixture.css | create |
| tests/original-controls/manifest.json | create |
| tests/original-controls/README.md | create |
| tests/original-controls/NOTICE | create |
| tests/original-controls/LICENSES/Home-Assistant-Apache-2.0.txt | create |
| tests/original-controls/LICENSES/Noto-Sans-Arabic-OFL-1.1.txt | create |
| tests/original-controls/upstream/common/dom/fire_event.ts | create |
| tests/original-controls/upstream/common/style/derived-css-vars.ts | create |
| tests/original-controls/upstream/components/ha-switch.ts | create |
| tests/original-controls/upstream/data/haptics.ts | create |
| tests/original-controls/upstream/resources/theme/color/color.globals.ts | create |
| tests/original-controls/upstream/resources/theme/color/core.globals.ts | create |
| tests/original-controls/upstream/resources/theme/color/semantic.globals.ts | create |
| tests/original-controls/upstream/resources/theme/color/wa.globals.ts | create |
| tests/original-controls/upstream/resources/theme/core.globals.ts | create |
| tests/original-controls/upstream/resources/theme/main.globals.ts | create |
| tests/original-controls/upstream/resources/theme/semantic.globals.ts | create |
| tests/original-controls/upstream/resources/theme/typography.globals.ts | create |
| tests/original-controls/upstream/resources/theme/wa.globals.ts | create |
| tooling/original-controls.mjs | create |
| tests/original-controls.test.mjs | create |
| docs/evidence/ha-switch-reference.json | create |
| tests/original-controls/LICENSES/WebAwesome-MIT.txt | create |
| tests/original-controls/LICENSES/Lit-BSD-3-Clause.txt | create |
| tests/original-controls/LICENSES/ha-ui-MIT.txt | create |
| tests/original-controls/LICENSES/Third-party-notices.txt | create |

### Binary switch increment

The first common primitive implements HAUI-I46-R6 / HAUI-NativeKit-I46-C021.
It uses a binary controlled model, one native switch input, the original HA
track/thumb hooks, independent original references and four thin bindings.
The current increment passes installed consumers in all four frameworks and
96 independent original state/theme/engine comparisons. All 192 unmasked paint
regions and 90 whole frames match exactly; six hint frames retain the deliberate
44px native-row spacing difference. All retained gates pass with 1,865 tests,
full per-file coverage and 248 catalog accessibility combinations. Remaining
common primitives and unperformed human/device checks stay open.

| Path | Change |
| --- | --- |
| packages/core/src/switch-contracts.ts | create |
| packages/core/src/components/switch.ts | create |
| packages/react/src/switch.ts | create |
| packages/vue/src/switch.ts | create |
| packages/angular/src/switch.ts | create |
| packages/svelte/src/Switch.svelte | create |
| tests/contracts/switch.test.ts | create |
| tests/browser/switch.test.ts | create |
| tests/browser/switch-framework-fixture.ts | create |
| tests/browser/react-switch.test.ts | create |
| tests/browser/vue-switch.test.ts | create |
| tests/browser/angular-switch.test.ts | create |
| tests/browser/svelte-switch.test.mjs | create |
| tests/browser/fixtures/SvelteSwitch.svelte | create |
| stories/switch.example.ts | create |
| stories/switch.stories.ts | create |
| docs/switch-contract.md | create |
| tests/consumers/switches.ts | create |
| tests/consumers/switch-visual.ts | create |
| tests/consumers/fixtures/switch/index.html | create |
| tests/consumers/fixtures/switch/client.ts | create |

### Native icon button increment

HAUI-I46-R6 / HAUI-NativeKit-I46-C024 adds a named icon command with HA's
48px default circle, inset focus ring and selected/hover layer. It reuses the
native button renderer and form/intent policy, with one decorative icon
projection. The original source is separately compiled and retains its exact
bytes. The current plain variant passes 96 exact original/clean-installed frames,
all four compiled bindings and thirteen-element coexistence in both load orders.
That increment at `77d9895` passed 1,947 tests and full per-file coverage, with
123 stories, 14 docs entries and 272 accessibility matrix runs. Specialized
icon-toggle/group variants and unperformed human/device checks stay open.

| Path | Change |
| --- | --- |
| packages/core/src/icon-button-contracts.ts | create |
| packages/core/src/components/icon-button.ts | create |
| packages/react/src/icon-button.ts | create |
| packages/vue/src/icon-button.ts | create |
| packages/angular/src/icon-button.ts | create |
| packages/svelte/src/IconButton.svelte | create |
| tests/contracts/icon-button.test.ts | create |
| tests/browser/icon-button.test.ts | create |
| tests/browser/icon-button-framework-fixture.ts | create |
| tests/browser/react-icon-button.test.ts | create |
| tests/browser/vue-icon-button.test.ts | create |
| tests/browser/angular-icon-button.test.ts | create |
| tests/browser/svelte-icon-button.test.mjs | create |
| tests/browser/fixtures/SvelteIconButton.svelte | create |
| stories/icon-button.example.ts | create |
| stories/icon-button.stories.ts | create |
| docs/icon-button-contract.md | create |
| docs/evidence/ha-icon-button-reference.json | create |
| tests/consumers/icon-buttons.ts | create |
| tests/consumers/icon-button-visual.ts | create |
| tests/consumers/fixtures/icon-button/index.html | create |
| tests/consumers/fixtures/icon-button/client.ts | create |
| tests/original-controls/upstream/components/ha-icon-button.ts | create |
| tests/original-controls/upstream/components/ha-button.ts | create |
| tests/original-controls/upstream/components/ha-svg-icon.ts | create |

### Radio and radio-group increment

HAUI-I46-R6 / HAUI-NativeKit-I46-C022 adds independent native radios with
name/form/root-scoped exclusivity, plus a typed group with an actual legend and
the same radio renderer. Controlled acceptance, cancellation, disabled recovery,
arrow navigation and native forms pass in all four installed bindings. The
default appearances pass 150 exact original/installed whole frames in three
engines. [The contract](radio-contract.md) records the intentional native-target
and unavailable-value differences; radio-button appearance remains unqualified.

For regional settings and other descriptive choices, `RadioGroup` also offers
[option cards](radio-contract.md#option-cards). It retains the same native
radio targets, controlled values and form bindings.

The increment passes 2,126 tests in 134 files with full per-file coverage, five
sequential installed-package phases, production SSR and every retained original
gate. Fifteen tags coexist in both load orders. The catalog contains 136 stories,
15 docs entries and 296 accessibility combinations. Remote results remain bound
to their observed revision in the [evidence record](evidence/native-ui-kit.json).
The common-primitives milestone and the complete native kit remain partial.

| Path | Change |
| --- | --- |
| packages/core/src/radio-contracts.ts | create |
| packages/core/src/components/radio.ts | create |
| packages/core/src/components/radio-group.ts | create |
| packages/react/src/radio.ts | create |
| packages/react/src/radio-group.ts | create |
| packages/vue/src/radio.ts | create |
| packages/vue/src/radio-group.ts | create |
| packages/angular/src/radio.ts | create |
| packages/angular/src/radio-group.ts | create |
| packages/svelte/src/Radio.svelte | create |
| packages/svelte/src/RadioGroup.svelte | create |
| tests/contracts/radio.test.ts | create |
| tests/browser/radio.test.ts | create |
| tests/browser/radio-group.test.ts | create |
| tests/browser/radio-framework-fixture.ts | create |
| tests/browser/react-radio.test.ts | create |
| tests/browser/vue-radio.test.ts | create |
| tests/browser/angular-radio.test.ts | create |
| tests/browser/svelte-radio.test.mjs | create |
| tests/browser/fixtures/SvelteRadio.svelte | create |
| stories/radio.example.ts | create |
| stories/radio.stories.ts | create |
| docs/radio-contract.md | create |
| docs/evidence/ha-radio-reference.json | create |
| tests/consumers/radios.ts | create |
| tests/consumers/radio-visual.ts | create |
| tests/consumers/fixtures/radio/index.html | create |
| tests/consumers/fixtures/radio/client.ts | create |
| tests/original-controls/upstream/components/radio/ha-radio-group.ts | create |
| tests/original-controls/upstream/components/radio/ha-radio-option.ts | create |
| tests/browser/radio-group-framework-fixture.ts | create |
| tests/browser/react-radio-group.test.ts | create |
| tests/browser/vue-radio-group.test.ts | create |
| tests/browser/angular-radio-group.test.ts | create |
| tests/browser/svelte-radio-group.test.mjs | create |
| tests/browser/fixtures/SvelteRadioGroup.svelte | create |
| tests/browser/radio-example.test.ts | create |

### Current HA interactive rows and lists

HAUI-I46-R6 / HAUI-NativeKit-I46-C023 now has separate current-density
InteractiveRow/List exports, preserving passive Row. Native action/link semantics,
application-owned current/pressed state, roving focus and independent secondary
siblings pass four actual installed bindings and 180 exact original/installed
frames. The row/list increment passed 2,269 source tests and full per-file coverage; its
160-story/17-doc catalog passed 344 accessibility combinations. Ripple-related
axe contrast incompletes are retained explicitly and reproduced on the originals;
accessible-profile text colors also pass direct composed-background checks.
See [the contract](interactive-row-contract.md) and
[cohort-bound evidence](evidence/ha-interactive-list-reference.json). Whole shell,
settings rows, remaining common controls and human/device qualification remain
separate work.

| Path | Change |
| --- | --- |
| packages/core/src/interactive-row-contracts.ts | create |
| tests/contracts/interactive-row.test.ts | create |
| docs/interactive-row-contract.md | create |
| packages/core/src/components/ripple.ts | create |
| packages/core/src/components/interactive-row.ts | create |
| packages/core/src/components/list.ts | create |
| tests/browser/ripple.test.ts | create |
| tests/browser/interactive-row.test.ts | create |
| tests/browser/list.test.ts | create |
| packages/react/src/interactive-list.ts | create |
| packages/vue/src/interactive-list.ts | create |
| packages/angular/src/interactive-list.ts | create |
| packages/svelte/src/InteractiveRow.svelte | create |
| packages/svelte/src/List.svelte | create |
| tests/browser/interactive-list-framework-fixture.ts | create |
| tests/browser/react-interactive-list.test.ts | create |
| tests/browser/vue-interactive-list.test.ts | create |
| tests/browser/angular-interactive-list.test.ts | create |
| tests/browser/svelte-interactive-list.test.mjs | create |
| tests/browser/fixtures/SvelteInteractiveList.svelte | create |
| stories/interactive-list.example.ts | create |
| stories/interactive-row.stories.ts | create |
| stories/interactive-list.stories.ts | create |
| tests/browser/interactive-list-example.test.ts | create |
| tests/original-controls/upstream/components/item/ha-row-item.ts | create |
| tests/original-controls/upstream/components/item/ha-list-item-base.ts | create |
| tests/original-controls/upstream/components/item/ha-list-item-button.ts | create |
| tests/original-controls/upstream/components/list/ha-list-base.ts | create |
| tests/original-controls/upstream/components/list/ha-list-nav.ts | create |
| tests/original-controls/upstream/components/list/types.ts | create |
| tests/original-controls/upstream/components/ha-ripple.ts | create |
| tests/original-controls/upstream/common/dom/compare-node-order.ts | create |
| tests/original-controls/upstream/resources/styles.ts | create |
| tests/original-controls/upstream/components/ha-settings-row.ts | create |
| tests/original-controls/patches/tinykeys@4.0.1.patch | create |
| tests/consumers/interactive-lists.ts | create |
| tests/consumers/interactive-list-visual.ts | create |
| tests/consumers/fixtures/interactive-list/index.html | create |
| tests/consumers/fixtures/interactive-list/client.ts | create |
| tests/original-controls/LICENSES/tinykeys-MIT.txt | create |
| docs/evidence/ha-interactive-list-reference.json | create |

### Controlled native Tooltip

HAUI-I46-R6 / HAUI-NativeKit-I46-C025 adds controlled hover/focus help,
actual native descriptions and owned transient positioning without a Home
Assistant runtime. All four installed bindings and 96 exact unmasked original
frames pass. Real narrow ShadowRoot scrolling and desktop 200% Spanish/dark zoom
are recorded separately. Its published qualification passed 2,355 tests with full
per-file coverage and a 168-story/18-doc catalog with 368 accessibility
combinations. Contrast checker incompletes and measured opaque-color ratios
remain explicit. See [the contract](tooltip-contract.md) and
[cohort-bound evidence](evidence/ha-tooltip-reference.json). Twelve other common
primitive cases were still required at that qualification; the Menu/Expansion
increment below advances two of them. The remaining milestones and human/device
qualification remain required.

| Path | Change |
| --- | --- |
| packages/core/src/tooltip-contracts.ts | create |
| packages/core/src/components/tooltip.ts | create |
| packages/core/src/components/transient-position.ts | create |
| tests/contracts/tooltip.test.ts | create |
| tests/browser/tooltip.test.ts | create |
| tests/browser/transient-position.test.ts | create |
| packages/react/src/tooltip.ts | create |
| packages/vue/src/tooltip.ts | create |
| packages/angular/src/tooltip.ts | create |
| packages/svelte/src/Tooltip.svelte | create |
| tests/browser/tooltip-framework-fixture.ts | create |
| tests/browser/react-tooltip.test.ts | create |
| tests/browser/vue-tooltip.test.ts | create |
| tests/browser/angular-tooltip.test.ts | create |
| tests/browser/svelte-tooltip.test.mjs | create |
| tests/browser/fixtures/SvelteTooltip.svelte | create |
| docs/tooltip-contract.md | create |
| tests/original-controls/upstream/components/ha-tooltip.ts | create |
| stories/tooltip.example.ts | create |
| stories/tooltip.stories.ts | create |
| tests/browser/tooltip-example.test.ts | create |
| tests/consumers/tooltips.ts | create |
| tests/consumers/tooltip-visual.ts | create |
| tests/consumers/fixtures/tooltip/index.html | create |
| tests/consumers/fixtures/tooltip/client.ts | create |
| docs/evidence/ha-tooltip-reference.json | create |

### Controlled native Menu and Expansion

HAUI-NativeKit-I46-C026 and HAUI-NativeKit-I46-C027 add native command/link menus
with roving focus, typeahead, dismissal and focus return, plus a native disclosure
with an actual controlled region and independent secondary actions. Both use
application-owned accepted state and four thin bindings. The complete local
campaign passes 2,499 source tests with full per-file coverage, all ten installed
phases, twenty-tag coexistence, three production SSR shells and the 185-story/
20-doc catalog with 416 accessibility cases. Menu has 96 exact whole-frame
comparisons; Expansion has 81 exact frames and three bounded Chromium dark-border
quantization cases out of 84. See their contracts and cohort-bound receipts below.
Standalone Chromium, Firefox and Safari passed 16 keyboard journeys each at
native 200% zoom, spanning 320 and 360 CSS px, English and Spanish, both themes,
and both text directions. Safari's Menu returned focus after Escape and action
activation. Expansion preserved the same draft input through collapse and reopen.
Chromium and Firefox also ran all 16 combinations each with two integrations
in one document. Live appearance changes preserved the active draft and focus.
The second integration remained operable after the first was removed.
The authenticated Supervisor Ingress frame passed 16 combinations each at
native 200% zoom in Chromium and Firefox, and 16 at actual size in WebKit. All
three engines preserved the focused draft during an appearance update and
received the last accepted appearance again after reloading the iframe.
Product CI passed at `632fbd6`. Safari zoom for these controls in embedded and
Ingress layouts, physical-device checks, and broader visual acceptance remain
open. [Qualification evidence](evidence/native-ui-kit.json)

| Path | Change |
| --- | --- |
| packages/core/src/menu-contracts.ts | create |
| packages/core/src/components/menu.ts | create |
| packages/core/src/expansion-contracts.ts | create |
| packages/core/src/components/expansion.ts | create |
| packages/react/src/menu.ts | create |
| packages/vue/src/menu.ts | create |
| packages/angular/src/menu.ts | create |
| packages/svelte/src/Menu.svelte | create |
| packages/react/src/expansion.ts | create |
| packages/vue/src/expansion.ts | create |
| packages/angular/src/expansion.ts | create |
| packages/svelte/src/Expansion.svelte | create |
| tests/contracts/menu.test.ts | create |
| tests/contracts/expansion.test.ts | create |
| tests/browser/menu.test.ts | create |
| tests/browser/expansion.test.ts | create |
| tests/browser/transient-framework-fixture.ts | create |
| tests/browser/react-transients.test.ts | create |
| tests/browser/vue-transients.test.ts | create |
| tests/browser/angular-transients.test.ts | create |
| tests/browser/svelte-transients.test.mjs | create |
| tests/browser/fixtures/SvelteTransients.svelte | create |
| stories/menu.example.ts | create |
| stories/menu.stories.ts | create |
| stories/expansion.example.ts | create |
| stories/expansion.stories.ts | create |
| tests/browser/transient-examples.test.ts | create |
| tests/original-controls/upstream/components/ha-dropdown.ts | create |
| tests/original-controls/upstream/components/ha-dropdown-item.ts | create |
| tests/original-controls/upstream/components/ha-expansion-panel.ts | create |
| tests/original-controls/upstream/common/util/render-status.ts | create |
| tests/original-controls/LICENSES/mdi-js-Apache-2.0.txt | create |
| tests/consumers/menus.ts | create |
| tests/consumers/menu-visual.ts | create |
| tests/consumers/transient-visual.ts | create |
| tests/consumers/transients.ts | create |
| tests/consumers/expansions.ts | create |
| tests/consumers/expansion-visual.ts | create |
| tests/consumers/fixtures/menu/index.html | create |
| tests/consumers/fixtures/menu/client.ts | create |
| tests/consumers/fixtures/expansion/index.html | create |
| tests/consumers/fixtures/expansion/client.ts | create |
| docs/menu-contract.md | create |
| docs/expansion-contract.md | create |
| docs/evidence/ha-menu-reference.json | create |
| docs/evidence/ha-expansion-reference.json | create |
| tests/consumers/ssr/journey.mjs | update |
| tests/consumers/ssr/fixtures/next/app/page.jsx | update |
| tests/consumers/ssr/fixtures/next/app/client-tabs.jsx | update |
| tests/consumers/ssr/fixtures/nuxt/app/app.vue | update |
| tests/consumers/ssr/fixtures/nuxt/app/components/ClientTabs.client.vue | update |
| tests/consumers/ssr/fixtures/sveltekit/src/routes/+page.svelte | update |
| tests/consumers/ssr/fixtures/sveltekit/src/routes/ClientTabs.svelte | update |

### Chip and Badge qualification

HAUI-NativeKit-I46-C028 covers the public Chip and Badge components. The
pinned HA frontend has 32 px Chip and 36 px Badge surfaces. At the original
14 px root size, the Chip label uses 12.25 px type and a 17.5 px line height.
The kit uses native buttons for actions and supports Enter and Space for Badge.

The public state covers inert status, commands and controlled filter selection.
Removing an input chip emits a cancelable intent for the application. The same
renderers serve the four framework bindings.

The installed matrix covers 156 Chip and 60 Badge frames in Chromium, Firefox
and WebKit. Default Chromium on Linux at DPR 1 matched the first Tab in the
tested scrollable document. A one- or two-pixel difference remains in some
captures when the document fits the viewport. Native desktop Safari passed 24
standalone keyboard cases at 200% Page Zoom. The Android Companion emulator
passed a protected Ingress journey. Physical Android and iOS, Companion, and
the matching-revision remote result remain pending. VoiceOver is deferred.
[Chip and Badge contract](chip-badge-contract.md)

| Path | Change |
| --- | --- |
| packages/core/src/chip-badge-contracts.ts | create |
| packages/core/src/components/chip.ts | create |
| packages/core/src/components/badge.ts | create |
| tests/contracts/chip-badge.test.ts | create |
| tests/browser/chip.test.ts | create |
| tests/browser/badge.test.ts | create |
| docs/chip-badge-contract.md | create |
| packages/react/src/chip.ts | create |
| packages/react/src/badge.ts | create |
| packages/vue/src/chip.ts | create |
| packages/vue/src/badge.ts | create |
| packages/angular/src/chip.ts | create |
| packages/angular/src/badge.ts | create |
| packages/svelte/src/Chip.svelte | create |
| packages/svelte/src/Badge.svelte | create |
| tests/browser/chip-badge-framework-fixture.ts | create |
| tests/browser/react-chip-badge.test.ts | create |
| tests/browser/vue-chip-badge.test.ts | create |
| tests/browser/angular-chip-badge.test.ts | create |
| tests/browser/svelte-chip-badge.test.mjs | create |
| tests/browser/fixtures/SvelteChipsBadges.svelte | create |
| tests/original-controls/upstream/components/chips/ha-chip-base.ts | create |
| tests/original-controls/upstream/components/chips/ha-assist-chip.ts | create |
| tests/original-controls/upstream/components/chips/ha-filter-chip.ts | create |
| tests/original-controls/upstream/components/chips/ha-input-chip.ts | create |
| tests/original-controls/upstream/components/chips/ha-chip-set.ts | create |
| tests/original-controls/upstream/components/ha-badge.ts | create |

The next C028 acceptance increment adds independent installed comparisons and
public examples. Source-only prototype results do not qualify these new paths.

| Path | Change |
| --- | --- |
| tests/consumers/chips-badges.ts | create |
| tests/consumers/chip-badge-visual.ts | create |
| tests/consumers/fixtures/chip/client.ts | create |
| tests/consumers/fixtures/chip/index.html | create |
| tests/consumers/fixtures/badge/client.ts | create |
| tests/consumers/fixtures/badge/index.html | create |
| stories/chip.example.ts | create |
| stories/chip.stories.ts | create |
| stories/badge.example.ts | create |
| stories/badge.stories.ts | create |
| tests/browser/chip-badge-example.test.ts | create |
| docs/evidence/ha-chip-badge-reference.json | create |

### Android WebView controls

The installed Core was exercised in Android 17 using Android System WebView
157 and the onscreen keyboard. The form submitted the expected number, time,
leap date, date range with an optional start time, and slider value. The
progress fill followed the slider from 25% to 75%. In the registry, changing
area filters preserved the keyboard-entered search, and the matching table row
opened the device details. The embedded editor saved with the keyboard open,
returned focus to Edit, and displayed the success toast.
[Android WebView evidence](evidence/native-ui-kit.json)

### Settings composition increment (C040, partial)

SettingsSection, FormRow and PageActions share one core renderer and four thin
bindings. A real section heading names the group; each projected field retains
its own accessible label, validation, native form association and accepted value.
Rows reproduce HA density, supporting text and prefixes, and stack within a narrow
container. Descriptions/errors remain visible and long localized headings wrap.
The named wrapping action group preserves native Tab order and application-owned
submit/reset behavior. See [the complete contract](settings-contract.md).

A settings form can use `Card` with `actionsLayout: 'settings'` to reproduce
the bordered General settings card, including a projected field and a footer
that wraps actions at the inline end. The same state works in all four bindings.

Observed local cohort959passes2,626tests in183files with strict full coverage,
five reproducible archives, four actual compiled settings bindings,25tag
coexistence in both orders across3engines,3productionSSR shells and3production
engines. All54whole original-row frames match exactly. The213story/23doc catalog
passes512combinations and all16static phases. These observations qualify that
partial cohort; the later Progress source cohort requires its own artifacts.

The [General settings recipe](settings-contract.md#general-settings-page)
matches the measured card widths and gaps of the live Home Assistant page.
The installed Core passed 54 layout cases across Chromium, Firefox and WebKit.
C040 still needs a full-page pixel comparison, interactive regional states and
real mobile and Companion evidence. Human VoiceOver verification is deferred.

| Path | Change |
| --- | --- |
| packages/core/src/settings-contracts.ts | create |
| packages/core/src/components/settings.ts | create |
| packages/react/src/settings.ts | create |
| packages/vue/src/settings.ts | create |
| packages/angular/src/settings.ts | create |
| packages/svelte/src/SettingsSection.svelte | create |
| packages/svelte/src/FormRow.svelte | create |
| packages/svelte/src/PageActions.svelte | create |
| tests/contracts/settings.test.ts | create |
| tests/browser/settings.test.ts | create |
| tests/browser/settings-framework-fixture.ts | create |
| tests/browser/react-settings.test.ts | create |
| tests/browser/vue-settings.test.ts | create |
| tests/browser/angular-settings.test.ts | create |
| tests/browser/svelte-settings.test.mjs | create |
| tests/browser/fixtures/SvelteSettings.svelte | create |
| stories/settings.example.ts | create |
| stories/settings.stories.ts | create |
| tests/browser/settings-example.test.ts | create |
| docs/settings-contract.md | create |
| tests/consumers/settings.ts | create |
| tests/consumers/settings-visual.ts | create |
| tests/consumers/fixtures/settings-row/client.ts | create |
| tests/consumers/fixtures/settings-row/index.html | create |

### Progress design increment (C035, partial)

The next common primitive adds a public HA progress bar with finite bounded values,
a positive maximum, app-supplied localized value text and an explicit unknown
value. It is passive presentation: no network, timers, form values or operation
ownership. Shared CSS reproduces the pinned HA/Web Awesome track, indicator and
indeterminate paint. System and inherited explicit zero motion retain a static
unknown-value cue. All four bindings delegate to this renderer. Current source,
original, installed, SSR/catalog and device acceptance remain pending until run;
this declaration does not close C035 or the other approved primitive cases.

| Path | Change |
| --- | --- |
| packages/core/src/progress-contracts.ts | create |
| packages/core/src/components/progress.ts | create |
| packages/react/src/progress.ts | create |
| packages/vue/src/progress.ts | create |
| packages/angular/src/progress.ts | create |
| packages/svelte/src/Progress.svelte | create |
| tests/contracts/progress.test.ts | create |
| tests/browser/progress.test.ts | create |
| tests/browser/progress-framework-fixture.ts | create |
| tests/browser/react-progress.test.ts | create |
| tests/browser/vue-progress.test.ts | create |
| tests/browser/angular-progress.test.ts | create |
| tests/browser/svelte-progress.test.mjs | create |
| tests/browser/fixtures/SvelteProgress.svelte | create |
| stories/progress.example.ts | create |
| stories/progress.stories.ts | create |
| tests/browser/progress-example.test.ts | create |
| docs/progress-contract.md | create |


The current Progress source increment passes2,650tests in191files with100%global
and per-file coverage across194runtime files (191nonempty and3empty entries),
strict typing with0errors/0warnings, and14focused core/framework/example tests.
Its planned223story/24doc/560combination production catalog and native/installed
acceptance remain unperformed. Prior959settings qualification stays separate.


The installed Progress comparison uses the unmodified HA progress bar and
the bundled Web Awesome implementation. It checks whole frames at rest and
at fixed animation phases. The separate SDK keyboard, ARIA and reduced motion
checks cover the behavior of the public interface.

| Path | Change |
| --- | --- |
| tests/original-controls/upstream/components/progress/ha-progress-bar.ts | create |
| tests/consumers/progress-visual.ts | create |
| tests/consumers/fixtures/progress/client.ts | create |
| tests/consumers/fixtures/progress/index.html | create |

### Sections (C041)

Sections uses the 12-track card grid, 8 px gaps, and 56 px row unit from
Home Assistant. A double section can use 24 tracks on wide containers and
returns to 12 when compact. Applications can set a different compact span
and can opt into masonry placement based on measured content heights. Named
slots keep content, keyboard navigation, and assistive reading in the same
order as the item list when cards resize or their content changes.

SectionsView places complete sections on the responsive dashboard grid. It
centers the section columns, clamps wide sections to the available tracks, and
offers regular and dense placement. The bindings project their own headings,
cards, and dashboard header or footer into the shared layout.

| Path | Change |
| --- | --- |
| packages/core/src/components/sections.ts | create |
| packages/core/src/sections-contracts.ts | create |
| packages/svelte/src/Sections.svelte | create |
| packages/svelte/src/SectionsView.svelte | create |
| stories/sections.example.ts | create |
| stories/sections.stories.ts | create |
| tests/contracts/sections.test.ts | create |
| tests/browser/sections.test.ts | create |
| docs/sections-contract.md | create |

### Configuration reference pages (C042–C043, C049–C053)

The [configuration reference application](../examples/consumers/README.md#configuration-reference-application)
connects a searchable device list, detail form and edit dialog. It owns routing,
filters, accepted changes and retry. The same app mounts in a host document,
runs in a standalone document and can be framed at a nested path. The frame
applies explicit appearance snapshots from its configured parent.

At native 200% page zoom, Firefox 157 completed 96 installed-package journeys
through list, detail and edit at 320, 360, 768 and 1280 CSS px. The matrix covers
standalone mode, two integrations in the same document, and an iframe served
from a separate origin. The editor scrolled, focused the invalid field, and
returned focus to its opener after dismissal. All 64 live appearance changes
preserved the draft and focused input. [Qualification evidence](evidence/native-ui-kit.json)

The registry detail places identity, related actions and activity around the
entity cards in one, two or three columns. It uses the shell's `headerLayout: 'detail'`
to display up to two lines for a device or service name. [The service fixture comparison](evidence/native-ui-kit.json)
records card geometry, raster results and Supervisor Ingress behavior.

Applications can supply `registration.detail.entityGroups` for the Home Assistant
categories `notify`, `event`, `assist`, `config` and `diagnostic`. Each group
accepts `entities` and `disabledEntities`. The cards follow Home Assistant's
category order after Controls and Sensors. Active entities support the existing
links, detail dialog and controlled switch requests. Disabled entities appear
under a disclosure in their own card. The optional `registration.detail.update`
continues to supply the dedicated update row in Configuration.

Applications can supply `registration.detail.activity` with timestamps in Unix
milliseconds, subjects and display values, plus optional actor, context and
status. The reference groups events by local date, scrolls within the card and
opens a keyboard-accessible detail dialog. An optional `activityHref` links to
the application's full activity history. The reference reproduces Home
Assistant's fractional row placement while keeping the list in document flow.
The visual comparison pairs the same recorded events at four widths in
Chromium, Firefox and WebKit. [Activity comparison](evidence/native-ui-kit.json)

| Path | Change |
| --- | --- |
| examples/consumers/native-ui-kit/registry-view.ts | create |

### Appearance snapshots (C049–C053)

Applications can apply a revisioned appearance snapshot to an owned root.
The same contract supports same-document embedding, iframe or Ingress,
and standalone mode. The controller applies only a documented palette,
locale, direction, motion preference, profile, and font scale.

| Path | Change |
| --- | --- |
| packages/core/src/appearance-contracts.ts | create |
| packages/core/src/appearance.ts | create |
| tests/contracts/appearance.test.ts | create |
| tests/browser/appearance.test.ts | create |
| docs/appearance-contract.md | create |

The installed appearance exercise serves the host and frame from two
different origins. It applies the same snapshot contract in each app,
checks inherited versus independent palettes, and verifies that the frame
keeps its last accepted appearance through invalid and stale updates.

| Path | Change |
| --- | --- |
| tests/consumers/appearance.ts | create |
| tests/consumers/fixtures/appearance/index.html | create |
| tests/consumers/fixtures/appearance/client.ts | create |

### Application shell (C038–C039)

The shell has one title, a toolbar, an application content slot, and a
navigation projection. Standalone mode presents the same sidebar content
in a docked column or a modal drawer. Embedded mode projects the page
header, actions and content into the host page. Open and close requests
go to the application, which also owns navigation and the accepted state.

| Path | Change |
| --- | --- |
| packages/core/src/shell-contracts.ts | create |
| packages/core/src/components/shell.ts | create |
| packages/react/src/shell.ts | create |
| packages/vue/src/shell.ts | create |
| packages/angular/src/shell.ts | create |
| packages/svelte/src/AppShell.svelte | create |
| tests/contracts/shell.test.ts | create |
| tests/browser/shell.test.ts | create |
| docs/shell-contract.md | create |

| Path | Change |
| --- | --- |
| tests/browser/shell-framework-fixture.ts | create |
| tests/browser/react-shell.test.ts | create |
| tests/browser/vue-shell.test.ts | create |
| tests/browser/angular-shell.test.ts | create |
| tests/browser/svelte-shell.test.mjs | create |
| tests/browser/fixtures/SvelteShell.svelte | create |
| stories/shell.example.ts | create |
| stories/shell.stories.ts | create |

### Number field (C029)

The numeric field extends the catalog with a native spinbutton, a finite
number or an empty value, browser constraint validation and application
acceptance of proposed changes. It uses the established text-field theme.

| Path | Change |
| --- | --- |
| packages/core/src/number-field-contracts.ts | create |
| packages/core/src/components/number-field.ts | create |
| packages/react/src/number-field.ts | create |
| packages/vue/src/number-field.ts | create |
| packages/angular/src/number-field.ts | create |
| packages/svelte/src/NumberField.svelte | create |
| tests/contracts/number-field.test.ts | create |
| tests/browser/number-field.test.ts | create |
| stories/number-field.example.ts | create |
| stories/number-field.stories.ts | create |
| docs/number-field-contract.md | create |

### Slider (C030)

The horizontal slider follows the Home Assistant form control's track and
thumb dimensions. The native range input owns focus and keyboard semantics,
and an app-controlled value drives the visible track and form entry.

| Path | Change |
| --- | --- |
| packages/core/src/decimal-steps.ts | create |
| packages/core/src/slider-contracts.ts | create |
| packages/core/src/components/slider.ts | create |
| packages/react/src/slider.ts | create |
| packages/vue/src/slider.ts | create |
| packages/angular/src/slider.ts | create |
| packages/svelte/src/Slider.svelte | create |
| tests/contracts/slider.test.ts | create |
| tests/browser/slider.test.ts | create |
| stories/slider.example.ts | create |
| stories/slider.stories.ts | create |
| docs/slider-contract.md | create |
| tests/original-controls/upstream/components/ha-slider.ts | create |
| tests/original-controls/upstream/common/dom/get_main_window.ts | create |
| tests/original-controls/upstream/data/main_window.ts | create |
| tests/consumers/slider-visual.ts | create |
| tests/consumers/fixtures/slider/client.ts | create |
| tests/consumers/fixtures/slider/index.html | create |

### Toast (C034)

The toast presents app-owned messages, a live announcement, optional recovery
and controlled dismissal. Inline and viewport placement share one renderer.

| Path | Change |
| --- | --- |
| packages/core/src/toast-contracts.ts | create |
| packages/core/src/components/toast.ts | create |
| packages/react/src/toast.ts | create |
| packages/vue/src/toast.ts | create |
| packages/angular/src/toast.ts | create |
| packages/svelte/src/Toast.svelte | create |
| tests/contracts/toast.test.ts | create |
| tests/browser/toast.test.ts | create |
| stories/toast.example.ts | create |
| stories/toast.stories.ts | create |
| docs/toast-contract.md | create |
| tests/original-controls/upstream/components/ha-toast.ts | create |
| tests/original-controls/upstream/common/feature-detect/support-popover.ts | create |
| tests/consumers/toast-visual.ts | create |
| tests/consumers/fixtures/toast/client.ts | create |
| tests/consumers/fixtures/toast/index.html | create |

### Search, filters and actions (C037)

The shared search control proposes exact query edits and supports clearing,
active filter groups, counts, result phases, retry and application commands.
The results can project a data table or another application view. The filter
panel docks beside the results on wide layouts and opens in a native modal
on compact layouts. The application supplies the accepted state and data.

| Path | Change |
| --- | --- |
| packages/core/src/search-filters-contracts.ts | create |
| packages/core/src/components/search-filters.ts | create |
| packages/react/src/search-filters.ts | create |
| packages/vue/src/search-filters.ts | create |
| packages/angular/src/search-filters.ts | create |
| packages/svelte/src/SearchFilters.svelte | create |
| tests/contracts/search-filters.test.ts | create |
| tests/browser/search-filters.test.ts | create |
| tests/consumers/search-filters-fixture.ts | create |
| stories/search-filters.example.ts | create |
| stories/search-filters.stories.ts | create |
| docs/search-filters-contract.md | create |

### Entity, area and icon pickers (C044–C046)

The three picker states use a shared registry renderer, grouped search,
keyboard selection, and a scroll window for large registries. Applications
provide identifiers, labels, supporting text and optional path data. Each
selection or clear request goes to the application. During the local HA
comparison, the shared Historial selector displayed a 40 px search control
inside a 398 px wide picker. The stock picker switches from an anchored
panel to a sheet on narrow or short viewports.

| Path | Change |
| --- | --- |
| packages/core/src/picker-contracts.ts | create |
| packages/core/src/picker-view.ts | create |
| packages/core/src/components/picker.ts | create |
| packages/react/src/picker.ts | create |
| packages/vue/src/picker.ts | create |
| packages/angular/src/picker.ts | create |
| packages/svelte/src/Picker.svelte | create |
| tests/contracts/picker.test.ts | create |
| tests/browser/picker.test.ts | create |
| tests/consumers/picker-fixture.ts | create |
| stories/picker.example.ts | create |
| stories/picker.stories.ts | create |
| docs/picker-contract.md | create |

### Dashboard presentation (C047–C048)

Tiles render application-provided status, active and selected paint, and
horizontal or vertical composition. Native tile and icon buttons emit
distinct commands. Feature controls remain siblings. Dashboard headings
provide native levels and a badge slot. The formatter uses the accepted
locale, display precision, and unit spacing for both the standalone state
and tile state text.

| Path | Change |
| --- | --- |
| packages/core/src/dashboard-contracts.ts | create |
| packages/core/src/components/dashboard.ts | create |
| packages/react/src/dashboard.ts | create |
| packages/vue/src/dashboard.ts | create |
| packages/angular/src/dashboard.ts | create |
| packages/svelte/src/Tile.svelte | create |
| packages/svelte/src/Heading.svelte | create |
| packages/svelte/src/StateDisplay.svelte | create |
| tests/contracts/dashboard.test.ts | create |
| tests/browser/dashboard.test.ts | create |
| tests/browser/dashboard-framework-fixture.ts | create |
| tests/browser/fixtures/SvelteDashboard.svelte | create |
| tests/consumers/dashboard-fixture.ts | create |
| stories/dashboard.example.ts | create |
| stories/dashboard.stories.ts | create |
| docs/dashboard-contract.md | create |
