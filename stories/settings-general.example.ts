import {html, nothing} from 'lit';
import '@vypdev/ha-ui/settings.css';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import type {HaButton} from '@vypdev/ha-ui/button';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {checkboxState} from '@vypdev/ha-ui/checkbox-contracts';
import type {CheckboxChangeEvent} from '@vypdev/ha-ui/checkbox';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import type {DialogRequestEvent} from '@vypdev/ha-ui/dialog';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import type {FieldValueEvent,HaTextField} from '@vypdev/ha-ui/field';
import {interactiveRowState} from '@vypdev/ha-ui/interactive-row-contracts';
import type {HaInteractiveRow} from '@vypdev/ha-ui/interactive-row';
import {numberFieldState} from '@vypdev/ha-ui/number-field-contracts';
import type {NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {genericPickerState, type PickerOption} from '@vypdev/ha-ui/picker-contracts';
import type {PickerEvent} from '@vypdev/ha-ui/picker';
import {radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import {toastState} from '@vypdev/ha-ui/toast-contracts';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';
import {exampleLocation,registerCatalogLocationMap,type ZoneLocation} from './settings-location-map.js';

type RegionPicker = 'timeZone' | 'currency' | 'country' | 'language';
type Units = 'metric' | 'us_customary';
type Region = Readonly<Record<RegionPicker, string> & {elevation: number | null; units: Units}>;
type ZoneDraft = Readonly<{latitude:number|null; longitude:number|null; radius:number|null}>;
type SaveRequest = {scope: 'name'; name: string} | {scope: 'region'; region: Region; updateUnits: boolean}
  | {scope:'location'; name:string; location:ZoneLocation};
type SaveSettings = (request: SaveRequest) => Promise<void>;

const copy = {
  en: {
    home: 'Home name', name: 'Name', location: 'Location', preview: 'Location preview', region: 'Region',
    timeZone: 'Time zone', elevation: 'Elevation above sea level', meters: 'meters', currency: 'Currency',
    country: 'Country', language: 'Language', findCurrency: 'Find my ISO code',
    units: 'Unit system', metric: 'Metric', customary: 'US customary', celsius: 'Celsius, kilograms', fahrenheit: 'Fahrenheit, pounds',
    updateUnits: 'Update the units of existing entities', unitHelp: 'Converts compatible existing entities to the selected unit system.',
    confirmUnits: 'Update existing units?', confirmHelp: 'Compatible entities will switch to the new units when you save.', update: 'Update',
    edit: 'Edit', zones: 'Zones', back: 'Back to general settings', editMap: 'Home zone map',
    latitude: 'Latitude', longitude: 'Longitude', radius: 'Radius', mapRadius: 'Zone radius', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
    address: 'Search address', findAddress: 'Search', places: 'Search results', noPlaces: 'No matching places.',
    searchHelp: 'Search uses the offline locations available in this example.',
    cancel: 'Cancel', close: 'Close', save: 'Save', saving: 'Saving…', savedLocation: 'Home location saved.',
    savedName: 'Home name saved.', savedRegion: 'Regional settings saved.', failed: 'The settings could not be saved. Try again.',
    initialName: 'Example home',
  },
  es: {
    home: 'Nombre del hogar', name: 'Nombre', location: 'Ubicación', preview: 'Vista previa de la ubicación', region: 'Región',
    timeZone: 'Zona horaria', elevation: 'Elevación sobre el nivel del mar', meters: 'metros', currency: 'Divisa',
    country: 'País', language: 'Idioma', findCurrency: 'Encuentra mi código ISO',
    units: 'Sistema de unidades', metric: 'Métrico', customary: 'Sistema de unidades de EE.UU.', celsius: 'Celsius, kilogramos', fahrenheit: 'Fahrenheit, libras',
    updateUnits: 'Actualizar las unidades de las entidades existentes', unitHelp: 'Convierte las entidades compatibles al sistema de unidades elegido.',
    confirmUnits: '¿Actualizar las unidades existentes?', confirmHelp: 'Las entidades compatibles usarán las nuevas unidades al guardar.', update: 'Actualizar',
    edit: 'Editar', zones: 'Zonas', back: 'Volver a Ajustes generales', editMap: 'Mapa de la zona Casa',
    latitude: 'Latitud', longitude: 'Longitud', radius: 'Radio', mapRadius: 'Radio de la zona', zoomIn: 'Acercar', zoomOut: 'Alejar',
    address: 'Buscar dirección', findAddress: 'Buscar', places: 'Resultados de búsqueda', noPlaces: 'No hay ubicaciones que coincidan.',
    searchHelp: 'El mapa usa ubicaciones de ejemplo sin conexión.',
    cancel: 'Cancelar', close: 'Cerrar', save: 'Guardar', saving: 'Guardando…', savedLocation: 'Ubicación del hogar guardada.',
    savedName: 'Nombre del hogar guardado.', savedRegion: 'Ajustes de región guardados.', failed: 'No se pudieron guardar los ajustes. Vuelve a intentarlo.',
    initialName: 'Hogar de ejemplo',
  },
} as const;

type Choice = Pick<PickerOption, 'id' | 'label'> & Partial<Pick<PickerOption, 'description'>>;
const timeZones: readonly Choice[] = [
  {id:'America/New_York',label:'-05:00 Eastern Time - New York City, Brooklyn, Queens, Philadelphia',description:'America/New_York'},
  {id:'Etc/UTC',label:'+00:00 Coordinated Universal Time (UTC)',description:'Etc/UTC'},
  {id:'Europe/Madrid',label:'+01:00 Central European Time - Madrid, Barcelona, Valencia, Zaragoza',description:'Europe/Madrid'},
  {id:'UTC',label:'+00:00 UTC',description:'UTC'},
];

function currencyChoices(locale: 'en' | 'es'): Choice[] {
  const names = new Intl.DisplayNames(locale, {type:'currency', fallback:'code'});
  return ['EUR','USD'].map(id => {
    const symbol = new Intl.NumberFormat(locale, {style:'currency', currency:id}).formatToParts(1)
      .find(part => part.type === 'currency')!.value;
    return {id,label:`${names.of(id)} (${symbol})`,description:id};
  }).sort((left,right) => left.label.localeCompare(right.label,locale,{sensitivity:'base'}));
}

const catalogs: Record<'en' | 'es', Record<RegionPicker, readonly Choice[]>> = {
  en: {
    timeZone: timeZones,
    currency: currencyChoices('en'),
    country: [{id:'ES',label:'Spain',description:'ES'},{id:'US',label:'United States',description:'US'}],
    language: [{id:'en',label:'English'},{id:'es',label:'Español',description:'Spanish'}],
  },
  es: {
    timeZone: timeZones,
    currency: currencyChoices('es'),
    country: [{id:'ES',label:'España',description:'ES'},{id:'US',label:'Estados Unidos',description:'US'}],
    language: [{id:'en',label:'English',description:'inglés'},{id:'es',label:'Español',description:'español'}],
  },
};

const places = [
  {id:'plaza-mayor',title:'Plaza Mayor',latitude:40.4154,longitude:-3.7074},
  {id:'retiro',title:'Parque del Retiro',latitude:40.4153,longitude:-3.6845},
  {id:'sol',title:'Puerta del Sol',latitude:40.4169,longitude:-3.7035},
] as const;
const searchText = (value:string) => value.trim().normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase();
const magnifier = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6"></circle><path d="m14.5 14.5 5.5 5.5"></path></svg>`;

type Notice = Readonly<{text:string; tone:'status' | 'alert'}>;
interface GeneralModel {
  readonly name: string;
  readonly savedName: string;
  readonly region: Region;
  readonly savedUnits: Units;
  readonly updateUnits: boolean;
  readonly location: ZoneLocation;
  readonly draftLocation: ZoneDraft;
  readonly address: string;
  readonly foundPlaces: readonly (typeof places[number])[] | null;
  readonly view: 'settings' | 'zones';
  readonly dialog: 'units' | 'location' | null;
  readonly pending: Readonly<Record<SaveRequest['scope'], boolean>>;
  readonly notice: Notice | null;
  readonly locationError: boolean;
}

export interface GeneralSettingsArgs {rtl:boolean;}
export const initialGeneralSettingsArgs:GeneralSettingsArgs = {rtl:false};

export function renderGeneralSettings(args: GeneralSettingsArgs, context: {globals:Record<string,unknown>},
  save: SaveSettings = () => Promise.resolve()): HTMLElement {
  registerCatalogLocationMap();
  const {locale} = catalogSettings(context.globals);
  const text = copy[locale];
  const choices = catalogs[locale];
  const unitChoices = [{value:'metric',label:text.celsius,description:text.metric},
    {value:'us_customary',label:text.fahrenheit,description:text.customary}];
  const controls: GeneralModel = {
    name:text.initialName,savedName:text.initialName,region:{timeZone:'Europe/Madrid',elevation:125,units:'metric',currency:'EUR',country:'ES',language:locale},
    savedUnits:'metric',updateUnits:true,location:exampleLocation,draftLocation:exampleLocation,address:'',foundPlaces:null,
    view:'settings',dialog:null,pending:{name:false,region:false,location:false},notice:null,locationError:false,
  };
  let current = controls;
  const container = document.createElement('div');
  const focusButton = (selector:string) => {
    const button = container.querySelector<HaButton|HaInteractiveRow>(selector)!;
    container.ownerDocument.defaultView!.requestAnimationFrame(()=>button.focus({preventScroll:true}));
  };

  return catalogExample(controls,(model,update) => {
    current = model;
    const change = (patch: Partial<GeneralModel>) => update({...current,...patch});
    const changeRegion = (patch: Partial<Region>) => change({region:{...current.region,...patch},notice:null});
    const unitsChanged = model.region.units !== model.savedUnits;
    const persist = async (request: SaveRequest) => {
      const {scope} = request;
      if (current.pending[scope]) return;
      change({pending:{...current.pending,[scope]:true},notice:null});
      const finish = (patch: Partial<GeneralModel>) => change({...patch,pending:{...current.pending,[scope]:false}});
      try {
        await save(request);
        if (request.scope === 'name') finish({savedName:request.name,notice:{tone:'status',text:text.savedName}});
        else if (request.scope === 'region') finish({savedUnits:request.region.units,notice:{tone:'status',text:text.savedRegion}});
        else {
          finish({location:request.location,dialog:null,
            notice:{tone:'status',text:text.savedLocation}});
          focusButton('[data-zone-home]');
        }
      } catch {
        if (request.scope === 'location') finish({locationError:true});
        else finish({notice:{tone:'alert',text:text.failed}});
      }
    };
    const saveRegion = () => void persist({scope:'region',region:{...current.region,elevation:current.region.elevation ?? 0},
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
    const showLocationEditor = () => change({view:'zones',dialog:'location',
      draftLocation:current.location,address:'',foundPlaces:null,notice:null,locationError:false});
    const editLocation = (patch:Partial<ZoneDraft>) => change({draftLocation:{...current.draftLocation,...patch},locationError:false});
    const findPlaces = (event:SubmitEvent) => {
      event.preventDefault();
      if (current.pending.location) return;
      const query = searchText(current.address);
      change({foundPlaces:query ? places.filter(place=>searchText(place.title+' Madrid').includes(query)) : null});
    };
    const pickPlace = ({latitude,longitude}:typeof places[number]) => {
      change({draftLocation:{...current.draftLocation,latitude,longitude},foundPlaces:null,locationError:false});
      container.querySelector<HaTextField>('[data-location-search]')?.focus({preventScroll:true});
    };
    const draft = model.draftLocation;
    const zoneChanged = Object.entries(model.location).some(([key,value])=>draft[key as keyof ZoneDraft]!==value);
    const bounds: readonly (readonly [number|null,number,number])[] = [
      [draft.latitude,-90,90],[draft.longitude,-180,180],[draft.radius,1,Infinity],
    ];
    const coordinatesValid = bounds.every(([value,min,max])=>value!==null && value>=min && value<=max);
    const closeDialog = (event: DialogRequestEvent) => {
      if (model.pending.location) return;
      if (event.detail.action === 'confirm' && model.dialog === 'location') {
        if (coordinatesValid && zoneChanged) void persist({scope:'location',name:current.savedName,
          location:{latitude:draft.latitude!,longitude:draft.longitude!,radius:draft.radius!}});
        return;
      }
      const restoreZoneFocus = model.dialog==='location';
      change({dialog:null});
      if (event.detail.action === 'confirm') saveRegion();
      if (restoreZoneFocus) focusButton('[data-zone-home]');
    };
    const backToSettings = () => {
      change({view:'settings'});
      focusButton('[data-location-edit]');
    };
    const zoneMap = (location:ZoneLocation,classes:string,label:string,onMove?: (lat:number,lng:number)=>void,onResize?: (radius:number)=>void) =>
      html`<vyp-catalog-location-map class=${classes} role="region" aria-label=${label}
        .state=${{...location,zoomIn:text.zoomIn,zoomOut:text.zoomOut,resizeLabel:text.mapRadius,onMove,onResize}}></vyp-catalog-location-map>`;
    const coordinate = (key:'latitude'|'longitude'|'radius',min:number,max?:number) =>
      html`<vyp-ha-number-field .state=${numberFieldState({label:text[key],min,max,
        unit:key==='radius'?text.meters:'',step:'any',hideSpinButtons:true,required:true})}
        .value=${draft[key]} .disabled=${model.pending.location}
        @ha-number-value-request=${(event:NumberFieldEvent)=>editLocation({[key]:event.detail.value})}></vyp-ha-number-field>`;

    return html`<div class="ha-settings-zone-page" lang=${locale} dir=${args.rtl ? 'rtl' : 'ltr'}>
      <style>
        .ha-settings-page :is(vyp-ha-field,vyp-ha-number-field) {--ha-input-empty-hint-height:0px;}
        .general-settings-code {display:inline-block;margin-block-start:var(--ha-space-2,8px);color:var(--primary-color);line-height:var(--ha-line-height-normal,1.6);}
        .general-settings-update {display:block;margin-block-start:var(--ha-space-3,12px);margin-inline-start:var(--ha-space-3,12px);}
        .general-settings-zone-header {box-sizing:border-box;display:flex;align-items:center;gap:8px;block-size:56px;padding-inline:4px 16px;
          background:var(--app-header-background-color);color:var(--app-header-text-color);}
        .general-settings-zone-header h1 {margin:0;font-size:20px;font-weight:500;line-height:1.2;}
        .general-settings-zone-back {display:block;inline-size:24px;block-size:24px;font-size:22px;line-height:24px;}
        [dir=rtl] .general-settings-zone-back {scale:-1 1;}
        .general-settings-zones {min-block-size:calc(100dvh - 56px);background:var(--card-background-color);}
        .general-settings-zone-list {list-style:none;margin:0;padding:0;}
        .general-settings-zone-list vyp-ha-interactive-row {--vyp-ha-row-min-height:64px;--vyp-ha-row-padding-block:12px;}
        .general-settings-zone-list .location-map-marker {inline-size:40px;block-size:40px;}
        .general-settings-zone-list .location-map-marker::before {inline-size:20px;block-size:20px;}
        .general-settings-zone-dialog {--dialog-content-padding:14px 24px 24px;}
        .general-settings-zone-lookup {margin-block-end:var(--ha-space-6,24px);}
        @container (max-width:400px) {
          .general-settings-zone-lookup {margin-block-end:calc(var(--ha-space-6,24px) - 2px);}
        }
        .general-settings-zone-query {position:relative;}
        .general-settings-zone-query vyp-ha-field {--ha-input-empty-hint-height:0px;}
        .general-settings-zone-query vyp-ha-field::part(input) {padding-inline:34px 50px;}
        .general-settings-zone-query vyp-ha-field::part(label) {inset-inline-start:34px;}
        .general-settings-zone-query > svg {position:absolute;inset-inline-start:9px;inset-block-start:19px;pointer-events:none;}
        .general-settings-zone-query vyp-ha-button {position:absolute;inset-inline-end:4px;inset-block-start:6px;}
        .general-settings-zone-search-help {font-size:var(--ha-font-size-xs,10px);color:var(--secondary-text-color);margin:8px 0 0;}
        .general-settings-zone-places {padding:0;margin:8px 0 0;list-style:none;border:1px solid var(--divider-color);
          border-radius:var(--ha-border-radius-sm,4px);}
        .general-settings-zone-error {margin:0;color:var(--error-color);}
      </style>
      ${model.view==='settings' ? html`<div class="ha-settings-page">
      <form @submit=${(event: SubmitEvent) => {event.preventDefault();void persist({scope:'name',name:current.name});}}>
        <vyp-ha-card data-settings-card="name" .state=${cardState({title:text.home,actionsLayout:'settings'})}>
          <vyp-ha-field name="location-name" .state=${textFieldState({label:text.name,maxLength:128})}
            .value=${model.name} .disabled=${model.pending.name}
            @ha-value-request=${(event: FieldValueEvent) => change({name:event.detail.value,notice:null})}></vyp-ha-field>
          ${saveButton('name')}
        </vyp-ha-card>
      </form>
      <vyp-ha-card data-settings-card="location" .state=${cardState({title:text.location,actionsLayout:'settings'})}>
        ${zoneMap(model.location,'ha-settings-location-preview',text.preview)}
        <vyp-ha-button data-location-edit slot="actions" .disabled=${model.pending.name}
          .state=${buttonState({label:text.edit,variant:'filled'})} @ha-press-request=${showLocationEditor}></vyp-ha-button>
      </vyp-ha-card>
      <form @submit=${submitRegion}>
        <vyp-ha-card data-settings-card="region" .state=${cardState({title:text.region,actionsLayout:'settings'})}>
          <div class="ha-settings-fields">
            ${picker('timeZone')}
            <vyp-ha-number-field name="elevation" .state=${numberFieldState({label:text.elevation,unit:text.meters,step:'any',hideSpinButtons:true})}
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
      </div>` : html`
        <header class="general-settings-zone-header">
          <vyp-ha-button .state=${buttonState({label:text.back,variant:'plain',iconOnly:true})} @ha-press-request=${backToSettings}>
            <span class="general-settings-zone-back" slot="leading" aria-hidden="true">←</span>
          </vyp-ha-button>
          <h1>${text.zones}</h1>
        </header>
        <div class="ha-settings-zone-layout general-settings-zones">
          ${zoneMap(model.location,'general-settings-zone-overview',text.editMap)}
          <ul class="general-settings-zone-list" role="list" aria-label=${text.zones}>
            <li><vyp-ha-interactive-row data-zone-home .state=${interactiveRowState({id:'home',label:model.savedName})}
              @ha-row-request=${showLocationEditor}><span class="location-map-marker" slot="leading"></span></vyp-ha-interactive-row></li>
          </ul>
        </div>`}
      ${model.dialog==='units' ? html`<vyp-ha-dialog .open=${true}
        .state=${dialogState({title:text.confirmUnits,kind:'alert',description:text.confirmHelp,
          width:'small',cancelLabel:text.cancel,closeLabel:text.close,confirmLabel:text.update})}
        @ha-dialog-request=${closeDialog}></vyp-ha-dialog>` : nothing}
      ${model.dialog==='location' ? html`<vyp-ha-dialog class="general-settings-zone-dialog" .open=${true}
        .state=${dialogState({title:text.edit+' '+model.savedName,kind:'standard',width:'medium',cancelLabel:text.cancel,
          closeLabel:text.close,confirmLabel:text.save,confirmDisabled:!coordinatesValid||!zoneChanged,pending:model.pending.location,
          pendingLabel:text.saving,guardDismiss:zoneChanged||model.pending.location})} @ha-dialog-request=${closeDialog}>
        <div class="ha-settings-zone-fields">
          <form class="general-settings-zone-lookup" role="search" aria-label=${text.findAddress} @submit=${findPlaces}>
            <div class="general-settings-zone-query">
              <vyp-ha-field data-location-search .state=${textFieldState({label:text.address,maxLength:256})}
                .value=${model.address} .disabled=${model.pending.location}
                @ha-value-request=${(event:FieldValueEvent)=>change({address:event.detail.value,foundPlaces:null})}></vyp-ha-field>
              ${magnifier}
              <vyp-ha-button type="submit" .state=${buttonState({label:text.findAddress,variant:'plain',iconOnly:true})}
                .disabled=${model.pending.location}><span slot="leading">${magnifier}</span></vyp-ha-button>
            </div>
            ${model.foundPlaces?.length ? html`<ul class="general-settings-zone-places" aria-label=${text.places}>
              ${model.foundPlaces.map(place=>html`<li><vyp-ha-interactive-row .state=${interactiveRowState({id:place.id,label:place.title,disabled:model.pending.location})}
                @ha-row-request=${()=>pickPlace(place)}></vyp-ha-interactive-row></li>`)}
            </ul>` : model.foundPlaces ? html`<p role="status">${text.noPlaces}</p>` : nothing}
            <p class="general-settings-zone-search-help">${text.searchHelp}</p>
          </form>
          ${zoneMap(coordinatesValid ? {latitude:draft.latitude!,longitude:draft.longitude!,radius:draft.radius!} : model.location,
            'ha-settings-zone-map',text.editMap,model.pending.location ? undefined : (latitude,longitude)=>editLocation({latitude,longitude}),
            model.pending.location ? undefined : radius=>editLocation({radius}))}
          <div class="ha-settings-zone-coordinates">
            ${coordinate('latitude',-90,90)}${coordinate('longitude',-180,180)}
          </div>
          ${coordinate('radius',1)}
          ${model.locationError ? html`<p class="general-settings-zone-error" role="alert">${text.failed}</p>` : nothing}
        </div>
      </vyp-ha-dialog>` : nothing}
      <vyp-ha-toast .state=${toastState({message:model.notice?.text??text.savedName,tone:model.notice?.tone??'status',
        open:model.notice!==null,dismissLabel:text.close,bottomOffset:56,timeoutMs:model.notice?.tone==='status'?4000:0})}
        @ha-toast-request=${()=>change({notice:null})}></vyp-ha-toast>
    </div>`;
  },container);
}
