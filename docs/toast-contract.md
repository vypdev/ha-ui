# Toast

Register `registerToast()` from `@vypdev/ha-ui/toast` at the browser entry
point. Use `vyp-ha-toast` or the React, Vue, Angular or Svelte `Toast`
adapter. Create immutable presentation state with `toastState` from the
pure package root or `@vypdev/ha-ui/toast-contracts`.

The app supplies the message, whether it is open, and its tone. A
`status` uses a polite live region. An `alert` uses the assertive region.
`supportingText` renders a smaller secondary line with up to 1,024 characters.
The live region reads the message and its supporting text. `announceText` supplies a localized spoken
version when present. Showing a viewport
toast keeps focus on the active control. A viewport toast uses a manual
popover where supported. Use `placement: 'inline'` in an existing stack.

An `actionLabel` exposes an app-owned recovery action. A `dismissLabel`
adds a dismiss button. The cancelable `ha-toast-request` carries a
`reason` of `action`, `dismiss` or `timeout`. The app accepts or vetoes
the request and supplies the next state. Use an action for recovery from
errors that require a decision.

Toasts are persistent by default. A positive `timeoutMs` is available
for passive status messages. Alerts and messages with a recovery action
stay available until the application responds. Hover and focus postpone
the passive timeout. When a timeout is vetoed it emits once per message
and open state. Hidden and detached toasts release their timers. The same
open toast keeps its original deadline when moved between containers. If
it reconnects after that deadline, it requests dismissal on reconnect.

The surface exposes `toast`, `message`, `supporting-text`, `actions`, `action`
and `dismiss` parts. It inherits the HA neutral surface and motion tokens. Override
`bottomOffset` when the app has a fixed footer, or use the inline
placement in an existing notification stack.

Both placements use `--ha-border-radius-square` at viewport widths up to 450px
or heights up to 500px. An inline Toast sizes to its stack.
