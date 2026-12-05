import {html, nothing} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {sliderPosition, sliderState} from '@vypdev/ha-ui/slider-contracts';
import type {SliderEvent} from '@vypdev/ha-ui/slider';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface SliderArgs {value: number; disabled: boolean; markers: boolean; rtl: boolean; medium: boolean;}
export const initialArgs: SliderArgs = {value: 35, disabled: false, markers: false, rtl: false, medium: false};
const copy = {
  en: {heading: 'Living room lighting', label: 'Brightness', hint: 'Adjust from 0 to 100 percent.', reset: 'Reset brightness'},
  es: {heading: 'Iluminación del salón', label: 'Brillo', hint: 'Ajusta el valor entre 0 y 100 por ciento.', reset: 'Restablecer brillo'},
};

export function renderExample(controls: SliderArgs, context: {globals: Record<string, unknown>}) {
  const settings = catalogSettings(context.globals);
  const text = copy[settings.locale];
  const format = new Intl.NumberFormat(settings.locale, {style: 'percent'});
  return catalogExample(controls, (args, update) => {
    const state = sliderState({label: text.label, description: text.hint, step: args.markers ? 25 : 5,
      withMarkers: args.markers, size: args.medium ? 'm' : 's'});
    const valueText = format.format(sliderPosition(args.value, state) / 100);
    return html`
      <form dir=${args.rtl ? 'rtl' : nothing}>
        <h2>${text.heading}</h2>
        <vyp-ha-slider
          .state=${{...state, valueText}}
          .value=${args.value} .defaultValue=${50} .disabled=${args.disabled} name="brightness"
          @ha-slider-request=${(event: SliderEvent) => update({...args, value: event.detail.value})}>
        </vyp-ha-slider>
        <vyp-ha-button type="reset" .state=${buttonState({label: text.reset, variant: 'plain'})}></vyp-ha-button>
      </form>
      <output aria-label=${text.label}>${valueText}</output>`;
  });
}
