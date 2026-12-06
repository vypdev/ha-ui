import '@vypdev/ha-ui/fonts-roboto.css';
import {observeDocumentAppearance, receiveFrameAppearance} from '@vypdev/ha-ui/appearance';
import type {AppearanceSnapshot} from '@vypdev/ha-ui/appearance-contracts';
import {mountConfiguration} from './configuration.js';
import {parseRoute, routeHref} from './model.js';

const root = document.querySelector<HTMLElement>('#configuration')!;
const query = new URLSearchParams(location.search);
const language = query.get('locale');
const locale = language === 'ar' ? 'ar' : language === 'es' ? 'es-ES' : 'en-US';
const direction = query.get('dir') ?? (locale === 'ar' ? 'rtl' : 'ltr');
const framed = window.parent !== window;
const lifecycle = new AbortController();
let failNextAttempt = query.get('simulate') === 'retry';
let returningToOpener = false;

const app = mountConfiguration(root, {
  context: framed ? 'ingress' : 'standalone',
  appearance: {
    version: 1, revision: 0, locale,
    theme: query.get('theme') === 'dark' ? 'dark' : query.get('theme') === 'light' ? 'light' : 'system',
    direction: direction === 'rtl' ? 'rtl' : 'ltr',
  },
  route: parseRoute(location.hash),
  deviceList: query.get('list') === 'registry' ? 'registry' : undefined,
  onNavigate(next, replace) {
    if (returningToOpener) return false;
    const destination = routeHref(next);
    if (location.hash === destination) return;
    const current = parseRoute(location.hash);
    const returnsToOpener = next.kind === 'detail' && current.kind === 'edit' && next.id === current.id
      && history.state?.openedFromDetail === true;
    if (!framed && replace && returnsToOpener) {
      // Keep the editor mounted until popstate completes the traversal.
      returningToOpener = true;
      history.back();
      return false;
    }
    const openedFromDetail = next.kind === 'edit' && current.kind === 'detail' && next.id === current.id;
    // Inside Ingress the modal shares its detail entry so closing it cannot traverse the host's history.
    if (replace || (framed && openedFromDetail)) history.replaceState(null, '', destination);
    else history.pushState({openedFromDetail}, '', destination);
  },
  async save(_device, signal) {
    // Replace this in-memory operation with the application's own persistence.
    signal.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const abort = () => {clearTimeout(timer); reject(signal.reason);};
      const timer = setTimeout(() => {signal.removeEventListener('abort', abort); resolve();}, 400);
      signal.addEventListener('abort', abort, {once: true});
    });
    if (failNextAttempt) {failNextAttempt = false; throw new Error('simulated_save_failure');}
  },
});

const readLocation = () => {
  returningToOpener = false;
  app.show(parseRoute(location.hash), true);
};
window.addEventListener('popstate', readLocation, {signal: lifecycle.signal});
window.addEventListener('hashchange', readLocation, {signal: lifecycle.signal});
window.addEventListener('pagehide', event => {
  if (!event.persisted) {lifecycle.abort(); app.dispose();}
}, {signal: lifecycle.signal});

function parseParentOrigin(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === raw ? url.origin : null;
  } catch {return null;}
}

function ingressHostDocument(): Document | undefined {
  try {
    const parentOrigin = location.ancestorOrigins?.item(0);
    if (parentOrigin === 'null' || (parentOrigin && parentOrigin !== window.origin)) return undefined;
    return window.frameElement?.ownerDocument;
  } catch {return undefined;}
}

const parentOrigin = framed ? parseParentOrigin(query.get('parentOrigin')) : null;
const applyAppearance = (snapshot: AppearanceSnapshot) => {
  const accepted = app.updateAppearance(snapshot);
  root.dataset.appearanceRevision = String(accepted.revision);
  delete root.dataset.appearanceError;
};
let stopAppearance: (() => void) | undefined;
if (parentOrigin) {
  stopAppearance = receiveFrameAppearance(window, parentOrigin, applyAppearance,
    code => {root.dataset.appearanceError = code;});
} else if (framed && location.pathname.startsWith('/api/hassio_ingress/')
    && !['parentOrigin', 'locale', 'theme', 'dir'].some(option => query.has(option))) {
  const hostDocument = ingressHostDocument();
  if (hostDocument) stopAppearance = observeDocumentAppearance(hostDocument, applyAppearance);
}
if (stopAppearance) lifecycle.signal.addEventListener('abort', stopAppearance, {once: true});
