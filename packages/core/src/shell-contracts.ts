import {presentationText} from './presentation-text.js';

export interface ShellState {
  readonly title: string;
  readonly context: 'embedded' | 'standalone';
  readonly navigationLabel: string;
  readonly openLabel: string;
  readonly closeLabel: string;
  readonly drawerOpen: boolean;
  readonly drawerCloseButton?: 'visible' | 'focus-visible';
  readonly sidebarTitle?: string;
  readonly sidebarCollapsed?: boolean;
  readonly headerLayout?: 'standard' | 'detail';
  readonly compactToolbar?: boolean;
  readonly compactToolbarLeading?: boolean;
  readonly subpageNavigation?: boolean;
}

export type ShellIntent = Readonly<{
  open: boolean;
  reason: 'toggle' | 'dismiss' | 'escape' | 'backdrop';
}>;

export class ShellInputError extends Error {
  readonly code = 'invalid_shell';

  constructor() {
    super('invalid_shell');
    this.name = 'ShellInputError';
  }
}

function record(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (
    typeof raw !== 'object' || raw === null || Array.isArray(raw)
    || Reflect.ownKeys(raw).some(key => typeof key !== 'string' || !keys.includes(key))
  ) throw new ShellInputError();
  return raw as Record<string, unknown>;
}

export function shellState(raw: unknown): ShellState {
  const {
    title, context = 'embedded', drawerOpen = false, drawerCloseButton = 'visible', sidebarTitle, sidebarCollapsed = false,
    headerLayout = 'standard', compactToolbar = false, compactToolbarLeading = false, subpageNavigation = false,
    navigationLabel = 'Application navigation', openLabel = 'Open navigation', closeLabel = 'Close navigation',
  } = record(raw, ['title', 'context', 'drawerOpen', 'drawerCloseButton', 'sidebarTitle', 'sidebarCollapsed',
    'headerLayout', 'compactToolbar', 'compactToolbarLeading', 'subpageNavigation', 'navigationLabel', 'openLabel', 'closeLabel']);
  if (!presentationText(title, 256)
    || !presentationText(navigationLabel, 256) || !presentationText(openLabel, 256) || !presentationText(closeLabel, 256)
    || (context !== 'embedded' && context !== 'standalone')
    || (drawerCloseButton !== 'visible' && drawerCloseButton !== 'focus-visible')
    || (headerLayout !== 'standard' && headerLayout !== 'detail')
    || headerLayout === 'detail' && (compactToolbar || compactToolbarLeading || subpageNavigation || drawerOpen)
    || typeof compactToolbar !== 'boolean'
    || typeof compactToolbarLeading !== 'boolean'
    || typeof subpageNavigation !== 'boolean'
    || sidebarTitle !== undefined && !presentationText(sidebarTitle, 256)
    || typeof sidebarCollapsed !== 'boolean' || sidebarCollapsed && (context !== 'standalone' || sidebarTitle === undefined)
    || typeof drawerOpen !== 'boolean' || (drawerOpen && context === 'embedded')) throw new ShellInputError();
  return Object.freeze({title, context, navigationLabel, openLabel, closeLabel, drawerOpen,
    ...(drawerCloseButton === 'focus-visible' ? {drawerCloseButton} : {}),
    ...(sidebarTitle === undefined ? {} : {sidebarTitle}), ...(sidebarCollapsed ? {sidebarCollapsed} : {}),
    ...(headerLayout === 'detail' ? {headerLayout} : {}),
    ...(compactToolbar ? {compactToolbar} : {}), ...(compactToolbarLeading ? {compactToolbarLeading} : {}),
    ...(subpageNavigation ? {subpageNavigation} : {})});
}

export function shellIntent(raw: unknown): ShellIntent {
  const {open, reason} = record(raw, ['open', 'reason']);
  if (typeof open !== 'boolean'
    || (reason !== 'toggle' && reason !== 'dismiss' && reason !== 'escape' && reason !== 'backdrop')
    || (open && reason !== 'toggle')) throw new ShellInputError();
  return Object.freeze({open, reason});
}
