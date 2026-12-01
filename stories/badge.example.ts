import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {badgeState,badgeIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {BadgeRequestEvent} from '@vypdev/ha-ui/badge';
export interface Args {action:boolean;disabled:boolean;label:boolean;icon:boolean;iconOnly:boolean;cancel:boolean;rtl:boolean;last:string|null;}
export const initialArgs:Args={action:false,disabled:false,label:false,icon:false,iconOnly:false,cancel:false,rtl:false,last:null};
const copy={
 en:{heading:'Application status',value:'Ready',label:'Application',accessible:'Application details',ready:'Ready.',requested:'Details requested.',canceled:'The request was canceled.'},
 es:{heading:'Estado de la aplicación',value:'Preparado',label:'Aplicación',accessible:'Detalles de la aplicación',ready:'Preparado.',requested:'Detalles solicitados.',canceled:'Se ha cancelado la solicitud.'},
};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const request=(event:BadgeRequestEvent)=>{event.preventDefault();badgeIntent(event.detail);setArgs({...args,last:args.cancel?text.canceled:text.requested});};
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2><vyp-ha-badge .state=${badgeState({id:'application',value:text.value,label:args.label?text.label:'',kind:args.action?'action':'status',disabled:args.disabled,iconOnly:args.iconOnly,accessibleLabel:args.iconOnly?text.accessible:'',iconPath:args.icon||args.iconOnly?'M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z':null})} @ha-badge-request=${request}></vyp-ha-badge><p role="status">${args.last??text.ready}</p>
  </section>`;
 });
};
