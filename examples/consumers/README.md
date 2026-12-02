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
action. `?simulate=retry` makes the first valid save fail so you can exercise
retry. `?locale=es&theme=dark&dir=rtl` selects a Spanish, dark, right-to-left
initial appearance. All devices and readings are sample data. Saved changes
live in the current app instance and reset when it reloads.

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

For a panel within the same document, import `mountConfiguration` from the
example, pass `context: 'embedded'` and provide an app-owned save callback.
Call `updateAppearance` when the host accepts an appearance change. Call
`dispose` on unmount. The mount owns its views and draft. A host that needs
browser history can supply `onNavigate` and pass external route changes to
`show`, as the standalone entry point does.
