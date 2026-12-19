'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {favoriteColorIntent, type FavoriteColorIntent, type FavoriteColorsState} from '@vypdev/ha-ui/favorite-colors-contracts';
import type {FavoriteColorEvent, HaFavoriteColors} from '@vypdev/ha-ui/favorite-colors';

export interface FavoriteColorsProps extends Pick<HTMLAttributes<HaFavoriteColors>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: FavoriteColorsState;
  onRequest?: (event: FavoriteColorEvent) => void;
  onIntent?: (intent: FavoriteColorIntent) => void;
}

export function FavoriteColors({state, onRequest, onIntent, ...attributes}: FavoriteColorsProps) {
  const ref = useRef<HaFavoriteColors>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: FavoriteColorEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = favoriteColorIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-favorite-color-request', handle);
    return () => host.removeEventListener('ha-favorite-color-request', handle);
  }, [onRequest, onIntent]);
  return createElement('vyp-ha-favorite-colors', {...attributes, ref});
}
