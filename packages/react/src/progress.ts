'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes} from 'react';
import type {ProgressState} from '@vypdev/ha-ui/progress-contracts';
import type {HaProgress} from '@vypdev/ha-ui/progress';
export interface ProgressProps extends Pick<HTMLAttributes<HaProgress>,'id'|'className'|'style'|'dir'|'lang'>{state:ProgressState;}
export function Progress({state,...attributes}:ProgressProps){const ref=useRef<HaProgress|null>(null);useLayoutEffect(()=>{ref.current!.state=state;},[state]);return createElement('vyp-ha-progress',{...attributes,ref});}
