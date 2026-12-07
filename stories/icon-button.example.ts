import {html} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import '@vypdev/ha-ui/theme.css';
import type {Meta} from '@storybook/web-components-vite';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import type {ButtonPressEvent} from '@vypdev/ha-ui/icon-button';
export interface Args {pressed:boolean|null;expanded:boolean|null;loading:boolean;disabled:boolean;cancel:boolean;size:number;customColor:boolean;count:number;submitted:string|null;}
const localized={en:{label:'Add task',toggle:'Pin task',details:'Task details',loading:'Adding task…',panel:'Details remain application-owned.',count:'Accepted actions',saved:'Submitted'},es:{label:'Añadir tarea',toggle:'Fijar tarea',details:'Detalles de la tarea',loading:'Añadiendo tarea…',panel:'La aplicación controla estos detalles.',count:'Acciones aceptadas',saved:'Enviado'}};
export const renderExample:NonNullable<Meta<Args>['render']>=(controls,context)=>{
 const settings=catalogSettings(context.globals),copy=localized[settings.locale];
 return catalogExample(controls,(args,setArgs)=>html`<form data-vyp-ha-context="standalone" data-vyp-ha-profile="accessible" data-vyp-ha-theme=${settings.theme} data-vyp-ha-motion=${settings.motion} @submit=${(event:SubmitEvent)=>{event.preventDefault();setArgs({...args,submitted:JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement,event.submitter as HTMLButtonElement)])});}}>
  <vyp-ha-icon-button .state=${iconButtonState({label:args.expanded!==null?copy.details:args.pressed!==null?copy.toggle:copy.label,pressed:args.pressed,loading:args.loading,loadingLabel:copy.loading,expanded:args.expanded,controlsId:args.expanded===null?'':'icon-details'})} .type=${args.pressed===null&&args.expanded===null?'submit':'button'} .name=${'action'} .value=${'add'} .disabled=${args.disabled} style=${styleMap({'--ha-icon-button-size':args.size+'px',color:args.customColor?'#0075b5':undefined})} @ha-press-request=${(event:ButtonPressEvent)=>{if(args.cancel)event.preventDefault();else setArgs({...args,count:args.count+1,pressed:args.pressed===null?null:!args.pressed,expanded:args.expanded===null?null:!args.expanded});}}>
   <svg slot="leading" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" focusable="false" aria-hidden="true"><path d="M19 11H13V5H11V11H5V13H11V19H13V13H19Z" /></svg>
  </vyp-ha-icon-button>
  <section id="icon-details" ?hidden=${args.expanded!==true}>${copy.panel}</section>
  <div role="status" aria-live="polite">${args.submitted===null?copy.count+': '+args.count:copy.saved+': '+args.submitted}</div>
 </form>`);
};
