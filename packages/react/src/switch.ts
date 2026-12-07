'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import {switchChangeDetail,type SwitchState} from '@vypdev/ha-ui/switch-contracts';
import type {HaSwitch,SwitchChangeEvent} from '@vypdev/ha-ui/switch';
export interface SwitchProps extends Pick<HTMLAttributes<HaSwitch>,'id'|'className'|'style'|'dir'|'lang'> {state:SwitchState;checked:boolean;defaultChecked?:boolean;value?:string;name?:string;disabled?:boolean;form?:string;onCheckedRequest?:(event:SwitchChangeEvent)=>void;onCheckedChange?:(checked:boolean)=>void;}
/** React owns checked configuration; the core owns the only native switch. */
export function Switch({state,checked,defaultChecked=false,value='on',name='',disabled=false,form,onCheckedRequest,onCheckedChange,id,className,style,dir,lang}:SwitchProps){
 const element=useRef<HaSwitch|null>(null);
 useLayoutEffect(()=>{const host=element.current!;host.state=state;host.name=name;host.value=value;host.defaultChecked=defaultChecked;host.disabled=disabled;if(form===undefined)host.removeAttribute('form');else host.setAttribute('form',form);host.checked=checked;},[state,checked,defaultChecked,value,name,disabled,form]);
 useLayoutEffect(()=>{
  const host=element.current!;
  const handle=(event:SwitchChangeEvent)=>{
    if(event.composedPath()[0]!==host)return;
    const detail=switchChangeDetail(event.detail);
    onCheckedRequest?.(event);
    if(!event.defaultPrevented)onCheckedChange?.(detail.checked);
  };
  host.addEventListener('ha-switch-request',handle);
  return ()=>host.removeEventListener('ha-switch-request',handle);
 },[onCheckedRequest,onCheckedChange]);
 return createElement('vyp-ha-switch',{ref:element,id,className,style,dir,lang});
}
