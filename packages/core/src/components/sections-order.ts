import {css, html, nothing, type LitElement, type ReactiveController} from 'lit';
import type {SectionItem, SectionsReorderRequest, SectionsViewItem} from '../sections-contracts.js';
import {scrollSections, sectionScrollInterval, type SectionPointer} from './sections-autoscroll.js';

type OrderedItem = SectionItem | SectionsViewItem;
type OrderEventName = 'ha-section-cards-reorder-request' | 'ha-sections-reorder-request';
const instructions = 'Activate to select a destination. Use the arrow keys, Home or End to move, Enter or Space to confirm, or Escape to cancel.';
export const canMoveSectionItem = (item: OrderedItem) => item.reorderLabel !== undefined && !item.hidden;

export const sectionsOrderStyles = css`
  .reorder-controls {
    display: flex;
    justify-content: flex-end;
    border-radius: var(--ha-border-radius-sm, 8px) var(--ha-border-radius-sm, 8px) 0 0;
    background: var(--secondary-background-color, #f5f5f5);
  }
  .reorder-handle {
    appearance: none; display: grid; place-items: center;
    inline-size: 36px; block-size: 36px; border: 0; border-radius: var(--ha-border-radius-sm, 8px);
    padding: 0; color: var(--primary-text-color, #141414); background: transparent;
    cursor: grab; touch-action: none; user-select: none;
  }
  .reorder-handle:hover { background: var(--ha-color-fill-neutral-quiet-hover, #80808020); }
  .reorder-handle:focus-visible { outline: 2px solid var(--ha-color-focus, #989898); outline-offset: -2px; }
  .reorder-handle[aria-pressed=true] {
    cursor: grabbing;
    color: var(--primary-color, #03a9f4);
    background: var(--ha-color-fill-primary-quiet-hover, #03a9f41a);
  }
  .reorder-handle svg { inline-size: 20px; block-size: 20px; fill: currentColor; }
  /* A moving card or section must not pull the scroll position along with it. */
  [data-order-id] { overflow-anchor: none; }
  [data-order-target], [data-transfer-target] { outline: 2px dashed var(--primary-color, #03a9f4); outline-offset: -2px; }
  [data-order-dragged]:not([data-order-transfer]) {
    border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px));
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-color, #03a9f4) 40%, transparent);
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 10%, transparent);
  }
  [data-order-position]:not([data-order-transfer]):has(> .order-content:popover-open) { min-block-size: var(--_order-drag-height); }
  .order-content { display: contents; }
  .order-content:popover-open {
    position: fixed;
    inset: 0 auto auto 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    box-sizing: border-box;
    width: var(--_order-drag-width);
    min-height: var(--_order-drag-height);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--ha-border-radius-sm, 8px);
    overflow: visible;
    background: var(--card-background-color, #fff);
    color: inherit;
    box-shadow: 0 4px 8px 3px #00000026;
    translate: var(--_order-drag-position);
  }
  .order-content:popover-open,
  .order-content:popover-open *,
  .order-content:popover-open slot::slotted(*) { pointer-events: none; }
  .order-content[data-order-touch] { opacity: 0; }
  .reorder-assistance {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    inline-size: 1px; block-size: 1px; margin: -1px; white-space: nowrap;
  }
`;

export function snapshotSectionSlots(surface: HTMLElement) {
  const {left, top} = surface.getBoundingClientRect();
  const x = left - surface.scrollLeft, y = top - surface.scrollTop;
  // Keep the accepted slots for hit-testing while the preview reflows them.
  const slots = Array.from(surface.querySelectorAll<HTMLElement>(':scope > [data-order-id]'), element => {
    const bounds = element.getBoundingClientRect();
    return {id: element.dataset.orderId!, left: bounds.left - x, top: bounds.top - y,
      right: bounds.right - x, bottom: bounds.bottom - y};
  });
  return ({clientX, clientY}: SectionPointer): string | undefined => {
    const bounds = surface.getBoundingClientRect();
    const localX = clientX - bounds.left + surface.scrollLeft;
    const localY = clientY - bounds.top + surface.scrollTop;
    return slots.find(slot => localX >= slot.left && localX < slot.right && localY >= slot.top && localY < slot.bottom)?.id;
  };
}

