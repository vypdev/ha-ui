import {css, html, type ReactiveController, type ReactiveControllerHost} from 'lit';
import type {VisibilityConditionRow, VisibilityEditorRequest, VisibilityEditorState} from '../visibility-contracts.js';
import {dragElementAt, scrollSections, sectionScrollInterval, type SectionPointer} from './sections-autoscroll.js';
import {selectionAncestors} from './selection-events.js';

export const visibilityOrder = Symbol('visibilityOrder');

type Editor = HTMLElement & ReactiveControllerHost & {
  readonly [visibilityOrder]: VisibilityOrder;
  readonly state: VisibilityEditorState | undefined;
};

interface Target {
  readonly order: VisibilityOrder;
  readonly path: readonly string[];
  readonly index: number;
  readonly before: HTMLElement;
  readonly slot: HTMLElement;
}

interface Drag {
  readonly origin: VisibilityOrder;
  readonly id: string;
  readonly source: readonly string[];
  readonly button: HTMLButtonElement;
  readonly row: HTMLElement;
  readonly pointerId: number;
  readonly start: SectionPointer;
  readonly bounds: DOMRect;
  readonly blockSize: string;
  readonly listeners: AbortController;
  point: SectionPointer;
  preview: HTMLElement | null;
  target: Target | null;
  scrollTimer: number;
}

const dragPath = 'M21 11H3V9H21V11M21 13H3V15H21V13Z';

export const visibilityOrderStyles = css`
  [data-condition], .add {position:relative;}
  .drag-handle {
    appearance:none; display:grid; place-items:center; flex:none; inline-size:32px; block-size:32px;
    border:0; border-radius:var(--ha-border-radius-pill,999px); padding:4px; background:transparent;
    color:inherit; cursor:grab; touch-action:none; user-select:none;
  }
  .drag-handle:hover, .drag-handle:focus-visible {background:var(--ha-color-fill-neutral-quiet-resting,#80808020);}
  .drag-handle:focus-visible, .drag-handle[aria-pressed=true] {outline:var(--wa-focus-ring,2px solid #989898);}
  .drag-handle[aria-pressed=true] {background:var(--ha-color-fill-neutral-normal-active,#80808040);}
  .drag-handle svg {display:block; inline-size:24px; block-size:24px; fill:currentColor; pointer-events:none;}
  [data-visibility-dragging] {opacity:.45;}
  [data-visibility-displaced] {
    position:absolute; inset-block-start:0; inset-inline:0; block-size:0; overflow:hidden; opacity:0; pointer-events:none;
  }
  .drop-slot {
    box-sizing:border-box; pointer-events:none; border-radius:var(--ha-border-radius-sm,4px);
    border:2px solid var(--vyp-ha-primary,var(--primary-color,#039be5));
    background:color-mix(in srgb,var(--vyp-ha-primary,var(--primary-color,#039be5)) 25%,transparent);
    opacity:.4;
  }
  .drag-instructions {position:absolute; inline-size:1px; block-size:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap;}
  .drag-preview {
    position:fixed; inset:auto; display:block; margin:0; box-sizing:border-box; max-inline-size:100vw;
    border:1px solid var(--outline-color,#d5d5d5); border-radius:var(--ha-border-radius-md,8px); padding:12px;
    overflow:hidden; text-overflow:ellipsis; white-space:nowrap; pointer-events:none;
    color:var(--primary-text-color,#212121); background:var(--card-background-color,#fff);
    box-shadow:var(--ha-shadow-m,0 6px 12px #0003);
  }
  .drag-preview:not(:popover-open) {display:none;}
`;

function owningOrder(node: Node): VisibilityOrder | undefined {
  return ((node.getRootNode() as ShadowRoot).host as Editor | undefined)?.[visibilityOrder];
}

function rowOffsets(anchors: Iterable<HTMLElement>): Map<HTMLElement, number> {
  const lists = new Set<HTMLElement>();
  for (const anchor of anchors) for (const ancestor of selectionAncestors(anchor)) {
    if (ancestor instanceof HTMLElement && ancestor.hasAttribute('data-visibility-list')) lists.add(ancestor);
  }
  const offsets = new Map<HTMLElement, number>();
  for (const list of lists) {
    const top = list.getBoundingClientRect().top;
    for (const row of list.querySelectorAll<HTMLElement>(':scope > [data-condition], :scope > .add')) {
      offsets.set(row,row.getBoundingClientRect().top-top);
    }
  }
  return offsets;
}

export class VisibilityOrder implements ReactiveController {
  #selected = '';
  #drag?: Drag;
  #pointerOwner?: VisibilityOrder;
  #targetOwner?: VisibilityOrder;
  #mutedClick?: HTMLButtonElement;
  #animations: Animation[] = [];

  constructor(private readonly host: Editor, private readonly request: (detail: VisibilityEditorRequest) => boolean) {
    host.addController(this);
  }

