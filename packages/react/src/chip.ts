'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import {chipIntent,type ChipState,type ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {HaChip,ChipRequestEvent} from '@vypdev/ha-ui/chip';
export interface ChipProps extends Pick<HTMLAttributes<HaChip>,'id'|'className'|'style'|'dir'|'lang'> {state:ChipState;onRequest?:(event:ChipRequestEvent)=>void;onIntent?:(detail:ChipIntent)=>void;}
export function Chip({state,onRequest,onIntent,id,className,style,dir,lang}:ChipProps){
 const element=useRef<HaChip|null>(null);useLayoutEffect(()=>{element.current!.state=state;},[state]);
 useLayoutEffect(()=>{const host=element.current!,handle=(event:ChipRequestEvent)=>{if(event.composedPath()[0]!==host)return;const detail=chipIntent(event.detail);onRequest?.(event);if(!event.defaultPrevented)onIntent?.(detail);};host.addEventListener('ha-chip-request',handle);return()=>host.removeEventListener('ha-chip-request',handle);},[onRequest,onIntent]);
 return createElement('vyp-ha-chip',{ref:element,id,className,style,dir,lang});
}
