import {html} from 'lit';
import '@vypdev/ha-ui/theme.css';
import type {Meta} from '@storybook/web-components-vite';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {switchState,switchChangeDetail} from '@vypdev/ha-ui/switch-contracts';
import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
export interface Args {checked:boolean;defaultChecked:boolean;labelHidden:boolean;required:boolean;disabled:boolean;error:boolean;cancel:boolean;longLabel:boolean;value:string;submitted:string|null;}
const localized={en:{label:'Notify household',long:'Notify everyone in the household about this task and its materials before the next scheduled occurrence.',description:'Share this task update.',error:'Review this option.',required:'Turn on this switch.',save:'Save notification',reset:'Reset notification',draft:'Draft',saved:'Saved'},es:{label:'Avisar al hogar',long:'Avisar a todas las personas del hogar sobre esta tarea y sus materiales antes de la siguiente fecha prevista.',description:'Comparte la actualización de esta tarea.',error:'Revisa esta opción.',required:'Selecciona esta opción.',save:'Guardar aviso',reset:'Restablecer aviso',draft:'Borrador',saved:'Guardado'}};
export const renderExample:NonNullable<Meta<Args>['render']>=(controls,context)=>{
 const settings=catalogSettings(context.globals),copy=localized[settings.locale];
 return catalogExample(controls,(args,setArgs)=>html`<form @submit=${(event:SubmitEvent)=>{event.preventDefault();setArgs({...args,submitted:JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])});}}>
   <vyp-ha-switch data-vyp-ha-context="standalone" data-vyp-ha-profile="accessible" data-vyp-ha-theme=${settings.theme} data-vyp-ha-motion=${settings.motion} .state=${switchState({label:args.longLabel?copy.long:copy.label,description:copy.description,required:args.required,labelHidden:args.labelHidden,error:args.error?copy.error:'',requiredMessage:copy.required})} .checked=${args.checked} .defaultChecked=${args.defaultChecked} .name=${'notify'} .value=${args.value} .disabled=${args.disabled} @ha-switch-request=${(event:SwitchChangeEvent)=>{const detail=switchChangeDetail(event.detail);if(args.cancel)event.preventDefault();else setArgs({...args,checked:detail.checked,error:false,submitted:null});}}></vyp-ha-switch>
   <div class="example-actions"><vyp-ha-button .type=${'submit'} .disabled=${args.disabled} .state=${buttonState({label:copy.save,variant:'primary'})}></vyp-ha-button><vyp-ha-button .type=${'reset'} .state=${buttonState({label:copy.reset})}></vyp-ha-button></div>
   <div role="status" aria-live="polite">${args.submitted===null?copy.draft+': '+String(args.checked):copy.saved+': '+args.submitted}</div>
  </form>`);
};
