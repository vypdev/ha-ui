<script>
  import {onMount} from 'svelte';
  import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
import {dateFieldState,dateRangeFieldState,searchFiltersState,stateDisplayState,formatStateDisplay,entityPickerState,dataTableState,timeFieldState,numberFieldState,sliderState,toastState} from '@vypdev/ha-ui';
const serverDate=dateFieldState({label:'SSR start date',min:'2024-02-01'});
const serverDisplay=formatStateDisplay(stateDisplayState({state:{kind:'number',value:32,unit:'W'}}));
const serverPicker=entityPickerState({label:'SSR Entity',value:'sensor.example'});
const serverSearch=searchFiltersState({label:'Find SSR devices',searchLabel:'Search SSR devices',locale:'es-es'});
const serverTable=dataTableState({label:'SSR entities',columns:[{id:'entity',label:'Entity'}]});
const serverRange=dateRangeFieldState({label:'SSR history range',min:'2024-02-01'});
const serverTime=timeFieldState({label:'SSR start time',precision:'millisecond'});
const serverNumber=numberFieldState({label:'SSR setpoint',step:0.25});
const serverSlider=sliderState({label:'SSR brightness',max:100});
const serverToast=toastState({message:'SSR sync complete'});
const serverSettings={section:settingsSectionState({heading:'SSR integration settings'}),row:formRowState({heading:'SSR app name'}),actions:pageActionsState({label:'SSR settings actions'})};
import {navigationState} from '@vypdev/ha-ui/contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
import {chipState,badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
const serverChip=chipState({id:'filter',label:'SSR filter',kind:'filter'});
const serverBadge=badgeState({id:'badge',value:'Ready'});

const serverMenu=menuState({label:'SSR application actions',items:[{id:'details',label:'SSR details'}]});
const serverExpansion=expansionState({label:'SSR preferences'});

  const noteState=textAreaState({label:'Notes',maxLength:1000});
  const initial=navigationState({kind:'panels',label:'Household sections',selected:'overview',
    items:[{id:'overview',label:'Overview'},{id:'tasks',label:'Tasks'}]});
  let ClientTabs=$state(null);
  onMount(()=>{void import('./ClientTabs.svelte').then(module=>{ClientTabs=module.default;});});
</script>

<main data-date-min={serverDate.min} data-dashboard-value={serverDisplay} data-picker-value={serverPicker.value} data-search-locale={serverSearch.locale} data-table-columns={serverTable.columns.length} data-range-min={serverRange.min} data-time-precision={serverTime.precision} data-ssr-toast-open={String(serverToast.open)} data-number-step={serverNumber.step} data-slider-max={serverSlider.max} data-vyp-ha-context="standalone" data-vyp-ha-theme="light" data-settings-heading={serverSettings.section.heading} data-note-limit={noteState.maxLength} data-menu-items={serverMenu.items.length} data-expansion-open={String(serverExpansion.expanded)} data-chip-selected={String(serverChip.selected)} data-badge-value={serverBadge.value}>
  <h1>SvelteKit server shell</h1>
  {#if ClientTabs}
    <ClientTabs {initial} />
  {:else}
    <p data-client-fallback>Loading household controls…</p>
  {/if}
</main>
