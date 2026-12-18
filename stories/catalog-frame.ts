import regularFont from 'roboto-fontface/fonts/roboto/Roboto-Regular.woff2?url';
import mediumFont from 'roboto-fontface/fonts/roboto/Roboto-Medium.woff2?url';
import boldFont from 'roboto-fontface/fonts/roboto/Roboto-Bold.woff2?url';
import arabicFont from './assets/NotoSansArabic-Regular.ttf?url';
import {html, literal} from 'lit/static-html.js';
import {styleMap} from 'lit/directives/style-map.js';
import type {Decorator} from '@storybook/web-components-vite';
import {catalogSettings,catalogPalettes} from './catalog-state.js';
/** App-like composition only; the production elements own all control markup and styling. */
export const catalogFrame:Decorator=(Story,context)=>{
  const settings=catalogSettings(context.globals);
  const frameTag=context.parameters.ownsMainLandmark ? literal`div` : literal`main`;
  // The History reference follows HA's live action palette instead of the demo accents.
  const nativeHistory=context.id === 'forms-date-range--history-toolbar';
  // Match HA's real bold face in the picker headings and History weekday row.
  const referenceBoldFace=(context.id.startsWith('home-assistant-pickers--')
    || context.id === 'forms-date-range--history-toolbar')
    ? `@font-face {font-family:Roboto;font-style:normal;font-weight:700;font-display:block;src:url("${boldFont}") format("woff2");}`
    : '';
  return html`<style>
    @font-face {font-family:Roboto;font-style:normal;font-weight:400;font-display:block;src:url(${regularFont}) format("woff2");}
    @font-face {font-family:Roboto;font-style:normal;font-weight:500;font-display:block;src:url(${mediumFont}) format("woff2");}
    ${referenceBoldFace}
    @font-face {font-family:Noto;font-style:normal;font-weight:400;font-display:block;src:url(${arabicFont}) format("truetype");unicode-range:U+0600-06FF,U+0750-077F,U+0870-089F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF;}
    .catalog-frame {box-sizing:border-box;width:100%;margin:0 auto;padding:16px;min-height:160px;font:400 14px/1.4 Roboto,Noto,sans-serif;-webkit-font-smoothing:var(--ha-font-smoothing,antialiased);-moz-osx-font-smoothing:grayscale;color:var(--primary-text-color);background:var(--card-background-color);}
    .catalog-frame[data-theme=light] {color-scheme:light;--ha-color-border-neutral-quiet:#e6e6e6;}
    .catalog-frame[data-theme=dark] {color-scheme:dark;--ha-color-border-neutral-quiet:#5e5e5e;}
    .catalog-frame[data-full-bleed] {padding:0;background:var(--secondary-background-color);}
    .catalog-frame[data-motion=reduced] {--vyp-ha-motion-duration:0ms;}
    @media(prefers-reduced-motion:reduce){.catalog-frame {--vyp-ha-motion-duration:0ms;}}
    /* Explicit accessible demo accents; original HA palettes are measured independently. */
    .catalog-frame vyp-ha-button {--vyp-ha-primary:var(--primary-color);--vyp-ha-on-accent:var(--text-primary-color);--vyp-ha-danger:var(--error-color);--vyp-ha-success:var(--success-color);--vyp-ha-warning:var(--warning-color,#ffcc80);--vyp-ha-on-warning:#241b0c;}
    .catalog-frame[data-theme=light] vyp-ha-button {--vyp-ha-primary:#00639c;}
    .catalog-frame:not([data-native-history])[data-theme=light] :is(vyp-ha-date-field,vyp-ha-date-range-field) {--vyp-ha-primary:#00639c;--ha-color-fill-primary-loud-resting:#006fae;--ha-color-fill-primary-loud-hover:#005887;--ha-color-fill-primary-loud-active:#00639c;--ha-color-on-primary-loud:#fff;}
    .catalog-frame:not([data-native-history])[data-theme=dark] :is(vyp-ha-date-field,vyp-ha-date-range-field) {--ha-color-fill-primary-loud-resting:#90caf9;--ha-color-fill-primary-loud-hover:#b9e6fc;--ha-color-fill-primary-loud-active:#7bd4fb;--ha-color-on-primary-loud:#141414;}
    .catalog-frame :is(vyp-ha-field,vyp-ha-textarea) {--vyp-ha-primary:var(--primary-color);--vyp-ha-danger:var(--error-color);--vyp-ha-placeholder:var(--secondary-text-color);}
    .catalog-frame[data-theme=light] :is(vyp-ha-field,vyp-ha-textarea) {--vyp-ha-primary:#00639c;--ha-color-form-background:#f3f3f3;--ha-color-form-background-disabled:#ccc;}
    .catalog-frame[data-theme=dark] :is(vyp-ha-field,vyp-ha-textarea) {--vyp-ha-primary:#90caf9;--vyp-ha-danger:#ffb4ab;--ha-color-form-background:#363636;--ha-color-form-background-disabled:#363636;}
    .catalog-frame vyp-ha-select {--vyp-ha-primary:#00639c;--vyp-ha-text-secondary:var(--secondary-text-color);--vyp-ha-search-placeholder:var(--secondary-text-color);--ha-color-form-background:#f3f3f3;--ha-color-form-background-disabled:#ccc;}
    .catalog-frame[data-theme=dark] vyp-ha-select {--vyp-ha-primary:#90caf9;--vyp-ha-danger:#ffb4ab;--ha-color-form-background:#363636;--ha-color-form-background-disabled:#363636;--ha-color-fill-primary-normal-resting:#002e3e;--ha-color-fill-primary-normal-hover:#004156;--ha-color-fill-primary-normal-active:#002e3e;--ha-color-fill-primary-quiet-resting:#001721;--ha-color-fill-primary-quiet-hover:#002f44;--ha-color-fill-neutral-normal-resting:#303030;--wa-color-surface-border:#5e5e5e;}
    .example-content {padding:16px 0;} .example-content h2 {font-size:20px;margin:0 0 8px;} .example-content p {margin:0;}
    .example-form {display:grid;gap:16px;} .example-actions {display:flex;flex-wrap:wrap;gap:8px;}
    .example-actions > button {min-height:44px;padding:8px 16px;font:inherit;}
  </style><${frameTag} class="catalog-frame" lang=${settings.locale} data-theme=${settings.theme} data-motion=${settings.motion} ?data-native-history=${nativeHistory} ?data-full-bleed=${context.parameters.fullBleed}
    style=${styleMap({...catalogPalettes[settings.theme],
      ...(nativeHistory ? {'--primary-color':'var(--ha-color-fill-primary-loud-resting)',
        '--text-primary-color':'var(--ha-color-on-primary-loud)'} : {}),
      maxWidth:settings.width+'px'})}>${Story()}</${frameTag}>`;
};
