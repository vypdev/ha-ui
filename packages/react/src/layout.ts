'use client';
import type {SectionsState, SectionsViewState, SectionSizePickerState, SectionCardEditorState} from '@vypdev/ha-ui/sections-contracts';
import type {HaSections, HaSectionsView, SectionCardsReorderEvent, SectionsReorderEvent, SectionCardTransferEvent, SectionCreateEvent, SectionsViewPanelChangeEvent, HaSectionSizePicker,
  SectionSizeEvent, HaSectionCardEditor, SectionCardEditorEvent} from '@vypdev/ha-ui/sections';
import {createElement,useLayoutEffect,useRef,type HTMLAttributes,type ReactNode,type RefObject} from 'react';
import type {GridState,RowState} from '@vypdev/ha-ui/layout-contracts';
import type {HaGrid,HaRow} from '@vypdev/ha-ui/layout';
import type {MasonryViewState} from '@vypdev/ha-ui/masonry-contracts';
import type {HaMasonryView} from '@vypdev/ha-ui/masonry-view';

type HostAttributes=Pick<HTMLAttributes<HTMLElement>,'id'|'className'|'style'|'dir'|'lang'>;
export interface RowProps extends HostAttributes {state:RowState;leading?:ReactNode;trailing?:ReactNode;}
export interface GridProps extends HostAttributes {state:GridState;children?:ReactNode;}
function useHost<T extends HTMLElement&{state:S|undefined},S>(state:S){
 const ref=useRef<T|null>(null);
 useLayoutEffect(()=>{ref.current!.state=state;},[state]);
 return ref;
}
function project(slot:'leading'|'trailing',content:ReactNode){
 return content===undefined?null:createElement('div',{slot,'data-vyp-ha-row-projection':''},content);
}
export function Row({state,leading,trailing,...attributes}:RowProps){
 const ref=useHost<HaRow,RowState>(state);
 return createElement('vyp-ha-row',{...attributes,ref},project('leading',leading),project('trailing',trailing));
}
export function Grid({state,children,...attributes}:GridProps){
 const ref=useHost<HaGrid,GridState>(state);
 return createElement('vyp-ha-grid',{...attributes,ref},children);
}

export interface MasonryViewProps extends HostAttributes {state: MasonryViewState; children?: ReactNode;}
export function MasonryView({state, children, ...attributes}: MasonryViewProps) {
  const ref = useHost<HaMasonryView, MasonryViewState>(state);
  return createElement('vyp-ha-masonry-view', {...attributes, ref}, children);
}

export interface SectionsProps extends HostAttributes {
  state: SectionsState;
  children?: ReactNode;
  onReorderRequest?: (event: SectionCardsReorderEvent) => void;
}

function useLayoutRequest<T extends HTMLElement, E extends keyof HTMLElementEventMap>(
  ref: RefObject<T | null>, name: E, request: ((event: HTMLElementEventMap[E]) => void) | undefined,
) {
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: HTMLElementEventMap[E]) => {
      if (event.composedPath()[0] === host) request?.(event);
    };
    host.addEventListener(name, handle);
    return () => host.removeEventListener(name, handle);
  }, [ref, name, request]);
}

export function Sections({state, children, onReorderRequest, ...attributes}: SectionsProps) {
  const ref = useHost<HaSections, SectionsState>(state);
  useLayoutRequest(ref, 'ha-section-cards-reorder-request', onReorderRequest);
  return createElement('vyp-ha-sections', {...attributes, ref}, children);
}

export interface SectionsViewProps extends HostAttributes {
  state: SectionsViewState;
  children?: ReactNode;
  onReorderRequest?: (event: SectionsReorderEvent) => void;
  onTransferRequest?: (event: SectionCardTransferEvent) => void;
  onCreateRequest?: (event: SectionCreateEvent) => void;
  onPanelChange?: (event: SectionsViewPanelChangeEvent) => void;
}

export function SectionsView({state, children, onReorderRequest, onTransferRequest, onCreateRequest, onPanelChange, ...attributes}: SectionsViewProps) {
  const ref = useHost<HaSectionsView, SectionsViewState>(state);
  useLayoutRequest(ref, 'ha-sections-reorder-request', onReorderRequest);
  useLayoutRequest(ref, 'ha-section-card-transfer-request', onTransferRequest);
  useLayoutRequest(ref, 'ha-section-create-request', onCreateRequest);
  useLayoutRequest(ref, 'ha-sections-view-panel-change', onPanelChange);
  return createElement('vyp-ha-sections-view', {...attributes, ref}, children);
}

export interface SectionSizePickerProps extends HostAttributes {
  state: SectionSizePickerState;
  onRequest?: (event: SectionSizeEvent) => void;
}

export function SectionSizePicker({state, onRequest, ...attributes}: SectionSizePickerProps) {
  const ref = useHost<HaSectionSizePicker, SectionSizePickerState>(state);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: SectionSizeEvent) => {
      if (event.composedPath()[0] === host) onRequest?.(event);
    };
    host.addEventListener('ha-section-size-request', handle);
    return () => host.removeEventListener('ha-section-size-request', handle);
  }, [ref, onRequest]);
  return createElement('vyp-ha-section-size-picker', {...attributes, ref});
}

export interface SectionCardEditorProps extends HostAttributes {
  state: SectionCardEditorState;
  open: boolean;
  configuration?: ReactNode;
  visibility?: ReactNode;
  preview?: ReactNode;
  code?: ReactNode;
  help?: ReactNode;
  onRequest?: (event: SectionCardEditorEvent) => void;
}

export function SectionCardEditor({state, open, configuration, visibility, preview, code, help, onRequest, ...attributes}: SectionCardEditorProps) {
  const ref = useHost<HaSectionCardEditor, SectionCardEditorState>(state);
  useLayoutEffect(() => {ref.current!.open = open;}, [ref, open]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: SectionCardEditorEvent) => {
      if (event.composedPath()[0] === host) onRequest?.(event);
    };
    host.addEventListener('ha-section-card-editor-request', handle);
    return () => host.removeEventListener('ha-section-card-editor-request', handle);
  }, [ref, onRequest]);
  const slots = Object.entries({configuration, visibility, preview, code, help})
    .filter(([, content]) => content !== undefined)
    .map(([slot, content]) => createElement('div', {key: slot, slot}, content));
  return createElement('vyp-ha-section-card-editor', {...attributes, ref}, slots);
}
