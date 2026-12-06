import {css} from 'lit';
import {HaButton} from './button.js';
import {markComponent,registerComponent} from './registration.js';
import {iconButtonState,type IconButtonState} from '../icon-button-contracts.js';
export type {ButtonPressEvent,ButtonPressDetail} from './button.js';
/** One inherited native command renderer; HA toolbar paint and decorative projection. */
export class HaIconButton extends HaButton {
 static styles=css`${HaButton.styles}
  :host{position:relative;isolation:isolate;vertical-align:middle;line-height:0;color:inherit;--vyp-ha-button-height:var(--ha-icon-button-size,48px);}
  :host::after{content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:var(--ha-icon-button-size,48px);height:var(--ha-icon-button-size,48px);z-index:-1;border-radius:50%;background-color:currentColor;opacity:0;pointer-events:none;}
  :host([data-selected])::after{opacity:.1;}
  :host([data-native-disabled]){opacity:.5;}
  @media(hover:hover){:host(:hover:not([data-unavailable]))::after{opacity:.1;}}
  button{position:relative;width:max(44px,var(--ha-icon-button-size,48px));height:max(44px,var(--ha-icon-button-size,48px));min-height:44px;color:inherit;border-radius:var(--ha-border-radius-pill,9999px);}
  button[data-size=large]{font-size:var(--ha-font-size-m,14px);}
  button[data-icon-only] .surface{width:var(--ha-icon-button-size,48px);height:var(--ha-icon-button-size,48px);min-height:var(--ha-icon-button-size,48px);padding:0;border-color:transparent;background:transparent;box-shadow:none;outline-offset:-4px;}
  button:not(:disabled):not([aria-busy=true]):active .surface{background:var(--ha-color-fill-neutral-normal-active,#e6e6e6);}
  button:focus-visible .surface{outline-offset:-4px;}
  button:disabled{color:var(--ha-color-on-disabled-quiet,var(--disabled-text-color,#ccc));}
  button:disabled .surface{opacity:1;}
  .icon{width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);}
  ::slotted(*){max-width:var(--mdc-icon-size,24px);max-height:var(--mdc-icon-size,24px);}
  ::slotted(svg:not([width]):not([height])){width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);}
  ::slotted([data-vyp-ha-icon-projection]){
    display:grid;grid-template:minmax(0,1fr) / minmax(0,1fr);place-items:center;
    width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);
  }
  .trailing{display:none!important;}
 `;
 constructor(){super();super.state=iconButtonState({label:'Action'});}
 get state():IconButtonState{return super.state as IconButtonState;}
 set state(raw:IconButtonState){const next=iconButtonState(raw);super.state=next;this.toggleAttribute('data-selected',next.pressed===true);}
 protected updated():void{super.updated();const button=this.shadowRoot!.querySelector('button')!;button.title=this.state.label;this.toggleAttribute('data-unavailable',button.disabled||this.state.loading);this.toggleAttribute('data-native-disabled',button.disabled);}
}
markComponent(HaIconButton,'vyp-ha-icon-button');
export function registerIconButton(registry:CustomElementRegistry|undefined=globalThis.customElements):typeof HaIconButton{
 return registerComponent(registry,'vyp-ha-icon-button',HaIconButton,'registerIconButton requires a browser CustomElementRegistry');
}
declare global{interface HTMLElementTagNameMap{'vyp-ha-icon-button':HaIconButton;}}
