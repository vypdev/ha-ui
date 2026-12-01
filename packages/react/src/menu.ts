'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import {menuRequestDetail,menuSelectDetail,type MenuState,type MenuRequestDetail,type MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import type {HaMenu,MenuRequestEvent,MenuSelectEvent} from '@vypdev/ha-ui/menu';
export interface MenuProps extends Pick<HTMLAttributes<HaMenu>,'id'|'className'|'style'|'dir'|'lang'> {state:MenuState;onOpenRequest?:(event:MenuRequestEvent)=>void;onOpenChange?:(detail:MenuRequestDetail)=>void;onSelectRequest?:(event:MenuSelectEvent)=>void;onSelect?:(detail:MenuSelectDetail)=>void;}
export function Menu({state,onOpenRequest,onOpenChange,onSelectRequest,onSelect,id,className,style,dir,lang}:MenuProps){
 const element=useRef<HaMenu|null>(null);useLayoutEffect(()=>{element.current!.state=state;},[state]);
 useLayoutEffect(()=>{const host=element.current!,open=(event:MenuRequestEvent)=>{if(event.composedPath()[0]!==host)return;const detail=menuRequestDetail(event.detail);onOpenRequest?.(event);if(!event.defaultPrevented)onOpenChange?.(detail);},select=(event:MenuSelectEvent)=>{if(event.composedPath()[0]!==host)return;const detail=menuSelectDetail(event.detail);onSelectRequest?.(event);if(!event.defaultPrevented)onSelect?.(detail);};host.addEventListener('ha-menu-request',open);host.addEventListener('ha-menu-select',select);return()=>{host.removeEventListener('ha-menu-request',open);host.removeEventListener('ha-menu-select',select);};},[onOpenRequest,onOpenChange,onSelectRequest,onSelect]);
 return createElement('vyp-ha-menu',{ref:element,id,className,style,dir,lang});
}
