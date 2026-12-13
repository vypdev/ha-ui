# Apply appearance to an integration

Import the shipped theme and call `mountAppearance(root, context, snapshot)`
from `@vypdev/ha-ui/appearance` on your application root. The returned controller
accepts complete snapshots and restores the root's previous appearance when it
is disposed.

```ts
const appearance = mountAppearance(root, 'embedded', {
  version: 1,
  revision: 0,
  theme: 'dark',
  locale: 'es-ES',
  direction: 'ltr',
});

appearance.update({
  version: 1,
  revision: 1,
  theme: 'system',
  locale: 'ar',
  direction: 'rtl',
  motion: 'reduced',
});
```

Use `embedded` for a panel or card in the same document. It inherits the
surrounding palette. Use `ingress` in an iframe and `standalone` in an independent
app. Both load the shipped default palette, because neither inherits the
surrounding page's CSS variables. The surrounding app decides which navigation
to render. Declare `<meta name="color-scheme" content="dark light">` in
standalone and Ingress documents so the browser can choose either system
palette in forced colors.

Snapshots require version 1, a nonnegative safe integer revision, and a valid
locale identifier up to 48 characters. They default to system theme and motion,
left-to-right direction, and the native profile. The optional font scale ranges
from 0.75 to 2. A palette may specify background, surface, text, secondaryText,
primary, divider, and danger as six-digit hexadecimal colors. Omitting a
previously supplied color restores the pre-mount override or falls back to the
current theme. Values live on the mounted root and inherit into its descendants.

Apply a snapshot only after your application has accepted it. The pure
`appearanceSnapshot` function is available for applications that need to
validate data before accepting it. `mountAppearance` attaches no transport.

Each update must have a revision strictly greater than the last accepted one.
Malformed data, unsupported versions, or stale revisions throw
`AppearanceInputError` with a stable code and preserve the last accepted state.
Do not mount more than one controller on the same root at a time.

## Share appearance with an iframe

An application that controls the host page can share live appearance with a
specific frame. Supply both trusted origins from application configuration.

```ts
// In the host application's document.
const publisher = publishFrameAppearance(frame, integrationOrigin);
const stopObserving = observeDocumentAppearance(document, publisher.publish);
// On unmount, call stopObserving() and publisher.dispose().

// In the integration frame.
const stopReceiving = receiveFrameAppearance(window, hostOrigin,
  snapshot => appearance.update(snapshot), reportAppearanceError);
// Before disposing the appearance controller, call stopReceiving().
```

Import these browser functions from `@vypdev/ha-ui/appearance`. The observer
reads the document's language, direction, color scheme and reduced motion,
font scale and seven supported palette variables. It starts at revision 1
and publishes only when the resolved appearance changes. This leaves revision
0 available for the integration's initial snapshot. You can also publish your
own snapshots in ascending revision order. A `data-vyp-ha-theme` value of
`light`, `dark`, or `system` takes precedence. Otherwise the observer resolves
the root's computed CSS `color-scheme`, using the document's color-scheme
metadata when CSS leaves it at `normal`. A list offering both light and dark
follows the host preference. Changes to styles in the document head and
completion of linked stylesheets trigger a new reading.

The publisher and receiver check the configured HTTP(S) origin and exact
window. The frame requests the latest snapshot on startup, including after a
reload. The publisher answers with its latest snapshot. The receiver
ignores identical repeat deliveries and reports malformed or stale messages
from the expected parent through the optional error callback. It has no need
to inspect the parent document, credentials or application state.

In Home Assistant frontend 20261028.8, the stock Ingress panel sends route,
viewport and safe-area information. An app served by Supervisor Ingress on
the same origin can pass the embedding element's `ownerDocument` to
`observeDocumentAppearance`. When `location.ancestorOrigins` is available,
check that the reported parent origin is the integration's own origin before
reading `frameElement`. Earlier browsers expose `frameElement` for accessible
same-origin embeddings. Stop observing when the integration unmounts.
The observer uses the same allowlisted appearance fields as the host adapter.
An integration served from a separate origin can use the configured publisher
and receiver above. [Ingress panel](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/app/ha-panel-app.ts) · [Home Assistant theme mixin](https://github.com/home-assistant/frontend/blob/20261028.8/src/state/themes-mixin.ts)

The reference application follows the host automatically when embedded at
the Supervisor Ingress path and the embedding document is accessible. An
explicit `parentOrigin` selects the message transport. Passing `locale`,
`theme` or `dir` keeps the supplied appearance when no publisher is configured.
