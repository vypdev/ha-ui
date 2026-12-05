import '@vypdev/ha-ui/fonts-roboto.css';
import {receiveFrameAppearance} from '@vypdev/ha-ui/appearance';
import {mountConfiguration} from './configuration.js';
import {parseRoute, routeHref} from './model.js';

const root = document.querySelector<HTMLElement>('#configuration')!;
const query = new URLSearchParams(location.search);
const framed = window.parent !== window;
const lifecycle = new AbortController();
let failNextAttempt = query.get('simulate') === 'retry';
let returningToOpener = false;

const app = mountConfiguration(root, {
  context: framed ? 'ingress' : 'standalone',
  appearance: {
    version: 1, revision: 0, locale: query.get('locale') === 'es' ? 'es-ES' : 'en-US',
    theme: query.get('theme') === 'dark' ? 'dark' : query.get('theme') === 'light' ? 'light' : 'system',
    direction: query.get('dir') === 'rtl' ? 'rtl' : 'ltr',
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

const parentOrigin = framed ? parseParentOrigin(query.get('parentOrigin')) : null;
if (parentOrigin) {
  const stop = receiveFrameAppearance(window, parentOrigin, snapshot => {
    const accepted = app.updateAppearance(snapshot);
    root.dataset.appearanceRevision = String(accepted.revision);
    delete root.dataset.appearanceError;
  }, code => {root.dataset.appearanceError = code;});
  lifecycle.signal.addEventListener('abort', stop, {once: true});
}
