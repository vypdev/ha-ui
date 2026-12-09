import {LitElement,css,html,nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {progressState,type ProgressState} from '../progress-contracts.js';
import {markComponent,registerComponent} from './registration.js';

/** Passive, controlled progress with the original HA track and static reduced-motion uncertainty. */
export class HaProgress extends LitElement{
 static properties={state:{attribute:false,noAccessor:true}};
 // HA frontend20261028.8 / Web Awesome3.14.0-ha.2; see NOTICE.
 static styles=css`
  :host{--indicator-color:var(--vyp-ha-progress-color,var(--ha-progress-bar-indicator-color,var(--ha-color-on-primary-normal,#006787)));--track-color:var(--vyp-ha-progress-track,var(--ha-progress-bar-track-color,var(--ha-color-fill-neutral-normal-hover,#d5d5d5)));--track-height:var(--ha-progress-bar-track-height,12px);--wa-transition-slow:var(--ha-animation-duration-slow,500ms);--_motion:clamp(0,sign(var(--vyp-ha-motion-duration,1ms)),1);display:flex;position:relative;min-width:0;}
  :host([hidden]){display:none;}
  .progress-bar{flex:1 1 auto;display:flex;position:relative;overflow:hidden;height:var(--track-height);border-radius:var(--ha-progress-bar-border-radius,var(--ha-border-radius-pill,9999px));background-color:var(--track-color);}
  .indicator{width:var(--percentage);display:flex;align-items:center;justify-content:center;background:var(--ha-progress-bar-indicator-background,var(--indicator-color));overflow:hidden;transition:all var(--vyp-ha-motion-duration,var(--wa-transition-slow,200ms)) var(--wa-transition-easing,ease);user-select:none;}
  .progress-bar[data-indeterminate] .indicator{position:absolute;inset-block:0;inline-size:calc(100% - var(--_motion) * 50%);animation:wa-progress-indeterminate var(--vyp-ha-motion-duration,var(--ha-progress-bar-animation-duration,2.5s)) infinite cubic-bezier(.37,0,.63,1);background-image:repeating-linear-gradient(-45deg,transparent 0 4px,color-mix(in srgb,var(--track-color) calc((1 - var(--_motion)) * 100%),transparent) 4px 8px);}
  .progress-bar[data-loading]:not([data-indeterminate])::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 0%,oklch(from var(--indicator-color) 85% c h) 50%,transparent 100%);opacity:calc(.5 * var(--_motion));animation:slide-highlight var(--vyp-ha-motion-duration,var(--ha-progress-bar-animation-duration,2.5s)) infinite cubic-bezier(.37,0,.63,1);width:50%;}
  .progress-tip-layer {
   position:absolute;
   inset:0;
   /* Paint beyond the track without extending an ancestor's scrollable area. */
   contain:layout;
   pointer-events:none;
  }
  .progress-tip {
   --_tip-width:var(--ha-progress-bar-indicator-highlight-width,calc(var(--track-height) * 2));
   position:absolute;
   width:var(--_tip-width);
   height:var(--ha-progress-bar-indicator-highlight-height,calc(var(--track-height) * 2));
   inset-inline-start:clamp(var(--_tip-width) / 2,var(--percentage),100% - var(--_tip-width) / 2);
   top:50%;
   transform:translate(-50%,-50%);
   background-image:var(--ha-progress-bar-indicator-highlight-image,none);
   background-size:contain;
   background-position:center;
   background-repeat:no-repeat;
   transition:inset-inline-start var(--vyp-ha-motion-duration,var(--wa-transition-slow,200ms)) var(--wa-transition-easing,ease);
  }
  @keyframes wa-progress-indeterminate{0%{inset-inline-start:-50%;}75%,100%{inset-inline-start:100%;}}
  @keyframes slide-highlight{0%{transform:translateX(-200%);}100%{transform:translateX(200%);}}
  @media(prefers-reduced-motion:reduce){
   :host{--_motion:0;}.indicator,.progress-tip{transition:none;}
   .progress-bar[data-indeterminate] .indicator{inset-inline-start:0;inline-size:100%;animation:none;}
   .progress-bar[data-loading]::after{animation:none;opacity:0;}
  }
  @media(forced-colors:active){.progress-bar{outline:solid 1px SelectedItem;background-color:Canvas;}.indicator{outline:solid 1px SelectedItem;background-color:SelectedItem;}}
 `;
 #state:ProgressState|undefined;
 get state():ProgressState|undefined{return this.#state;}
 set state(raw:ProgressState){const next=progressState(raw),previous=this.#state;this.#state=next;this.requestUpdate('state',previous);}
 protected render(){
  const state=this.state;if(!state)return nothing;
  const progressStyle={'--percentage':(state.value??0)/state.max*100+'%'};
  return html`
   <div class="progress-bar" part="progress-bar" role="progressbar" aria-label=${state.label}
    aria-valuemin="0" aria-valuemax=${state.max} aria-valuenow=${state.value??nothing}
    aria-valuetext=${state.valueText||nothing} ?data-indeterminate=${state.value===null}
    ?data-loading=${state.loading} style=${styleMap(progressStyle)}>
    <div class="indicator" part="indicator"></div>
   </div>
   ${state.value===null?nothing:html`
    <span class="progress-tip-layer" aria-hidden="true" style=${styleMap(progressStyle)}>
     <span class="progress-tip"></span>
    </span>
   `}
  `;
 }
}
markComponent(HaProgress,'vyp-ha-progress');
export function registerProgress(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaProgress{return registerComponent(registry,'vyp-ha-progress',HaProgress,'Progress registration requires a browser CustomElementRegistry');}
declare global{interface HTMLElementTagNameMap{'vyp-ha-progress':HaProgress;}}
