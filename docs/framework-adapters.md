# Framework bindings

This unpublished preview has shared navigation with local icons/labels, one controlled text field, native-form buttons, boolean checkboxes, typed single/multiple selects, native dialogs, card surfaces, rows and grids,
with four real framework bindings and text-field form bridges. Other controls and their bridges, framework
The named Next.js, Nuxt and SvelteKit server/client fixtures pass with installed packages. Broader browser support, public Storybook hosting, publication and app adoption remain required.

## Client registration and ownership

Call `registerTabs` from `@vypdev/ha-ui/tabs` at the application client boundary before mounting the
chosen framework. Importing a binding does not register tags or load the core DOM renderer. The
framework adapters import the renderer only as types; runtime imports are their own framework
and DOM-independent core validation policies. No binding imports Lit or registers a tag.
All use the same `vyp-ha-tabs` element, validated `NavigationState`, CSS tokens and typed native
`ha-selection-request` event. No routing, household state or authorization belongs in a binding.
Optional `iconPath` and `showLabel` remain presentation data in that same state. Source and actual
compiled consumers verify decorative SVGs, icon-only accessible names and runtime Spanish updates
through each binding. Rendering, icon geometry and label visibility belong to the shared core.

The app accepts selection by supplying a new state object. A native event callback may call
`preventDefault()` synchronously; the original event object and its cancellation are preserved.
Programmatic state updates emit no selection request. Node-safe contract imports are supported;
framework server rendering, hydration and raw component-module imports are separate, unaccepted gates.

| Binding | Validated preview | State/event/content API |
|---|---|---|
| Direct Lit/DOM | Lit 3.3.3 | `state` property; `ha-selection-request`; native named slots |
| React | 19.3.1; types 19.3.0 | `Tabs`, `state`, `onSelectionRequest`; React children with native slot attributes |
| Vue | 3.5.44 | `Tabs`, `state`, typed `selectionRequest` emit; default slot containing native named content |
| Angular | 22.2.4 | Standalone `Tabs` component on the core tag; `[state]`, `(selectionRequest)`, projected content |
| Svelte | 5.57.3 | `Tabs`, `state`, `onSelectionRequest`, `panels` map of Svelte snippets keyed by core item ID |

Peer versions are exact tested candidates, not inferred broader ranges. Every app installs core
plus its own binding and framework. None of these bindings installs another framework.

## Projection and lifecycle

React uses layout effects to apply complex properties and attach/remove a native event subscription.
Strict Mode, rerenders, callback replacement/removal and a retained former host are tested. Supported
host attributes are id, className, style, dir and lang; raw HTML strings are not a binding API.

Vue uses mounted/unmount hooks, a shallow host ref and a post-render state watch. Its typed emit
preserves the native event. Native fallthrough attributes and listeners reach the actual custom
element, including ARIA/data attributes, title, tabindex and hidden; updates and removals follow
Vue's normal lifecycle. Controlled props and emitted requests remain explicit bindings. A shared
adapter helper excludes HTML/text content setters, including Vue's forced-property spelling, so
fallthrough cannot replace owned markup or slots. All five core hosts honor hidden while retaining
their controlled values and form data. Both supplied and absent content/callbacks, prop replacement
and teardown pass.

Angular uses its standard Package Format with partial compilation, published FESM and declarations,
and retained authored source. It is a component on `vyp-ha-tabs` itself, with a projection-only Angular
template. Renderer2 applies properties and owns the native listener cleanup. There is no nested visual
wrapper or second tab renderer. The real consumer compiles its app with ngc and links every partial
Angular dependency using the official linker; it does not enable JIT as an acceptance fallback.
The source dependency on core is an exact cohort version so the standalone APF manifest is publishable;
pnpm links that version to the local workspace during development.

Svelte uses runes, onMount cleanup and explicit snippet-to-slot projection. For example:

```svelte
{#snippet tasks()}<button>Add task</button>{/snippet}
<Tabs state={viewState} onSelectionRequest={handleSelection} panels={{tasks}} />
```

