import {
  appearancePaletteKeys, appearanceSnapshot, AppearanceInputError,
  type AppearancePaletteKey, type AppearanceSnapshot,
} from './appearance-contracts.js';
import {opaqueCssColor} from './opaque-css-color.js';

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

const snapshotType = 'ha-ui:appearance';
const readyType = 'ha-ui:appearance-ready';

function exactOrigin(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.origin === raw && (url.protocol === 'https:' || url.protocol === 'http:')) return raw;
  } catch {
    // Report the same diagnostic for all unsupported origins.
  }
  throw new AppearanceInputError('invalid_appearance');
}

/** Forward explicitly supplied appearance to one app-owned iframe. */
export function publishFrameAppearance(frame: HTMLIFrameElement, origin: string) {
  const targetOrigin = exactOrigin(origin);
  const window = frame.ownerDocument.defaultView;
  if (!window) throw new AppearanceInputError('invalid_appearance');
  let latest: AppearanceSnapshot | undefined;
  let disposed = false;
  const send = () => {
    if (latest) frame.contentWindow?.postMessage({type: snapshotType, snapshot: latest}, targetOrigin);
  };
  const ready = (event: MessageEvent) => {
    if (event.origin === targetOrigin && event.source === frame.contentWindow && event.data?.type === readyType) send();
  };
  window.addEventListener('message', ready);
  return {
    publish(input: unknown): AppearanceSnapshot {
      if (disposed) throw new AppearanceInputError('invalid_appearance');
      const next = appearanceSnapshot(input);
      if (latest && next.revision <= latest.revision) throw new AppearanceInputError('stale_appearance');
      latest = next;
      send();
      return next;
    },
    dispose() {
      disposed = true;
      window.removeEventListener('message', ready);
    },
  };
}

/** Subscribe to snapshots from the configured parent, without reading its document. */
export function receiveFrameAppearance(window: Window, origin: string, accept: (snapshot: AppearanceSnapshot) => void,
  onError?: (code: AppearanceInputError['code']) => void): () => void {
  const targetOrigin = exactOrigin(origin);
  const parent = window.parent;
  if (parent === window) throw new AppearanceInputError('invalid_appearance');
  let latest: AppearanceSnapshot | undefined;
  const receive = (event: MessageEvent) => {
    if (event.origin !== targetOrigin || event.source !== parent || event.data?.type !== snapshotType) return;
    try {
      const next = appearanceSnapshot(event.data.snapshot);
      if (latest && next.revision <= latest.revision) {
        // A ready reply can repeat a snapshot already delivered during mounting.
        if (next.revision === latest.revision && JSON.stringify(next) === JSON.stringify(latest)) return;
        throw new AppearanceInputError('stale_appearance');
      }
      accept(next);
      latest = next;
    } catch (error) {
      if (!(error instanceof AppearanceInputError)) throw error;
      onError?.(error.code);
    }
  };
  window.addEventListener('message', receive);
  parent.postMessage({type: readyType}, targetOrigin);
  return () => window.removeEventListener('message', receive);
}

function resolveColorScheme(value: string, preferred: 'light' | 'dark'): 'light' | 'dark' | undefined {
  const schemes = value.toLowerCase().split(/\s+/u);
  if (schemes.includes(preferred)) return preferred;
  return schemes.find(scheme => scheme === 'light' || scheme === 'dark');
}

/** Report allowlisted appearance from the app's own host document. */
export function observeDocumentAppearance(document: Document, accept: (snapshot: AppearanceSnapshot) => void): () => void {
  const window = document.defaultView;
  if (!window) throw new AppearanceInputError('invalid_appearance');
  const root = document.documentElement;
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let revision = 0;
  let pendingRead = 0;
  let locale = 'en';
  let previous: string | undefined;

  function read() {
    const style = window!.getComputedStyle(root);
    const preferred = dark.matches ? 'dark' : 'light';
    const explicit = root.dataset.vypHaTheme;
    let theme = preferred;
    if (explicit === 'light' || explicit === 'dark') theme = explicit;
    else if (explicit !== 'system') {
      const scheme = style.colorScheme === 'normal'
        ? document.querySelector<HTMLMetaElement>('meta[name="color-scheme" i]')?.content ?? ''
        : style.colorScheme;
      theme = resolveColorScheme(scheme, preferred) ?? preferred;
    }
    const direction = root.dir === 'ltr' || root.dir === 'rtl' ? root.dir : style.direction === 'rtl' ? 'rtl' : 'ltr';
    const motion = root.dataset.vypHaMotion === 'reduced' || reduced.matches ? 'reduced' : 'system';
    if (root.lang.length <= 48) {
      try {locale = new Intl.Locale(root.lang).toString();} catch { /* Retain the last valid locale. */ }
    }
    const scale = Number(style.getPropertyValue('--ha-font-size-scale'));
    const fontScale = scale >= .75 && scale <= 2 ? scale : undefined;
    const palette: Partial<Record<AppearancePaletteKey, string>> = {};
    for (const key of appearancePaletteKeys) {
      const [variable] = colorVariables[key];
      const color = opaqueCssColor(document, style.getPropertyValue(variable));
      if (color) palette[key] = color;
    }
    const data = {theme, locale, direction, motion, fontScale, palette};
    const signature = JSON.stringify(data);
    if (signature === previous) return;
    const snapshot = appearanceSnapshot({version: 1, revision: ++revision, ...data});
    previous = signature;
    accept(snapshot);
  }

  const schedule = () => {
    // Appearance must still update when the browser suspends its rendering callbacks.
    window.clearTimeout(pendingRead);
    pendingRead = window.setTimeout(read, 0);
  };
  const stylesheetLoaded = (event: Event) => {
    if (event.target instanceof window.HTMLLinkElement && event.target.sheet) schedule();
  };
  read();
  const observer = new window.MutationObserver(schedule);
  observer.observe(root, {attributes: true, attributeFilter: ['class', 'style', 'lang', 'dir', 'data-vyp-ha-theme', 'data-vyp-ha-motion']});
  observer.observe(document.head, {subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['content', 'name', 'rel', 'href', 'media', 'disabled']});
  document.head.addEventListener('load', stylesheetLoaded, true);
  dark.addEventListener('change', schedule);
  reduced.addEventListener('change', schedule);
  return () => {
    observer.disconnect();
    document.head.removeEventListener('load', stylesheetLoaded, true);
    window.clearTimeout(pendingRead);
    dark.removeEventListener('change', schedule);
    reduced.removeEventListener('change', schedule);
  };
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
