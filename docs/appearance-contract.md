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
to render.

Snapshots require version 1, a nonnegative safe integer revision, and a valid
locale identifier up to 48 characters. They default to system theme and motion,
left-to-right direction, and the native profile. The optional font scale ranges
from 0.75 to 2. A palette may specify background, surface, text, secondaryText,
primary, divider, and danger as six-digit hexadecimal colors. Omitting a
previously supplied color restores the pre-mount override or falls back to the
current theme. Values live on the mounted root and inherit into its descendants.

Apply a snapshot only after your application has accepted it. For frame messages,
validate the configured parent origin and source window before forwarding the
payload to the controller. The pure `appearanceSnapshot` function is available
for applications that need to validate data before accepting it. No listener is
attached by the controller. Dispose the controller and any transport owned by
your application when the integration unmounts.

Each update must have a revision strictly greater than the last accepted one.
Malformed data, unsupported versions, or stale revisions throw
`AppearanceInputError` with a stable code and preserve the last accepted state.
Do not mount more than one controller on the same root at a time.
