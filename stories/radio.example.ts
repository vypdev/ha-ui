import {html,nothing} from 'lit';
import '@vypdev/ha-ui/theme.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {radioState,radioGroupState,radioChangeDetail,radioValueDetail,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import type {RadioChangeEvent} from '@vypdev/ha-ui/radio';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
export interface Args {independent:boolean;illustrated:boolean;value:RadioSelection;defaultValue:RadioSelection;required:boolean;disabled:boolean;error:boolean;cancel:boolean;horizontal:boolean;longLabel:boolean;disableSelected:boolean;empty:boolean;rtl:boolean;submitted:string|null;}
const localized={en:{label:'Notification mode',long:'Choose how often everyone in the household receives updates about tasks and their materials.',description:'Choose how often to receive updates.',off:'Off',mentions:'Mentions only',all:'All updates',error:'Review the selected mode.',required:'Choose a notification mode.',unavailable:'Choose an available mode.',empty:'No notification modes available.',save:'Save mode',reset:'Reset mode',draft:'Draft',saved:'Saved'},es:{label:'Modo de avisos',long:'Elige con qué frecuencia todas las personas del hogar reciben novedades sobre las tareas y sus materiales.',description:'Elige con qué frecuencia recibir novedades.',off:'Desactivados',mentions:'Solo menciones',all:'Todas las novedades',error:'Revisa el modo seleccionado.',required:'Elige un modo de avisos.',unavailable:'Elige un modo disponible.',empty:'No hay modos de avisos disponibles.',save:'Guardar modo',reset:'Restablecer modo',draft:'Borrador',saved:'Guardado'}};
export const renderExample=(controls:Args,context:{globals:Record<string,unknown>}):HTMLElement=>{
 const settings=catalogSettings(context.globals),copy=localized[settings.locale];
 return catalogExample(controls,(args,setArgs)=>{
  const label=args.longLabel?copy.long:copy.label,options=args.empty?[]:[{label:copy.off,value:false,disabled:false},{label:copy.mentions,value:1,disabled:args.disableSelected},{label:copy.all,value:'all',disabled:false}];
  const illustratedOptions=[
   {value:'bottom',label:settings.locale==='es'?'Abajo':'Bottom',description:settings.locale==='es'?'Muestra todas las características apiladas':'Below the card',
    image:{src:new URL('./assets/tile_features_position_bottom.svg',import.meta.url).href,src_dark:new URL('./assets/tile_features_position_bottom_dark.svg',import.meta.url).href,flip_rtl:true}},
   {value:'inline',label:settings.locale==='es'?'En línea':'Inline',description:settings.locale==='es'?'Muestra las funciones en dos columnas, empezando junto al nombre':'Beside the content',
    image:{src:new URL('./assets/tile_features_position_inline.svg',import.meta.url).href,src_dark:new URL('./assets/tile_features_position_inline_dark.svg',import.meta.url).href,flip_rtl:true}},
  ];
  return html`<section data-vyp-ha-context="standalone" data-vyp-ha-profile="accessible" data-vyp-ha-theme=${settings.theme} data-vyp-ha-motion=${settings.motion} dir=${args.rtl?'rtl':nothing}><form @submit=${(event:SubmitEvent)=>{event.preventDefault();setArgs({...args,submitted:JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])});}}>
   ${args.independent?html`<fieldset style="border:0;margin:0;padding:0;display:grid;gap:10.5px"><legend>${label}</legend>${options.map(option=>html`<vyp-ha-radio .state=${radioState({label:option.label,required:args.required,description:copy.description,error:args.error?copy.error:'',requiredMessage:copy.required})} .checked=${args.value===option.value} .defaultChecked=${args.defaultValue===option.value} .name=${'notification'} .value=${String(option.value)} .disabled=${args.disabled||option.disabled} @ha-radio-request=${(event:RadioChangeEvent)=>{const detail=radioChangeDetail(event.detail);if(args.cancel)event.preventDefault();else setArgs({...args,value:detail.reason==='reset'?args.defaultValue:detail.checked?option.value:args.value===option.value?null:args.value,error:false,submitted:null});}}></vyp-ha-radio>`)}</fieldset>`:
   html`<vyp-ha-radio-group style=${args.illustrated?'--vyp-ha-primary:var(--ha-color-primary-40,#009ac7)':nothing}
    .state=${radioGroupState({label:args.illustrated?(settings.locale==='es'?'Posición de las características':'Feature position'):label,
    options:args.illustrated?illustratedOptions:options,description:args.illustrated?'':copy.description,error:args.error?copy.error:'',required:args.required,requiredMessage:copy.required,unavailableMessage:copy.unavailable,emptyMessage:copy.empty,
    orientation:args.horizontal?'horizontal':'vertical',...(args.illustrated?{appearance:'illustrated' as const,columns:2 as const,theme:settings.theme}:{})})} .value=${args.value} .defaultValue=${args.defaultValue} .name=${'notification'} .disabled=${args.disabled} @ha-radio-group-request=${(event:RadioValueEvent)=>{const detail=radioValueDetail(event.detail);if(args.cancel)event.preventDefault();else setArgs({...args,value:detail.value,error:false,submitted:null});}}></vyp-ha-radio-group>`}
   <div class="example-actions"><vyp-ha-button .type=${'submit'} .disabled=${args.disabled} .state=${buttonState({label:copy.save,variant:'primary'})}></vyp-ha-button><vyp-ha-button .type=${'reset'} .state=${buttonState({label:copy.reset})}></vyp-ha-button></div>
   <div role="status" aria-live="polite">${args.submitted===null?copy.draft+': '+JSON.stringify(args.value):copy.saved+': '+args.submitted}</div>
  </form></section>`;
 });
};
