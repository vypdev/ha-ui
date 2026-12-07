export const selectionSheetViewport = '(max-width: 870px), (max-height: 500px)';

const directionThreshold = 6;
const swipeSpeed = .5;
const releaseWindow = 100;

interface SheetDrag {
  readonly sheet: HTMLElement;
  readonly touchId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startedAt: number;
  movedAt?: number;
  offset: number;
}

/** Keeps scrolling and dismissal gestures distinct at the top of a selection sheet. */
export class SelectionSheetSwipe {
  #drag?: SheetDrag;

  constructor(private readonly dismiss: () => void) {}

  start(event: TouchEvent, list: HTMLElement | null | undefined): void {
    if (event.touches.length !== 1) {
      this.reset();
      return;
    }
    if (list && list.scrollTop > 0 && event.composedPath().includes(list)) return;
    const {clientX, clientY, identifier} = event.touches[0];
    event.stopPropagation();
    this.#drag = {
      sheet: event.currentTarget as HTMLElement,
      touchId: identifier,
      startX: clientX, startY: clientY, startedAt: event.timeStamp, offset: 0,
    };
  }

  readonly move = (event: TouchEvent): void => {
    const drag = this.#drag;
    if (!drag) return;
    if (!event.cancelable || event.touches.length !== 1) {
      this.reset();
      return;
    }
    const {clientX, clientY} = event.touches[0];
    const horizontal = Math.abs(clientX - drag.startX);
    const vertical = clientY - drag.startY;
    if (drag.movedAt === undefined) {
      if (Math.max(horizontal, Math.abs(vertical)) < directionThreshold) return;
      if (vertical <= horizontal) {
        this.reset();
        return;
      }
      drag.sheet.toggleAttribute('data-dragging', true);
    }
    event.preventDefault();
    drag.movedAt = event.timeStamp;
    drag.offset = Math.max(0, vertical);
    drag.sheet.style.setProperty('--_sheet-offset', `${drag.offset}px`);
  };

  readonly finish = (event: TouchEvent): void => {
    const drag = this.#drag;
    this.reset();
    if (!drag || drag.movedAt === undefined) return;
    // Touchmove can be coalesced. The releasing position may be newer than the last rendered offset.
    const release = Array.from(event.changedTouches).find(touch => touch.identifier === drag.touchId);
    const offset = release ? Math.max(0, release.clientY - drag.startY) : drag.offset;
    const movedAt = offset === drag.offset ? drag.movedAt : event.timeStamp;
    const recent = event.timeStamp - movedAt < releaseWindow;
    const speed = offset / Math.max(1, movedAt - drag.startedAt);
    if ((recent && speed > swipeSpeed) || offset > drag.sheet.offsetHeight / 2) this.dismiss();
  };

  readonly reset = (): void => {
    const drag = this.#drag;
    this.#drag = undefined;
    if (drag) {
      drag.sheet.removeAttribute('data-dragging');
      drag.sheet.style.removeProperty('--_sheet-offset');
    }
  };
}
