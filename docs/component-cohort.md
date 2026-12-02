# Independent application bundles

Each public registration function returns the constructor actually registered for
its tag. Register in the document where the component will run, then use ordinary
DOM creation or that returned constructor:

```ts
import {buttonState} from '@vypdev/ha-ui';
import {registerButton} from '@vypdev/ha-ui/button';

const Button = registerButton();
const save = new Button();
save.state = buttonState({label: 'Save'});
document.body.append(save);
```

Existing `registerButton(); document.createElement('vyp-ha-button')` usage continues
to work. Framework bindings use the registered DOM element and share the same
implementation. Registration also establishes required component dependencies.

Two independently bundled copies with the same reviewed core fingerprint reuse
the first definition. Class identity is local to a bundle: the second bundle's
raw `HaButton` export is not necessarily the registered class. Use the returned
constructor or DOM creation when constructing instances; an `instanceof` check
against a raw class imported by a different bundle is not a compatibility test.

## Compatibility contract

The DOM-free `componentCohort` root export contains a protocol number, a SHA-256
fingerprint and the package version. Each renderer carries immutable own metadata
for its exact tag. The fingerprint covers the authored TypeScript core and its
declared runtime dependency contract. It is independent of output chunk names,
source locations on disk and package metadata-only releases.

Matching protocol and fingerprint identify the qualified source cohort. Versions
alone do not establish compatibility: no broad semantic-version range is inferred.
A metadata-only release can retain the fingerprint, while changed core source or
runtime dependencies require a new qualification. This is a cooperative compatibility
protocol for application code, not a security or isolation boundary.

An unknown constructor, an inherited marker, or incompatible/incomplete metadata
produces `incompatible_component_cohort` and preserves the existing definition.
The diagnostic contains the component tag and the recovery action, not component
state or supplied metadata. A rejected definition does not register dependencies.

Older packages without this protocol remain unknown. Align applications on a
qualified cohort before mounting them in the same document. The library never
overwrites an existing definition. Iframes have their own document registries;
load and register their components in the iframe's realm.

## Source maintenance and qualification

Run `pnpm cohort:generate` after changing core TypeScript or its runtime dependency
contract. Both `pnpm check` and `pnpm build` verify the generated metadata and fail
on stale output without silently rewriting it. The generated file is excluded from
its own fingerprint. Symlinks cannot contribute external source bytes.

The installed-consumer test builds two complete applications separately from the
actual package tarball. The calendar-control cohort checks 40 tags in both load orders
across Chromium, Firefox and WebKit. It covers canonical construction, native forms,
singular events, focus and remount isolation. A third, explicitly incompatible fixture
tests preservation of existing definitions. Browser receipts are written to
`test-results/packed-coexistence.json` when the test actually passes; planned tests
and a local source build are not publication or application-adoption evidence.

On macOS, the test harness reuses the suite's disposable Firefox app-data root for
the [Firefox 157 launch issue](https://github.com/microsoft/playwright/issues/42768).
It retains the project's pinned browser and cleans up only its own temporary tree.
