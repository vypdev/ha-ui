import {css} from 'lit';

// The calendar measurements follow Home Assistant's date-picker/styles.ts. See NOTICE.
export const datePickerStyles = css`
  .field .label { max-inline-size: calc(100% - var(--ha-space-11, 44px)); }
  .control:not(:has(:disabled)):not([data-readonly]), .control:not([data-readonly]) input:not(:disabled) { cursor: pointer; }
  .control[data-unlabelled] input { padding: 0; }
  .field-icon { display: flex; color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959)); }
  svg { display: block; inline-size: 24px; block-size: 24px; fill: currentColor; }
  dialog {
    position: fixed; inset: 0; inline-size: 100%; block-size: 100%; max-inline-size: none; max-block-size: none;
    margin: 0; padding: 0; border: 0; outline: 0; background: transparent; color: inherit; overflow: hidden;
  }
  dialog::backdrop { background: transparent; }
  dialog[data-mode=sheet]::backdrop { background: var(--ha-bottom-sheet-scrim-color, transparent); backdrop-filter: var(--ha-bottom-sheet-scrim-backdrop-filter, brightness(68%)); }
  dialog[data-mode=centered]::backdrop { background: var(--mdc-dialog-scrim-color, transparent); backdrop-filter: var(--ha-dialog-scrim-backdrop-filter, brightness(68%)); }
  .surface {
    box-sizing: border-box; position: absolute; display: flex; flex-direction: column; min-inline-size: 0;
    inline-size: min(var(--ha-dialog-width-sm, 320px), var(--date-picker-available-width, 100%));
    border-radius: var(--ha-dialog-border-radius, var(--ha-border-radius-3xl, 24px));
    background: var(--vyp-ha-surface-raised, var(--ha-dialog-surface-background, var(--card-background-color, #fff)));
    color: var(--vyp-ha-text, var(--primary-text-color, #141414));
    box-shadow: var(--dialog-box-shadow, var(--wa-shadow-l, 0 6px 12px -3px #0000001f, 0 16px 32px -6px #0003));
    overflow: hidden;
  }
  [data-mode=centered] .surface {
    inset: 0; margin: auto; block-size: fit-content; max-block-size: calc(100dvh - var(--ha-space-20, 80px));
  }
  [data-mode=sheet] .surface {
    inset-inline: 0; inset-block-end: 0; inline-size: 100%; max-block-size: calc(100% - var(--ha-space-4, 16px));
    padding-inline: var(--safe-area-inset-left, 0px) var(--safe-area-inset-right, 0px);
    padding-block-end: var(--safe-area-inset-bottom, 0px);
    border-radius: var(--ha-bottom-sheet-border-radius, var(--ha-border-radius-2xl, 20px)) var(--ha-bottom-sheet-border-radius, var(--ha-border-radius-2xl, 20px)) 0 0;
  }
  .handle { position: absolute; inset-block-start: 0; inset-inline: 0; display: grid; place-items: center; block-size: 16px; pointer-events: none; }
  .handle::before { content: ''; inline-size: 40px; block-size: 4px; background: rgba(var(--rgb-primary-text-color, 20, 20, 20), .12); border-radius: 2px; }
  header, footer, .month-navigation { box-sizing: border-box; display: flex; flex: none; align-items: center; }
  header { min-block-size: 68px; padding-inline: var(--ha-space-1, 4px); }
  header .icon { inline-size: var(--ha-icon-button-size, 48px); }
  .heading { flex: 1; min-inline-size: 0; padding: 10px var(--ha-space-1, 4px); }
  .header-actions { display: flex; flex: none; min-inline-size: var(--ha-space-2, 8px); }
  @media (min-width: 450px) and (min-height: 500px) { header { padding-inline: var(--ha-space-2, 8px); } }
  h2, .year { margin: 0; overflow-wrap: anywhere; }
  h2 { font-size: var(--ha-dialog-header-title-font-size, var(--ha-font-size-xl, 20px)); font-weight: var(--ha-font-weight-medium, 500); line-height: 1.2; }
  .year { color: var(--vyp-ha-text-secondary, var(--secondary-text-color, #595959)); }
  .calendar { min-block-size: 0; overflow: auto; overscroll-behavior: contain; }
  .divider {
    border-block-start: 1px solid var(--vyp-ha-border, var(--wa-color-surface-border, var(--ha-color-border-neutral-quiet, var(--divider-color, #d5d5d5))));
    margin-block: var(--ha-space-4, 16px);
  }
  .month-navigation { min-block-size: 48px; margin-block-end: 14px; }
  .month-name { flex: 1; min-inline-size: 0; font-weight: var(--ha-font-weight-medium, 500); line-height: normal; margin-inline-start: min(48px, 15%); text-align: center; overflow-wrap: anywhere; }
  .month-body { min-block-size: calc(42px * 7); }
  table { box-sizing: border-box; inline-size: min(100%, 280px); table-layout: fixed; border-collapse: collapse; margin-inline: auto; text-align: center; font-size: .875em; line-height: 1.6; }
  th { box-sizing: border-box; block-size: 31.5px; padding: 1px; color: var(--disabled-text-color, #bdbdbd); font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-bold, 700); line-height: 1.6; }
  td { box-sizing: border-box; block-size: 42px; padding: 1px 0; }
  button { appearance: none; box-sizing: border-box; margin: 0; padding: 0; border: 0; outline: none; background: transparent; color: inherit; font: inherit; cursor: pointer; }
  button:focus-visible { outline: 2px solid var(--accent-color, var(--primary-color, #03a9f4)); outline-offset: -2px; }
  button:disabled { opacity: .5; cursor: not-allowed; }
  .icon { flex: none; display: grid; place-items: center; inline-size: min(48px, 16%); block-size: 48px; border-radius: 50%; }
  .icon:not(:disabled):hover, .day:not(:disabled, [aria-pressed=true]):hover { background-color: var(--ha-color-fill-primary-quiet-hover, #03a9f41a); }
  :host(:dir(rtl)) .directional svg { transform: scaleX(-1); }
  .day { display: grid; place-items: center; margin-inline: auto; inline-size: min(100%, 32px); block-size: 32px; border-radius: 50%; font-size: var(--ha-font-size-m, 14px); line-height: normal; }
  .day:focus-visible { outline-offset: 2px; }
  .day[aria-current=date] { color: var(--primary-color, #03a9f4); }
  .day[aria-pressed=true] { inline-size: min(100%, 40px); block-size: 40px; background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
  footer { justify-content: flex-end; gap: var(--ha-space-3, 12px); padding: var(--ha-space-3, 12px) var(--ha-space-4, 16px) var(--ha-space-4, 16px); }
  footer button { min-block-size: 40px; min-inline-size: 52px; max-inline-size: 60%; padding: 4px 16px; border-radius: var(--ha-border-radius-pill, 9999px); font-weight: var(--ha-font-weight-medium, 500); line-height: 1; overflow-wrap: anywhere; }
  .cancel { color: var(--vyp-ha-primary, var(--ha-color-on-primary-normal, var(--primary-color, #03a9f4))); }
  .cancel:hover { background: var(--ha-color-fill-primary-quiet-hover, #03a9f41a); }
  .confirm { background: var(--ha-color-fill-primary-loud-resting, var(--primary-color, #03a9f4)); color: var(--ha-color-on-primary-loud, var(--text-primary-color, #fff)); }
  .confirm:not(:disabled):hover { background: var(--ha-color-fill-primary-loud-hover, var(--primary-color, #03a9f4)); }
  .confirm:not(:disabled):active { background: var(--ha-color-fill-primary-loud-active, var(--primary-color, #03a9f4)); }
  .confirm:disabled { background: var(--ha-color-fill-disabled-normal-resting, #f3f3f3); color: var(--ha-color-on-disabled-normal, #adadad); }
`;