interface PointerDrag {
  readonly button: HTMLButtonElement;
  readonly pointer: number;
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly holder: HTMLElement;
  readonly surface: HTMLElement;
  point: SectionPointer;
  scrollTimer: number;
  hit?: ReturnType<typeof snapshotSectionSlots>;
  preview?: {content: HTMLElement; x: number; y: number; fitHeight: number};
  moved: boolean;
}

export interface SectionsOrderTransfer {
  owner: object;
  scrollScope: HTMLElement;
  reset(): void;
  select(id: string, dragging: boolean): void;
  activate(id: string): boolean;
  point(event: SectionPointer, commit: boolean): boolean;
  clear(): void;
}

/** Shared gesture and keyboard state. The accepted layout always belongs to the host app. */
export class SectionsOrder<Item extends OrderedItem> implements ReactiveController {
  #selection: {id: string; destination: number} | null = null;
  #drag: PointerDrag | null = null;
  #ignorePointerClick = false;
  #restoreFocus: HTMLButtonElement | null = null;
  #transfer: SectionsOrderTransfer | null = null;
  #previousLayout?: Map<HTMLElement, DOMRect>;
  #animations: Animation[] = [];

  constructor(private readonly host: LitElement, private readonly items: () => readonly Item[], private readonly event: OrderEventName) {
    host.addController(this);
  }