Svelte's legacy `slot` syntax on a child of a Svelte component is not this API. The snippet map
provides native named slots without letting the compiler silently treat them as legacy slots.
Absent panels and callbacks, prop replacement, snippet removal, unmount and remount all pass.
The published Svelte component is preprocessed and carries generated component declarations.

## Verification boundaries

`pnpm check` strictly checks source, Node consumer tooling, the Svelte package and Svelte test fixtures.
The consumer tooling uses bundler module resolution for the Angular linker's published declaration
contract; production TypeScript package declarations retain their own resolution settings. No library
declaration checks are skipped. `pnpm test` executes real Chromium bindings and enforces all four
coverage metrics per authored module, including Svelte source and zero-executable type/barrel files.

`pnpm test:package` independently builds and packs all five coordinates twice and compares bytes.
Each actual package installs in a clean, frozen offline fixture with an isolated metadata cache.
Fixture lock registry records must equal the reviewed source lock; only the new unpublished candidate's
local archive integrity is bound for that test campaign. Fixture-only overrides point core dependencies
to the same candidate bytes. They are not publication metadata or installed application dependencies.

Every framework consumer compiles against installed declarations and runs real props, single native
events, content projection, disabled booleans, English/Spanish, live theme, keyboard, removal and remount
journeys. Installed authored source must match the repository. Published manifests contain neither
workspace nor file references. The resulting artifacts include the exact cohort digests and original
browser screenshots. These checks cover navigation, text fields, buttons, checkboxes, selects, dialogs, cards, layout and feedback. They do not complete the retained 70-case
capability acceptance inventory or prove a real npm publication.

The complete source/type/browser check sequence also passes with all five dist trees absent.
Svelte source validation uses `tsconfig.svelte-source.json`; Svelte package emission keeps its own
compiler project and follows the core build in pnpm's dependency graph. This prevents a local
declaration cache from hiding a fresh-checkout CI failure.

## Button toggle group binding contract

Register the shared `vyp-ha-button-toggle-group` with `registerButtonToggleGroup()`
at the client boundary. All four adapters export `ButtonToggleGroup` and accept the
same `buttonToggleGroupState({label, options, ...})`. The app owns the selected value,
which can be a string, number, boolean or `null` for no selection.

| Adapter | Value and request API |
| --- | --- |
| React | `value`, `onValueChange(value)`, `onValueRequest(event)` |
| Vue | `v-model`, `update:modelValue`, `valueRequest(event)` |
| Svelte | `value`, `onValueChange(value)`, `onValueRequest(event)` |
| Angular | Standalone `ButtonToggleGroup` on `<vyp-ha-button-toggle-group>` with `[(value)]` and `(valueRequest)` |

The request callback receives the original native event before the value callback.
Calling `event.preventDefault()` synchronously cancels the proposed update.
Programmatic writes update the shared renderer and emit no requests. The core owns
focus, keyboard and touch behavior, disabled options, sizing and theme tokens.

## Text-field binding contract

`TextField` is exported by each adapter. All use the explicitly registered
`vyp-ha-field`; applications call `registerField` at the client boundary. State, value,
name, defaultValue and disabled are passed as properties, with a separate optional external
form ID attribute. The core still owns validation, rendering, keyboard and accessibility.
Current values never become HTML attributes. The original cancelable `valueRequest` event
is validated by the pure fieldValueDetail policy before application observers or a framework model callback; a canceled request updates no model.

React accepts controlled `value` and optional `onValueChange(value)`/`onValueRequest(event)`.
Vue accepts `modelValue`, emits `update:modelValue` and `valueRequest`, and supports `v-model`.
Svelte 5 uses controlled `value` and typed `onValueChange`/`onValueRequest` callback props;
application `$state` remains the model owner. Native form reset requests the supplied
`defaultValue`; the framework model acknowledges it just like a normal edit.

