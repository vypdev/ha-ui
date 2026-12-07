'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes,type ReactNode} from 'react';
import {expansionRequestDetail,type ExpansionState,type ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
import type {HaExpansion,ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
export interface ExpansionProps extends Pick<HTMLAttributes<HaExpansion>,'id'|'className'|'style'|'dir'|'lang'> {state:ExpansionState;children?:ReactNode;leading?:ReactNode;actions?:ReactNode;onExpandedRequest?:(event:ExpansionRequestEvent)=>void;onExpandedChange?:(detail:ExpansionRequestDetail)=>void;}
export function Expansion({state,children,leading,actions,onExpandedRequest,onExpandedChange,id,className,style,dir,lang}:ExpansionProps){
 const element=useRef<HaExpansion|null>(null);useLayoutEffect(()=>{element.current!.state=state;},[state]);
 useLayoutEffect(()=>{const host=element.current!,handle=(event:ExpansionRequestEvent)=>{if(event.composedPath()[0]!==host)return;const detail=expansionRequestDetail(event.detail);onExpandedRequest?.(event);if(!event.defaultPrevented)onExpandedChange?.(detail);};host.addEventListener('ha-expansion-request',handle);return()=>host.removeEventListener('ha-expansion-request',handle);},[onExpandedRequest,onExpandedChange]);
 return createElement('vyp-ha-expansion',{ref:element,id,className,style,dir,lang},leading==null?null:createElement('span',{slot:'leading-icon','data-vyp-ha-projection':''},leading),children,actions==null?null:createElement('span',{slot:'actions','data-vyp-ha-projection':''},actions));
}
