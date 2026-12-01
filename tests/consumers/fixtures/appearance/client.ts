import '@vypdev/ha-ui/theme.css';
import {AppearanceInputError, type AppearanceSnapshot} from '@vypdev/ha-ui';
import {mountAppearance} from '@vypdev/ha-ui/appearance';
import {registerProgress} from '@vypdev/ha-ui/progress';
import {progressState} from '@vypdev/ha-ui/progress-contracts';

registerProgress();
const root = document.querySelector<HTMLElement>('main')!;
const query = new URLSearchParams(location.search);
const parentOrigin = query.get('parentOrigin');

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
  window.addEventListener('message', event => {
    if (event.origin !== parentOrigin || event.source !== window.parent) return;
    if (event.data === 'dispose-example') {
      abort.abort();
      appearance.dispose();
      progress.remove();
      root.dataset.disposed = 'true';
      return;
    }
    try {
      describe(appearance.update(event.data));
      delete root.dataset.error;
    } catch (error) {
      if (!(error instanceof AppearanceInputError)) throw error;
      root.dataset.error = error.code;
    }
  }, {signal: abort.signal});
} else {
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
