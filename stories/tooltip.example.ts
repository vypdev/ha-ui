import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {tooltipState,tooltipRequestDetail,type TooltipPlacement} from '@vypdev/ha-ui/tooltip-contracts';
import type {TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
export interface Args {open:boolean;disabled:boolean;longHelp:boolean;cancel:boolean;rtl:boolean;placement:TooltipPlacement;last:string|null;}
export const initialArgs:Args={open:false,disabled:false,longHelp:false,cancel:false,rtl:false,placement:'top',last:null};
const copy={
 en:{heading:'Application preferences',intro:'Save your changes when you are ready.',save:'Save changes',help:'Apply the preferences to this application.',long:'Apply the preferences to this application. Other applications keep their own settings. You can review these preferences again at any time.',ready:'Ready.',saved:'Changes saved.',canceled:'The help request was canceled.'},
 es:{heading:'Preferencias de la aplicación',intro:'Guarda los cambios cuando hayas terminado.',save:'Guardar cambios',help:'Aplica las preferencias a esta aplicación.',long:'Aplica las preferencias a esta aplicación. Las demás aplicaciones conservan sus propios ajustes. Puedes volver a consultar estas preferencias en cualquier momento.',ready:'Preparado.',saved:'Cambios guardados.',canceled:'Se ha cancelado la solicitud de ayuda.'},
};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const request=(event:TooltipRequestEvent)=>{event.preventDefault();const detail=tooltipRequestDetail(event.detail);setArgs({...args,open:args.cancel?args.open:detail.open,last:args.cancel?text.canceled:args.last});};
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2><p>${text.intro}</p>
   <vyp-ha-tooltip .state=${tooltipState({content:args.longHelp?text.long:text.help,open:args.open,placement:args.placement,disabled:args.disabled})} @ha-tooltip-request=${request}>
    <vyp-ha-button .state=${buttonState({label:text.save})} @ha-press-request=${()=>setArgs({...args,last:text.saved})}></vyp-ha-button>
   </vyp-ha-tooltip><p role="status">${args.last??text.ready}</p>
  </section>`;
 });
};
