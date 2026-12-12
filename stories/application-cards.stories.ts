import {html, nothing} from 'lit';
import '@vypdev/ha-ui/settings.css';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {catalogSettings} from './catalog-state.js';

const copy = {
  en: {
    title: 'Applications', back: 'Back to applications',
    cards: [
      {name: 'Backups', description: 'Create periodic copies and check that they are available before restoring settings.', status: 'Running', tag: 'Experimental', icon: 'B'},
      {name: 'History of sensors and automations', description: 'Keep sensor history and review recorded changes of state from one place.', status: 'Stopped', icon: 'H'},
    ],
  },
  es: {
    title: 'Aplicaciones', back: 'Volver a aplicaciones',
    cards: [
      {name: 'Copias de seguridad', description: 'Guarda copias periódicas y comprueba su disponibilidad antes de restaurar los ajustes.', status: 'En ejecución', tag: 'Experimental', icon: 'C'},
      {name: 'Historial de sensores y automatizaciones del hogar', description: 'Consulta el historial del sensor y conserva sus registros para revisar cambios de estado.', status: 'Detenido', icon: 'H'},
    ],
  },
  ar: {
    title: 'التطبيقات', back: 'العودة إلى التطبيقات',
    cards: [
      {name: 'النسخ الاحتياطي', description: 'احفظ نسخًا دورية وتحقق منها قبل استعادة الإعدادات.', status: 'قيد التشغيل', tag: 'تجريبي', icon: 'ن'},
      {name: 'سجل أجهزة الاستشعار والتشغيل الآلي', description: 'اعرض تاريخ أجهزة الاستشعار واحتفظ بالسجلات لمراجعة تغييرات الحالة.', status: 'متوقف', icon: 'س'},
    ],
  },
};

const meta = {
  title: 'Composition/Application cards',
  parameters: {fullBleed: true},
  args: {rtl: false},
  render: ({rtl}, context) => {
    const locale = rtl ? 'ar' : catalogSettings(context.globals).locale;
    const {title, cards, back} = copy[locale];
    return html`
      <style>
        .app-cards-demo-icon {
          border-radius: var(--ha-border-radius-md, 8px);
          background: var(--ha-color-fill-primary-normal-resting, #d6eef9);
          color: var(--ha-color-on-primary-normal, #174a64);
          font-weight: 500;
        }
        .app-cards-demo-detail { margin: 0 16px 16px; }
        .app-cards-demo-detail:not(:target) { display: none; }
      </style>
      <div lang=${locale} dir=${rtl ? 'rtl' : 'ltr'}>
        <section class="ha-settings-app-grid" aria-label=${title}>
          ${cards.map(({name, description, status, tag, icon}, index) => html`
            <a class="ha-settings-app-card" id=${'app-card-' + index} href=${'#app-detail-' + index}
               aria-labelledby=${'app-card-title-' + index}
               aria-describedby=${'app-card-description-' + index + ' app-card-status-' + index}>
              <vyp-ha-card>
                <div class="ha-settings-app-card-summary">
                  <span class="ha-settings-app-card-icon app-cards-demo-icon" aria-hidden="true">${icon}</span>
                  <div class="ha-settings-app-card-copy">
                    <h2 class="ha-settings-app-card-title" id=${'app-card-title-' + index}>${name}</h2>
                    <p class="ha-settings-app-card-description" id=${'app-card-description-' + index}>${description}</p>
                  </div>
                </div>
                <div class="ha-settings-app-card-footer">
                  <span class="ha-settings-app-card-status" id=${'app-card-status-' + index}
                        data-tone=${index === 0 ? 'running' : nothing}>${status}</span>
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
  },
} satisfies Meta<{rtl: boolean}>;

export default meta;
type Story = StoryObj<{rtl: boolean}>;
export const Default: Story = {};
export const RightToLeft: Story = {args: {rtl: true}, globals: {theme: 'dark', width: 'narrow'}};
