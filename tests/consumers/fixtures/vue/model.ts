import {navigationState} from '@vypdev/ha-ui/contracts';
import type {NavigationState} from '@vypdev/ha-ui/contracts';
export function model(spanish=false,selected='overview',disabled=false):NavigationState {
  return navigationState({kind:'panels',scrollStartLabel:spanish?'Desplazar al inicio':'Scroll to start',scrollEndLabel:spanish?'Desplazar al final':'Scroll to end',label:spanish?'Secciones del hogar':'Household sections',selected,items:[{iconPath:'M3 11L12 3L21 11V21H15V14H9V21H3Z',showLabel:false,id:'overview',label:spanish?'Resumen':'Overview'},{iconPath:'M4 3H20V21H4ZM7 6V9H10V6ZM12 6V8H17V6ZM7 12V15H10V12ZM12 12V14H17V12Z',id:'tasks',label:spanish?'Tareas':'Tasks',disabled}]});
}

import {textFieldState} from '@vypdev/ha-ui/field-contracts';
export function fieldModel(spanish=false){return textFieldState({label:spanish?'Nombre de la tarea':'Task name',description:spanish?'Una tarea del hogar.':'A household task.',inputMode:'numeric',required:true,minLength:3,maxLength:24,requiredMessage:spanish?'Introduce un valor.':'Enter a value.'});}

import {buttonState} from '@vypdev/ha-ui/button-contracts';
export const actionModel=(spanish:boolean,loading=false)=>buttonState({label:spanish?'Guardar tarea':'Save task',loading,loadingLabel:spanish?'Guardando…':'Saving…'});
export const resetModel=()=>buttonState({label:'Reset task'});

import {selectState,type SelectMode} from '@vypdev/ha-ui/select-contracts';
export const categoryModel=(spanish:boolean,multiple=false,available=true,mode:SelectMode='auto')=>selectState({label:spanish?'Categoría':'Category',description:spanish?'Una categoría para esta tarea.':'A category for this task.',required:true,multiple,mode,searchLabel:spanish?'Buscar categorías':'Search options',searchPlaceholder:spanish?'Buscar':'Search',notFoundMessage:spanish?'Sin coincidencias.':'No matching options.',removeLabel:spanish?'Eliminar':'Remove',requiredMessage:spanish?'Elige una categoría.':'Choose a category.',unavailableMessage:spanish?'Elige una categoría disponible.':'Choose an available category.',options:[{value:1,label:spanish?'Mantenimiento':'Maintenance'},{value:'1',label:spanish?'Compra':'Shopping'},{value:false,label:spanish?'Otra':'Other'},{value:'',label:spanish?'Sin categoría':'No category'},{value:'archived',label:spanish?'Archivada':'Archived',disabled:true}].filter(option=>available||option.value!==false)});
export const categoryAction=(spanish:boolean,reset=false)=>buttonState({label:reset?(spanish?'Restablecer categoría':'Reset category'):(spanish?'Guardar categoría':'Save category')});

import {checkboxState} from '@vypdev/ha-ui/checkbox-contracts';
export const checkModel=(spanish:boolean,indeterminate:boolean)=>checkboxState({label:spanish?'Avisar al hogar':'Notify household',description:spanish?'Comparte la actualización de esta tarea.':'Share this task update.',required:true,indeterminate,requiredMessage:spanish?'Selecciona esta opción.':'Select this option.'});
export const checkAction=(spanish:boolean,reset=false)=>buttonState({label:reset?(spanish?'Restablecer aviso':'Reset notification'):(spanish?'Guardar aviso':'Save notification')});

import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
export const menuBindingModel=(spanish=false,open=false,disabled=false)=>menuState({label:spanish?'Acciones de la aplicación':'Application actions',open,disabled,items:[{id:'edit',label:spanish?'Editar':'Edit'},{id:'off',label:spanish?'No disponible':'Unavailable',disabled:true},{id:'details',label:spanish?'Detalles':'Details',href:'#menu-details'},{id:'remove',label:spanish?'Eliminar':'Remove',danger:true}]});
export const expansionBindingModel=(spanish=false,expanded=false,disabled=false)=>expansionState({label:spanish?'Preferencias avanzadas':'Advanced preferences',description:spanish?'Controles de la aplicación':'Application-owned controls',expanded,disabled,outlined:true});

import {chipState,badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
export const compactFilterModel=(spanish:boolean,selected:boolean,disabled:boolean)=>chipState({id:'filter',label:spanish?'Salón':'Living room',kind:'filter',selected,disabled});
export const compactInputModel=(spanish:boolean,disabled:boolean)=>chipState({id:'input',label:spanish?'Salón':'Living room',kind:'input',removeLabel:spanish?'Quitar Salón':'Remove Living room',disabled});
export const compactBadgeModel=(spanish:boolean,disabled:boolean)=>badgeState({id:'badge',value:'21 °C',label:spanish?'Clima':'Climate',kind:'action',disabled});
