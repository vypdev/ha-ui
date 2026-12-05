'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes,type ReactNode} from 'react';
import {buttonPressDetail,type ButtonType,type ButtonPressDetail} from '@vypdev/ha-ui/button-contracts';
import type {HaIconButton,ButtonPressEvent} from '@vypdev/ha-ui/icon-button';
import type {IconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
export interface IconButtonProps extends Pick<HTMLAttributes<HaIconButton>,'id'|'className'|'style'|'dir'|'lang'> {
  state:IconButtonState;type?:ButtonType;name?:string;value?:string;disabled?:boolean;formNoValidate?:boolean;form?:string;
  onPressRequest?:(event:ButtonPressEvent)=>void;onPress?:(detail:ButtonPressDetail)=>void;icon?:ReactNode;
}
/** Bind properties and synchronous intent; the registered core owns visuals and native forms. */
export function IconButton({state,type='button',name='',value='',disabled=false,formNoValidate=false,form,onPressRequest,onPress,icon,id,className,style,dir,lang}:IconButtonProps){
  const element=useRef<HaIconButton|null>(null);
  useLayoutEffect(()=>{
    const host=element.current!;host.state=state;host.type=type;host.name=name;host.value=value;host.disabled=disabled;host.formNoValidate=formNoValidate;
    if(form===undefined)host.removeAttribute('form');else host.setAttribute('form',form);
  },[state,type,name,value,disabled,formNoValidate,form]);
  useLayoutEffect(()=>{
    const host=element.current!;
    const handle=(event:ButtonPressEvent)=>{if(event.composedPath()[0]!==host)return;const detail=buttonPressDetail(event.detail);onPressRequest?.(event);if(!event.defaultPrevented)onPress?.(detail);};
    host.addEventListener('ha-press-request',handle);return ()=>host.removeEventListener('ha-press-request',handle);
  },[onPressRequest,onPress]);
  return createElement('vyp-ha-icon-button',{ref:element,id,className,style,dir,lang},icon===undefined?null:createElement('span',{slot:'leading','data-vyp-ha-icon-projection':''},icon));
}
