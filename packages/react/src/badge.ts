'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import {badgeIntent,type BadgeState,type BadgeIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {HaBadge,BadgeRequestEvent} from '@vypdev/ha-ui/badge';
export interface BadgeProps extends Pick<HTMLAttributes<HaBadge>,'id'|'className'|'style'|'dir'|'lang'> {state:BadgeState;onPressRequest?:(event:BadgeRequestEvent)=>void;onPress?:(detail:BadgeIntent)=>void;}
export function Badge({state,onPressRequest,onPress,id,className,style,dir,lang}:BadgeProps){
 const element=useRef<HaBadge|null>(null);useLayoutEffect(()=>{element.current!.state=state;},[state]);
 useLayoutEffect(()=>{const host=element.current!,handle=(event:BadgeRequestEvent)=>{if(event.composedPath()[0]!==host)return;const detail=badgeIntent(event.detail);onPressRequest?.(event);if(!event.defaultPrevented)onPress?.(detail);};host.addEventListener('ha-badge-request',handle);return()=>host.removeEventListener('ha-badge-request',handle);},[onPressRequest,onPress]);
 return createElement('vyp-ha-badge',{ref:element,id,className,style,dir,lang});
}
