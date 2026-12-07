# Interactive rows and lists

Status: the current C023 automated increment passes 180 exact independent
original/installed frames, all four compiled installed bindings and all retained
strict, package, SSR, engine and catalog gates. Source validation covers 2,269
tests with complete per-file coverage. See the
[versioned evidence](evidence/ha-interactive-list-reference.json) for exact cohort,
archive and reference identities. Remote qualification is recorded separately.
Whole sidebar/settings composition, other primitives and human/device gates
remain pending. Existing passive `Row` and ordinary `Grid` stay compatible.

`interactiveRowState` snapshots an ID, label, description, optional local SVG
path and a native action or link. IDs and URLs follow the retained navigation
policy; labels and descriptions follow the retained passive-row text bounds.
An omitted href means an action. `current` belongs to links; optional nullable
`pressed` belongs to toggle actions. Disabled current links retain their
application-owned current state. Invalid combinations reject atomically with
`invalid_interactive_row` and no supplied text in the diagnostic.

`listState` accepts a nonempty label, up to 256 unique rows, optional
`kind: 'navigation'` and `wrapFocus`. Navigation lists contain links; ordinary
lists can mix links and actions. At most one link is current. The list and all
row snapshots are immutable. Invalid input uses `invalid_list`.

`rowPressDetail` carries only a bounded row ID and action/navigation kind.
The renderer emits cancelable requests; the application owns routing, accepted
current/pressed state and operations. Primary decorative projections are inert.
Secondary commands are siblings outside the primary native control. No household
API, persistence or authentication belongs in this family.

## Native renderers and projection

Register `registerInteractiveRow` from `/interactive-row`, or `registerList`
from `/list`, explicitly at the client boundary. List registers its compatible
row dependency. Use the returned canonical constructors for direct construction.
Pure/root imports remain independent of DOM registration.