  #available() { return this.items().filter(canMoveSectionItem); }
  get enabled(): boolean { return this.#available().length > (this.#transfer ? 0 : 1); }
  get targetId(): string | undefined {
    const id = this.#available()[this.#selection?.destination ?? -1]?.id;
    return id !== this.#selection?.id ? id : undefined;
  }
  get draggedId(): string | undefined {
    return this.#drag?.moved ? this.#drag.id : undefined;
  }

  get draggedFitHeight(): number {
    return this.#drag!.preview!.fitHeight;
  }

  get previewPositions(): ReadonlyMap<string, string> | undefined {
    if (!this.#drag?.moved) return undefined;
    const {id, destination} = this.#selection!;
    const items = this.#proposedOrder(id, destination);
    // Keep trailing controls, such as Create section, after every preview item.
    return items && new Map(items.map((item, index) => [item.id, String(index - items.length)]));
  }

  stateWillChange(): void {
    const active = this.host.shadowRoot?.activeElement;
    this.#restoreFocus = active?.classList.contains('reorder-handle') ? active as HTMLButtonElement : null;
    this.#transfer?.reset();
    this.cancel();
  }

  setTransfer(transfer: SectionsOrderTransfer | null): void {
    this.cancel();
    this.#transfer = transfer;
    this.host.requestUpdate();
  }

  unsetTransfer(owner: object): void {
    if (this.#transfer?.owner === owner) this.setTransfer(null);
  }

  hostUpdated(): void {
    const button = this.#restoreFocus;
    this.#restoreFocus = null;
    if (button?.isConnected && button.getClientRects().length > 0) button.focus({preventScroll: true});
    // Masonry writes its final positions in the host's updated callback.
    const previous = this.#previousLayout;
    this.#previousLayout = undefined;
    if (previous) void this.host.updateComplete.then(() => this.#animateLayout(previous));
  }

  hostDisconnected(): void {
    this.#restoreFocus = null;
    this.cancel();
    this.#previousLayout = undefined;
    this.#stopAnimations();
  }

  assistance(customInstructions: string | undefined) {
    const target = this.#available()[this.#selection?.destination ?? -1];
    return html`<span id="reorder-instructions" class="reorder-assistance">${customInstructions ?? (this.#transfer
      ? instructions + ' To move to another section, activate its card handle or its destination button. To put the card in a new section, activate the create button when available.' : instructions)}</span>
      <span class="reorder-assistance" role="status">${target?.reorderLabel ?? ''}</span>`;
  }

  handle(item: Item) {
    if (!canMoveSectionItem(item)) return nothing;
    return html`<div class="reorder-controls" part="reorder-controls">
      <button class="reorder-handle" part="reorder-handle" type="button" aria-label=${item.reorderLabel!}
        aria-describedby="reorder-instructions" aria-pressed=${String(this.#selection?.id === item.id)}
        @click=${(event: MouseEvent) => this.#click(event, item.id)} @keydown=${this.#key}
        @pointerdown=${(event: PointerEvent) => this.#start(event, item.id)} @pointermove=${this.#move}
        @pointerup=${this.#drop} @pointercancel=${this.#pointerCancel} @lostpointercapture=${this.#pointerCancel}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11H3V9H21V11M21 15H3V13H21V15Z"></path></svg>
      </button>
    </div>`;
  }

  #select(id: string, dragging = false): void {
    this.#selection = {id, destination: this.#available().findIndex(item => item.id === id)};
    this.#transfer?.select(id, dragging);
    this.host.requestUpdate();
  }

  #click(event: MouseEvent, id: string): void {
    if (this.#ignorePointerClick && event.detail > 0) {
      this.#ignorePointerClick = false;
      return;
    }
    if (!this.#selection) {
      if (!this.#transfer?.activate(id)) this.#select(id);
      return;
    }
    this.#finish(id === this.#selection.id ? this.#selection.destination : this.#available().findIndex(item => item.id === id));
  }

  #key = (event: KeyboardEvent): void => {
    if (!this.#selection || event.isComposing || ['Alt', 'Control', 'Meta', 'Shift'].some(key => event.getModifierState(key))) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.cancel();
      return;
    }
    const last = this.#available().length - 1;
    const forward = getComputedStyle(this.host).direction === 'rtl' ? -1 : 1;
    const {destination} = this.#selection;
    const steps: Record<string, number> = {
      ArrowLeft: destination - forward, ArrowRight: destination + forward,
      ArrowUp: destination - 1, ArrowDown: destination + 1, Home: 0, End: last,
    };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    this.#setTarget(Math.max(0, Math.min(last, steps[event.key])));
  };

  #setTarget(destination: number): void {
    if (this.#selection!.destination === destination) return;
    if (this.#drag?.moved) this.layoutWillChange();
    this.#selection!.destination = destination;
    this.host.requestUpdate();
  }

  #start(event: PointerEvent, id: string): void {
    if (event.button !== 0 || !event.isPrimary || this.#drag) return;
    this.#ignorePointerClick = false;
    const button = event.currentTarget as HTMLButtonElement;
    button.setPointerCapture(event.pointerId);
    const holder = button.closest<HTMLElement>('[data-order-id]')!;
    this.#drag = {button, pointer: event.pointerId, id, x: event.clientX, y: event.clientY, holder,
      surface: holder.parentElement!, point: event,
      moved: false, scrollTimer: 0};
  }

  #move = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (drag?.pointer !== event.pointerId) return;
    drag.point = event;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      this.#stopAnimations();
      drag.hit = snapshotSectionSlots(drag.surface);
      drag.moved = true;
      this.#select(drag.id, true);
      drag.button.focus({preventScroll: true});
      if (this.#drag !== drag) return;
      this.#lift(drag, event);
      if (this.#drag !== drag) return;
    } else {
      this.#positionPreview(drag);
    }
    this.#updatePointerTarget(drag);
    this.#scheduleScroll(drag);
  };

  #lift(drag: PointerDrag, event: PointerEvent): void {
    const {holder} = drag;
    const content = holder.querySelector<HTMLElement>(':scope > .order-content')!;
    const {left, top, width} = holder.getBoundingClientRect();
    const style = getComputedStyle(holder);
    const height = Number.parseFloat(style.blockSize);
    const fitHeight = height > Number.parseFloat(style.minBlockSize) ? height : 0;
    const x = left - drag.x, y = top - drag.y;
    drag.preview = {content, x, y, fitHeight};
    holder.style.setProperty('--_order-drag-height', `${height}px`);
    content.style.setProperty('--_order-drag-width', `${width}px`);
    this.#positionPreview(drag);
    content.toggleAttribute('data-order-touch', event.pointerType === 'touch');
    content.popover = 'manual';
    try {
      content.showPopover();
    } catch {
      // The gesture can still reorder in place when the browser declines to show the preview.
    }
  }

  #positionPreview({point, preview}: PointerDrag): void {
    const {content, x, y} = preview!;
    content.style.setProperty('--_order-drag-position', `${point.clientX + x}px ${point.clientY + y}px`);
  }

