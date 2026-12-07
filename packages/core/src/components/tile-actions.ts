import type {TileGesture, TileGestures} from '../dashboard-contracts.js';

const holdDuration = 500;
const doubleTapWindow = 250;
const touchTravel = 10;

/** Resolves pointer input for one hotspot. Keyboard activation stays with the native button. */
export class TilePointerActions {
  #gestures?: TileGestures;
  #press?: {id: number; x: number; y: number; start: number};
  #singleTap?: ReturnType<typeof setTimeout>;
  #handledPointer = false;

  constructor(private readonly request: (gesture?: TileGesture) => void) {}

  configure(gestures?: TileGestures, reset = false): void {
    if (reset || gestures?.hold !== this.#gestures?.hold || gestures?.doubleTap !== this.#gestures?.doubleTap) {
      this.reset();
    }
    this.#gestures = gestures;
  }

  reset(): void {
    this.cancelPress();
    this.#clearTap();
  }

  cancelPress(): void {
    this.#press = undefined;
  }

  #clearTap(): void {
    clearTimeout(this.#singleTap);
    this.#singleTap = undefined;
  }

  click = (event: MouseEvent): void => {
    if (event.detail === 0 || (!this.#gestures && !this.#handledPointer)) this.request();
    if (event.detail > 0) this.#handledPointer = false;
  };

  start = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.#handledPointer = Boolean(this.#gestures);
    if (!this.#gestures || !event.isPrimary) return;
    this.#press = {id: event.pointerId, x: event.clientX, y: event.clientY, start: event.timeStamp};
  };

  move = (event: PointerEvent): void => {
    const press = this.#press;
    if (press?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > touchTravel) this.cancel(event);
  };

  cancel = (event: PointerEvent): void => {
    if (this.#press?.id === event.pointerId) this.cancelPress();
  };

  contextMenu = (event: MouseEvent): void => {
    if (this.#gestures?.hold && this.#press) event.preventDefault();
  };

  end = (event: PointerEvent): void => {
    const press = this.#press;
    if (press?.id !== event.pointerId || event.button !== 0) return;
    this.move(event);
    if (!this.#press) return;
    this.#press = undefined;

    if (this.#gestures!.hold && event.timeStamp - press.start >= holdDuration) {
      this.#clearTap();
      this.request('hold');
    } else if (!this.#gestures!.doubleTap) {
      this.request();
    } else if (this.#singleTap === undefined) {
      this.#singleTap = setTimeout(() => {
        this.#singleTap = undefined;
        this.request();
      }, doubleTapWindow);
    } else {
      this.#clearTap();
      this.request('double-tap');
    }
  };
}
