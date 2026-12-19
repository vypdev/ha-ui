export interface FavoriteColorsState {
  readonly colors: readonly string[];
  readonly label: string;
  readonly actionLabel: string;
  readonly disabled: boolean;
}

export interface FavoriteColorIntent {
  readonly index: number;
  readonly color: string;
}

export class FavoriteColorsInputError extends Error {
  readonly code = 'invalid_favorite_colors';
  constructor() {
    super('invalid_favorite_colors');
    this.name = 'FavoriteColorsInputError';
  }
}

const hexColor = /^#[0-9a-f]{6}$/iu;

export function favoriteColorsState(raw: unknown): FavoriteColorsState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new FavoriteColorsInputError();
  const fields = raw as Record<string, unknown>;
  if (Reflect.ownKeys(raw).some(key => typeof key !== 'string'
    || !['colors', 'label', 'actionLabel', 'disabled'].includes(key))) throw new FavoriteColorsInputError();
  const {colors, label, actionLabel, disabled = false} = fields;
  if (!Array.isArray(colors) || colors.length > 128
    || !colors.every(color => typeof color === 'string' && hexColor.test(color))
    || typeof label !== 'string' || !label.trim() || label.length > 96
    || typeof actionLabel !== 'string' || !actionLabel.trim() || actionLabel.length > 96
    || typeof disabled !== 'boolean') throw new FavoriteColorsInputError();
  return Object.freeze({colors: Object.freeze([...colors]), label, actionLabel, disabled});
}

export function favoriteColorIntent(raw: unknown): FavoriteColorIntent {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new FavoriteColorsInputError();
  const fields = raw as Record<string, unknown>;
  if (Reflect.ownKeys(raw).some(key => typeof key !== 'string' || !['index', 'color'].includes(key))
    || !Number.isSafeInteger(fields.index) || (fields.index as number) < 0
    || typeof fields.color !== 'string' || !hexColor.test(fields.color)) throw new FavoriteColorsInputError();
  return Object.freeze({index: fields.index as number, color: fields.color});
}

// Home Assistant frontend 20261125.5 uses a 32 px minimum and 8 px gap.
// https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/hui-light-color-favorites-card-feature.ts
export function visibleFavoriteColorCount(width: number, available: number): number {
  if (!Number.isFinite(width) || width <= 0 || !Number.isSafeInteger(available) || available < 0) return 0;
  return Math.min(available, Math.max(0, Math.floor((width + 8) / 40)));
}