Angular exposes the actual core tag through a standalone component, synchronous
`valueRequest` output and `ControlValueAccessor`. It supports reactive controls and ngModel,
including model writes, dirty/touched, disable/enable and update-on-blur/submit. The shared
pure validation policy feeds Angular validity. Reset preserves Angular's current reset value
and pristine state rather than applying a conflicting native default a second time. Without
an Angular forms directive, its value input/output remain explicitly application-controlled.
The exact pinned source and actual compiled consumers pass these text-field contracts. Other
control types and their form bridges remain unverified; no complete library acceptance is implied.


```tsx
<TextField state={fieldState} value={title} onValueChange={setTitle}
  name="task" defaultValue="Kitchen" />
```

```vue
<TextField v-model="title" :state="fieldState" name="task" default-value="Kitchen" />
```

```svelte
<script lang="ts">
  import {TextField} from '@vypdev/ha-ui-svelte';
  import {textFieldState} from '@vypdev/ha-ui/field-contracts';
  const fieldState=textFieldState({label:'Task name',required:true});
  let title=$state('Kitchen');
</script>
<TextField state={fieldState} value={title} onValueChange={(next)=>title=next}
  name="task" defaultValue="Kitchen" />
```

```html
<form [formGroup]="group">
  <vyp-ha-field [state]="fieldState" formControlName="task" name="task" />
</form>
```

For Angular, import the standalone `TextField` and the applicable forms module. A forms directive
owns value and disabled state through its control; value/disabled inputs apply to standalone
output-driven use. `haField` validation errors contain shared presentation flags only. App-specific
validators and the mapping of their messages to state.error remain application responsibilities.
Angular Forms 22.2.4 and its usual Common/Core/Platform Browser/RxJS peers are required, as exercised
by the frozen fixture. Reactive controls preserve updateOn change/blur/submit, dirty/touched and
nullable/nonnullable resets. ngModel and explicit application-controlled use are also tested.

Malformed event detail is rejected with invalid_field before observers or model callbacks. The
validated value snapshot is used after the observer, preventing payload mutation from changing a
model callback's input. Request cancellation does not undo an independent model assignment already
made by application code. No adapter performs a household operation, network request or storage write.

