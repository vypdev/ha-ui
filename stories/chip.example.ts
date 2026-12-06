import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {chipState,chipIntent,type ChipKind} from '@vypdev/ha-ui/chip-badge-contracts';
import type {ChipRequestEvent} from '@vypdev/ha-ui/chip';
export interface Args {kind:ChipKind;selected:boolean;disabled:boolean;icon:boolean;removeOnly:boolean;cancel:boolean;longLabel:boolean;rtl:boolean;removed:boolean;last:string|null;}
export const initialArgs:Args={kind:'filter',selected:false,disabled:false,icon:false,removeOnly:false,cancel:false,longLabel:false,rtl:false,removed:false,last:null};
const copy={
 en:{heading:'Application preferences',label:'Living room',long:'Living room preferences for this application',remove:'Remove Living room',restore:'Restore chip',ready:'Ready.',selected:'Selection updated.',pressed:'Action requested.',removed:'Chip removed.',canceled:'The request was canceled.'},
 es:{heading:'Preferencias de la aplicación',label:'Salón',long:'Preferencias del salón para esta aplicación',remove:'Quitar Salón',restore:'Restaurar chip',ready:'Preparado.',selected:'Selección actualizada.',pressed:'Acción solicitada.',removed:'Chip eliminado.',canceled:'Se ha cancelado la solicitud.'},
};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const request=(event:ChipRequestEvent)=>{event.preventDefault();const detail=chipIntent(event.detail);if(args.cancel){setArgs({...args,last:text.canceled});return;}setArgs({...args,selected:detail.kind==='select'?detail.selected:args.selected,removed:detail.kind==='remove',last:detail.kind==='select'?text.selected:detail.kind==='remove'?text.removed:text.pressed});};
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2>
   ${args.removed?html`<button type="button" @click=${()=>setArgs({...args,removed:false,last:text.ready})}>${text.restore}</button>`:html`<vyp-ha-chip .state=${chipState({id:'room',label:args.longLabel?text.long:text.label,kind:args.kind,selected:args.kind==='filter'||args.kind==='input'?args.selected:false,disabled:args.disabled,removeOnly:args.kind==='input'&&args.removeOnly,removeLabel:args.kind==='input'?text.remove:'',iconPath:args.icon?'M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z':null})} @ha-chip-request=${request}></vyp-ha-chip>`}
   <p role="status">${args.last??text.ready}</p>
  </section>`;
 });
};

export const renderToolbar=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),spanish=settings.locale==='es';
 const label=spanish?'Filtros de zona':'Area filters';
 return catalogExample(controls,(args,setArgs)=>{
  const request=(event:ChipRequestEvent)=>{
   const intent=chipIntent(event.detail);
   if(intent.kind==='select')setArgs({...args,selected:intent.selected});
   else if(intent.kind==='remove')setArgs({...args,removed:true});
  };
  return html`
  <vyp-ha-chip-set aria-label=${label} dir=${args.rtl?'rtl':nothing}>
   <vyp-ha-chip .state=${chipState({id:'living',kind:'filter',label:copy[settings.locale].label,selected:args.selected})}
    @ha-chip-request=${request}></vyp-ha-chip>
   <vyp-ha-chip .state=${chipState({id:'garden',kind:'filter',label:spanish?'Jardín':'Garden',disabled:true})}></vyp-ha-chip>
   ${args.removed?nothing:html`<vyp-ha-chip .state=${chipState({id:'kitchen',kind:'input',label:spanish?'Cocina':'Kitchen',removeLabel:spanish?'Quitar cocina':'Remove kitchen'})}
    @ha-chip-request=${request}></vyp-ha-chip>`}
  </vyp-ha-chip-set>`;
 });
};
