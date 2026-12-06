import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {menuState,menuRequestDetail,menuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import type {MenuRequestEvent,MenuSelectEvent} from '@vypdev/ha-ui/menu';
export interface Args {open:boolean;disabled:boolean;cancel:boolean;rtl:boolean;longLabel:boolean;trigger:'icon'|'button';selected:string|null;last:string|null;}
export const initialArgs:Args={open:false,disabled:false,cancel:false,rtl:false,longLabel:false,trigger:'icon',selected:null,last:null};
const copy={
 en:{heading:'Application preferences',intro:'Choose an action for this application.',label:'Application actions',edit:'Edit',long:'Edit the preferences and appearance of this application',details:'Details',unavailable:'Unavailable action',remove:'Remove',ready:'Ready.',canceled:'The action request was canceled.',edited:'Edit requested.',viewed:'Details requested.',removed:'Removal requested.'},
 es:{heading:'Preferencias de la aplicación',intro:'Elige una acción para esta aplicación.',label:'Acciones de la aplicación',edit:'Editar',long:'Editar las preferencias y la apariencia de esta aplicación',details:'Detalles',unavailable:'Acción no disponible',remove:'Eliminar',ready:'Preparado.',canceled:'Se ha cancelado la solicitud de acción.',edited:'Edición solicitada.',viewed:'Detalles solicitados.',removed:'Eliminación solicitada.'},
};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const request=(event:MenuRequestEvent)=>{event.preventDefault();const detail=menuRequestDetail(event.detail);setArgs({...args,open:args.cancel?args.open:detail.open,last:args.cancel?text.canceled:args.last});};
  const select=(event:MenuSelectEvent)=>{event.preventDefault();const detail=menuSelectDetail(event.detail);setArgs({...args,...(args.cancel?{}:{open:false,selected:detail.id}),last:args.cancel?text.canceled:detail.id==='edit'?text.edited:detail.id==='details'?text.viewed:text.removed});};
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2><p>${text.intro}</p>
   <vyp-ha-menu .state=${menuState({label:text.label,open:args.open,disabled:args.disabled,trigger:args.trigger,items:[{id:'edit',label:args.longLabel?text.long:text.edit},{id:'unavailable',label:text.unavailable,disabled:true},{id:'details',label:text.details,href:'#app-details',current:args.selected==='details'},{id:'remove',label:text.remove,danger:true}]})} @ha-menu-request=${request} @ha-menu-select=${select}></vyp-ha-menu>
   <p role="status">${args.last??text.ready}</p>
  </section>`;
 });
};
