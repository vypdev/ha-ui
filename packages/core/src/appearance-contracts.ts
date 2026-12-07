export const appearancePaletteKeys = [
  'background', 'surface', 'text', 'secondaryText', 'primary', 'divider', 'danger',
] as const;
export type AppearancePaletteKey = typeof appearancePaletteKeys[number];

export interface AppearanceSnapshot {
  readonly version: 1;
  readonly revision: number;
  readonly theme: 'light' | 'dark' | 'system';
  readonly locale: string;
  readonly direction: 'ltr' | 'rtl';
  readonly profile: 'native' | 'accessible';
  readonly motion: 'system' | 'reduced';
  readonly fontScale?: number;
  readonly palette: Readonly<Partial<Record<AppearancePaletteKey, string>>>;
}

export class AppearanceInputError extends Error {
  constructor(readonly code: 'invalid_appearance' | 'unsupported_appearance_version' | 'stale_appearance') {
    super(code);
    this.name = 'AppearanceInputError';
  }
}

function invalid(): never {
  throw new AppearanceInputError('invalid_appearance');
}

function ownData(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) invalid();
  const values: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key);
    if (typeof key !== 'string' || !keys.includes(key) || !descriptor || !Object.hasOwn(descriptor, 'value')) invalid();
    values[key] = descriptor.value;
  }
  return values;
}

export function appearanceSnapshot(raw: unknown): AppearanceSnapshot {
  const {
    version, revision, theme = 'system', locale, direction = 'ltr',
    profile = 'native', motion = 'system', fontScale, palette = {},
  } = ownData(raw, ['version', 'revision', 'theme', 'locale', 'direction', 'profile', 'motion', 'fontScale', 'palette']);

  if (version !== 1) throw new AppearanceInputError('unsupported_appearance_version');
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0
    || (theme !== 'light' && theme !== 'dark' && theme !== 'system')
    || typeof locale !== 'string' || locale.length > 48
    || (direction !== 'ltr' && direction !== 'rtl')
    || (profile !== 'native' && profile !== 'accessible')
    || (motion !== 'system' && motion !== 'reduced')
    || (fontScale !== undefined && (typeof fontScale !== 'number' || !Number.isFinite(fontScale) || fontScale < .75 || fontScale > 2))) invalid();

  let language;
  try {
    language = new Intl.Locale(locale).toString();
  } catch {
    invalid();
  }

  const colors: Partial<Record<AppearancePaletteKey, string>> = {};
  const input = ownData(palette, appearancePaletteKeys);
  for (const key of appearancePaletteKeys) {
    if (!Object.hasOwn(input, key)) continue;
    const value = input[key];
    if (typeof value !== 'string' || !/^#[\da-f]{6}$/iu.test(value)) invalid();
    colors[key] = value.toLowerCase();
  }

  return Object.freeze({version, revision, theme, locale: language, direction, profile, motion, fontScale, palette: Object.freeze(colors)});
}
