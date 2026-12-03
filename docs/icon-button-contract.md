# Icon button

`vyp-ha-icon-button` is a named icon command for HA-style toolbars and settings
pages. It inherits the shared native Button renderer, cancelable command event,
form submitter and actual external disclosure relationship. React, Vue, Angular
and Svelte bind that renderer. The current plain IconButton passes 96 exact
original/clean-installed comparisons in Chromium, Firefox and WebKit and all four
compiled bindings; see [the reference record](evidence/ha-icon-button-reference.json).
Specialized HA icon-toggle/group variants remain separate work.

```ts
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
registerIconButton();
const command = document.createElement('vyp-ha-icon-button');
command.state = iconButtonState({label: 'Add task'});
```

The required nonempty label becomes the native button's accessible name and
browser title. Project an app-owned icon into the `leading` slot. Its wrapper is
inert and hidden from assistive technology; the icon cannot add a second focus
stop or accessible name. React/Svelte expose one `icon` prop/snippet, Vue exposes
an `icon` slot, and Angular uses `slot="leading"` in projected content. The
library accepts no icon HTML or remote icon lookup. Registering this family alone
does not register the generic Button tag.

`iconButtonState` returns a frozen Button-compatible snapshot with
`iconOnly: true`, `variant: 'plain'` and `size: 'large'`. Those fixed fields are
accepted when revalidating snapshots; attempts to change them fail atomically
with the bounded `invalid_icon_button` diagnostic. Label, loading, localized
loading label, optional controlled `pressed`, and paired `expanded`/`controlsId`
retain [the Button contract](button-contract.md). A press does not accept a
toggle or open a panel; the application owns those changes. Native type, name,
value, disabled, formNoValidate and external form ownership also use that contract.

The default painted circle is 48px with a 24px icon, and the focus outline is
inset by 4px. A projected SVG with a `viewBox` can omit its width and height.
The button sizes it with `--mdc-icon-size`. Hover or `pressed: true` paints the original 10% current-color
layer. Disabled icons use HA's disabled color, and the complete original button
group, including its selected layer, uses 0.5 opacity. Active paint follows HA's
neutral normal-active token. `--ha-icon-button-size` and `--mdc-icon-size` configure
the paint. Compact sizes retain a separate native target of at least 44px,
reserved in normal flow; original HA permits a smaller native target. Host color
and the versioned focus/color tokens remain available. Loading and disclosure
are inherited library capabilities and are qualified separately from the original
icon-button paint matrix. Navigation remains an application-owned link operation.

The current gates also pass the full 1,947-test source run with complete per-file
coverage, thirteen-element independent-bundle coexistence, three production SSR
shells and every retained original visual family. The 123-story catalog contains
14 docs entries and 272 accessibility matrix runs. Real browser zoom, VoiceOver,
touch/virtual keyboard and Companion remain separately unperformed.
