'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import {radioValueDetail,type RadioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import type {HaRadioGroup,RadioValueEvent} from '@vypdev/ha-ui/radio-group';
export interface RadioGroupProps extends Pick<HTMLAttributes<HaRadioGroup>,'id'|'className'|'style'|'dir'|'lang'> {state:RadioGroupState;value:RadioSelection;name?:string;defaultValue?:RadioSelection;disabled?:boolean;form?:string;onValueRequest?:(event:RadioValueEvent)=>void;onValueChange?:(value:RadioSelection)=>void;}
/** React owns typed selection; the shared native renderer owns forms and keyboard semantics. */
export function RadioGroup({state,value,name='',defaultValue=null,disabled=false,form,onValueRequest,onValueChange,id,className,style,dir,lang}:RadioGroupProps){
 const element=useRef<HaRadioGroup|null>(null);
 useLayoutEffect(()=>{const host=element.current!;host.state=state;host.name=name;host.defaultValue=defaultValue;host.disabled=disabled;if(form===undefined)host.removeAttribute('form');else host.setAttribute('form',form);host.value=value;},[state,value,name,defaultValue,disabled,form]);
 useLayoutEffect(()=>{
  const host=element.current!;
  const handle=(event:RadioValueEvent)=>{
    if(event.composedPath()[0]!==host)return;
    const detail=radioValueDetail(event.detail);
    onValueRequest?.(event);
    if(!event.defaultPrevented)onValueChange?.(detail.value);
  };
  host.addEventListener('ha-radio-group-request',handle);
  return ()=>host.removeEventListener('ha-radio-group-request',handle);
 },[onValueRequest,onValueChange]);
 return createElement('vyp-ha-radio-group',{ref:element,id,className,style,dir,lang});
}
