import type {HaDateRangeField} from '../../packages/core/src/components/date-range-field.js';
import {dateRangeFieldState,dateRangeValue} from '../../packages/core/src/date-range-field-contracts.js';
import type {HaDateField} from '../../packages/core/src/components/date-field.js';
import type {HaTimeField} from '../../packages/core/src/components/time-field.js';
import {dateFieldState} from '../../packages/core/src/date-field-contracts.js';
import {timeFieldState} from '../../packages/core/src/time-field-contracts.js';
import {textFieldState} from '../../packages/core/src/field-contracts.js';
import type {HaTextField} from '../../packages/core/src/components/field.js';
import type {HaNumberField} from '../../packages/core/src/components/number-field.js';
import {numberFieldState} from '../../packages/core/src/number-field-contracts.js';
import type {HaSlider} from '../../packages/core/src/components/slider.js';
import {sliderState} from '../../packages/core/src/slider-contracts.js';
export const fieldModel=(patch:Record<string,unknown>={})=>textFieldState({label:'Task name',description:'A household task.',required:true,minLength:2,maxLength:20,...patch});
export const fieldHost=()=>document.querySelector('vyp-ha-field')!;
export const numberHost=()=>document.querySelector('vyp-ha-number-field')!;
export const numberModel=(patch={})=>numberFieldState({label:'Setpoint',min:-10,max:35,step:0.25,required:true,...patch});
export const sliderHost=()=>document.querySelector('vyp-ha-slider')!;
export const sliderModel=(patch={})=>sliderState({label:'Brightness',step:5,...patch});
export function proposeSlider(host:HaSlider,value:number,complete=false){
  const control=host.shadowRoot!.querySelector('input')!;
  control.valueAsNumber=value;
  control.dispatchEvent(new InputEvent('input',{bubbles:true,composed:true}));
  if(complete)control.dispatchEvent(new Event('change',{bubbles:true}));
}
export function nestedSliderEvents(host:HaSlider){
  const child=document.createElement('span');host.append(child);
  child.dispatchEvent(new CustomEvent('ha-slider-request',{detail:{value:25,reason:'input'},bubbles:true,composed:true,cancelable:true}));
  child.dispatchEvent(new CustomEvent('ha-slider-commit',{detail:{value:25,reason:'input'},bubbles:true,composed:true}));
}
export function proposeNumber(host:HaNumberField,value:string){
  const control=host.shadowRoot!.querySelector('input')!;
  control.value=value;
  control.dispatchEvent(new InputEvent('input',{bubbles:true,composed:true}));
}
export function nestedNumberRequest(host:HaNumberField){
  const child=document.createElement('span');host.append(child);
  child.dispatchEvent(new CustomEvent('ha-number-value-request',{detail:{value:12,reason:'input'},bubbles:true,composed:true,cancelable:true}));
}
export const fieldInput=(host:HaTextField)=>host.shadowRoot!.querySelector('input')!;
export function propose(host:HaTextField,value:string){fieldInput(host).value=value;fieldInput(host).dispatchEvent(new InputEvent('input',{bubbles:true,composed:true}));}
export const formEntries=()=>[...new FormData(document.querySelector('form')!).entries()];
export function malformedRequest(host:HaTextField){
  const errors:Error[]=[];const capture=(event:ErrorEvent)=>{event.preventDefault();errors.push(event.error as Error);};window.addEventListener('error',capture);
  try{host.dispatchEvent(new CustomEvent('ha-value-request',{detail:{value:42,reason:'input'},bubbles:true,composed:true,cancelable:true}));}
  finally{window.removeEventListener('error',capture);}return errors;
}
export function mutableRequest(host:HaTextField){host.dispatchEvent(new CustomEvent('ha-value-request',{detail:{value:'Snapshot',reason:'input'},bubbles:true,composed:true,cancelable:true}));}

export function nestedFieldRequest(host:HaTextField){
  const child=document.createElement('vyp-ha-field');
  host.append(child);
  const request=new CustomEvent('ha-value-request',{detail:{value:'Nested',reason:'input'},bubbles:true,composed:true,cancelable:true});
  child.dispatchEvent(request);
  return request;
}

export const dateHost=()=>document.querySelector('vyp-ha-date-field')!;
export const dateModel=(patch={})=>dateFieldState({label:'Start date',min:'2024-02-01',max:'2024-04-30',required:true,...patch});
export function proposeDate(host:HaDateField,value:string){
  host.dispatchEvent(new CustomEvent('ha-date-value-request',{detail:{value,reason:'select'},bubbles:true,composed:true,cancelable:true}));
}
export function nestedDateRequest(host:HaDateField){
  const child=document.createElement('span');host.append(child);
  child.dispatchEvent(new CustomEvent('ha-date-value-request',{detail:{value:'2024-03-01',reason:'select'},bubbles:true,composed:true,cancelable:true}));
}

export const timeHost=()=>document.querySelector('vyp-ha-time-field')!;
export const timeModel=(patch={})=>timeFieldState({label:'Start time',min:'08:00',max:'18:00',required:true,...patch});
export function proposeTime(host:HaTimeField,value:string){
  host.dispatchEvent(new CustomEvent('ha-time-value-request',{detail:{value,reason:'input'},bubbles:true,composed:true,cancelable:true}));
}
export function nestedTimeRequest(host:HaTimeField){
  const child=document.createElement('span');host.append(child);
  child.dispatchEvent(new CustomEvent('ha-time-value-request',{detail:{value:'09:01',reason:'input'},bubbles:true,composed:true,cancelable:true}));
}

export const dateRangeAt = (date: string) => dateRangeValue({start: {date}, end: {date}})!;
export const dateRangeHost = () => document.querySelector('vyp-ha-date-range-field')!;
export const dateRangeModel = (patch = {}) => dateRangeFieldState({label: 'Date range', min: '2024-02-20', max: '2024-03-20', required: true, ...patch});
export function proposeDateRange(host: HaDateRangeField, date: string) {
  host.dispatchEvent(new CustomEvent('ha-date-range-request', {detail: {value: dateRangeAt(date), reason: 'select'}, bubbles: true, composed: true, cancelable: true}));
}
export function nestedDateRangeRequest(host: HaDateRangeField) {
  const child = document.createElement('span');
  host.append(child);
  child.dispatchEvent(new CustomEvent('ha-date-range-request', {detail: {value: dateRangeAt('2024-02-25'), reason: 'select'}, bubbles: true, composed: true, cancelable: true}));
}
