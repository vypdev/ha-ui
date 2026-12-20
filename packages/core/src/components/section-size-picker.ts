import {LitElement, css, html, nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {
  sectionSizePickerState, type SectionCardSize, type SectionSizePickerState, type SectionSizeRequest,
} from '../sections-contracts.js';
import {markComponent, registerComponent} from './registration.js';

type Dimension = 'columns' | 'rows';
interface Axis {
  dimension: Dimension;
  count: number;
  min: number;
  max: number;
  step: number;
  value: number;
  valueText?: string;
  disabled: boolean;
}

export type SectionSizeEvent = CustomEvent<SectionSizeRequest>;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const percent = (value: number, count: number) => `${100 * value / count}%`;
const snap = (value: number, axis: Axis) => clamp(Math.round(value / axis.step) * axis.step, axis.min, axis.max);

/** Controlled width and height selection for a card in a Sections grid. */
export class HaSectionSizePicker extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};

  // The axis and preview dimensions follow Home Assistant's card layout editor.
  static styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      padding-inline-start: var(--ha-space-4, 16px);
      color: var(--vyp-ha-text, var(--primary-text-color, #141414));
      font: var(--ha-font-size-m, 14px)/var(--ha-line-height-normal, 1.6)
        var(--vyp-ha-font-family, var(--ha-font-family-body, Roboto, sans-serif));
      --_accent: var(--vyp-ha-primary, var(--primary-color, #009ac7));
      --_surface: var(--vyp-ha-card, var(--card-background-color, #fff));
      --_motion: var(--vyp-ha-motion-duration, 180ms);
    }
    :host([hidden]) {display: none;}
    .picker {
      display: grid;
      max-inline-size: 274px;
      margin-inline: auto;
      grid-template-columns: 36px minmax(0, 1fr);
      grid-template-rows: 36px auto;
      gap: var(--ha-space-2, 8px);
    }
    button {
      display: grid;
      place-items: center;
      padding: 0;
      color: inherit;
      border: 0;
      border-radius: 50%;
      background: transparent;
      cursor: pointer;
    }
    button:hover {background: var(--secondary-background-color, #f3f3f3);}
    button[aria-pressed=true] {background: var(--_accent); color: var(--text-primary-color, #fff);}
    button:focus-visible, .axis:focus-visible {
      outline: 2px solid var(--_accent);
      outline-offset: 0;
    }
    svg {inline-size: 24px; block-size: 24px; fill: none; stroke: currentColor; stroke-width: 1.5;}
    .axis {position: relative; cursor: pointer; touch-action: none;}
    .axis[aria-disabled=true] {cursor: default; touch-action: auto; --_accent: var(--disabled-color, #bdbdbd);}
    .rail {
      position: absolute;
      inset: 0;
      margin: auto;
      block-size: 16px;
      border-radius: var(--ha-border-radius-md, 8px);
      background: color-mix(in srgb, var(--disabled-color, #bdbdbd) 40%, transparent);
      overflow: hidden;
    }
    .axis[aria-disabled=true] .rail {opacity: .5;}
    .vertical .rail {inline-size: 16px; block-size: auto;}
    .band, .marks, .handle, .value {position: absolute; pointer-events: none;}
    .band {inset-block: 0; inset-inline: var(--min) calc(100% - var(--max)); background: var(--_accent);}
    .vertical .band {inset-inline: 0; inset-block: var(--min) calc(100% - var(--max));}
    .marks {
      inset: 0;
      clip-path: inset(0 calc(100% - var(--max)) 0 var(--min));
      background: radial-gradient(circle at center, var(--_surface) 0 1.75px, transparent 2.25px) repeat-x;
      background-size: var(--mark) 100%;
      background-position: calc(var(--mark) / 2) 0;
      opacity: .6;
    }
    .marks:dir(rtl) {clip-path: inset(0 var(--min) 0 calc(100% - var(--max)));}
    .vertical .marks {
      clip-path: inset(var(--min) 0 calc(100% - var(--max)) 0);
      background-repeat: repeat-y;
      background-size: 100% var(--mark);
      background-position: 0 calc(var(--mark) / 2);
    }
    .handle {
      inset-block: 0;
      inset-inline-start: calc(var(--at) - 8px);
      inline-size: 16px;
      background: var(--_surface);
      display: grid;
      place-items: center;
    }
    .vertical .handle {inset-inline: 0; inset-block: calc(var(--at) - 8px) auto; inline-size: auto; block-size: 16px;}
    .handle::before {content: ''; inline-size: 4px; block-size: 100%; background: var(--_accent); border-radius: 2px;}
    .vertical .handle::before {inline-size: 100%; block-size: 4px;}
    .value {
      z-index: 1;
      inset-inline-start: clamp(18px, var(--at), calc(100% - 18px));
      inset-block-end: calc(100% - var(--ha-space-1, 4px));
      translate: -50% 0;
      padding: .2em .4em;
      background: var(--clear-background-color, var(--_surface));
      border-radius: var(--ha-border-radius-lg, 12px);
      box-shadow: 0 2px 5px #0003;
    }
    .value:dir(rtl) {translate: 50% 0;}
    .vertical .value {
      inset-inline: auto calc(100% - var(--ha-space-1, 4px));
      inset-block: var(--at) auto;
      translate: 0 -50%;
    }
    .preview {position: relative; cursor: pointer;}
    table {
      inline-size: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      border: 2px dotted var(--divider-color, #e0e0e0);
    }
    td {block-size: 30px; box-sizing: border-box; padding: 0; border: 2px dotted var(--divider-color, #e0e0e0);}
    .selection {
      position: absolute;
      inset-block: 0 auto;
      inset-inline: 0 auto;
      inline-size: var(--width);
      block-size: var(--height);
      border-radius: var(--ha-border-radius-md, 8px);
      background: var(--_accent);
      opacity: .3;
      pointer-events: none;
      transition: inline-size var(--_motion) ease-in-out, block-size var(--_motion) ease-in-out;
    }
    .selection[data-auto] {mask-image: linear-gradient(black 60%, transparent);}
    @media (prefers-reduced-motion: reduce) {.selection {transition: none;}}
    @media (forced-colors: active) {
      .selection, .rail, .band, .handle, .handle::before {forced-color-adjust: none;}
      .selection, .band, .handle::before {background: Highlight;}
      .rail {background: GrayText;}
      .handle {background: Canvas;}
      button:focus-visible, .axis:focus-visible {outline-color: Highlight;}
    }
  `;

  #state = sectionSizePickerState({});
  #gesture: {pointerId: number; dimension: Dimension; value: number} | undefined;

  get state(): SectionSizePickerState { return this.#state; }
  set state(raw: SectionSizePickerState) {
    const previous = this.#state;
    this.#state = sectionSizePickerState(raw);
    this.requestUpdate('state', previous);
  }

  #axis(dimension: Dimension): Axis {
    const s = this.state;
    const {columns, rows} = s.size;
    if (dimension === 'rows') {
      const auto = rows === 'auto';
      return {dimension, count: s.rowCount, min: s.minRows, max: s.maxRows, step: 1,
        value: auto ? s.autoRows : rows, valueText: auto ? s.labels.autoHeight : undefined,
        disabled: auto || s.minRows === s.maxRows};
    }
    const full = columns === 'full';
    const step = s.precise ? 1 : 3;
    const min = Math.min(s.maxColumns, Math.ceil(s.minColumns / step) * step);
    return {dimension, count: s.columnCount, min, max: s.maxColumns, step,
      value: full ? s.columnCount : columns, valueText: full ? s.labels.fullWidth : undefined,
      disabled: full || s.minColumns === s.maxColumns};
  }

  #request(reason: SectionSizeRequest['reason'], next: SectionCardSize, precise = this.state.precise): void {
    const current = this.state;
    if (precise === current.precise && next.columns === current.size.columns && next.rows === current.size.rows) return;
    this.dispatchEvent(new CustomEvent<SectionSizeRequest>('ha-section-size-request', {
      detail: Object.freeze({size: Object.freeze(next), precise, reason}),
      bubbles: true, composed: true, cancelable: true,
    }));
  }

  #setAxis(dimension: Dimension, value: number): void {
    this.#request(dimension, {...this.state.size, [dimension]: value});
  }

  #keyboard(event: KeyboardEvent, dimension: Dimension): void {
    const axis = this.#axis(dimension);
    if (axis.disabled || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = (event.currentTarget as HTMLElement).matches(':dir(rtl)');
    const page = Math.max(axis.step, (axis.max - axis.min) / 10);
    const {value, min, max, step} = axis;
    let target: number;
    switch (event.key) {
      case 'ArrowUp':
      case (rtl ? 'ArrowLeft' : 'ArrowRight'): target = (Math.floor(value / step) + 1) * step; break;
      case 'ArrowDown':
      case (rtl ? 'ArrowRight' : 'ArrowLeft'): target = (Math.ceil(value / step) - 1) * step; break;
      case 'PageUp': target = snap(value + page, axis); break;
      case 'PageDown': target = snap(value - page, axis); break;
      case 'Home': target = min; break;
      case 'End': target = max; break;
      default: return;
    }
    event.preventDefault();
    this.#setAxis(dimension, clamp(target, min, max));
  }

  #start(event: PointerEvent, dimension: Dimension): void {
    if (event.button !== 0 || !event.isPrimary || this.#gesture || this.#axis(dimension).disabled) return;
    const target = event.currentTarget as HTMLElement;
    target.focus({preventScroll: true});
    target.setPointerCapture(event.pointerId);
    this.#gesture = {pointerId: event.pointerId, dimension, value: this.#axis(dimension).value};
    this.#move(event);
  }

  #move(event: PointerEvent): void {
    const gesture = this.#gesture;
    if (gesture?.pointerId !== event.pointerId) return;
    const axis = this.#axis(gesture.dimension);
    if (axis.disabled) return;
    const target = event.currentTarget as HTMLElement;
    const {width, height, left, right, top} = target.getBoundingClientRect();
    const rtl = target.matches(':dir(rtl)');
    const fraction = gesture.dimension === 'rows' ? (event.clientY - top) / height
      : (rtl ? right - event.clientX : event.clientX - left) / width;
    if (!Number.isFinite(fraction)) return;
    gesture.value = snap(fraction * axis.count, axis);
    this.requestUpdate();
  }

  #finish(event: PointerEvent): void {
    const gesture = this.#gesture;
    if (gesture?.pointerId !== event.pointerId) return;
    if (event.type === 'pointerup' && !this.#axis(gesture.dimension).disabled) {
      this.#move(event);
      this.#setAxis(gesture.dimension, gesture.value);
    }
    this.#gesture = undefined;
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.#gesture = undefined;
    super.disconnectedCallback();
  }

  #pickPreview(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const {width, height, left, right, top} = target.getBoundingClientRect();
    if (!width || !height) return;
    const rtl = target.matches(':dir(rtl)');
    const horizontal = this.#axis('columns');
    const vertical = this.#axis('rows');
    const tracks = (rtl ? right - event.clientX : event.clientX - left) / width * horizontal.count;
    const columns = clamp(Math.ceil(tracks / horizontal.step) * horizontal.step, horizontal.min, horizontal.max);
    const rows = clamp(Math.ceil((event.clientY - top) / height * vertical.count), vertical.min, vertical.max);
    this.#request('preview', {columns: this.state.size.columns === 'full' && columns === horizontal.count ? 'full' : columns, rows});
  }

  #renderAxis(axis: Axis) {
    const dimension = axis.dimension;
    const vertical = dimension === 'rows';
    const mark = Math.ceil(axis.count / 48 / axis.step) * axis.step;
    return html`<div class="axis ${vertical ? 'vertical' : ''}" part=${dimension} role="slider"
      tabindex=${axis.disabled ? -1 : 0} aria-disabled=${axis.disabled} aria-orientation=${vertical ? 'vertical' : 'horizontal'}
      aria-label=${this.state.labels[dimension]} aria-valuenow=${axis.value} aria-valuetext=${axis.valueText ?? nothing}
      aria-valuemin=${Math.min(axis.min, axis.value)} aria-valuemax=${Math.max(axis.max, axis.value)}
      style=${styleMap({'--at': percent(axis.value, axis.count), '--min': percent(axis.min, axis.count),
        '--max': percent(axis.max, axis.count), '--mark': percent(mark, axis.count)})}
      @keydown=${(event: KeyboardEvent) => this.#keyboard(event, dimension)}
      @pointerdown=${(event: PointerEvent) => this.#start(event, dimension)}
      @pointermove=${this.#move} @pointerup=${this.#finish}
      @pointercancel=${this.#finish} @lostpointercapture=${this.#finish}>
      <div class="rail" aria-hidden="true"><div class="band"></div><div class="marks"></div></div>
      <div class="handle" aria-hidden="true"></div>
      ${axis.disabled ? nothing : html`<span class="value" aria-hidden="true">${axis.value}</span>`}
    </div>`;
  }

  protected render() {
    const {precise, labels, size} = this.state;
    const columns = this.#axis('columns');
    const rows = this.#axis('rows');
    const gesture = this.#gesture;
    if (gesture) {
      const axis = gesture.dimension === 'columns' ? columns : rows;
      if (!axis.disabled) axis.value = clamp(gesture.value, axis.min, axis.max);
    }
    const visualStep = Math.ceil(columns.count / 48 / columns.step) * columns.step;
    const cells = Array.from({length: Math.ceil(columns.count / visualStep)}, () => html`<td></td>`);
    return html`<div class="picker" part="picker">
      <button type="button" part="precision" aria-label=${labels.precision} aria-pressed=${precise}
        @click=${() => this.#request('precision', size, !precise)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d=${precise ? 'M3 3h18v18H3z M9 3v18 M15 3v18 M3 9h18 M3 15h18' : 'M3 3h18v18H3z M12 3v18 M3 12h18'} />
        </svg>
      </button>
      ${this.#renderAxis(columns)}
      ${this.#renderAxis(rows)}
      <div class="preview" part="preview" aria-hidden="true" @click=${this.#pickPreview}>
        <table><tbody>${Array.from({length: rows.count}, () => html`<tr>${cells}</tr>`)}</tbody></table>
        <div class="selection" part="selection" ?data-auto=${size.rows === 'auto'}
          style=${styleMap({'--width': percent(columns.value, columns.count), '--height': rows.value * 30 + 'px'})}></div>
      </div>
    </div>`;
  }
}

markComponent(HaSectionSizePicker, 'vyp-ha-section-size-picker');
export function registerSectionSizePicker(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaSectionSizePicker {
  return registerComponent(registry, 'vyp-ha-section-size-picker', HaSectionSizePicker, 'Section size picker registration requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-section-size-picker': HaSectionSizePicker;}
  interface HTMLElementEventMap {'ha-section-size-request': SectionSizeEvent;}
}
