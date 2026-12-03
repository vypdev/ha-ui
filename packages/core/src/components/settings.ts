import {LitElement,css,html,nothing} from 'lit';
import {html as staticHtml,unsafeStatic} from 'lit/static-html.js';
import {settingsSectionState,formRowState,pageActionsState,type SettingsSectionState,type FormRowState,type PageActionsState} from '../settings-contracts.js';
import {markComponent,registerComponent} from './registration.js';

const foundation=css`
 :host{display:block;min-width:0;color:var(--vyp-ha-text,var(--primary-text-color,#141414));font:var(--ha-font-weight-normal,400) var(--ha-font-size-m,14px)/var(--ha-line-height-normal,1.6) var(--vyp-ha-font-family,var(--ha-font-family-body,Roboto,Noto,sans-serif));text-align:start;}
 :host([hidden]){display:none;}*,*::before,*::after{box-sizing:border-box;}slot{display:contents;}
 ::slotted(*){min-inline-size:0;max-inline-size:100%;}::slotted([data-vyp-ha-settings-projection]:empty){display:none;}
`;
/** A named section, with a real heading and app-owned projected form contents. */
export class HaSettingsSection extends LitElement{
 static properties={state:{attribute:false,noAccessor:true}};
 static styles=[foundation,css`
  section{min-width:0;}header{padding:var(--ha-space-4,16px);}
  .heading{margin:0;font:var(--ha-font-weight-medium,500) var(--ha-font-size-xl,20px)/var(--ha-line-height-normal,1.6) var(--vyp-ha-font-family,var(--ha-font-family-heading,var(--ha-font-family-body,Roboto,Noto,sans-serif)));overflow-wrap:anywhere;}
  .description{margin:var(--ha-space-1,4px) 0 0;color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#5e5e5e));overflow-wrap:anywhere;}
 `];
 #state:SettingsSectionState|undefined;
 get state():SettingsSectionState|undefined{return this.#state;}
 set state(raw:SettingsSectionState){const next=settingsSectionState(raw),previous=this.#state;this.#state=next;this.requestUpdate('state',previous);}
 protected render(){
  const state=this.state;if(!state)return nothing;const heading=unsafeStatic('h'+state.level);
  return html`<section part="section" aria-labelledby="heading" aria-describedby=${state.description?'description':nothing}><header part="header">${staticHtml`<${heading} id="heading" class="heading" part="heading">${state.heading}</${heading}>`}${state.description?html`<p class="description" id="description" part="description">${state.description}</p>`:nothing}</header><slot></slot></section>`;
 }
}
markComponent(HaSettingsSection,'vyp-ha-settings-section');

/** HA settings-row density; each projected input still owns its label and validation. */
export class HaFormRow extends LitElement{
 static properties={state:{attribute:false,noAccessor:true}};
 static styles=[foundation,css`
  :host{container-type:inline-size;}
  .row{display:flex;padding:0 var(--ha-space-4,16px);align-items:center;min-width:0;}
  .prefix-wrap{flex:var(--settings-row-prefix-flex,1);min-width:0;display:var(--settings-row-prefix-display,block);}
  .body{padding:var(--settings-row-body-padding-top,var(--ha-space-2,8px)) var(--ha-space-4,16px) var(--settings-row-body-padding-bottom,var(--ha-space-2,8px)) 0;padding-inline-end:var(--ha-space-4,16px);min-width:0;overflow:hidden;flex:1;display:flex;flex-direction:column;justify-content:center;}
  .heading{overflow-wrap:anywhere;}
  .body[data-two-line]{min-height:72px;}
  .body[data-three-line]{min-height:104px;}
  .description,.error{display:block;padding-top:var(--ha-space-1,4px);font-size:var(--ha-font-size-s,12px);line-height:normal;font-weight:var(--ha-font-weight-normal,400);overflow-wrap:anywhere;color:var(--vyp-ha-text-secondary,var(--secondary-text-color,#5e5e5e));}
  .error{color:var(--vyp-ha-danger,var(--ha-color-on-danger-quiet,var(--error-color,#b3261e)));}
  .content{display:var(--settings-row-content-display,flex);justify-content:flex-end;flex:1;min-width:0;padding:var(--settings-row-content-padding-block,var(--ha-space-4,16px)) 0;}
  .content ::slotted(*){width:var(--settings-row-content-width);}
  .row[data-stacked]{align-items:normal;flex-direction:column;border-top:1px solid var(--vyp-ha-border,var(--divider-color,#d5d5d5));padding-bottom:var(--ha-space-2,8px);}
  .row[data-stacked] .prefix-wrap{display:flex;align-items:center;}
  .row[data-stacked] .content{display:contents;padding:0;}
  .row[data-slim],.row[data-slim] .content{padding:0;}.row[data-slim] .body{min-height:0;}
  @container(max-width:500px){
   .row[data-auto]{align-items:normal;flex-direction:column;border-top:1px solid var(--vyp-ha-border,var(--divider-color,#d5d5d5));padding-bottom:var(--ha-space-2,8px);}
   .row[data-auto] .prefix-wrap{display:flex;align-items:center;}
   .row[data-auto] .content{display:contents;padding:0;}
   .row[data-auto][data-slim]{padding:0;}
  }
  .row[data-empty] .content{display:none;}
 `];
 #state:FormRowState|undefined;
 get state():FormRowState|undefined{return this.#state;}
 set state(raw:FormRowState){const next=formRowState(raw),previous=this.#state;this.#state=next;this.requestUpdate('state',previous);}
 protected render(){
  const state=this.state;if(!state)return nothing;
  return html`<div class="row" part="row" ?data-stacked=${state.layout==='stacked'} ?data-auto=${state.layout==='auto'} ?data-slim=${state.slim} ?data-empty=${state.empty===true}>
   <div class="prefix-wrap"><slot name="prefix"></slot><div class="body" part="body" ?data-two-line=${!!state.description&&!state.threeLine} ?data-three-line=${state.threeLine}>
    <div class="heading" part="heading">${state.heading}</div>${state.description?html`<div class="description" part="description">${state.description}</div>`:nothing}${state.error?html`<div class="error" part="error" role="alert">${state.error}</div>`:nothing}</div></div><div class="content" part="content"><slot></slot></div></div>`;
 }
}
markComponent(HaFormRow,'vyp-ha-form-row');

/** A named wrapping action group, preserving native tab order instead of inventing toolbar arrow keys. */
export class HaPageActions extends LitElement{
 static properties={state:{attribute:false,noAccessor:true}};
 static styles=[foundation,css`
  :host([data-sticky]){position:sticky;bottom:env(safe-area-inset-bottom,0px);z-index:2;}
  .actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:var(--ha-space-2,8px);padding:var(--ha-space-4,16px);border-top:1px solid var(--vyp-ha-border,var(--divider-color,#d5d5d5));background:var(--vyp-ha-surface,var(--card-background-color,#fff));}
 `];
 #state:PageActionsState|undefined;
 get state():PageActionsState|undefined{return this.#state;}
 set state(raw:PageActionsState){const next=pageActionsState(raw),previous=this.#state;this.#state=next;this.toggleAttribute('data-sticky',next.sticky);this.requestUpdate('state',previous);}
 protected render(){const state=this.state;if(!state)return nothing;return html`<div class="actions" part="actions" role="group" aria-label=${state.label}><slot></slot></div>`;}
}
markComponent(HaPageActions,'vyp-ha-page-actions');

export function registerSettingsSection(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaSettingsSection{return registerComponent(registry,'vyp-ha-settings-section',HaSettingsSection,'Settings registration requires a browser CustomElementRegistry');}
export function registerFormRow(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaFormRow{return registerComponent(registry,'vyp-ha-form-row',HaFormRow,'Settings registration requires a browser CustomElementRegistry');}
export function registerPageActions(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaPageActions{return registerComponent(registry,'vyp-ha-page-actions',HaPageActions,'Settings registration requires a browser CustomElementRegistry');}
declare global{interface HTMLElementTagNameMap{'vyp-ha-settings-section':HaSettingsSection;'vyp-ha-form-row':HaFormRow;'vyp-ha-page-actions':HaPageActions;}}