The native Angular form directive owns its reset event; without one, a standalone reactive control
retains its model until the app resets the control. The core native reset request remains controlled.
Source tests use the current pure contract source. Packed fixtures use installed exports with no
source alias; both paths are required. The implementation follows Angular's
[ControlValueAccessor](https://angular.dev/api/forms/ControlValueAccessor) and
[Validator](https://angular.dev/api/forms/Validator) contracts; Svelte uses typed callback props and
application-owned rune state.


## Button binding contract

Each adapter exports `Button` and uses the explicitly client-registered `vyp-ha-button`. Import
`registerButton` from `@vypdev/ha-ui/button` at the application client boundary. The adapter writes
`state`, `type`, `name`, `value`, `disabled` and `formNoValidate` as properties; optional `form`
selects an external owner by ID attribute. Its safe default type is `button`. Pressed and busy state
remain controlled by the application. The core owns visuals, keyboard, native validation, reset and
the exposed real native `submitter`; bindings never create another button/form controller.

React and Svelte accept `onPressRequest(originalEvent)` and optional `onPress(validatedDetail)`.
Vue emits `pressRequest` and `press`; Angular exposes synchronous outputs of those names on its
standalone `vyp-ha-button` component. The observer runs before the accepted callback and can call
`preventDefault()` synchronously to prevent both acceptance and the native default. The pure
`buttonPressDetail` policy rejects malformed requests before either callback and freezes a snapshot
before an observer can mutate a foreign payload. An accepted request is an intent, not proof that
browser validation passed or that an application operation succeeded. Handle actual submission on
the owning form and set loading from there. No framework callback should manually submit again.

React accepts `leading`/`trailing` React nodes; Vue exposes named slots with those names; Svelte
accepts typed snippets. Angular projects native `slot="leading"`/`slot="trailing"` content. All
remain decorative/inert in the shared renderer, whose state label supplies the accessible name.
Changing projected content preserves the core-owned auxiliary native submitter. Host attributes
follow each adapter's existing id/class/style/dir/lang convention. A command button has no Angular
value accessor; Angular's form submit/reset directives still receive the native form event.

```tsx
<Button state={saveState} type="submit" name="action" value="save"
  onPressRequest={event => { if (cancelSave) event.preventDefault(); }} />
```

```vue
<Button :state="saveState" type="submit" name="action" value="save"
  @press-request="observePress"><template #leading><span>+</span></template></Button>
```

```svelte
{#snippet leading()}<span>+</span>{/snippet}
<Button state={saveState} type="submit" name="action" value="save" {leading}
  onPressRequest={observePress} />
```

```html
<vyp-ha-button [state]="saveState" type="submit" name="action" value="save"
  (pressRequest)="observePress($event)"><span slot="leading">+</span></vyp-ha-button>
```

Source-browser cases cover pre-upgrade/default props, callback replacement/removal, invalid/foreign
payloads, native validation and no-validate submission, reset, external owners, controlled pressed/
busy state, icon replacement and retained-host teardown/remount. Actual frozen, independently
installed React/Vue/Angular/Svelte consumers compile the published declarations and exercise default
Enter, Space activation, cancellation, submitter/FormData, required validation, model reset, busy/
disabled state, projection changes and remount, plus English/Spanish and theme updates. These are
preview checks for the recorded pins, not SSR, other-engine or complete component-family acceptance.


## Select binding contract

`Select` is exported by every adapter; register `vyp-ha-select` with `registerSelect` from the
client-only `/select` entrypoint. The [select contract](select-contract.md) defines its closed
state, primitive/array types, unsuccessful unavailable values, native form entries and restoration.
The core owns the shared renderer and native form bridge, including labels and disabled-option
behavior. The [select contract](select-contract.md) defines each mode's keyboard and accessibility semantics.

React accepts controlled value and onValueRequest/onValueChange. Vue's modelValue and
update:modelValue preserve number/string/boolean distinctions and readonly arrays through v-model.
Svelte uses controlled value, typed callbacks and application rune state. Angular supports
ControlValueAccessor/Validator, reactive forms and ngModel, nullable/nonnullable resets, dirty/touched,
disable/enable and updateOn blur/submit. Without a forms directive, its value/valueChange inputs and
output support explicit two-way value binding. The forms directive owns the model when present.
All bindings validate a foreign request before observers and use its frozen snapshot afterward.

```tsx
<Select state={categoryState} value={category} onValueChange={setCategory}
  name="category" defaultValue={1} />
```

```vue
<Select v-model="category" :state="categoryState" name="category" :default-value="1" />
```

```svelte
<Select state={categoryState} value={category} onValueChange={(next)=>category=next}
  name="category" defaultValue={1} />
```

```html
<form ngNativeValidate [formGroup]="group">
  <vyp-ha-select [state]="categoryState" formControlName="category" name="category" />
</form>
```

Angular normally adds novalidate when a forms module is imported. The sample opts into native
browser blocking with ngNativeValidate; an application can instead validate explicitly in its own
submit handler. The component honors that form policy. See [Angular's native-validation notes](https://angular.dev/api/forms/NgForm#native-dom-validation-ui).
Typed model values and events remain distinct; standard HTML FormData serializes primitives as
strings. Applications that require wire-level type preservation should submit their typed model as
JSON or map records to distinct string IDs rather than infer a primitive type from FormData text.

The source and actual compiled consumers exercise single/multiple selection, original request
cancellation, programmatic writes, missing option updates, native entries/required validation,
framework reset, disabled submission, EN/ES/themes and teardown/remount. The shared single picker
now previews enabled options with arrows/Home/End and typeahead, then commits on Enter/Space/Tab;
Escape preserves the model. Automatic mode retains its size-based projection. Explicit multiple
dropdowns use searchable chips, and explicit lists use native radio or checkbox rows.
Actual compiled React, Vue, Angular AOT with the official linker, and Svelte consumers exercise
all these modes with the same typed and cancelable form contract.

## Checkbox binding contract

All four packages export Checkbox. React and Svelte bind checked with onCheckedRequest and
onCheckedChange; Vue uses boolean modelValue, checkedRequest and update:modelValue. Angular
supports checked/checkedChange or its actual ControlValueAccessor/Validator. The original
ha-check-request is validated and passed to observers before an accepted boolean reaches the
framework model; cancellation suppresses that model change. Framework defaults/reset and
updateOn behavior remain owned by their native form APIs. Nullable Angular resets retain null
in the control while showing unchecked. Indeterminate is a state flag derived by the app, not
a third model value. All bindings share the [same renderer and forms contract](checkbox-contract.md).

Compiled installed consumers exercise label/Space and Enter, required native validation,
boolean models, default/custom payloads, disabled omission, cancellation, programmatic writes,
reset and teardown/remount. Their local fonts use the same licensed bytes as HA; component
code never fetches fonts. SSR and wider browser/application acceptance remain separate gates.

## Dialog binding contract

All four adapters export `Dialog` and project application content into the registered native
modal. A synchronous request observer may cancel the validated action before the acceptance
callback runs. The application controls `open`; the binding never dismisses a modal on its
own. The [dialog contract](dialog-contract.md) gives the exact prop, event and slot names.
Installed consumers check projected content, canceled confirmation, Escape and focus return,
accepted confirmation and cancellation, and teardown/remount.

## Card binding contract

All four adapters export `Card`. Register the core client renderer with `registerCard`.
Supply `cardState({ title, headingLevel, raised })` as the typed `state` prop/input.
Pass the body as children (React/Svelte), the default slot (Vue) or projected children (Angular).
Use the `actions` React prop, Vue slot or Svelte snippet; in Angular project an element with
`slot="actions"`. These are application-owned commands with normal native semantics. The
[card contract](card-contract.md) defines the parts, theme tokens and empty-slot behavior.

## Layout bindings

All four adapters export `Row` and `Grid`. Register `registerRow` and `registerGrid` on
the client. Give `Row` a `rowState` model and project optional leading and trailing
content with React props, Vue slots or Svelte snippets. Angular projects native elements
with `slot="leading"` or `slot="trailing"`. Give `Grid` a `gridState` model and pass
ordinary children (React/Svelte), default slot (Vue) or projected children (Angular).
Resize changes the grid tracks without changing the order or ownership of those children.
See the [layout contract](layout-contract.md) for the native semantics and layout tokens.

## Feedback bindings

All four adapters export `Feedback` and accept the same `FeedbackState` property. The
React and Vue bindings accept named `action` and `icon` content through their framework's
props and slots, respectively. Angular projects elements with `slot="action"` or
`slot="icon"`, and Svelte accepts `action` and `icon` snippets. The optional icon is
decorative. Use a real button or link for the action. Its event belongs to the application.
The [feedback contract](feedback-contract.md) describes the shared roles and state transitions.

## Nested navigation and commands

Tabs and Button callbacks belong to the host that emitted the request. A child request
still bubbles to DOM delegation, but does not invoke an enclosing instance's callback.
Nest local navigation in a named panel. Button icon projections are decorative; put
independent commands in separate controls.

## Server and client boundaries

Run `pnpm test:package` followed by `pnpm test:ssr`. Each fixture installs the exact two
core and framework archives identified by the packed cohort and checks their SHA-256
before installation. The test binds the archives to the fixture lock, then uses a frozen
install. It runs a production build and exercises the deployed shell on a local HTTP
server with no external browser requests. Inspect `test-results/packed-ssr.json` for versions,
lock identities and the results.

| Fixture | Verified boundary |
|---|---|
| Next.js 16.4.5 | App Router imports the pure state contract on the server. The React client boundary calls [`next/dynamic`](https://nextjs.org/docs/app/guides/lazy-loading#skipping-ssr) with `ssr: false` before registration. |
| Nuxt 4.6.4 | The page imports the pure contract and renders the fallback with [`ClientOnly`](https://nuxt.com/docs/4.x/api/components/client-only). The Vue client component registers and mounts the control. |
| SvelteKit 3.1.1 | The server page renders the shell and fallback. [`onMount`](https://svelte.dev/docs/svelte/lifecycle-hooks#onMount) imports the Svelte component and registers the control in the browser. |

The browser exercises projected panels, controlled keyboard selection, rerender, unmount,
and remount. A detached adapter cannot call the application, and one interaction emits one
selection request. Browser errors, warnings and unexpected requests fail each fixture.
The core DOM renderer still requires a browser; do not render it directly on the server.

## Multiline text areas

Each adapter exports `TextArea` for the separate `vyp-ha-textarea` core. It preserves
controlled multiline values and codepoint bounds without changing `TextField`. See
[the textarea contract](textarea-contract.md) for model ports, native forms, localized
validity, reset/restoration and the explicit server/client boundary. The packed
consumer matrix includes a dedicated multiline form for every adapter.

## Button disclosure through every binding

The shared [disclosure contract](button-contract.md#controlled-disclosure) adds
optional `expanded` and `controlsId` members to the existing state object. The
application keeps the panel in the same Document/ShadowRoot as the custom host
and supplies a unique ID there. Use the normal accepted press callback to update
both state and visibility; canceling the original request prevents that callback.
No wrapper owns panel state or adds a second native button.

```tsx
<Button state={buttonState({label:'Details', expanded, controlsId:'details'})}
  onPress={() => setExpanded(!expanded)} />
<section id="details" hidden={!expanded}>Application content</section>
```

```vue
<Button :state="buttonState({label:'Details', expanded, controlsId:'details'})"
  @press="expanded = !expanded" />
<section id="details" :hidden="!expanded">Application content</section>
```

```html
<vyp-ha-button
  [state]="buttonState({label:'Details', expanded:expanded(), controlsId:'details'})"
  (press)="expanded.set(!expanded())" />
<section id="details" [hidden]="!expanded()">Application content</section>
```

```svelte
<Button state={buttonState({label:'Details', expanded, controlsId:'details'})}
  onPress={() => expanded = !expanded} />
<section id="details" hidden={!expanded}>Application content</section>
```

These are separate application examples, each with its own local `details` ID.
Import `buttonState` from the DOM-free `/button-contracts` entrypoint and register
`/button` at the client boundary. In Angular expose the imported factory to the
template through a class member, as with the other state factories. The native
reference is updated for panel insertion/replacement and cleared on teardown.
Unsupported element-reference reflection rejects an invoked disclosure before
changing accepted state; see the contract for the bounded diagnostic.

## Binary switch binding contract

All four packages export `Switch`. React and Svelte expose `checked` with
`onCheckedRequest`/`onCheckedChange`; Vue uses boolean `modelValue` with
`checkedRequest`/`update:modelValue`. Angular supports standalone checked binding,
reactive forms and ngModel. The shared [binary switch contract](switch-contract.md)
rejects mixed state and retains original Space/directional-key behavior. Enter
does not add a submit bridge. The 44px native row reserves its hit target in flow.
Source checks and all four compiled installed bindings pass, including cancellation,
named forms, reset and teardown. Independent original comparisons pass in three
engines; the [evidence record](evidence/native-ui-kit.json) separates exact paint
agreement from the deliberate larger target and hint spacing.

## Native icon command binding contract

All four packages export `IconButton`, using a required `IconButtonState` from
`iconButtonState`. The shared native Button owns command, submitter, loading and
disclosure behavior. React and Svelte expose an `icon` prop/snippet, Vue exposes
an `icon` slot, and Angular projects `slot="leading"`; the common wrapper makes
that content inert and decorative. The original `pressRequest`/`onPressRequest`
event remains cancelable before the validated `press`/`onPress` callback.

The four clean installed consumers verify controlled pressed state, trusted
Enter/Space, successful form entries and submitter identity, cancellation,
disabled/loading updates, teardown and remount. The
[public contract](icon-button-contract.md) records the plain HA reference scope,
inset focus, compact native target and specialized variants still pending.

## Radio and radio-group binding contracts

All four packages export `Radio` and `RadioGroup`. Register their core tags
explicitly at the client boundary with `registerRadio` or `registerRadioGroup`.
The latter registers the compatible radio dependency. Each binding delegates
rendering, native forms and keyboard behavior to that same shared core.

For independent radios, React and Svelte expose boolean `checked` with
`onCheckedRequest`/`onCheckedChange`; Vue uses boolean `modelValue` with
`checkedRequest`/`update:modelValue`. Derive all peers from one application
selection. Angular's explicit checked binding is also boolean; its Forms CVA
uses one shared `string | null` selection and each radio's literal string
`value`, following the native-radio model. Accessors belonging to the same
FormControl coordinate model writes without modifying another control.

`RadioGroup` exposes a typed string, finite number, boolean or null selection.
React/Svelte use `value` and `onValueRequest`/`onValueChange`; Vue uses
`modelValue`, `valueRequest` and `update:modelValue`; Angular provides a typed
scalar CVA and explicit value binding. Requests preserve the original event and
can be canceled before the accepted callback. A boolean `false` option remains
a valid typed selection, distinct from null.

The four installed consumers cover native Space/arrows, successful named form
entries, cancellation, disabled selection recovery, reset, callback replacement
and retained-host teardown/remount. See the [public contract](radio-contract.md)
for scoped peer membership, actual legend and unavailable-value semantics.

## Controlled Menu and Expansion bindings

All four packages export `Menu` and `Expansion`. Explicitly register their core
tags at the client boundary; Menu also registers its compatible shared trigger.
Use the pure `menuState` and `expansionState` factories from the core contract
entrypoints. The application supplies the next accepted state.

Menu exposes `openRequest`/`openChange` and `selectRequest`/`select` through each
framework's existing callback/output naming convention. Expansion exposes
`expandedRequest`/`expandedChange`. Request observers receive the cancelable
original event before the accepted callback receives its validated frozen detail.
Descendant intents do not invoke the outer binding's callback.

Expansion projects default application content, a decorative leading icon and
independent actions. React uses `children`, `leading` and `actions`; Vue uses
default, `leading` and `actions` slots; Svelte uses the corresponding snippets.
Angular projects normal children plus `slot="leading-icon"` and `slot="actions"`.
The core keeps application forms mounted while collapsed. Secondary commands
are siblings of the actual disclosure button.

Source coverage, all four compiled installed binding journeys, all ten installed
phases, independent-original comparisons and the complete local catalog pass.
Production Next.js, Nuxt and SvelteKit shells execute pure contracts on the server
and verify native relations, keyboard interaction, retained draft content and
teardown/remount on the client. Matching-head remote and human/device qualification
remain separate; see the [Menu](menu-contract.md) and [Expansion](expansion-contract.md)
contracts for precise visual results. Actual native Chrome200% checks pass for
these two examples; the complete zoom/device matrix remains open.

## Controlled Chip and Badge bindings

All four packages export `Chip` and `Badge`. Explicitly call `registerChip` and
`registerBadge` at the client boundary; their pure state and intent factories
are available from `@vypdev/ha-ui/chip-badge-contracts` without browser globals.

Chip exposes `onRequest`/`onIntent` in React and Svelte, and `request`/`intent`
in Vue and Angular. Badge exposes `onPressRequest`/`onPress`, or
`pressRequest`/`press`. Each original cancelable request is observed before the
validated frozen detail reaches the accepted callback. Descendant requests are
isolated and subscriptions are released on unmount.

The app accepts filter selection by supplying new state and owns collection
removal. Input chips require an explicit localized removal label; status chips
and badges stay inert. Native badge commands support Enter and Space. Labels,
values and decorative paths are literal supplied data. See the
[contract and current qualification limits](chip-badge-contract.md).

## Settings composition bindings

All four adapters export `SettingsSection`, `FormRow` and `PageActions`. Register
`registerSettingsSection`, `registerFormRow` and `registerPageActions` explicitly
from `@vypdev/ha-ui/settings` at the browser boundary. Create frozen states through
`settingsSectionState`, `formRowState` and `pageActionsState` from the DOM-free
`settings-contracts` entry. Each binding projects ordinary children; FormRow also
projects a `prefix` (React/Svelte prop, Vue named slot, Angular `slot="prefix"`).
The shared renderer owns density and reflow. Application fields keep their own
accessible labels, forms, accepted values and handlers. See the [complete
contract](settings-contract.md). Installed acceptance is recorded separately from
source interoperability.

## Passive Progress bindings

Every adapter exports `Progress` with one `ProgressState`. Explicitly register
`registerProgress` from `@vypdev/ha-ui/progress` at the client boundary and create
states through the pure `progressState` factory. Value/maximum and localized value
text are application-owned. This passive component has no change callback, form
value or operation side effect. See the [progress contract](progress-contract.md).

## Layout and appearance

Use `AppShell` and `Sections` in React, Vue, Angular or Svelte to compose
the page. These bindings delegate drawer focus, responsive placement and
layout to the same web components. The host app supplies routing and
accepts drawer requests. Apply the same appearance snapshots to a
same-document panel, isolated frame or standalone root.

- [Application shell](shell-contract.md)
- [Dashboard Sections](sections-contract.md)
- [Appearance snapshots](appearance-contract.md)

## Search, filters and actions

The four adapters export `SearchFilters`. Register the shared element from
`@vypdev/ha-ui/search-filters` in the browser. Project a table or another
result view into the default slot. The application receives query, filter,
panel, retry and action requests, then supplies the accepted state and
result phase. See the [search and filters contract](search-filters-contract.md).

## Entity, area and icon pickers

Each adapter exposes `Picker` with a state prepared by `entityPickerState`,
`areaPickerState` or `iconPickerState`. Register the shared element from
`@vypdev/ha-ui/picker` in the browser. The picker sends a selection or
clear request and the application supplies the new accepted value.
See the [picker contract](picker-contract.md).

## Dashboard tiles, headings and states

Use `Tile`, `Heading` and `StateDisplay` around accepted application data.
The four adapters preserve projected controls and expose cancelable tile
and heading commands. See the [dashboard contract](dashboard-contract.md).

## Number field bindings

The four adapters export `NumberField`. Register the shared element from
`@vypdev/ha-ui/number-field` before mounting. React and Svelte expose
`value` and `onValueChange`. Vue uses `v-model`, and Angular supports a
nullable numeric form control and the `valueRequest` output. The model
holds a finite number or `null` for the empty state. A request listener
can veto an edit synchronously. See the [Number field contract](number-field-contract.md).

## Slider bindings

The four adapters export `Slider`. Register the shared element from
`@vypdev/ha-ui/slider` at the browser entry point. React and Svelte expose
`value` and `onValueChange`. Vue uses `v-model`, and Angular supports a
numeric form control and the `valueRequest` output. The renderer follows
the app's accepted value, with synchronous veto and native form reset.
See the [Slider contract](slider-contract.md).

## Toast bindings

The four adapters export `Toast`. Register the shared element from
`@vypdev/ha-ui/toast` at the browser entry point. The app supplies open
state, message, tone and recovery labels. The adapter exposes the original
cancelable request and the validated intent after veto handling.
See the [Toast contract](toast-contract.md).
