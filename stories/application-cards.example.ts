import {html, nothing} from 'lit';
import '@vypdev/ha-ui/settings.css';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

const copy = {
  en: {
    title: 'Applications', back: 'Back to applications',
    cards: [
      {name: 'Backups', description: 'Create periodic copies and check that they are available before restoring settings.', status: 'Running', tag: 'Experimental'},
      {name: 'History of sensors and automations', description: 'Keep sensor history and review recorded changes of state from one place.', status: 'Stopped'},
    ],
  },
  es: {
    title: 'Aplicaciones', back: 'Volver a aplicaciones',
    cards: [
      {name: 'Copias de seguridad', description: 'Guarda copias periódicas y comprueba su disponibilidad antes de restaurar los ajustes.', status: 'En ejecución', tag: 'Experimental'},
      {name: 'Historial de sensores y automatizaciones del hogar', description: 'Consulta el historial del sensor y conserva sus registros para revisar cambios de estado.', status: 'Detenido'},
    ],
  },
  ar: {
    title: 'التطبيقات', back: 'العودة إلى التطبيقات',
    cards: [
      {name: 'النسخ الاحتياطي', description: 'احفظ نسخًا دورية وتحقق منها قبل استعادة الإعدادات.', status: 'قيد التشغيل', tag: 'تجريبي'},
      {name: 'سجل أجهزة الاستشعار والتشغيل الآلي', description: 'اعرض تاريخ أجهزة الاستشعار واحتفظ بالسجلات لمراجعة تغييرات الحالة.', status: 'متوقف'},
    ],
  },
};

const icons = [
  'M4 3h16v6H4zM5 10h14v11H5zM9 12v2h6v-2z',
  'M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9zm1 4v4.6l3.2 2.2-1.1 1.65-4.1-2.8V7z',
] as const;

export type Args = {rtl: boolean};
export const initialArgs: Args = {rtl: false};

export const renderExample = (controls: Args, context: {globals: Record<string, unknown>}) => catalogExample(controls, ({rtl}) => {
  const locale = rtl ? 'ar' : catalogSettings(context.globals).locale;
  const {title, cards, back} = copy[locale];
  return html`
    <style>
      .app-cards-demo-icon {
        border-radius: var(--ha-border-radius-md, 8px);
        background: var(--ha-color-fill-primary-normal-resting, #d6eef9);
        color: var(--ha-color-on-primary-normal, #174a64);
      }
      .app-cards-demo-detail { margin: 0 16px 16px; }
      .app-cards-demo-detail:not(:target) { display: none; }
    </style>
    <div lang=${locale} dir=${rtl ? 'rtl' : 'ltr'}>
      <section class="ha-settings-app-grid" aria-label=${title}>
        ${cards.map(({name, description, status, tag}, index) => html`
          <a class="ha-settings-app-card" id=${'app-card-' + index} href=${'#app-detail-' + index}
             aria-labelledby=${`app-card-summary-${index} app-card-footer-${index}`}>
            <vyp-ha-card>
              <div class="ha-settings-app-card-summary" id=${`app-card-summary-${index}`}>
                <span class="ha-settings-app-card-icon app-cards-demo-icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" focusable="false">
                    <path fill-rule="evenodd" d=${icons[index]}></path>
                  </svg>
                </span>
                <div class="ha-settings-app-card-copy">
                  <h2 class="ha-settings-app-card-title">${name}</h2>
                  <p class="ha-settings-app-card-description">${description}</p>
                </div>
              </div>
              <div class="ha-settings-app-card-footer" id=${`app-card-footer-${index}`}>
                <span class="ha-settings-app-card-status" data-tone=${index === 0 ? 'running' : nothing}>${status}</span>
                ${tag ? html`<div class="ha-settings-app-card-tags"><span class="ha-settings-app-card-tag">${tag}</span></div>` : nothing}
              </div>
            </vyp-ha-card>
          </a>
        `)}
      </section>
      ${cards.map(({name}, index) => html`
        <section class="app-cards-demo-detail" id=${'app-detail-' + index} tabindex="-1">
          <h2>${name}</h2>
          <a href=${'#app-card-' + index}>${back}</a>
        </section>
      `)}
    </div>
  `;
});
