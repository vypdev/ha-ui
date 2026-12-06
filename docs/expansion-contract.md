# Expansion: native disclosure baseline

This increment implements `HAUI-NativeKit-I46-C027`. Source, clean installed
packages, all four compiled bindings and the retained catalog gates pass locally.
Matching-head remote qualification and human/device checks remain separate.

`expansionState` is a DOM-free, closed immutable contract. `registerExpansion`
explicitly registers `vyp-ha-expansion`. The renderer owns the disclosure and
region; the application owns accepted expansion, content and secondary actions.

```ts
import '@vypdev/ha-ui/theme.css';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
import {registerExpansion} from '@vypdev/ha-ui/expansion';

registerExpansion();
const expansion = document.createElement('vyp-ha-expansion');
expansion.state = expansionState({
  label: 'Advanced preferences',
  description: 'Choose how this application appears.',
  outlined: true,
});
expansion.append(applicationPreferencesForm);
expansion.addEventListener('ha-expansion-request', event => {
  expansion.state = expansionState({
    ...expansion.state!, expanded: event.detail.expanded,
  });
});
document.querySelector('#preferences')!.append(expansion);
```

Use the same explicit standalone/embedded theme and optional-font conventions as
the other shared controls. The component does not contact HA or persist settings.

## Accepted state and projection

State contains `label`, `description`, `expanded`, `disabled`, `outlined` and
`leftChevron`. The label is required and bounded to 256 Unicode characters;
description defaults to empty and is bounded to 1,024. All flags default to
false. Unknown fields, invalid flags and malformed/throwing values produce the
bounded `invalid_expansion` error while preserving the previous accepted state.

`ha-expansion-request` carries a frozen `{expanded}` detail. It bubbles, is
composed and cancelable. Native Enter, Space and pointer activation each request
one change. The component does not automatically accept it.

React, Vue, Angular and Svelte expose `expandedRequest`/`expandedChange` through
their established callback/output conventions. Their observers can reject an
intent before the accepted callback. Details are snapshotted before observation;
descendant intents do not invoke the outer binding. Adapters release their own
subscriptions on unmount.

The default slot contains application content. `leading-icon` projects a
decorative element. `actions` projects independent commands alongside the
summary, outside its native button. React/Vue/Svelte provide their existing
node/slot/snippet conventions; Angular projects elements with the corresponding
slot attributes. Framework projection wrappers use `display: contents`.

## Disclosure, focus and forms

The summary is a real `button type="button"` with an actual `aria-controls`
relation to an owned named region. Its visible label is the primary name and its
description is supplementary help. The icon is decorative. The summary retains
the original 48px minimum height and the shared HA font, surface and chevron
tokens.

The inset native summary preserves glyph ink outside its text box. On Linux,
clipping at that inset cuts the original font's LCD fringe even when every box
and computed font property agrees. The renderer keeps this ink visible while
the header retains bounded wrapping; the whole-frame comparison stays exact for
the light collapsed state.

Collapsing keeps the projected nodes mounted, applies `inert` and
`aria-hidden` to the region and removes its content from keyboard navigation.
Native input values and form entries remain application-owned. If focus was in
the collapsing content, it returns to the summary through composed slot and
ShadowRoot ancestry. A disabled summary uses the named top group as a fallback.
Outside focus is preserved. Secondary actions do not toggle expansion or become
part of its primary name.

The renderer owns its height animation, frame callbacks, completion timer and
transition handler. Only its own height transition may settle that animation;
stale callbacks cannot complete a later reversal. Expanded content settles to
`height:auto` and visible overflow; collapsed content settles to zero and hidden
overflow. The local motion override and explicit reduced-motion scope can remove
both height and chevron motion. Computed time values follow the
[CSSOM seconds serialization](https://drafts.csswg.org/cssom/#serialize-a-css-component-value).

## Original semantics and remaining limits

The independent reference retains unmodified frontend `20261028.8`
`ha-expansion-panel`, `ha-svg-icon` and `render-status` sources. Strict checking
adds two hash-bound event parameter annotations only inside the compiler host;
the emitted JavaScript must be identical and runtime builds consume untouched
original files. MDI and HA licence notices are retained.

The original uses a DIV with button semantics and points `aria-controls` at a
missing `sect1` id. It also places header action slots inside that primary role.
The SDK intentionally provides a real button, actual region relation and sibling
commands. The original also retains application light-DOM children when it
removes the default slot; it must not be described as unmounting application
forms. Its `no-collapse` option is not a disabled-state visual reference.

The visual comparator compares every pixel of each installed frame. Exact
equality is the default. For Chromium dark outlined states it retains a fixed
set of three complete raw original renders.
Chromium dark outlined surfaces have an explicit precision limit: at most 128
whole-frame pixels may differ by one RGB level, with no alpha change. Repeated
unmodified-original captures also vary at those rounded translucent borders;
the receipts retain those disagreements and distinguish exact frames from this
bounded quantization case. This is not a claim that every frame is bit-identical.
No image is masked, resampled or edited. Other engines, themes and unoutlined
states retain exact comparison. Previously qualified families keep their gates.

The [cohort-bound evidence](evidence/ha-expansion-reference.json) retains all 84
whole frames: 81 exact and three within that explicit precision limit. It also
records native keyboard/region relations, retained input and FormData, teardown,
all four installed bindings and actual production SSR in Next.js, Nuxt and
SvelteKit. The full local campaign passes 2,499 source tests, all ten installed
phases, twenty-tag coexistence and 416 catalog accessibility cases. Actual
desktop Chrome at 320px in Spanish/dark preserves edited content through collapse
and reopening. Desktop Safari 27.2 passed eight cases per width at native
200% zoom and 320 and 360 CSS px, in both a shared document and an iframe served
from a separate origin. The matrix covered English, Spanish, both themes and
both directions. The expansion preserved the focused draft through a live
appearance update, made its content inert when collapsed and restored the draft
on reopening. The neighboring expansion stayed operable after the active
integration was removed from the shared document.
[Native Safari evidence](evidence/native-ui-kit.json)

Native Safari at 200% in authenticated Supervisor Ingress, hardware touch,
virtual keyboard and Companion remain pending.
Human VoiceOver verification is deferred.
