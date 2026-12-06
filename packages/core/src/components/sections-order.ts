import {css, html, nothing, type LitElement, type ReactiveController} from 'lit';
import type {SectionItem, SectionsReorderRequest, SectionsViewItem} from '../sections-contracts.js';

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
  [data-order-target], [data-transfer-target] { outline: 2px dashed var(--primary-color, #03a9f4); outline-offset: -2px; }
  .reorder-assistance {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    inline-size: 1px; block-size: 1px; margin: -1px; white-space: nowrap;
  }
`;

interface PointerDrag {
  readonly button: HTMLButtonElement;
  readonly pointer: number;
  readonly id: string;
  readonly x: number;
  readonly y: number;
  moved: boolean;
}

export interface SectionsOrderTransfer {
  owner: object;
  reset(): void;
  select(id: string, dragging: boolean): void;
  activate(id: string): boolean;
  point(event: PointerEvent, commit: boolean): boolean;
  clear(): void;
}

/** Shared gesture and keyboard state. The accepted layout always belongs to the host app. */
export class SectionsOrder<Item extends OrderedItem> implements ReactiveController {
  #selection: {id: string; destination: number} | null = null;
  #drag: PointerDrag | null = null;
  #ignorePointerClick = false;
  #restoreFocus: HTMLButtonElement | null = null;
  #transfer: SectionsOrderTransfer | null = null;

  constructor(private readonly host: LitElement, private readonly items: () => readonly Item[], private readonly event: OrderEventName) {
    host.addController(this);
  }

  #available() { return this.items().filter(canMoveSectionItem); }
  get enabled(): boolean { return this.#available().length > (this.#transfer ? 0 : 1); }
  get targetId(): string | undefined {
    const id = this.#available()[this.#selection?.destination ?? -1]?.id;
    return id !== this.#selection?.id ? id : undefined;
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
  }

  hostDisconnected(): void {
    this.#restoreFocus = null;
    this.cancel();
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
    this.#selection!.destination = destination;
    this.host.requestUpdate();
  }

  #start(event: PointerEvent, id: string): void {
    if (event.button !== 0 || !event.isPrimary) return;
    this.#ignorePointerClick = false;
    const button = event.currentTarget as HTMLButtonElement;
    button.setPointerCapture(event.pointerId);
    this.#drag = {button, pointer: event.pointerId, id, x: event.clientX, y: event.clientY, moved: false};
  }

  #move = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (drag?.pointer !== event.pointerId) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      drag.moved = true;
      this.#select(drag.id, true);
    }
    this.#setTarget(this.#transfer?.point(event, false) ? -1 : this.#hit(event));
  };

  #hit({clientX, clientY}: PointerEvent): number {
    const elements = [...this.host.renderRoot.querySelectorAll<HTMLElement>('[data-order-id]')];
    const target = elements.find(element => {
      const {left, top, right, bottom} = element.getBoundingClientRect();
      return clientX >= left && clientX < right && clientY >= top && clientY < bottom;
    });
    return this.#available().findIndex(item => item.id === target?.dataset.orderId);
  }

  #drop = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (drag?.pointer !== event.pointerId) return;
    this.#release();
    if (!drag.moved) return;
    if (this.#transfer?.point(event, true)) return;
    this.#finish(this.#hit(event));
  };

  #pointerCancel = (event: PointerEvent): void => {
    if (this.#drag?.pointer === event.pointerId) this.cancel();
  };

  #release(): void {
    const drag = this.#drag;
    this.#drag = null;
    if (drag?.moved) this.#ignorePointerClick = true;
    if (drag?.button.hasPointerCapture(drag.pointer)) drag.button.releasePointerCapture(drag.pointer);
  }

  cancel(): void {
    this.#release();
    if (!this.#selection) return;
    this.#selection = null;
    this.#transfer?.clear();
    this.host.requestUpdate();
  }

  #finish(destination: number): void {
    const {id} = this.#selection!;
    this.cancel();
    const available = this.#available();
    const source = available.findIndex(item => item.id === id);
    if (destination < 0 || source === destination) return;
    const [item] = available.splice(source, 1);
    available.splice(destination, 0, item);
    let position = 0;
    // Hidden and non-editable entries keep their positions in the full app order.
    const items = Object.freeze(this.items().map(entry => canMoveSectionItem(entry) ? available[position++] : entry));
    const detail: SectionsReorderRequest<Item> = Object.freeze({id, items});
    this.host.dispatchEvent(new CustomEvent(this.event, {detail, bubbles: true, composed: true, cancelable: true}));
  }
}
