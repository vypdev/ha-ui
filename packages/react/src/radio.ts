'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import {radioChangeDetail,type RadioState} from '@vypdev/ha-ui/radio-contracts';
import type {HaRadio,RadioChangeEvent} from '@vypdev/ha-ui/radio';
export interface RadioProps extends Pick<HTMLAttributes<HaRadio>,'id'|'className'|'style'|'dir'|'lang'> {state:RadioState;checked:boolean;defaultChecked?:boolean;value?:string;name?:string;disabled?:boolean;form?:string;onCheckedRequest?:(event:RadioChangeEvent)=>void;onCheckedChange?:(checked:boolean)=>void;}
/** React owns checked configuration; the core owns the only native radio. */
export function Radio({state,checked,defaultChecked=false,value='on',name='',disabled=false,form,onCheckedRequest,onCheckedChange,id,className,style,dir,lang}:RadioProps){
 const element=useRef<HaRadio|null>(null);
 useLayoutEffect(()=>{const host=element.current!;host.state=state;host.name=name;host.value=value;host.defaultChecked=defaultChecked;host.disabled=disabled;if(form===undefined)host.removeAttribute('form');else host.setAttribute('form',form);host.checked=checked;},[state,checked,defaultChecked,value,name,disabled,form]);
 useLayoutEffect(()=>{
  const host=element.current!;
  const handle=(event:RadioChangeEvent)=>{
    if(event.composedPath()[0]!==host)return;
    const detail=radioChangeDetail(event.detail);
    onCheckedRequest?.(event);
    if(!event.defaultPrevented)onCheckedChange?.(detail.checked);
  };
  host.addEventListener('ha-radio-request',handle);
  return ()=>host.removeEventListener('ha-radio-request',handle);
 },[onCheckedRequest,onCheckedChange]);
 return createElement('vyp-ha-radio',{ref:element,id,className,style,dir,lang});
}
