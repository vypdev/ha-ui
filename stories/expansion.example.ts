import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {expansionState,expansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
import type {ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
export interface Args {expanded:boolean;disabled:boolean;outlined:boolean;leftChevron:boolean;rtl:boolean;longLabel:boolean;cancel:boolean;actions:boolean;leading:boolean;draft:string;last:string|null;}
export const initialArgs:Args={expanded:false,disabled:false,outlined:false,leftChevron:false,rtl:false,longLabel:false,cancel:false,actions:false,leading:false,draft:'Living room',last:null};
const copy={
 en:{heading:'Application preferences',label:'Advanced preferences',long:'Advanced preferences for the appearance and behavior of this application',help:'Choose how this application appears.',name:'Display name',reset:'Reset name',save:'Save changes',ready:'Ready.',saved:'Changes saved.',canceled:'The expansion request was canceled.',initial:'Living room'},
 es:{heading:'Preferencias de la aplicación',label:'Preferencias avanzadas',long:'Preferencias avanzadas de la apariencia y el comportamiento de esta aplicación',help:'Elige la apariencia de esta aplicación.',name:'Nombre visible',reset:'Restablecer nombre',save:'Guardar cambios',ready:'Preparado.',saved:'Cambios guardados.',canceled:'Se ha cancelado la solicitud de expansión.',initial:'Salón'},
};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const request=(event:ExpansionRequestEvent)=>{event.preventDefault();const detail=expansionRequestDetail(event.detail);setArgs({...args,expanded:args.cancel?args.expanded:detail.expanded,last:args.cancel?text.canceled:args.last});};
  const value=(event:FieldValueEvent)=>{event.preventDefault();setArgs({...args,draft:event.detail.value});};
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2>
   <vyp-ha-expansion .state=${expansionState({label:args.longLabel?text.long:text.label,description:text.help,expanded:args.expanded,disabled:args.disabled,outlined:args.outlined,leftChevron:args.leftChevron})} @ha-expansion-request=${request}>
    ${args.leading?html`<svg slot="leading-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z"></path></svg>`:nothing}
    ${args.actions?html`<vyp-ha-button slot="actions" .state=${buttonState({label:text.reset,variant:'plain'})} @ha-press-request=${()=>setArgs({...args,draft:text.initial})}></vyp-ha-button>`:nothing}
    <vyp-ha-field .state=${textFieldState({label:text.name})} .value=${args.draft} @ha-value-request=${value}></vyp-ha-field>
    <vyp-ha-button .state=${buttonState({label:text.save})} @ha-press-request=${()=>setArgs({...args,last:text.saved})}></vyp-ha-button>
   </vyp-ha-expansion><p role="status">${args.last??text.ready}</p>
  </section>`;
 });
};
