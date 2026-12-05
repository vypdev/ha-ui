import {html,nothing} from 'lit';
import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
export interface SettingsArgs{narrow:boolean;rtl:boolean;long:boolean;invalid:boolean;pending:boolean;slim:boolean;sticky:boolean;prefix:boolean;value:string;enabled:boolean;saved:boolean;}
export const initialArgs:SettingsArgs={narrow:false,rtl:false,long:false,invalid:false,pending:false,slim:false,sticky:false,prefix:false,value:'Kitchen',enabled:true,saved:false};
const copy={
 en:{heading:'Application settings',description:'Preferences for this integration.',name:'Display name',long:'Display name for this application and all of its integration settings',help:'Shown inside this application.',error:'Review the name before saving.',field:'Application name',required:'Enter an application name.',enabled:'Enable notifications',enabledHelp:'Notifications belong to this application.',actions:'Settings actions',save:'Save',pending:'Saving…',reset:'Reset',ready:'Ready.',saved:'Preferences saved in this example.'},
 es:{heading:'Ajustes de la aplicación',description:'Preferencias de esta integración.',name:'Nombre para mostrar',long:'Nombre para mostrar en esta aplicación y en todos los ajustes de su integración',help:'Visible dentro de esta aplicación.',error:'Revisa el nombre antes de guardar.',field:'Nombre de la aplicación',required:'Introduce un nombre para la aplicación.',enabled:'Activar notificaciones',enabledHelp:'Las notificaciones pertenecen a esta aplicación.',actions:'Acciones de ajustes',save:'Guardar',pending:'Guardando…',reset:'Restablecer',ready:'Preparado.',saved:'Preferencias guardadas en este ejemplo.'},
};
export const renderExample=(controls:SettingsArgs,context:{globals:Record<string,unknown>}):HTMLElement=>catalogExample(controls,(args,setArgs)=>{
 const locale=catalogSettings(context.globals).locale,text=copy[locale];
 return html`<form lang=${locale} dir=${args.rtl?'rtl':'ltr'} style=${'max-width:'+(args.narrow?'320px':'800px')} @submit=${(event:SubmitEvent)=>{event.preventDefault();setArgs({...args,saved:true});}}>
  <vyp-ha-settings-section .state=${settingsSectionState({heading:text.heading,description:text.description})}>
   <vyp-ha-form-row .state=${formRowState({heading:args.long?text.long:text.name,description:text.help,error:args.invalid?text.error:'',slim:args.slim})}>
    ${args.prefix?html`<span slot="prefix" aria-hidden="true">Aa</span>`:nothing}
    <vyp-ha-field .state=${textFieldState({label:text.field,required:true,requiredMessage:text.required,error:args.invalid?text.error:''})} .value=${args.value} .defaultValue=${'Kitchen'} name="application-name" .disabled=${args.pending} @ha-value-request=${(event:FieldValueEvent)=>setArgs({...args,value:event.detail.value,saved:false})}></vyp-ha-field>
   </vyp-ha-form-row>
   <vyp-ha-form-row .state=${formRowState({heading:text.enabled,description:text.enabledHelp,slim:args.slim})}>
    <vyp-ha-switch .state=${switchState({label:text.enabled})} .checked=${args.enabled} .disabled=${args.pending} name="notifications" @ha-switch-request=${(event:SwitchChangeEvent)=>setArgs({...args,enabled:event.detail.checked,saved:false})}></vyp-ha-switch>
   </vyp-ha-form-row>
   <vyp-ha-page-actions .state=${pageActionsState({label:text.actions,sticky:args.sticky})}>
    <vyp-ha-button .state=${buttonState({label:text.reset,variant:'plain'})} type="reset" .disabled=${args.pending}></vyp-ha-button>
    <vyp-ha-button .state=${buttonState({label:args.pending?text.pending:text.save,variant:'filled',loading:args.pending})} type="submit"></vyp-ha-button>
   </vyp-ha-page-actions>
  </vyp-ha-settings-section><div role="status">${args.saved?text.saved:text.ready}</div>
 </form>`;
});