  hostDisconnected(): void {
    (this.#pointerOwner ?? this.#targetOwner ?? this).#cancel();
  }

  hostUpdate(): void {
    (this.#pointerOwner ?? this.#targetOwner ?? this).#cancel();
  }

  handle(row: VisibilityConditionRow, labels: VisibilityEditorState['labels']) {
    return html`<button type="button" class="drag-handle" part="drag-handle" slot="actions"
      aria-label=${labels.drag + ' · ' + row.label} aria-describedby="visibility-drag-instructions"
      aria-pressed=${String(this.#selected === row.id)}
      @click=${(event: MouseEvent) => this.#select(event,row.id)}
      @keydown=${(event: KeyboardEvent) => this.#key(event,row.id)}
      @pointerdown=${(event: PointerEvent) => this.#start(event,row.id,row.label)}
      @pointermove=${this.#move} @pointerup=${this.#drop}
      @pointercancel=${this.#cancelPointer} @lostpointercapture=${this.#cancelPointer}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${dragPath}></path></svg>
    </button>`;
  }

  #address(): {root: VisibilityOrder; path: string[]} {
    for (const node of selectionAncestors(this.host)) {
      if (!(node instanceof HTMLElement) || !node.dataset.condition) continue;
      const owner = owningOrder(node);
      if (!owner) continue;
      const {root,path} = owner.#address();
      return {root,path:[...path,node.dataset.condition]};
    }
    return {root:this,path:[]};
  }

  async #focus(id: string): Promise<void> {
    await this.host.updateComplete;
    const row = this.host.shadowRoot!.querySelector('[data-condition="' + CSS.escape(id) + '"]');
    row?.querySelector<HTMLButtonElement>('.drag-handle')?.focus({preventScroll:true});
  }

  #select(event: MouseEvent, id: string): void {
    if (event.detail > 0 && this.#mutedClick === event.currentTarget) return;
    this.#selected = this.#selected === id ? '' : id;
    this.host.requestUpdate();
  }

  #key(event: KeyboardEvent, id: string): void {
    const selected = this.#selected === id;
    if (selected && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.#selected = '';
      this.host.requestUpdate();
      return;
    }
    if ((!selected && !event.altKey) || event.ctrlKey || event.metaKey || event.shiftKey ||
        (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    event.stopPropagation();
    const rows = this.host.state!.rows;
    const from = rows.findIndex(row=>row.id === id);
    const up = event.key === 'ArrowUp';
    const to = from + (up ? -1 : 1);
    if (to < 0 || to >= rows.length) return;
    if (this.request({type:'move',id,direction:up ? 'earlier' : 'later'})) void this.#focus(id);
  }

  #start(event: PointerEvent, id: string, label: string): void {
    if (event.button !== 0 || !event.isPrimary) return;
    const {root,path} = this.#address();
    if (root.#drag) return;
    const button = event.currentTarget as HTMLButtonElement;
    const row = button.closest<HTMLElement>('[data-condition]')!;
    const listeners = new AbortController();
    this.#mutedClick = undefined;
    button.setPointerCapture(event.pointerId);
    this.#pointerOwner = root;
    root.#drag = {origin:this,id,source:[...path,id],button,row,point:event,start:event,bounds:row.getBoundingClientRect(),blockSize:getComputedStyle(row).blockSize,
      listeners,pointerId:event.pointerId,preview:null,target:null,scrollTimer:0};
    root.host.shadowRoot!.querySelector<HTMLElement>('.drag-preview')!.textContent = label;
    button.ownerDocument.addEventListener('keydown', root.#keyWhileDragging, {capture:true,signal:listeners.signal});
  }

  #keyWhileDragging = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    this.#cancel();
  };

  #targetAt(drag: Drag): Target | null {
    const surface = dragElementAt(this.host,drag.point);
    const trail = [...selectionAncestors(surface ?? this.host)];
    const list = trail.find((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('data-visibility-list'));
    if (!list) return null;
    const order = owningOrder(list)!;
    const {root,path} = order.#address();
    if (root !== this || drag.source.every((id,index)=>path[index] === id)) return null;
    const candidates = Array.from(list.children).filter((node): node is HTMLElement =>
      node !== drag.row && node instanceof HTMLElement && !!node.dataset.condition);
    if (candidates.length >= 128 || candidates.some(row=>row.dataset.condition === drag.id)) return null;
    const slot = list.querySelector<HTMLElement>(':scope > .drop-slot')!;
    const y = drag.point.clientY - list.getBoundingClientRect().top;
    // Measure the settled grid positions while a neighbor is still translating.
    if (drag.target?.slot === slot && y >= slot.offsetTop && y < slot.offsetTop + slot.offsetHeight) return drag.target;
    const before = candidates.find(row=>y < row.offsetTop + row.offsetHeight/2);
    const index = before ? candidates.indexOf(before) : candidates.length;
    if (order === drag.origin && index === order.host.state!.rows.findIndex(row=>row.id === drag.id)) return null;
    return {order,path,index,before:before ?? list.querySelector<HTMLElement>(':scope > .add')!,slot};
  }

