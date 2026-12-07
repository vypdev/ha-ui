export type SectionPointer = Pick<PointerEvent, 'clientX' | 'clientY'>;

const edgeSize = 30;
const scrollStep = 20;
export const sectionScrollInterval = 24;
const scrollable = /^(auto|scroll)$/u;

export function dragElementAt(scope: HTMLElement, {clientX, clientY}: SectionPointer): Element | null {
  let pointed = (scope.getRootNode() as Document | ShadowRoot).elementFromPoint(clientX, clientY);
  while (pointed?.shadowRoot) {
    const child = pointed.shadowRoot.elementFromPoint(clientX, clientY);
    if (!child || child === pointed) break;
    pointed = child;
  }
  return pointed;
}

function composedParent(element: Element): Element | null {
  return element.assignedSlot ?? element.parentElement ?? (element.getRootNode() as ShadowRoot).host ?? null;
}

function edgeStep(position: number, start: number, end: number): number {
  const edge = Math.min(edgeSize, (end - start) / 2);
  if (position - start < edge) return -scrollStep;
  return end - position <= edge ? scrollStep : 0;
}

/** Scroll the panes under a captured pointer, then let the gesture resolve its new destination. */
export function scrollSections(scope: HTMLElement, {clientX, clientY}: SectionPointer): boolean {
  const document = scope.ownerDocument;
  const root = document.scrollingElement!;
  const viewport = document.defaultView!.visualViewport;
  const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
  const right = left + (viewport?.width ?? document.documentElement.clientWidth);
  const bottom = top + (viewport?.height ?? document.documentElement.clientHeight);

  const pointed = dragElementAt(scope, {clientX, clientY});
  const chain: Element[] = [];
  for (let element = pointed; element; element = composedParent(element)) chain.push(element);
  if (!chain.includes(scope)) return false;

  let moved = false;
  let horizontal = true, vertical = true;
  for (const element of chain) {
    const isRoot = element === root;
    const rect = element.getBoundingClientRect();
    const x = isRoot ? left : Math.max(left, rect.left + element.clientLeft);
    const y = isRoot ? top : Math.max(top, rect.top + element.clientTop);
    const endX = isRoot ? right : Math.min(right, rect.left + element.clientLeft + element.clientWidth);
    const endY = isRoot ? bottom : Math.min(bottom, rect.top + element.clientTop + element.clientHeight);
    if (clientX < x || clientX >= endX || clientY < y || clientY >= endY) continue;

    const style = getComputedStyle(element);
    // When the root's overflow is visible, the HTML body supplies the viewport's overflow settings.
    const overflow = isRoot && style.overflow === 'visible' ? getComputedStyle(document.body) : style;
    const canScrollX = horizontal && element.scrollWidth > element.clientWidth
      && (scrollable.test(overflow.overflowX) || (isRoot && overflow.overflowX === 'visible'));
    const canScrollY = vertical && element.scrollHeight > element.clientHeight
      && (scrollable.test(overflow.overflowY) || (isRoot && overflow.overflowY === 'visible'));
    const dx = canScrollX ? edgeStep(clientX, x, endX) : 0;
    const dy = canScrollY ? edgeStep(clientY, y, endY) : 0;
    if (dx || dy) {
      const beforeX = element.scrollLeft, beforeY = element.scrollTop;
      element.scrollBy({left: dx, top: dy, behavior: 'instant'});
      if (beforeX !== element.scrollLeft || beforeY !== element.scrollTop) moved = true;
    }

    if (canScrollX && style.overscrollBehaviorX !== 'auto') horizontal = false;
    if (canScrollY && style.overscrollBehaviorY !== 'auto') vertical = false;
  }
  return moved;
}
