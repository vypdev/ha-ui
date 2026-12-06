'use client';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes,type ReactNode} from 'react';
import type {SettingsSectionState,FormRowState,PageActionsState} from '@vypdev/ha-ui/settings-contracts';
import type {HaSettingsSection,HaFormRow,HaPageActions} from '@vypdev/ha-ui/settings';
type HostAttributes=Pick<HTMLAttributes<HTMLElement>,'id'|'className'|'style'|'dir'|'lang'>;
export interface SettingsSectionProps extends HostAttributes{state:SettingsSectionState;children?:ReactNode;}
export interface FormRowProps extends HostAttributes{state:FormRowState;children?:ReactNode;prefix?:ReactNode;}
export interface PageActionsProps extends HostAttributes{state:PageActionsState;children?:ReactNode;}
function useHost<T extends HTMLElement&{state:S|undefined},S>(state:S){const ref=useRef<T|null>(null);useLayoutEffect(()=>{ref.current!.state=state;},[state]);return ref;}
export function SettingsSection({state,children,...attributes}:SettingsSectionProps){const ref=useHost<HaSettingsSection,SettingsSectionState>(state);return createElement('vyp-ha-settings-section',{...attributes,ref},children);}
export function FormRow({state,children,prefix,...attributes}:FormRowProps){const ref=useHost<HaFormRow,FormRowState>(state);return createElement('vyp-ha-form-row',{...attributes,ref},prefix===undefined?null:createElement('div',{slot:'prefix','data-vyp-ha-settings-projection':''},prefix),children);}
export function PageActions({state,children,...attributes}:PageActionsProps){const ref=useHost<HaPageActions,PageActionsState>(state);return createElement('vyp-ha-page-actions',{...attributes,ref},children);}
