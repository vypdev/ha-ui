import {html, nothing} from 'lit';
import '@vypdev/ha-ui/settings.css';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {checkboxState} from '@vypdev/ha-ui/checkbox-contracts';
import type {CheckboxChangeEvent} from '@vypdev/ha-ui/checkbox';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import type {DialogRequestEvent} from '@vypdev/ha-ui/dialog';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
import {numberFieldState} from '@vypdev/ha-ui/number-field-contracts';
import type {NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {genericPickerState, type PickerOption} from '@vypdev/ha-ui/picker-contracts';
import type {PickerEvent} from '@vypdev/ha-ui/picker';
import {radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import {toastState} from '@vypdev/ha-ui/toast-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

type RegionPicker = 'timeZone' | 'currency' | 'country' | 'language';
type Units = 'metric' | 'us_customary';
type Location = 'city' | 'country';
type Region = Readonly<Record<RegionPicker, string> & {elevation: number | null; units: Units}>;
type SaveRequest = {scope: 'name'; name: string} | {scope: 'region'; region: Region; updateUnits: boolean};
type SaveSettings = (request: SaveRequest) => Promise<void>;

const copy = {
  en: {
    home: 'Home name', name: 'Name', location: 'Location', preview: 'Location preview', region: 'Region',
    timeZone: 'Time zone', elevation: 'Elevation above sea level', meters: 'meters', currency: 'Currency',
    country: 'Country', language: 'Language', findCurrency: 'Find my ISO code',
    units: 'Unit system', metric: 'Metric', customary: 'US customary', celsius: 'Celsius, kilograms', fahrenheit: 'Fahrenheit, pounds',
    updateUnits: 'Update the units of existing entities', unitHelp: 'Converts compatible existing entities to the selected unit system.',
    confirmUnits: 'Update existing units?', confirmHelp: 'Compatible entities will switch to the new units when you save.', update: 'Update',
    editLocation: 'Edit location', cancel: 'Cancel', close: 'Close', save: 'Save', saving: 'Saving…',
    savedName: 'Home name saved.', savedRegion: 'Regional settings saved.', failed: 'The settings could not be saved. Try again.',
    places: {city:'City home',country:'Country home'}, initialName: 'Example home',
  },
  es: {
    home: 'Nombre del hogar', name: 'Nombre', location: 'Ubicación', preview: 'Vista previa de la ubicación', region: 'Región',
    timeZone: 'Zona horaria', elevation: 'Elevación sobre el nivel del mar', meters: 'metros', currency: 'Moneda',
    country: 'País', language: 'Idioma', findCurrency: 'Buscar el código ISO de mi moneda',
    units: 'Sistema de unidades', metric: 'Métrico', customary: 'Sistema de unidades de EE.UU.', celsius: 'Celsius, kilogramos', fahrenheit: 'Fahrenheit, libras',
    updateUnits: 'Actualizar las unidades de las entidades existentes', unitHelp: 'Convierte las entidades compatibles al sistema de unidades elegido.',
    confirmUnits: '¿Actualizar las unidades existentes?', confirmHelp: 'Las entidades compatibles usarán las nuevas unidades al guardar.', update: 'Actualizar',
    editLocation: 'Editar ubicación', cancel: 'Cancelar', close: 'Cerrar', save: 'Guardar', saving: 'Guardando…',
    savedName: 'Nombre del hogar guardado.', savedRegion: 'Ajustes de región guardados.', failed: 'No se pudieron guardar los ajustes. Vuelve a intentarlo.',
    places: {city:'Casa en la ciudad',country:'Casa en el campo'}, initialName: 'Hogar de ejemplo',
  },
} as const;

type Choice = Pick<PickerOption, 'id' | 'label'> & {keywords?: readonly string[]};
const catalogs: Record<'en' | 'es', Record<RegionPicker, readonly Choice[]>> = {
  en: {
    timeZone: [{id:'Europe/Madrid',label:'Central European Time – Madrid',keywords:['Europe/Madrid']},{id:'Etc/UTC',label:'UTC'},
      {id:'America/New_York',label:'Eastern Time – New York',keywords:['America/New_York']}],
    currency: [{id:'EUR',label:'Euro',keywords:['EUR']},{id:'USD',label:'US Dollar',keywords:['USD']}],
    country: [{id:'ES',label:'Spain'},{id:'US',label:'United States'}],
    language: [{id:'en',label:'English'},{id:'es',label:'Español',keywords:['Spanish']}],
  },
  es: {
    timeZone: [{id:'Europe/Madrid',label:'Hora de Europa central – Madrid',keywords:['Europe/Madrid']},{id:'Etc/UTC',label:'UTC'},
      {id:'America/New_York',label:'Hora del este – Nueva York',keywords:['America/New_York']}],
    currency: [{id:'EUR',label:'Euro',keywords:['EUR']},{id:'USD',label:'Dólar estadounidense',keywords:['USD']}],
    country: [{id:'ES',label:'España'},{id:'US',label:'Estados Unidos'}],
    language: [{id:'en',label:'English',keywords:['Inglés']},{id:'es',label:'Español'}],
  },
};

type Notice = Readonly<{text:string; tone:'status' | 'alert'}>;
interface GeneralModel {
  readonly name: string;
  readonly region: Region;
  readonly savedUnits: Units;
  readonly updateUnits: boolean;
  readonly location: Location;
  readonly draftLocation: Location;
  readonly dialog: 'units' | 'location' | null;
  readonly pending: Readonly<Record<SaveRequest['scope'], boolean>>;
  readonly notice: Notice | null;
}

export interface GeneralSettingsArgs {rtl:boolean;}
export const initialGeneralSettingsArgs:GeneralSettingsArgs = {rtl:false};

export function renderGeneralSettings(args: GeneralSettingsArgs, context: {globals:Record<string,unknown>},
  save: SaveSettings = () => Promise.resolve()): HTMLElement {
  const {locale} = catalogSettings(context.globals);
  const text = copy[locale];
  const choices = catalogs[locale];
  const unitChoices = [{value:'metric',label:text.celsius,description:text.metric},
    {value:'us_customary',label:text.fahrenheit,description:text.customary}];
  const locationChoices = [{id:'city',label:text.places.city},{id:'country',label:text.places.country}];
  const controls: GeneralModel = {
    name:text.initialName, region:{timeZone:'Europe/Madrid',elevation:125,units:'metric',currency:'EUR',country:'ES',language:locale},
    savedUnits:'metric',updateUnits:true,location:'city',draftLocation:'city',dialog:null,pending:{name:false,region:false},notice:null,
  };
  let current = controls;

  return catalogExample(controls,(model,update) => {
    current = model;
    const change = (patch: Partial<GeneralModel>) => update({...current,...patch});
    const changeRegion = (patch: Partial<Region>) => change({region:{...current.region,...patch},notice:null});
    const unitsChanged = model.region.units !== model.savedUnits;
    const persist = async (request: SaveRequest) => {
      const {scope} = request;
      if (current.pending[scope]) return;
      change({pending:{...current.pending,[scope]:true},notice:null});
      const finish = (notice: Notice, savedUnits = current.savedUnits) =>
        change({notice,savedUnits,pending:{...current.pending,[scope]:false}});
      try {
        await save(request);
        finish({tone:'status',text:scope === 'name' ? text.savedName : text.savedRegion},
          request.scope === 'region' ? request.region.units : current.savedUnits);
      } catch {
        finish({tone:'alert',text:text.failed});
      }
    };
    const saveRegion = () => void persist({scope:'region',region:current.region,
      updateUnits:current.updateUnits&&current.region.units!==current.savedUnits});
    const submitRegion = (event: SubmitEvent) => {
      event.preventDefault();
      if (current.pending.region) return;
      if (unitsChanged&&model.updateUnits) change({dialog:'units'});
      else saveRegion();
    };
    const picker = (key: RegionPicker) => html`<vyp-ha-picker
      .state=${genericPickerState({label:text[key],locale,value:model.region[key],options:choices[key],clearable:false,disabled:model.pending.region})}
      @ha-picker-request=${(event: PickerEvent) => changeRegion({[key]:event.detail.value!})}></vyp-ha-picker>`;
    const saveButton = (scope: SaveRequest['scope']) => html`<vyp-ha-button slot="actions" type="submit"
      .state=${buttonState({label:text.save,variant:'filled',loading:model.pending[scope],loadingLabel:text.saving})}></vyp-ha-button>`;
    const closeDialog = (event: DialogRequestEvent) => {
      change({dialog:null});
      if (event.detail.action !== 'confirm') return;
      if (model.dialog === 'units') saveRegion();
      else change({location:current.draftLocation});
    };

    return html`<div class="ha-settings-page" lang=${locale} dir=${args.rtl ? 'rtl' : 'ltr'}>
      <style>
        .ha-settings-page :is(vyp-ha-field,vyp-ha-number-field) {--ha-input-empty-hint-height:0px;}
        .general-settings-location {display:grid;place-items:center;min-block-size:200px;border-radius:var(--ha-border-radius-md,8px);
          background:var(--secondary-background-color);color:var(--secondary-text-color);}
        .general-settings-place {display:grid;justify-items:center;gap:var(--ha-space-2,8px);}
        .general-settings-place::before {content:'';box-sizing:border-box;inline-size:20px;block-size:20px;
          border:5px solid var(--primary-color);border-radius:50% 50% 50% 0;rotate:-45deg;}
        .general-settings-code {display:inline-block;margin-block-start:var(--ha-space-2,8px);color:var(--primary-color);line-height:var(--ha-line-height-normal,1.6);}
        .general-settings-update {display:block;margin-block-start:var(--ha-space-3,12px);margin-inline-start:var(--ha-space-3,12px);}
      </style>
      <form @submit=${(event: SubmitEvent) => {event.preventDefault();void persist({scope:'name',name:current.name});}}>
        <vyp-ha-card data-settings-card="name" .state=${cardState({title:text.home,actionsLayout:'settings'})}>
          <vyp-ha-field name="location-name" .state=${textFieldState({label:text.name,required:true,maxLength:128})}
            .value=${model.name} .disabled=${model.pending.name}
            @ha-value-request=${(event: FieldValueEvent) => change({name:event.detail.value,notice:null})}></vyp-ha-field>
          ${saveButton('name')}
        </vyp-ha-card>
      </form>
      <vyp-ha-card data-settings-card="location" .state=${cardState({title:text.location,actionsLayout:'settings'})}>
        <div class="general-settings-location" role="img" aria-label=${text.preview+' · '+text.places[model.location]}>
          <span class="general-settings-place" aria-hidden="true">${text.places[model.location]}</span>
        </div>
        <vyp-ha-button slot="actions" .state=${buttonState({label:locale === 'es' ? 'Editar' : 'Edit',variant:'filled'})}
          @ha-press-request=${() => change({dialog:'location',draftLocation:current.location,notice:null})}></vyp-ha-button>
      </vyp-ha-card>
      <form @submit=${submitRegion}>
        <vyp-ha-card data-settings-card="region" .state=${cardState({title:text.region,actionsLayout:'settings'})}>
          <div class="ha-settings-fields">
            ${picker('timeZone')}
            <vyp-ha-number-field name="elevation" .state=${numberFieldState({label:text.elevation,unit:text.meters,step:'any',hideSpinButtons:true,required:true})}
              .value=${model.region.elevation} .disabled=${model.pending.region}
              @ha-number-value-request=${(event: NumberFieldEvent) => changeRegion({elevation:event.detail.value})}></vyp-ha-number-field>
            <div>
              <vyp-ha-radio-group name="unit-system" .state=${radioGroupState({label:text.units,appearance:'cards',options:unitChoices})}
                .value=${model.region.units} .disabled=${model.pending.region}
                @ha-radio-group-request=${(event: RadioValueEvent) => changeRegion({units:event.detail.value as Units})}></vyp-ha-radio-group>
              ${unitsChanged ? html`<vyp-ha-checkbox class="general-settings-update" .state=${checkboxState({label:text.updateUnits,description:text.unitHelp})}
                .checked=${model.updateUnits} .disabled=${model.pending.region}
                @ha-check-request=${(event: CheckboxChangeEvent) => change({updateUnits:event.detail.checked})}></vyp-ha-checkbox>` : nothing}
            </div>
            <div>${picker('currency')}<a class="general-settings-code" href="https://en.wikipedia.org/wiki/ISO_4217#Active_codes" target="_blank" rel="noopener noreferrer">${text.findCurrency}</a></div>
            ${picker('country')}
            ${picker('language')}
          </div>
          ${saveButton('region')}
        </vyp-ha-card>
      </form>
      ${model.dialog === null ? nothing : html`<vyp-ha-dialog .open=${true}
        .state=${dialogState({title:model.dialog==='units'?text.confirmUnits:text.editLocation,
          kind:model.dialog==='units'?'alert':'standard',description:model.dialog==='units'?text.confirmHelp:'',
          width:'small',cancelLabel:text.cancel,closeLabel:text.close,confirmLabel:model.dialog==='units'?text.update:text.save})}
        @ha-dialog-request=${closeDialog}>
        ${model.dialog==='location' ? html`<vyp-ha-picker
          .state=${genericPickerState({label:text.location,locale,value:model.draftLocation,options:locationChoices,clearable:false})}
          @ha-picker-request=${(event: PickerEvent)=>change({draftLocation:event.detail.value as Location})}></vyp-ha-picker>` : nothing}
      </vyp-ha-dialog>`}
      <vyp-ha-toast .state=${toastState({message:model.notice?.text??text.savedName,tone:model.notice?.tone??'status',
        open:model.notice!==null,dismissLabel:text.close,bottomOffset:56,timeoutMs:model.notice?.tone==='status'?4000:0})}
        @ha-toast-request=${()=>change({notice:null})}></vyp-ha-toast>
    </div>`;
  });
}
