import '@vypdev/ha-ui/theme.css';
import type {AppearanceSnapshot} from '@vypdev/ha-ui';
import {mountAppearance, observeDocumentAppearance, publishFrameAppearance, receiveFrameAppearance} from '@vypdev/ha-ui/appearance';
import {registerProgress} from '@vypdev/ha-ui/progress';
import {progressState} from '@vypdev/ha-ui/progress-contracts';

registerProgress();
const root = document.querySelector<HTMLElement>('main')!;
const query = new URLSearchParams(location.search);
const parentOrigin = query.get('parentOrigin');

declare global {
  interface Window {
    startFixtureAppearance: (frame: HTMLIFrameElement, origin: string) => () => void;
    stopFixtureAppearance?: () => void;
  }
}

if (parentOrigin) {
  const appearance = mountAppearance(root, 'ingress', {version: 1, revision: 0, locale: 'en', theme: 'light'});
  const progress = document.createElement('vyp-ha-progress');
  root.append(progress);
  const describe = ({locale, revision}: AppearanceSnapshot) => {
    progress.state = progressState({label: locale.startsWith('es') ? 'Progreso de importación' : 'Import progress', value: revision, max: 10});
    root.dataset.revision = String(revision);
  };
  describe(appearance.current);
  const abort = new AbortController();
  const stop = receiveFrameAppearance(window, parentOrigin, snapshot => {
    describe(appearance.update(snapshot));
    delete root.dataset.error;
  }, code => {root.dataset.error = code;});
  window.addEventListener('message', event => {
    if (event.origin !== parentOrigin || event.source !== window.parent || event.data !== 'dispose-example') return;
    abort.abort();
    stop();
    appearance.dispose();
    progress.remove();
    root.dataset.disposed = 'true';
  }, {signal: abort.signal});
} else {
  window.startFixtureAppearance = (frame, origin) => {
    const publisher = publishFrameAppearance(frame, origin);
    const stop = observeDocumentAppearance(document, publisher.publish);
    return () => {stop(); publisher.dispose();};
  };
  const first = document.createElement('section');
  const second = document.createElement('section');
  first.id = 'embedded';
  second.id = 'standalone';
  root.style.setProperty('--primary-text-color', '#435566');
  root.append(first, second);
  const initial = {version: 1, revision: 0, locale: 'en', theme: 'light'};
  const embedded = mountAppearance(first, 'embedded', initial);
  mountAppearance(second, 'standalone', initial);
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = 'Local appearance';
  control.addEventListener('click', () => {
    embedded.update({...initial, revision: 1, locale: 'es', direction: 'rtl', palette: {text: '#708090'}});
  });
  first.append(control);
}
document.body.dataset.ready = 'true';
