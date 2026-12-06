# Examples backed by installed packages

The repository tests are runnable examples. They install the built archives in isolated
directories, use framework compilers and exercise the resulting applications in a browser.

| Consumer | Fixture |
|---|---|
| Complete configuration list, detail and editor | [Native UI Kit application](native-ui-kit) |
| Native DOM and DOM-free Node contract | [Packed consumer test](../../tests/consumers/packed.test.ts) |
| React | [Client](../../tests/consumers/fixtures/react/client.ts) |
| Vue | [Client](../../tests/consumers/fixtures/vue/client.ts) |
| Angular AOT and the official linker | [Client](../../tests/consumers/fixtures/angular/client.ts) |
| Svelte | [Client](../../tests/consumers/fixtures/svelte/Consumer.svelte) |
| Next.js | [Server page](../../tests/consumers/ssr/fixtures/next/app/page.jsx) and [client boundary](../../tests/consumers/ssr/fixtures/next/app/boundary.jsx) |
| Nuxt | [Server shell](../../tests/consumers/ssr/fixtures/nuxt/app/app.vue) and [client control](../../tests/consumers/ssr/fixtures/nuxt/app/components/ClientTabs.client.vue) |
| SvelteKit | [Server shell and mount](../../tests/consumers/ssr/fixtures/sveltekit/src/routes/+page.svelte) |

From the repository root with its pinned Node and pnpm, run:

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install --with-deps chromium --only-shell
pnpm test:package
pnpm test:ssr
```

Inspect `test-results/packed-cohort.json`, `test-results/packed-frameworks.json` and
`test-results/packed-ssr.json` for the exact versions, archive digests and exercised scope.
The paths in fixture manifests refer to the isolated pack directory; use
[the adoption guide](../../docs/migration.md) for a shipped application's dependency pins.

## Configuration reference application

From the repository root, build the core package and start the example.

```bash
pnpm --filter @vypdev/ha-ui build
pnpm exec vite examples/consumers/native-ui-kit --host 127.0.0.1
```

Open the device list, narrow it by text or area, open a detail and use its Edit
action. The detail groups identification, readings and maintenance in cards
that reflow with the available width. Open the Workshop device to exercise the
registry layout with an integration link, command menu, related actions,
disabled entity disclosures, configuration status, and an empty activity card.
The application supplies the destinations. The editor uses the adaptive dialog
presentation and enables Save after an edit. `?simulate=retry` makes the first valid save fail so you can exercise
retry. `?locale=es&theme=dark&dir=rtl` selects a Spanish, dark, right-to-left
initial appearance. All devices and readings are sample data. Saved changes
live in the current app instance and reset when it reloads.

Open the device list with `?list=registry` to try the Home Assistant search
behavior. All words must match across the device name and its searchable
metadata. Search ignores accents and uses Fuse.js for typo tolerance when no
exact result exists. The example applies this policy to its own data through
the kit's controlled search component.

For device details, pass ordered `registration.detail.actions` and handle
commands in `onDeviceAction`. A Visit link leads when supplied. Otherwise
the first ordinary action appears on the card. Actions flagged as dangerous
follow ordinary actions. The remaining actions and any `detail.menu` links
appear in its overflow. Return `false` to keep the menu open
after a command. External Visit links open in a new tab.

Set `registration.detail.linkedDeviceIds` to show the Linked devices card.
Supply the linked entries in `devices`, with integration names and artwork
when available. Each row opens the corresponding detail page in the app.
The Child devices and Connected devices cards read `parentDeviceId` and
`viaDeviceId` from the supplied registry. Provide `entityCount` to show the
registered entity count alongside the resolved area. Both cards initially
show up to ten entries and can reveal the rest.

On the Workshop device, `Add label` can assign an existing label or open the
creation dialog with the search text as a suggested name. Activating a selected
label opens its name, icon, color and description. Saving that dialog updates
the app's label catalog. The device editor saves the label assignment separately.
Search inside Color for a named theme color or enter an opaque CSS color such as
`#263238` or `rgb(38 50 56)` to preview a custom swatch.

Build with `pnpm exec vite build examples/consumers/native-ui-kit --base ./` to
serve the same app at a subpath. The hash routes leave that subpath intact.
When framed, the app leaves navigation to the host. The optional
`parentOrigin` URL parameter is the configured exact origin of a trusted
host, for example `http://homeassistant.local:8123`. The host may send an
explicit `{type: 'ha-ui:appearance', snapshot}` message to the frame's origin.
The app validates both origin and source, then applies the versioned snapshot.
See the [appearance contract](../../docs/appearance-contract.md) for snapshot
fields and revision rules and the [Home Assistant app developer guide](https://developers.home-assistant.io/docs/apps/presentation/#ingress)
for the Supervisor Ingress setup.

The native Ingress subscription in the reference HA frontend reports the
route, narrow layout and safe-area insets. Forward theme, language and text
direction from a host that can supply those values through the configured
appearance message. [Home Assistant frontend 20261028.8 app panel](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/app/ha-panel-app.ts)

### Build the example as a local Home Assistant app

From the repository root, build the local app directory with the reference
pages as static assets.

```bash
pnpm --filter @vypdev/ha-ui build
reference_app="$(mktemp -d)/ha_ui_reference"
mkdir "$reference_app"
cp examples/consumers/native-ui-kit/ingress/{config.yaml,Dockerfile,nginx.conf} "$reference_app/"
pnpm exec vite build examples/consumers/native-ui-kit --base ./ --outDir "$reference_app/dist"
```

Place the generated `ha_ui_reference` directory in the lab installation's
local app directory, reload the app store, then install and start **HA UI
Reference** and open its web UI. The web server accepts requests from
Supervisor's Ingress address and the browser loads assets relative to the
Supervisor-provided URL. [Home Assistant local app guide](https://developers.home-assistant.io/docs/apps/tutorial/) · [Ingress requirements](https://developers.home-assistant.io/docs/apps/presentation/#ingress)

The reference was built and run on Home Assistant OS 18.4, Core 2026.11.3
and Supervisor 2026.11.0. The native panel loads all three views and owns
the surrounding HA navigation. The verified lab matrix is recorded in
[the evidence ledger](../../docs/evidence/native-ui-kit.json).

### Mount the example in the same document

For a panel within the same document, import `mountConfiguration` from the
example, pass `context: 'embedded'` and provide an app-owned save callback.
Call `updateAppearance` when the host accepts an appearance change. Call
`dispose` on unmount. The mount owns its views and draft. A host that needs
browser history can supply `onNavigate` and pass external route changes to
`show`, as the standalone entry point does.
