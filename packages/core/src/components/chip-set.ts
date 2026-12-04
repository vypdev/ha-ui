import {LitElement, css, html} from 'lit';
import {registerChip, type HaChip} from './chip.js';
import {markComponent, registerComponent} from './registration.js';

export type {ChipRequestEvent, HaChip} from './chip.js';

const tabStops = new WeakMap<HaChip, {owner: HaChipSet; original: string | null}>();
const navigationKeys = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);

/** The native horizontal toolbar pattern for directly slotted chips. */
export class HaChipSet extends LitElement {
  static styles = css`
    :host { display: flex; flex-wrap: wrap; gap: var(--ha-space-2, 8px); }
    :host([hidden]) { display: none; }
  `;

  #managed = new Set<HaChip>();
  readonly #attributes = new MutationObserver(records => {
    if (records.some(({target}) => target.parentNode === this)) this.#synchronize();
  });

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('role', 'toolbar');
    this.addEventListener('keydown', this.#navigate);
    this.addEventListener('focusin', this.#focusIn);
    this.#attributes.observe(this, {subtree: true, attributeFilter: ['hidden', 'data-vyp-ha-chip-kind', 'data-vyp-ha-chip-disabled']});
    this.#synchronize();
  }

  disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#navigate);
    this.removeEventListener('focusin', this.#focusIn);
    this.#attributes.disconnect();
    for (const chip of this.#managed) this.#release(chip);
    this.#managed.clear();
    super.disconnectedCallback();
  }

  get #chips(): HaChip[] {
    const assigned = this.renderRoot.querySelector('slot')?.assignedElements({flatten: true}) ?? [];
    return assigned.filter((child): child is HaChip => child.localName === 'vyp-ha-chip');
  }

  #setTabStop(chip: HaChip, active: boolean): void {
    const ownership = tabStops.get(chip);
    if (ownership?.owner !== this) {
      tabStops.set(chip, {owner: this, original: ownership ? ownership.original : chip.getAttribute('tabindex')});
    }
    chip.tabIndex = active ? 0 : -1;
  }

  #release(chip: HaChip): void {
    const ownership = tabStops.get(chip);
    if (ownership?.owner !== this) return;
    tabStops.delete(chip);
    if (ownership.original === null) chip.removeAttribute('tabindex');
    else chip.setAttribute('tabindex', ownership.original);
  }

  #focusable(chip: HaChip): boolean {
    return !chip.hidden && chip.state !== undefined && chip.state.kind !== 'status' && !chip.state.disabled;
  }

  #synchronize = (): void => {
    if (!this.isConnected) return;
    const chips = this.#chips;
    const managed = new Set(chips);
    for (const previous of this.#managed) if (!managed.has(previous)) this.#release(previous);
    this.#managed = managed;
    const focusable = chips.filter(chip => this.#focusable(chip));
    const active = focusable.find(chip => chip.matches(':focus-within')) ?? focusable[0];
    for (const chip of chips) this.#setTabStop(chip, chip === active);
  };

  #focusIn = (event: FocusEvent): void => {
    const path = event.composedPath();
    if (this.#chips.some(chip => path.includes(chip))) this.#synchronize();
  };

  #navigate = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey
        || !navigationKeys.has(event.key)) return;
    const chips = this.#chips.filter(chip => this.#focusable(chip));
    if (chips.length < 2) return;
    const path = event.composedPath();
    const current = chips.findIndex(chip => path.includes(chip));
    if (current === -1) return;
    const forwards = (event.key === 'ArrowRight') !== (getComputedStyle(this).direction === 'rtl');
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? chips.length - 1
      : (current + (forwards ? 1 : -1) + chips.length) % chips.length;
    event.preventDefault();
    chips[index].focus({trailing: event.key === 'End' || (event.key !== 'Home' && !forwards)});
  };

  protected render() { return html`<slot @slotchange=${this.#synchronize}></slot>`; }
}

markComponent(HaChipSet, 'vyp-ha-chip-set');
export function registerChipSet(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaChipSet {
  return registerComponent(registry, 'vyp-ha-chip-set', HaChipSet, 'registerChipSet requires a browser CustomElementRegistry', () => registerChip(registry));
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-chip-set': HaChipSet;}
}
