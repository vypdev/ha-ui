'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes,type ReactNode} from 'react';
import {tooltipRequestDetail,type TooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import type {HaTooltip,TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
export interface TooltipProps extends Pick<HTMLAttributes<HaTooltip>,'id'|'className'|'style'|'dir'|'lang'> {
 state:TooltipState;anchor?:HTMLElement|null;children?:ReactNode;
 onOpenRequest?:(event:TooltipRequestEvent)=>void;onOpenChange?:(detail:TooltipRequestDetail)=>void;
}
/** A lifecycle/property bridge; core owns description, timing, position and rendering. */
export function Tooltip({state,anchor=null,children,onOpenRequest,onOpenChange,id,className,style,dir,lang}:TooltipProps){
 const element=useRef<HaTooltip|null>(null);
 useLayoutEffect(()=>{const host=element.current!;host.state=state;host.anchor=anchor;},[state,anchor]);
 useLayoutEffect(()=>{
  const host=element.current!,handle=(event:TooltipRequestEvent)=>{if(event.composedPath()[0]!==host)return;const detail=tooltipRequestDetail(event.detail);onOpenRequest?.(event);if(!event.defaultPrevented)onOpenChange?.(detail);};
  host.addEventListener('ha-tooltip-request',handle);return()=>host.removeEventListener('ha-tooltip-request',handle);
 },[onOpenRequest,onOpenChange]);
 return createElement('vyp-ha-tooltip',{ref:element,id,className,style,dir,lang},children);
}
