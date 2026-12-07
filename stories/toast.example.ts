import {html} from 'lit';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {toastState, type ToastState} from '@vypdev/ha-ui/toast-contracts';
import type {ToastRequestEvent} from '@vypdev/ha-ui/toast';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface ToastArgs {open:boolean; failed:boolean; placement:ToastState['placement'];}
export const initialArgs: ToastArgs = {open:true, failed:false, placement:'inline'};
const copy = {
  en:{success:'Settings saved.', failure:'Could not refresh the integration.', show:'Show notification', retry:'Retry', dismiss:'Dismiss notification'},
  es:{success:'Ajustes guardados.', failure:'No se pudo actualizar la integración.', show:'Mostrar aviso', retry:'Reintentar', dismiss:'Cerrar aviso'},
};

export function renderExample(controls: ToastArgs, context: {globals: Record<string, unknown>}) {
  const text = copy[catalogSettings(context.globals).locale];
  return catalogExample(controls, (args, update) => html`
    <vyp-ha-button .state=${buttonState({label:text.show,variant:'plain'})}
      @ha-press-request=${() => update({...args,open:true})}></vyp-ha-button>
    <vyp-ha-toast .state=${toastState({message:args.failed?text.failure:text.success,open:args.open,
      tone:args.failed?'alert':'status',actionLabel:args.failed?text.retry:'',dismissLabel:text.dismiss,placement:args.placement})}
      @ha-toast-request=${(event:ToastRequestEvent) => {
        if (event.detail.reason === 'action') update({...args,failed:false});
        else update({...args,open:false});
      }}></vyp-ha-toast>`);
}
