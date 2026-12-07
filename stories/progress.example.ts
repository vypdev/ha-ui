import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {progressState} from '@vypdev/ha-ui/progress-contracts';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
export interface ProgressArgs{value:number;unknown:boolean;loading:boolean;rtl:boolean;custom:boolean;reduced:boolean;}
export const initialArgs:ProgressArgs={value:50,unknown:false,loading:false,rtl:false,custom:false,reduced:false};
const copy={en:{heading:'Import progress',unknown:'Preparing the import',value:'Completed',next:'Advance progress'},es:{heading:'Progreso de importación',unknown:'Preparando la importación',value:'Completado',next:'Avanzar progreso'}};
export const renderExample=(controls:ProgressArgs,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),text=copy[settings.locale],percent=new Intl.NumberFormat(settings.locale,{style:'percent',maximumFractionDigits:1});
 return catalogExample(controls,(args,setArgs)=>{
  const valueText=args.unknown?text.unknown:percent.format(args.value/100);
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-theme=${settings.theme} data-vyp-ha-profile="accessible" data-vyp-ha-motion=${args.reduced?'reduced':settings.motion} lang=${settings.locale} dir=${args.rtl?'rtl':nothing}>
   <h2>${text.heading}</h2><vyp-ha-progress .state=${progressState({label:text.heading,value:args.unknown?null:args.value,valueText,loading:args.loading})} style=${args.custom?'--ha-progress-bar-track-height:8px;--ha-progress-bar-border-radius:4px;--ha-progress-bar-indicator-color:#176b48;--ha-progress-bar-track-color:#d8e8df':nothing}></vyp-ha-progress>
   <p><output aria-label=${text.value}>${valueText}</output></p><vyp-ha-button .state=${buttonState({label:text.next,variant:'plain'})} .disabled=${args.unknown} @ha-press-request=${()=>setArgs({...args,value:args.value===100?0:Math.min(100,args.value+10)})}></vyp-ha-button>
  </section>`;
 });
};
