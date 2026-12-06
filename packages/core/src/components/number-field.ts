import {LitElement, css, html, nothing} from 'lit';
import {HaTextField} from './field.js';
import {implicitSubmit, trackImplicitBlocker} from './implicit-submit.js';
import {markComponent, registerComponent} from './registration.js';
import {
  numberFieldIntent, numberFieldRestoreValue, numberFieldState, numberFieldValidity, numberFieldValue,
  type NumberFieldIntent, type NumberFieldReason, type NumberFieldState, type NumberFieldValue,
} from '../number-field-contracts.js';

export type NumberFieldEvent = CustomEvent<NumberFieldIntent>;

/** A native spinbutton with an application-controlled value and an outer form owner. */
export class HaNumberField extends LitElement {
  static formAssociated = true;
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};
  static properties = {
    state: {attribute: false, noAccessor: true},
    value: {attribute: false, noAccessor: true},
    defaultValue: {attribute: false, noAccessor: true},
    disabled: {type: Boolean, reflect: true},
  };
  static get observedAttributes() { return [...super.observedAttributes, 'form']; }
  static styles = [HaTextField.styles, css`
    .hint {
      margin-inline: var(--ha-space-3, 12px) 0;
      line-height: normal;
    }
    .unit {
      flex: none;
      max-inline-size: 40%;
      margin-inline-start: var(--_vyp-ha-number-unit-gap, var(--wa-form-control-padding-inline, var(--ha-space-3, 12px)));
      overflow-wrap: anywhere;
      color: var(--vyp-ha-text-secondary, var(--ha-color-text-secondary, var(--secondary-text-color, #5e5e5e)));
    }
    input[data-hide-spinners] { appearance: textfield; }
    input[data-hide-spinners]::-webkit-inner-spin-button,
    input[data-hide-spinners]::-webkit-outer-spin-button { appearance: none; margin: 0; }
  `];

  declare disabled: boolean;
  #internals = this.attachInternals();
  #state = numberFieldState({label: 'Value'});
  #value: NumberFieldValue = null;
  #defaultValue: NumberFieldValue = null;
  #pendingReset = false;
  #dirty = false;
  #draft = false;
  #decimalKey = false;
  #showValidation = false;
  #formDisabled = false;
  #connection = 0;
  #blocker: HTMLInputElement | undefined;

  constructor() {
    super();
    this.disabled = false;
    this.addEventListener('invalid', this.#reveal);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#connection++;
    if (this.#blocker === undefined) {
      const blocker = document.createElement('input');
      blocker.type = 'number';
      blocker.hidden = true;
      blocker.disabled = true;
      blocker.tabIndex = -1;
      blocker.slot = 'native-blocker';
      blocker.setAttribute('aria-hidden', 'true');
      trackImplicitBlocker(blocker);
      this.#blocker = blocker;
    }
    if (this.#blocker.parentNode !== this) this.append(this.#blocker);
    this.#syncOwner();
    this.#sync();
  }

  disconnectedCallback(): void {
    this.#connection++;
    super.disconnectedCallback();
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    super.attributeChangedCallback(name, previous, next);
    if (name === 'form') this.#syncOwner();
  }

  get #input(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector('input') ?? null;
  }

  get state(): NumberFieldState { return this.#state; }
  set state(raw: NumberFieldState) {
    const next = numberFieldState(raw);
    const previous = this.#state;
    this.#state = next;
    this.#sync();
    this.requestUpdate('state', previous);
  }

  get value(): NumberFieldValue { return this.#value; }
  set value(raw: NumberFieldValue) {
    const next = numberFieldValue(raw);
    const previous = this.#value;
    this.#value = next;
    this.#draft = false;
    this.#dirty = !(this.#pendingReset && next === this.#defaultValue);
    this.#sync();
    this.requestUpdate('value', previous);
  }

  get defaultValue(): NumberFieldValue { return this.#defaultValue; }
  set defaultValue(raw: NumberFieldValue) {
    const next = numberFieldValue(raw);
    const previous = this.#defaultValue;
    this.#defaultValue = next;
    if (!this.#dirty) {
      this.#value = next;
      this.#sync();
    }
    this.requestUpdate('defaultValue', previous);
  }

  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(value: string) { this.setAttribute('name', value); }
  get form(): HTMLFormElement | null { return this.#internals.form; }
  get labels() { return this.#internals.labels; }
  get validity(): ValidityState { return this.#internals.validity; }
  get validationMessage(): string { return this.#internals.validationMessage; }
  get willValidate(): boolean { return this.#internals.willValidate; }
  checkValidity(): boolean { return this.#internals.checkValidity(); }
  reportValidity(): boolean { return this.#internals.reportValidity(); }
  focus(options?: FocusOptions): void { this.#input?.focus(options); }
  blur(): void { this.#input?.blur(); }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#sync();
    this.requestUpdate();
  }

  formResetCallback(): void {
    this.#draft = this.#showValidation = false;
    this.#pendingReset = true;
    try { this.#request(this.#defaultValue, 'reset'); }
    finally { this.#pendingReset = false; }
  }

  formStateRestoreCallback(raw: string | File | FormData, mode: 'restore' | 'autocomplete'): void {
    this.#request(numberFieldRestoreValue(raw), mode);
  }

  #syncOwner(): void {
    if (this.#blocker === undefined) return;
    const owner = this.getAttribute('form');
    if (owner === null) this.#blocker.removeAttribute('form');
    else this.#blocker.setAttribute('form', owner);
  }

  #sync(): void {
    const input = this.#input;
    const state = this.state;
    const disabled = this.disabled || this.#formDisabled;
    const serialized = this.value === null ? '' : String(this.value);
    this.toggleAttribute('readonly', state.readOnly);
    this.#internals.setFormValue(disabled ? null : serialized, serialized);
    if (input !== null) {
      input.min = state.min === null ? '' : String(state.min);
      input.max = state.max === null ? '' : String(state.max);
      input.step = String(state.step);
      input.required = state.required;
      input.readOnly = state.readOnly;
      input.disabled = disabled;
      if (disabled || state.readOnly) this.#draft = false;
      const representsValue = this.value === null ? input.value === '' : input.valueAsNumber === this.value;
      if (!this.#draft && (!representsValue || input.validity.badInput)) input.value = serialized;
    }

    const flags = {...numberFieldValidity(this.value, state), badInput: this.#draft};
    if (disabled || state.readOnly || !Object.values(flags).some(Boolean)) {
      this.#internals.setValidity({});
      return;
    }
    const message = state.error || input?.validationMessage || 'Enter a valid number.';
    this.#internals.setValidity(flags, message, input ?? undefined);
  }

  protected updated(): void {
    const previous = this.validationMessage;
    this.#sync();
    if (this.validationMessage !== previous) this.requestUpdate();
  }

  #request(value: NumberFieldValue, reason: NumberFieldReason): void {
    try {
      this.dispatchEvent(new CustomEvent('ha-number-value-request', {
        detail: numberFieldIntent({value, reason}), bubbles: true, composed: true, cancelable: true,
      }));
    } finally {
      this.#sync();
      this.requestUpdate();
    }
  }

  #edit(): void {
    const input = this.#input!;
    if (this.disabled || this.#formDisabled || this.state.readOnly) {
      this.#sync();
      return;
    }
    this.#draft = input.validity.badInput;
    this.#dirty = true;
    if (!this.#draft) {
      const value = input.value === '' ? null : numberFieldValue(input.valueAsNumber);
      if (value !== this.value) {
        this.#request(value, 'input');
        return;
      }
    }
    this.#sync();
    this.requestUpdate();
  }

  #finishEdit(): void {
    this.#draft = false;
    this.#decimalKey = false;
    this.#sync();
    this.#reveal();
  }

  #reveal = (): void => {
    this.#showValidation = true;
    this.requestUpdate();
  };

  #beforeInput(event: InputEvent): void {
    const droppedSeparator = this.#decimalKey && event.inputType === 'insertText' && event.data === '';
    this.#decimalKey = false;
    // Safari can leave the insertion empty after the decimal keypad sends a comma.
    // Insert through the native editor to preserve the caret and incomplete number drafts.
    if (droppedSeparator && event.cancelable && this.ownerDocument.execCommand('insertText', false, '.')) event.preventDefault();
  }

  #key(event: KeyboardEvent): void {
    const input = event.currentTarget as HTMLInputElement;
    this.#decimalKey = event.key === ',' && !event.isComposing && input.inputMode === 'decimal';
    if (!event.isTrusted || event.key !== 'Enter' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const form = this.form;
    const connection = this.#connection;
    setTimeout(() => {
      if (event.defaultPrevented || form === null || this.form !== form || connection !== this.#connection || this.disabled || this.#formDisabled) return;
      implicitSubmit(form);
    });
  }

  protected render() {
    const state = this.state;
    const message = this.#showValidation || state.error ? this.validationMessage : '';
    const inputMode = state.min !== null && state.min >= 0
      ? state.step === 'any' || state.step % 1 !== 0 ? 'decimal' : 'numeric'
      : nothing;
    const described = [state.description && 'help', state.unit && 'unit', message && 'error'].filter(Boolean).join(' ');
    return html`
      <div class="field" part="field" ?data-raised=${this.value !== null || this.#draft || !!state.placeholder}
        ?data-disabled=${this.disabled || this.#formDisabled} ?data-invalid=${!!message}>
        <label class="label" part="label" for="control">${state.label + (state.required ? '*' : '')}</label>
        <div class="control" part="control" @click=${() => this.focus()}>
          <input id="control" part="input" type="number" placeholder=${state.placeholder} aria-label=${state.label}
            aria-describedby=${described || nothing} aria-invalid=${String(!!message)} inputmode=${inputMode}
            ?data-hide-spinners=${state.hideSpinButtons}
            @beforeinput=${this.#beforeInput} @input=${this.#edit} @blur=${this.#finishEdit} @keydown=${this.#key}>
          ${state.unit ? html`<span class="unit" part="unit" id="unit">${state.unit}</span>` : nothing}
        </div>
        <div class="hint" ?data-visible=${!!(state.description || state.required || message)}>
          ${state.description ? html`<div class="help" part="help" id="help" ?hidden=${!!message}>${state.description}</div>` : nothing}
          ${message ? html`<div class="error" part="error" id="error" aria-live="polite">${message}</div>` : nothing}
        </div>
      </div>`;
  }
}

markComponent(HaNumberField, 'vyp-ha-number-field');
export function registerNumberField(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaNumberField {
  return registerComponent(registry, 'vyp-ha-number-field', HaNumberField, 'registerNumberField requires a browser CustomElementRegistry');
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-number-field': HaNumberField;}
  interface HTMLElementEventMap {'ha-number-value-request': NumberFieldEvent;}
}