  #indicate(drag: Drag): void {
    const next = this.#targetAt(drag);
    if (drag.target?.before === next?.before) return;
    const anchors = [drag.row];
    if (drag.target) anchors.push(drag.target.before);
    if (next) anchors.push(next.before);
    const duration = this.#motionDuration();
    const previous = duration > 0 ? rowOffsets(anchors) : null;
    this.#stopAnimations();
    this.#clearTarget(drag.target);
    drag.target = next;
    drag.row.toggleAttribute('data-visibility-displaced',!!next);
    if (next) {
      const {slot,before,order} = next;
      before.setAttribute('data-visibility-drop','');
      slot.style.order = String(Number(getComputedStyle(before).order)-1);
      slot.style.blockSize = drag.blockSize;
      slot.hidden = false;
      order.#targetOwner = this;
    }
    if (previous) {
      previous.delete(drag.row);
      this.#animate(previous,rowOffsets(anchors),duration);
    }
  }

  #clearTarget(target: Target | null): void {
    if (!target) return;
    target.order.#targetOwner = undefined;
    target.before.removeAttribute('data-visibility-drop');
    target.slot.hidden = true;
    target.slot.removeAttribute('style');
  }

  #motionDuration(): number {
    if (this.host.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    const time = getComputedStyle(this.host).getPropertyValue('--vyp-ha-motion-duration').trim() || '150ms';
    return Number.parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  }

  #animate(previous: Map<HTMLElement, number>, current: Map<HTMLElement, number>, duration: number): void {
    for (const [row, before] of previous) {
      const delta = before - current.get(row)!;
      if (delta) this.#animations.push(row.animate([{translate: `0 ${delta}px`}, {translate: 'none'}], {duration,easing:'ease'}));
    }
  }

  #stopAnimations(): void {
    for (const animation of this.#animations) animation.cancel();
    this.#animations = [];
  }

  #move = (event: PointerEvent): void => {
    const owner = this.#pointerOwner;
    if (!owner) return;
    const drag = owner.#drag!;
    if (drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.start.clientX;
    const dy = event.clientY - drag.start.clientY;
    drag.point = event;
    if (!drag.preview) {
      if (Math.hypot(dx,dy) < 6) return;
      drag.preview = owner.host.shadowRoot!.querySelector<HTMLElement>('.drag-preview')!;
      drag.preview.style.inlineSize = drag.bounds.width + 'px';
      drag.preview.showPopover();
      drag.row.setAttribute('data-visibility-dragging','');
      this.#mutedClick = drag.button;
    }
    drag.preview.style.left = drag.bounds.x + dx + 'px';
    drag.preview.style.top = drag.bounds.y + dy + 'px';
    owner.#indicate(drag);
    owner.#scroll(drag);
  };

  #scroll(drag: Drag): void {
    if (drag.scrollTimer) return;
    drag.scrollTimer = this.host.ownerDocument.defaultView!.setTimeout(()=>{
      drag.scrollTimer = 0;
      if (!scrollSections(this.host,drag.point)) return;
      this.#indicate(drag);
      this.#scroll(drag);
    },sectionScrollInterval);
  }

  #drop = (event: PointerEvent): void => {
    const owner = this.#pointerOwner;
    if (!owner) return;
    const drag = owner.#drag!;
    if (drag.pointerId !== event.pointerId) return;
    const moved = drag.point.clientX !== event.clientX || drag.point.clientY !== event.clientY;
    drag.point = event;
    const target = drag.preview && (moved ? owner.#targetAt(drag) : drag.target);
    owner.#cancel();
    if (!target || !owner.request({type:'reorder',source:Object.freeze(drag.source),destination:Object.freeze(target.path),index:target.index})) return;
    void owner.host.updateComplete.then(()=>target.order.#focus(drag.id));
  };

  #cancelPointer = (event: PointerEvent): void => {
    const owner = this.#pointerOwner;
    if (owner && owner.#drag!.pointerId === event.pointerId) owner.#cancel();
  };

  #cancel(): void {
    const drag = this.#drag;
    if (!drag) return;
    this.#drag = undefined;
    drag.origin.#pointerOwner = undefined;
    drag.listeners.abort();
    this.#stopAnimations();
    this.#clearTarget(drag.target);
    drag.row.removeAttribute('data-visibility-displaced');
    drag.row.removeAttribute('data-visibility-dragging');
    drag.preview?.hidePopover();
    this.host.ownerDocument.defaultView!.clearTimeout(drag.scrollTimer);
    if (drag.button.hasPointerCapture(drag.pointerId)) drag.button.releasePointerCapture(drag.pointerId);
  }
}
