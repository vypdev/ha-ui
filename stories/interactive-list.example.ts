import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {interactiveRowState,listState,rowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
import type {RowPressEvent} from '@vypdev/ha-ui/interactive-row';
export interface Args {list:boolean;links:boolean;mixed:boolean;toggle:boolean;pressed:boolean;current:string|null;disabled:boolean;disableMiddle:boolean;secondary:boolean;icons:boolean;metadata:boolean;compact:boolean;longLabel:boolean;cancel:boolean;rtl:boolean;empty:boolean;reverse:boolean;last:string|null;}
const copy={
 en:{heading:'Application settings',list:'Configuration',general:'General',areas:'Areas',devices:'Devices',description:'Manage the application preferences.',long:'Manage the preferences, shared areas and devices for everyone using this application',metaDescription:'Manage three application preferences.',more:'More options for',ready:'Ready.',selected:'Selected:',action:'Action requested:',canceled:'The change was canceled.',empty:'No configuration sections available.'},
 es:{heading:'Ajustes de la aplicación',list:'Configuración',general:'General',areas:'Áreas',devices:'Dispositivos',description:'Gestiona las preferencias de la aplicación.',long:'Gestiona las preferencias, las áreas compartidas y los dispositivos de todas las personas que usan esta aplicación',metaDescription:'Gestiona tres preferencias de la aplicación.',more:'Más opciones para',ready:'Preparado.',selected:'Selección:',action:'Acción solicitada:',canceled:'Se ha cancelado el cambio.',empty:'No hay secciones de configuración disponibles.'},
};
const iconPath='M3 3H21V7H3ZM3 10H21V14H3ZM3 17H21V21H3Z';
export const initialArgs:Args={list:false,links:false,mixed:false,toggle:false,pressed:false,current:null,disabled:false,disableMiddle:false,secondary:false,icons:false,metadata:false,compact:false,longLabel:false,cancel:false,rtl:false,empty:false,reverse:false,last:null};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const definitions=[{id:'general',label:args.longLabel?text.long:text.general},{id:'areas',label:text.areas},{id:'devices',label:text.devices}],names=new Map(definitions.map(item=>[item.id,item.label]));
  const items=definitions.map((item,index)=>{const link=args.links||args.mixed&&index!==0;return interactiveRowState({id:item.id,label:item.label,description:args.compact?'':args.metadata?text.metaDescription:text.description,href:link?'#'+item.id:null,current:link&&args.current===item.id,pressed:!link&&args.toggle&&index===0?args.pressed:null,disabled:args.disabled||args.disableMiddle&&index===1,iconPath:args.icons?iconPath:null});});
  const request=(event:RowPressEvent)=>{
   event.preventDefault();const detail=rowPressDetail(event.detail),label=names.get(detail.id);if(label===undefined)return;if(args.cancel){setArgs({...args,last:text.canceled});return;}
   setArgs({...args,current:detail.kind==='navigation'?detail.id:args.current,pressed:detail.kind==='action'&&args.toggle?!args.pressed:args.pressed,last:(detail.kind==='navigation'?text.selected:text.action)+' '+label});
  };
  const secondary=(id:string)=>html`<vyp-ha-icon-button slot=${args.list?'secondary-'+id:'secondary'} .state=${iconButtonState({label:text.more+' '+names.get(id)})} @ha-press-request=${(event:Event)=>{event.stopPropagation();setArgs({...args,last:text.more+' '+names.get(id)});}}><svg slot="leading" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></vyp-ha-icon-button>`;
  const rows=args.empty?[]:args.reverse?[...items].reverse():items,style=args.compact?'--ha-row-item-min-height:40px;--ha-row-item-padding-block:0;--ha-row-item-padding-inline:12px':'';
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2>
   ${args.list?html`<vyp-ha-list .state=${listState({label:text.list,kind:args.links?'navigation':'list',items:rows})} style=${style} @ha-list-request=${request}>${rows.map(item=>html`${args.metadata?html`<span slot=${'trailing-'+item.id}>3</span>`:nothing}${args.secondary?secondary(item.id):nothing}`)}</vyp-ha-list>`:html`<vyp-ha-interactive-row .state=${items[0]} style=${style} @ha-row-request=${request}>${args.metadata?html`<span slot="trailing">3</span>`:nothing}${args.secondary?secondary('general'):nothing}</vyp-ha-interactive-row>`}
   ${args.list&&args.empty?html`<vyp-ha-feedback .state=${feedbackState({kind:'empty',title:text.empty})}></vyp-ha-feedback>`:nothing}
   <div role="status" aria-live="polite">${args.last??text.ready}</div>
  </section>`;
 });
};
