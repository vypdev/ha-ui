'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode} from 'react';
import {headingIntent, tileIntent, type HeadingIntent, type HeadingState, type StateDisplayState, type TileIntent, type TileState} from '@vypdev/ha-ui/dashboard-contracts';
import type {HaHeading, HaStateDisplay, HaTile, HaTileFeatures, HeadingEvent, TileEvent, TileFeaturePosition} from '@vypdev/ha-ui/dashboard';

export interface TileProps extends Pick<HTMLAttributes<HaTile>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: TileState;
  children?: ReactNode;
  inlineFeatures?: ReactNode;
  onRequest?: (event: TileEvent) => void;
  onIntent?: (intent: TileIntent) => void;
}

export function Tile({state, children, inlineFeatures, onRequest, onIntent, ...attributes}: TileProps) {
  const ref = useRef<HaTile>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: TileEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = tileIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-tile-request', handle);
    return () => host.removeEventListener('ha-tile-request', handle);
  }, [onRequest, onIntent]);
  return createElement('vyp-ha-tile', {...attributes, ref},
    inlineFeatures === undefined ? null : createElement('div', {slot: 'inline-features'}, inlineFeatures), children);
}

export interface TileFeaturesProps extends Pick<HTMLAttributes<HaTileFeatures>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  position?: TileFeaturePosition;
  children?: ReactNode;
}

export function TileFeatures({position = 'bottom', children, ...attributes}: TileFeaturesProps) {
  return createElement('vyp-ha-tile-features', {...attributes, position}, children);
}

export interface HeadingProps extends Pick<HTMLAttributes<HaHeading>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: HeadingState;
  children?: ReactNode;
  onRequest?: (event: HeadingEvent) => void;
  onIntent?: (intent: HeadingIntent) => void;
}

export function Heading({state, children, onRequest, onIntent, ...attributes}: HeadingProps) {
  const ref = useRef<HaHeading>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: HeadingEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = headingIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-heading-request', handle);
    return () => host.removeEventListener('ha-heading-request', handle);
  }, [onRequest, onIntent]);
  return createElement('vyp-ha-heading', {...attributes, ref}, children);
}

export interface StateDisplayProps extends Pick<HTMLAttributes<HaStateDisplay>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: StateDisplayState;
}

export function StateDisplay({state, ...attributes}: StateDisplayProps) {
  const ref = useRef<HaStateDisplay>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  return createElement('vyp-ha-state-display', {...attributes, ref});
}
