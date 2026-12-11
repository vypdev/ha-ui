import {LitElement, css, html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {expansionState} from '../expansion-contracts.js';
import {menuState} from '../menu-contracts.js';
import {visibilityEditorState, type VisibilityConditionRow, type VisibilityEditorRequest, type VisibilityEditorState} from '../visibility-contracts.js';
import {registerExpansion, type ExpansionRequestEvent} from './expansion.js';
import {registerFeedback} from './feedback.js';
import {registerMenu, type MenuRequestEvent, type MenuSelectEvent} from './menu.js';
import {markComponent, registerComponent} from './registration.js';
import {visibilityStatusIcons} from './visibility-icons.js';
import {VisibilityOrder, visibilityOrder, visibilityOrderStyles} from './visibility-order.js';

export type VisibilityEditorEvent = CustomEvent<VisibilityEditorRequest>;

function owned(event: Event): boolean {
  if (event.composedPath()[0] !== event.currentTarget) return false;
  event.stopPropagation();
  return !event.defaultPrevented;
}

const addIcon = 'M19 11H13V5H11V11H5V13H11V19H13V13H19Z';

export class HaVisibilityEditor extends LitElement {
  static properties = {state: {attribute: false, noAccessor: true}};
  static styles = [visibilityOrderStyles, css`
    :host {display:block; min-inline-size:0;}
    .list {position:relative; display:grid; gap:var(--ha-space-3,12px);}
    .list > [part=summary] {order:-2;}
    [part=summary]::part(icon) {align-self:center;}
    [part=summary]::part(title) {
      margin-block:0 var(--ha-space-1,4px);
      font-weight:var(--ha-font-weight-medium,500);
    }
    [part=summary]::part(supporting-text) {
      display:block; font-size:var(--ha-font-size-s,12px); font-weight:var(--ha-font-weight-normal,400);
      color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#5e5e5e));
    }
    .status-icon {display:block; inline-size:100%; block-size:100%;}
    .condition {scroll-margin-block-start:48px; --ha-card-border-radius:var(--ha-border-radius-md,8px);}
    @media (prefers-reduced-motion: reduce) {.condition {--vyp-ha-motion-duration:0ms;}}
    .condition::part(header) {line-height:1.35;}
    .fields {padding-block:var(--ha-space-2,8px) var(--ha-space-4,16px);}
    .state {
      display:block; inline-size:12px; block-size:12px; margin-inline:6px; border-radius:50%;
      background:var(--info-color,#039be5);
    }
    .state[data-tone=success] {background:var(--success-color,#43a047);}
    .state[data-tone=warning] {background:var(--warning-color,#ffa600);}
    .state[data-tone=error] {background:var(--error-color,#db4437);}
    .add {
      order:256; justify-self:start; max-inline-size:100%;
      /* Keep the native button's 44 px hit target within the 40 px visual layout. */
      margin-block:-2px;
      --vyp-ha-button-height:40px; --vyp-ha-button-icon-size:20px; --vyp-ha-button-trailing-gap:0px;
    }
    .list > [part=summary] + .drop-slot[hidden] + .add {margin-block-start:calc(var(--ha-space-3,12px) - 2px);}
    .add::part(trigger-surface) {
      flex-direction:row-reverse; padding-inline:var(--ha-space-4,16px);
      border-color:transparent;
      color:var(--ha-color-on-primary-normal,var(--vyp-ha-primary,var(--primary-color,#00639c)));
      background:var(--ha-color-fill-primary-normal-resting,var(--secondary-background-color,#f3f3f3));
    }
  `];

  readonly [visibilityOrder]: VisibilityOrder = new VisibilityOrder(this, detail => this.#request(detail));
  #state?: VisibilityEditorState;
  #openMenu: string | null = null;

  get state(): VisibilityEditorState | undefined {return this.#state;}
  set state(raw: VisibilityEditorState) {
    const previous = this.#state;
    this.#state = visibilityEditorState(raw);
    this.requestUpdate('state', previous);
  }

  #menu(key: string, event: MenuRequestEvent): void {
    if (!owned(event)) return;
    if (event.detail.open) this.#openMenu = key;
    else if (this.#openMenu === key) this.#openMenu = null;
    this.requestUpdate();
  }

  #request(detail: VisibilityEditorRequest): boolean {
    return this.dispatchEvent(new CustomEvent<VisibilityEditorRequest>('ha-visibility-request', {
      detail: Object.freeze(detail), bubbles:true, composed:true, cancelable:true,
    }));
  }

  async #focusRow(id: string): Promise<void> {
    const row = this.shadowRoot!.querySelector('[data-condition="' + CSS.escape(id) + '"]');
    const expansion = row?.querySelector('vyp-ha-expansion');
    if (!expansion?.isConnected) return;
    await expansion.updateComplete;
    expansion.focus({preventScroll:true});
  }

  #add(event: MenuSelectEvent): void {
    if (!owned(event)) return;
    const before = this.state!;
    if (!this.#request({type:'add', option:event.detail.id})) return;
    void this.updateComplete.then(() => {
      const added = this.state!.rows.find(row => !before.rows.some(previous => previous.id === row.id));
      if (added) return this.#focusRow(added.id);
    });
  }

  #actions(event: MenuSelectEvent, id: string): void {
    if (!owned(event)) return;
    const action = event.detail.id;
    if (action === 'earlier' || action === 'later') {
      if (this.#request({type:'move', id, direction:action})) void this.updateComplete.then(() => this.#focusRow(id));
    } else if (action === 'duplicate') this.#request({type:'duplicate', id});
    else if (action === 'remove') {
      if (!this.#request({type:'remove', id})) return;
      void this.updateComplete.then(() => {
        if (!this.state!.rows.some(row => row.id === id)) this.shadowRoot!.querySelector<HTMLElement>('vyp-ha-menu.add')!.focus();
      });
    }
  }

  #row(row: VisibilityConditionRow, index: number, state: VisibilityEditorState) {
    const {id, label, status, tone, expanded} = row;
    const {labels} = state;
    const menuKey = 'condition:' + id;
    return html`<div part="condition" data-condition=${id} style=${'order:'+index*2}>
      <vyp-ha-expansion class="condition"
        .state=${expansionState({label, description:status, expanded, outlined:true})}
        @ha-expansion-request=${(event: ExpansionRequestEvent) => {
          if (owned(event)) this.#request({type:'expand', id, expanded:event.detail.expanded});
        }}>
        <span slot="leading-icon" class="state" part="condition-status" data-tone=${tone}></span>
        ${this[visibilityOrder].handle(row,labels)}
          <vyp-ha-menu slot="actions" .state=${menuState({label:labels.actions + ' · ' + label,
            placement:'bottom-end', open:this.#openMenu === menuKey, items:[
              {id:'earlier', label:labels.earlier, disabled:index === 0},
              {id:'later', label:labels.later, disabled:index === state.rows.length - 1},
              {id:'duplicate', label:labels.duplicate},
              {id:'remove', label:labels.remove, danger:true},
            ]})}
            @ha-menu-request=${(event: MenuRequestEvent) => this.#menu(menuKey, event)}
            @ha-menu-select=${(event: MenuSelectEvent) => this.#actions(event, id)}></vyp-ha-menu>
        <div class="fields" part="fields"><slot name=${'condition-' + id}></slot></div>
      </vyp-ha-expansion>
    </div>`;
  }

  protected render() {
    const state = this.state;
    if (!state) return nothing;
    const {summary} = state;
    return html`<span class="drag-instructions" id="visibility-drag-instructions">${state.labels.dragInstructions}</span>
    <div class="drag-preview" part="drag-preview" popover="manual" aria-hidden="true" inert></div>
    <div class="list" part="list" data-visibility-list>
      ${summary === null ? nothing : html`<vyp-ha-feedback part="summary" .state=${summary}>
        <svg slot="icon" class="status-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
          <path d=${visibilityStatusIcons[summary.tone]}></path>
        </svg>
      </vyp-ha-feedback>`}
      ${repeat(state.rows, row => row.id, (row, index) => this.#row(row, index, state))}
      <div class="drop-slot" aria-hidden="true" inert hidden></div>
      <vyp-ha-menu class="add" part="add" .state=${menuState({trigger:'button', label:state.labels.add,
        items:state.options, open:this.#openMenu === 'add'})}
        @ha-menu-request=${(event: MenuRequestEvent) => this.#menu('add', event)}
        @ha-menu-select=${this.#add}>
        <svg slot="trigger-trailing" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"
          aria-hidden="true" focusable="false"><path d=${addIcon}></path></svg>
      </vyp-ha-menu>
    </div>`;
  }
}

markComponent(HaVisibilityEditor, 'vyp-ha-visibility-editor');

export function registerVisibilityEditor(registry: CustomElementRegistry | undefined = globalThis.customElements): typeof HaVisibilityEditor {
  return registerComponent(registry, 'vyp-ha-visibility-editor', HaVisibilityEditor,
    'registerVisibilityEditor requires a browser CustomElementRegistry', () => {
      registerExpansion(registry);
      registerFeedback(registry);
      registerMenu(registry);
    });
}

declare global {
  interface HTMLElementTagNameMap {'vyp-ha-visibility-editor': HaVisibilityEditor;}
  interface HTMLElementEventMap {'ha-visibility-request': VisibilityEditorEvent;}
}