`HaInteractiveRow` owns one native button or link and exposes it through the
readonly `focusTarget` getter. `focus`, `blur` and `click` use that actual target.
The default Tab entry is native; a containing List owns the boolean `tabStop`
port. The required label names the primary control; description is visible and
linked through native `aria-describedby`. The visible supporting text is excluded
from name-from-content and referenced as the description, so it remains available
to the native accessibility object without repeating it in the name. The title
names the actual native control through its visible contents; no transparent
primary overlay sits above the text. This follows the
[accessible description computation](https://www.w3.org/TR/accname-1.2/#computation-steps),
and native name/help are independently checked. Actions use `type=button`; rows do
not submit forms. Current links use `aria-current=page`; toggle actions expose
explicit nullable `aria-pressed`. Modified link clicks retain browser behavior.

Native slots `leading` and `trailing` are decorative and inert. Include meaningful
information in label/description or in an accessible independent secondary
element. The `secondary` slot remains interactive outside the primary control.
List forwards these as `leading-ID`, `trailing-ID` and `secondary-ID`. Keyed rows
retain identity on reorder; recovery preserves owned focus without taking focus
back from an external control. Secondary keys retain their native behavior.
Row parts are forwarded through List with `exportparts`, supporting explicit
styling without private shadow queries.

React uses named projection props for a row and per-ID maps for List. Vue uses
named slots, with the same prefixed names on List. Angular projects native slot
attributes. Svelte uses snippets and per-ID snippet maps. Every binding validates
the event snapshot before the original observer, then calls the accepted press
callback only when the original event is not canceled. Bindings render no
duplicate controls and register no tags implicitly.

The original default density is 14/12px text with 12/16px padding. Native primary
targets reserve at least 44px independently of a smaller painted surface. The
local ripple controller preserves the original radial geometry and mouse/touch
timings while owning its listeners and cancelable timers. Pinned static pressed-state paint is independently compared. Hardware touch and
actual animated timing/trajectory qualification remain separate pending work.

`moveListFocus` previews vertical next/previous, first/last and ten-enabled-item
page movement without activating a row. Disabled rows are skipped; boundaries
clamp by default, with explicit optional wrapping. A missing or disabled current
ID recovers to the first/last enabled row. Page movement scans at most one
complete cycle, following the pinned original list convention. RTL does not
reverse vertical movement.

Read-only local measurements identify the current HA navigation family as
`ha-list-item-button`: 14px headline, 12px supporting text, 12/16px padding,
16px gaps and a 48px minimum. Two-line height varies by engine quantization
around 65.6px. Sidebar 40px rows and settings rows are distinct compositions.
Early private keyboard probes and 36 source-renderer frames informed the design.
The later installed-package campaign independently qualifies 20 row and 10 list
cases in both themes and three engines, including selected/focus/press, long
labels, RTL, scaling, compact flow and secondary siblings. This establishes no
whole-sidebar or whole-application qualification.

## Framework use

Import and call `registerList()` once at a client boundary; it registers the
compatible row dependency. The following bindings consume the same immutable
states and emit the same bounded detail. A router may cancel `pressRequest` and
own the complete transition, or accept `press` and update its route model.
Successful native links retain their browser default unless explicitly canceled.

```tsx
import {InteractiveRow, List} from '@vypdev/ha-ui-react';
import {interactiveRowState, listState} from '@vypdev/ha-ui/interactive-row-contracts';
const row = interactiveRowState({id: 'preferences', label: 'Preferences'});
<InteractiveRow state={row} onPress={detail => openSection(detail.id)}
  secondary={<button type="button">More options</button>} />;
<List state={listState({label: 'Settings', items: [row]})}
  onPress={detail => openSection(detail.id)} />;
```

```vue
<script setup lang="ts">
import {List} from '@vypdev/ha-ui-vue';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
const state = listState({label: 'Settings', kind: 'navigation',
  items: [{id: 'general', label: 'General', href: '#general', current: true}]});
</script>
<template>
  <List :state="state" @press="openSection($event.id)">
    <template #secondary-general><button type="button">More options</button></template>
  </List>
</template>
```

```html
<!-- Import standalone List from @vypdev/ha-ui-angular in the component. -->
<vyp-ha-list [state]="settingsState()" (press)="openSection($event.id)">
  <button type="button" slot="secondary-general">More options</button>
</vyp-ha-list>
```

```svelte
<script lang="ts">
  import {List} from '@vypdev/ha-ui-svelte';
  import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
  const state = listState({label: 'Settings', items: [{id: 'general', label: 'General'}]});
</script>
{#snippet more()}<button type="button">More options</button>{/snippet}
<List {state} onPress={detail => openSection(detail.id)} secondary={{general: more}} />
```

These snippets show component wiring; `openSection` belongs to the consuming
application. No operation, persistence or HA service is built into a row.
The catalog examples use fictional data and explicitly own their simulated state.

## Migration and visual boundaries

Keep passive `Row` for informational rows and projected form controls. Choose
`InteractiveRow` when one named action or destination owns the row, and `List`
when the application needs a named collection with roving primary focus.
Place independent commands in `secondary`; never nest a button inside a primary
link/button. A meaningful icon or metadata value must also be represented in the
primary accessible label/description or an independent accessible control.

The 40px painted compact surface retains a real 44px native primary target.
In the measured sidebar context, HA uses a 40px row plus 4px bottom spacing;
this reserves the same 44px progression. Selection tint sits below the native
base, while hover ripple sits above its contents. Keyboard focus occludes the
selection tint, matching the pinned original layer order. This does not yet
qualify an entire sidebar, drawer or application shell.


The original HA ripple layers can make axe report `color-contrast` as
inconclusive (`bgOverlap`) even with zero violations. This was reproduced on
separate, unmodified original HA rows in both themes. Do not treat that result
as a contrast pass. Accessible-profile tests also measure title and supporting
text against the actual composited selection/card background. Exact reference
paint, automated contrast, human assistive-technology and hardware checks remain
distinct evidence.


## Lossless evidence encoding

The row/list reference retains all 180 original/installed visual receipts and
all native behavior, geometry, font, contrast, archive and provenance fields.
Repeated values use local JSON pointers into `sharedValues`. Summaries stay
expanded; each visual receipt and shared value occupies one line. This reduces
the evidence from 1,504,469 to 341,245 bytes without changing a result.

To reconstruct the exact previously qualified document, recursively replace
objects containing only `$ref` with their `#/sharedValues/<sha256>` value inside
`stateReceipts`, then remove `sharedValues` and `evidenceEncoding`. Every shared
key hashes its expanded value using UTF-8 Python `json.dumps(value,
ensure_ascii=False,sort_keys=True,separators=(',',':'))`. The expanded document's
canonical hash and original pretty-printed byte hash are recorded in
`evidenceEncoding`; expansion was verified byte-for-byte against commit
`51323f883c66cf5e2f648100ec797ba21fafb6a1`. No thresholds, reference states, source
files or production archives change in this evidence-only repair.

CI, Branch Sync and PR checks passed for that commit. Its Commit workflow
[exhausted its evidence-assessment time budget](https://github.com/vypdev/ha-ui/actions/runs/46579795532)
after one of three acceptance batches. The previous fully qualified Radio
cohort remains the rollback until a complete matching-head assessment passes.
The native UI kit and human/device qualification remain incomplete.
