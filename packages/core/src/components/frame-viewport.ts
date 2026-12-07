/** Find the embedding frame when it belongs to an accessible document. */
export function owningFrame(view: Window): HTMLIFrameElement | null {
  try {
    const origin = view.location.ancestorOrigins?.item(0);
    if (origin === 'null' || origin && origin !== view.origin) return null;
    const frame = view.frameElement;
    return frame?.localName === 'iframe' ? frame as HTMLIFrameElement : null;
  } catch {
    return null;
  }
}

interface InlineRange {
  left: number;
  right: number;
}

function boxScale(element: HTMLElement): number {
  return element.getBoundingClientRect().width / element.offsetWidth;
}

function frameParent(element: HTMLElement, view: Window & typeof globalThis): HTMLElement | null {
  const parent = element.assignedSlot ?? element.parentElement ?? (element.getRootNode() as ShadowRoot).host;
  return parent instanceof view.HTMLElement ? parent : null;
}

function* clippingAncestors(frame: HTMLIFrameElement, view: Window & typeof globalThis): Iterable<HTMLElement> {
  const {body, documentElement} = frame.ownerDocument;
  for (let node = frameParent(frame, view); node && node !== body && node !== documentElement; node = frameParent(node, view)) {
    if (node.offsetWidth && view.getComputedStyle(node).overflowX !== 'visible') yield node;
  }
}

/** Project the visible horizontal area of same-origin hosts into frame coordinates. */
export function visibleFrameInlineRange(view: Window): InlineRange {
  const left = view.visualViewport?.offsetLeft ?? 0;
  const local = {left, right: left + (view.visualViewport?.width ?? view.innerWidth)};
  const frame = owningFrame(view);
  const parent = frame?.ownerDocument.defaultView;
  if (!frame || !parent) return local;
  const scale = boxScale(frame);
  if (!Number.isFinite(scale) || scale <= 0) return local;
  const visible = visibleFrameInlineRange(parent);
  for (const clip of clippingAncestors(frame, parent)) {
    const scale = boxScale(clip);
    const start = clip.getBoundingClientRect().left + clip.clientLeft * scale;
    visible.left = Math.max(visible.left, start);
    visible.right = Math.min(visible.right, start + clip.clientWidth * scale);
  }
  const padding = Number.parseFloat(parent.getComputedStyle(frame).paddingLeft);
  const frameStart = frame.getBoundingClientRect().left + (frame.clientLeft + padding) * scale;
  return {
    left: Math.max(local.left, (visible.left - frameStart) / scale),
    right: Math.min(local.right, (visible.right - frameStart) / scale),
  };
}

/** Observe viewport and scroll changes outside the menu's own document. */
export function observeFrameClipping(view: Window, position: () => void, signal: AbortSignal, resize: ResizeObserver): void {
  const listeners = {capture: true, signal};
  for (let frame = owningFrame(view); frame; ) {
    const parent = frame.ownerDocument.defaultView;
    if (!parent) return;
    const scrollRoots = new Set<EventTarget>([parent]);
    resize.observe(frame);
    for (const clip of clippingAncestors(frame, parent)) {
      const root = clip.getRootNode();
      if (root instanceof parent.ShadowRoot) scrollRoots.add(root);
      resize.observe(clip);
    }
    for (const root of scrollRoots) root.addEventListener('scroll', position, listeners);
    parent.addEventListener('resize', position, listeners);
    parent.visualViewport?.addEventListener('resize', position, listeners);
    parent.visualViewport?.addEventListener('scroll', position, listeners);
    frame = owningFrame(parent);
  }
}
