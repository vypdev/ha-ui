'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes,type ReactNode} from 'react';
import {rowPressDetail,type InteractiveRowState,type ListState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import type {HaInteractiveRow,RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import type {HaList} from '@vypdev/ha-ui/list';
type HostAttributes=Pick<HTMLAttributes<HTMLElement>,'id'|'className'|'style'|'dir'|'lang'>;
interface CommandProps<S> extends HostAttributes{state:S;onPressRequest?:(event:RowPressEvent)=>void;onPress?:(detail:RowPressDetail)=>void;}
export interface InteractiveRowProps extends CommandProps<InteractiveRowState>{leading?:ReactNode;trailing?:ReactNode;secondary?:ReactNode;}
export interface ListProps extends CommandProps<ListState>{leading?:Readonly<Record<string,ReactNode>>;trailing?:Readonly<Record<string,ReactNode>>;secondary?:Readonly<Record<string,ReactNode>>;}
function useCommand<T extends HTMLElement&{state:S|undefined},S>(state:S,eventName:'ha-row-request'|'ha-list-request',observe:CommandProps<S>['onPressRequest'],accept:CommandProps<S>['onPress']){
 const element=useRef<T|null>(null);useLayoutEffect(()=>{element.current!.state=state;},[state]);
 useLayoutEffect(()=>{const host=element.current!,handle=(event:RowPressEvent)=>{if(event.composedPath()[0]!==host)return;const detail=rowPressDetail(event.detail);observe?.(event);if(!event.defaultPrevented)accept?.(detail);};host.addEventListener(eventName,handle);return()=>host.removeEventListener(eventName,handle);},[eventName,observe,accept]);return element;
}
function project(slot:string,content:ReactNode){return content===undefined?null:createElement('span',{key:slot,slot,'data-vyp-ha-row-projection':''},content);}
/** Props, intent and projection only; core owns the native row and all paint. */
export function InteractiveRow({state,onPressRequest,onPress,leading,trailing,secondary,id,className,style,dir,lang}:InteractiveRowProps){
 const ref=useCommand<HaInteractiveRow,InteractiveRowState>(state,'ha-row-request',onPressRequest,onPress);return createElement('vyp-ha-interactive-row',{ref,id,className,style,dir,lang},project('leading',leading),project('trailing',trailing),project('secondary',secondary));
}
/** Projection maps can retain entries for filtered-out IDs; unassigned native slots stay hidden. */
export function List({state,onPressRequest,onPress,leading,trailing,secondary,id,className,style,dir,lang}:ListProps){
 const ref=useCommand<HaList,ListState>(state,'ha-list-request',onPressRequest,onPress),children=([['leading',leading],['trailing',trailing],['secondary',secondary]] as const).flatMap(([prefix,content])=>Object.entries(content??{}).map(([key,node])=>project(prefix+'-'+key,node)));return createElement('vyp-ha-list',{ref,id,className,style,dir,lang},children);
}