  #updatePointerTarget(drag: PointerDrag): void {
    const {point} = drag;
    const transfer = this.#transfer?.point(point, false) ?? false;
    if (drag.holder.hasAttribute('data-order-transfer') !== transfer) {
      this.layoutWillChange();
      drag.holder.toggleAttribute('data-order-transfer', transfer);
      this.host.requestUpdate();
    }
    this.#setTarget(transfer ? -1 : this.#hit(drag, point));
  }

  #scheduleScroll(drag: PointerDrag): void {
    if (drag.scrollTimer) return;
    const view = drag.button.ownerDocument.defaultView!;
    drag.scrollTimer = view.setTimeout(() => {
      drag.scrollTimer = 0;
      if (!scrollSections(this.#transfer?.scrollScope ?? this.host, drag.point)) return;
      this.#updatePointerTarget(drag);
      this.#scheduleScroll(drag);
    }, sectionScrollInterval);
  }

  #hit(drag: PointerDrag, event: SectionPointer): number {
    const root = this.host.getRootNode() as Document | ShadowRoot;
    if (!this.host.contains(root.elementFromPoint(event.clientX, event.clientY))) return -1;
    const id = drag.hit!(event);
    return this.#available().findIndex(item => item.id === id);
  }

  #drop = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (drag?.pointer !== event.pointerId) return;
    if (!drag.moved) {
      this.#release();
      return;
    }
    if (this.#transfer?.point(event, true)) return;
    this.#finish(this.#hit(drag, event));
  };

  #pointerCancel = (event: PointerEvent): void => {
    if (this.#drag?.pointer === event.pointerId) this.cancel();
  };

  #release(): void {
    const drag = this.#drag;
    this.#drag = null;
    if (drag?.scrollTimer) drag.button.ownerDocument.defaultView!.clearTimeout(drag.scrollTimer);
    if (drag?.moved) this.#ignorePointerClick = true;
    if (drag?.button.hasPointerCapture(drag.pointer)) drag.button.releasePointerCapture(drag.pointer);
    if (drag?.preview) {
      const {content} = drag.preview;
      content.removeAttribute('popover');
      content.removeAttribute('data-order-touch');
      content.style.removeProperty('--_order-drag-width');
      content.style.removeProperty('--_order-drag-position');
      drag.holder.removeAttribute('data-order-transfer');
      drag.holder.style.removeProperty('--_order-drag-height');
    }
  }

  cancel(): void {
    if (this.#drag?.moved) this.layoutWillChange();
    this.#release();
    if (!this.#selection) return;
    this.#selection = null;
    this.#transfer?.clear();
    this.host.requestUpdate();
  }

  #finish(destination: number): void {
    const {id} = this.#selection!;
    const items = this.#proposedOrder(id, destination);
    this.cancel();
    if (!items) return;
    const detail: SectionsReorderRequest<Item> = Object.freeze({id, items: Object.freeze(items)});
    this.host.dispatchEvent(new CustomEvent(this.event, {detail, bubbles: true, composed: true, cancelable: true}));
  }

  #proposedOrder(id: string, destination: number): Item[] | undefined {
    const available = this.#available();
    const source = available.findIndex(item => item.id === id);
    if (destination < 0 || source === destination) return undefined;
    const [item] = available.splice(source, 1);
    available.splice(destination, 0, item);
    let position = 0;
    // Hidden and non-editable entries keep their positions in the full app order.
    return this.items().map(entry => canMoveSectionItem(entry) ? available[position++] : entry);
  }

  layoutWillChange(): void {
    this.#previousLayout ??= new Map(Array.from(this.host.renderRoot.querySelectorAll<HTMLElement>('[data-order-position]:not([hidden], [data-order-transfer])'),
      element => [element, element.getBoundingClientRect()]));
  }

  #animateLayout(previous: Map<HTMLElement, DOMRect>): void {
    this.#stopAnimations();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const time = getComputedStyle(this.host).getPropertyValue('--vyp-ha-motion-duration').trim() || '150ms';
    const duration = Number.parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
    if (!(duration > 0)) return;
    for (const [element, before] of previous) {
      if (!element.isConnected || element.hidden || element.hasAttribute('data-order-transfer')) continue;
      const after = element.getBoundingClientRect();
      const x = before.left - after.left, y = before.top - after.top;
      if (x || y) this.#animations.push(element.animate([{translate: `${x}px ${y}px`}, {translate: 'none'}], {duration, easing: 'ease-out'}));
    }
  }

  #stopAnimations(): void {
    for (const animation of this.#animations) animation.cancel();
    this.#animations = [];
  }
}
