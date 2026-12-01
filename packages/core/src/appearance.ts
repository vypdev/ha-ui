import {
  appearancePaletteKeys, appearanceSnapshot, AppearanceInputError,
  type AppearancePaletteKey, type AppearanceSnapshot,
} from './appearance-contracts.js';

export type AppearanceContext = 'embedded' | 'ingress' | 'standalone';

const attributes = [
  'data-vyp-ha-context', 'data-vyp-ha-theme', 'data-vyp-ha-profile', 'data-vyp-ha-motion', 'lang', 'dir',
] as const;

const colorVariables = {
  background: ['--primary-background-color'],
  surface: ['--card-background-color', '--vyp-ha-surface'],
  text: ['--primary-text-color', '--vyp-ha-text'],
  secondaryText: ['--secondary-text-color', '--vyp-ha-text-secondary'],
  primary: ['--primary-color', '--vyp-ha-primary'],
  divider: ['--divider-color', '--vyp-ha-border'],
  danger: ['--error-color', '--vyp-ha-danger'],
} satisfies Record<AppearancePaletteKey, string[]>;

const variableNames = [
  '--direction', '--scale-direction', '--ha-font-size-scale',
  ...Object.values(colorVariables).flat(),
];

export interface AppearanceController {
  readonly current: AppearanceSnapshot;
  update(input: unknown): AppearanceSnapshot;
  dispose(): void;
}

/** Apply app-validated data to an owned root. Transport and the surrounding shell stay app-owned. */
export function mountAppearance(root: HTMLElement, context: AppearanceContext, initial: unknown): AppearanceController {
  if (context !== 'embedded' && context !== 'ingress' && context !== 'standalone') {
    throw new AppearanceInputError('invalid_appearance');
  }
  let current = appearanceSnapshot(initial);
  let disposed = false;
  const previousAttributes = attributes.map(name => root.getAttribute(name));
  const previousVariables = new Map(variableNames.map(name => [name, {
    value: root.style.getPropertyValue(name), priority: root.style.getPropertyPriority(name),
  }]));

  function restoreVariable(name: string) {
    const previous = previousVariables.get(name)!;
    if (previous.value) root.style.setProperty(name, previous.value, previous.priority);
    else root.style.removeProperty(name);
  }

  function apply(snapshot: AppearanceSnapshot) {
    root.setAttribute('data-vyp-ha-context', context === 'embedded' ? 'embedded' : 'standalone');
    root.setAttribute('data-vyp-ha-theme', snapshot.theme);
    root.setAttribute('data-vyp-ha-profile', snapshot.profile);
    root.setAttribute('data-vyp-ha-motion', snapshot.motion);
    root.lang = snapshot.locale;
    root.dir = snapshot.direction;
    root.style.setProperty('--direction', snapshot.direction);
    root.style.setProperty('--scale-direction', snapshot.direction === 'rtl' ? '-1' : '1');
    if (snapshot.fontScale === undefined) restoreVariable('--ha-font-size-scale');
    else root.style.setProperty('--ha-font-size-scale', String(snapshot.fontScale));

    for (const key of appearancePaletteKeys) {
      const color = snapshot.palette[key];
      for (const name of colorVariables[key]) {
        if (color === undefined) restoreVariable(name);
        else root.style.setProperty(name, color);
      }
    }
  }

  apply(current);
  return {
    get current() {return current;},
    update(input) {
      if (disposed) throw new AppearanceInputError('invalid_appearance');
      const next = appearanceSnapshot(input);
      if (next.revision <= current.revision) throw new AppearanceInputError('stale_appearance');
      apply(next);
      current = next;
      return current;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const [index, name] of attributes.entries()) {
        const previous = previousAttributes[index];
        if (previous === null) root.removeAttribute(name);
        else root.setAttribute(name, previous);
      }
      for (const name of variableNames) restoreVariable(name);
    },
  };
}
