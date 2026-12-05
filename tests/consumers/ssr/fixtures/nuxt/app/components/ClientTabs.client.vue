<script setup>
import {sectionsState, progressState, dateFieldState,dateRangeFieldState,dateRangeValue,searchFiltersState,stateDisplayState,tileState,headingState,areaPickerState,dataTableState,timeFieldState,numberFieldState, sliderState, toastState} from '@vypdev/ha-ui';
const dashboardState = sectionsState({label: 'SSR dashboard', items: [{id: 'task', columns: 12}]});
const taskProgress = progressState({label: 'SSR task progress', value: 3, max: 4});
import {registerSections} from '@vypdev/ha-ui/sections';
import {registerProgress} from '@vypdev/ha-ui/progress';
registerSections();
registerProgress();
import {registerDateField} from '@vypdev/ha-ui/date-field';
import {registerHeading,registerStateDisplay,registerTile} from '@vypdev/ha-ui/dashboard';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {registerSearchFilters} from '@vypdev/ha-ui/search-filters';
import {registerDataTable} from '@vypdev/ha-ui/data-table';
import {registerDateRangeField} from '@vypdev/ha-ui/date-range-field';
import {registerTimeField} from '@vypdev/ha-ui/time-field';
import {registerNumberField} from '@vypdev/ha-ui/number-field';
import {registerSlider} from '@vypdev/ha-ui/slider';
import {registerToast} from '@vypdev/ha-ui/toast';
registerDateField();registerDateRangeField();registerDataTable();registerSearchFilters();registerPicker();registerHeading();registerStateDisplay();registerTile();registerTimeField();registerNumberField();registerSlider();registerToast();
const dateState=dateFieldState({label:'SSR start date',min:'2024-02-01',max:'2024-04-30',today:'2024-02-28'});
const dashboardDisplay=stateDisplayState({locale:'es',state:{kind:'number',value:19.5,unit:'°C'}});
const dashboardTileState=tileState({id:'ssr-device',label:'SSR temperature',display:dashboardDisplay,actionable:true,selected:false});
const dashboardHeading=headingState({id:'ssr-heading',label:'SSR climate'});
const pickerState=areaPickerState({label:'SSR room',options:[{id:'study',label:'Study',keywords:['office']}]});
const searchState=searchFiltersState({label:'Find SSR devices',searchLabel:'Search SSR devices',results:{phase:'ready',count:2}});
const tableState=dataTableState({label:'SSR entities',columns:[{id:'entity',label:'SSR entity',sortable:true}],
 rows:[{id:'lamp',cells:{entity:'Lamp'}},{id:'door',cells:{entity:'Door'}}]});
const defaultRange=dateRangeValue({start:{date:'2024-02-28'},end:{date:'2024-03-01'}});
const rangeState=dateRangeFieldState({label:'SSR history range',today:'2024-02-28'});
const timeState=timeFieldState({label:'SSR start time',clock:24,precision:'millisecond'});
const setpointState=numberFieldState({label:'SSR setpoint',min:-10,max:35,step:0.25});
const brightnessState=sliderState({label:'SSR brightness',step:5});
import {ref,shallowRef} from 'vue';
import {Tabs,TextField,TextArea,Menu,Expansion,Chip,Badge,SettingsSection,FormRow,PageActions,Sections,Progress,SearchFilters,Picker,Heading,StateDisplay,Tile,DataTable,DateField,DateRangeField,TimeField,NumberField,Slider,Toast} from '@vypdev/ha-ui-vue';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {registerTabs} from '@vypdev/ha-ui/tabs';

import {registerField} from '@vypdev/ha-ui/field';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
registerTabs();registerField();registerTextArea();
import {registerMenu} from '@vypdev/ha-ui/menu';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
registerMenu();registerExpansion();

import {registerSettingsSection,registerFormRow,registerPageActions} from '@vypdev/ha-ui/settings';
import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
registerSettingsSection();registerFormRow();registerPageActions();
import {registerChip} from '@vypdev/ha-ui/chip';
import {registerBadge} from '@vypdev/ha-ui/badge';
import {chipState,badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
registerChip();registerBadge();
const dashboardTile=ref(dashboardTileState);
const picker=ref(pickerState);
const search=ref(searchState);
const table=ref(tableState);
const setpoint=ref(2.5),brightness=ref(35),date=ref('2024-02-28'),time=ref('08:05:07.04'),range=ref(defaultRange);
const toastOpen=ref(true);
const compactFilterModel=selected=>chipState({id:'filter',label:'SSR filter',kind:'filter',selected});
const compactInputModel=chipState({id:'input',label:'SSR item',kind:'input',removeLabel:'Remove SSR item'});
const compactBadgeModel=badgeState({id:'badge',value:'Ready',label:'SSR status',kind:'action'});

const menuModel=open=>menuState({label:'SSR application actions',open,items:[{id:'details',label:'SSR details'}]});
const expansionModel=expanded=>expansionState({label:'SSR preferences',expanded});
const barcodeState=textFieldState({label:'Barcode number',inputMode:'numeric'});
const barcode=ref('00012345'),note=ref('Initial\n😀'),noteEvents=ref(0);
const noteState=textAreaState({label:'Notes',required:true,maxLength:1000});
const props=defineProps({initial:{type:Object,required:true}});
const state=shallowRef(props.initial),count=ref(0),mounted=ref(true);
const chipSelected=ref(false),compactRequests=ref(0),compactRemovals=ref(0);
const menuOpen=ref(false),selected=ref(''),expanded=ref(false),transientRequests=ref(0);
function select(event) {
  count.value++;
  state.value={...state.value,selected:event.detail.id};
}
const settingsName=ref('Kitchen'),settingsSubmits=ref(0);
</script>

<template>
<form v-if="mounted" aria-label="SSR numeric form">
  <NumberField :state="setpointState" v-model="setpoint" :default-value="2.5" name="setpoint" />
  <DateField :state="dateState" v-model="date" default-value="2024-02-28" name="start" />
  <TimeField :state="timeState" v-model="time" default-value="08:05:07.04" name="time" />
  <DateRangeField :state="rangeState" v-model="range" :default-value="defaultRange" name="window" />
  <Slider :state="brightnessState" v-model="brightness" :default-value="35" name="brightness" />
</form>
  <SearchFilters v-if="mounted" id="ssr-search" :state="search" @intent="detail=>{if(detail.kind==='query')search={...search,query:detail.value};}">
    <DataTable id="ssr-data-table" :state="table" @intent="detail=>{if(detail.kind==='sort')table={...table,sort:{column:detail.column,direction:detail.direction}};}" />
  </SearchFilters>
  <Picker v-if="mounted" id="ssr-picker" :state="picker" @intent="detail=>picker={...picker,value:detail.value}"/>
  <Heading v-if="mounted" id="ssr-dashboard-heading" :state="dashboardHeading"/>
  <Tile v-if="mounted" id="ssr-dashboard-tile" :state="dashboardTile" @intent="dashboardTile={...dashboardTile,selected:true}"/>
  <StateDisplay v-if="mounted" id="ssr-dashboard-value" :state="dashboardDisplay"/>
<Toast v-if="mounted" id="ssr-toast" :state="toastState({message:'SSR sync complete',placement:'inline',open:toastOpen,dismissLabel:'Close SSR notification'})"
 @intent="toastOpen=false" />
<output aria-label="SSR settings submits">{{settingsSubmits}}</output><form v-if="mounted" @submit.prevent="settingsSubmits++"><SettingsSection id="ssr-settings" :state="settingsSectionState({heading:'SSR integration settings'})"><FormRow :state="formRowState({heading:'SSR app name',description:settingsName})"><input aria-label="SSR settings name" name="application" v-model="settingsName"/></FormRow><PageActions :state="pageActionsState({label:'SSR settings actions'})"><button type="submit">Save SSR settings</button></PageActions><Sections :state="dashboardState"><div slot="task"><Progress :state="taskProgress" /></div></Sections></SettingsSection></form>

  <output aria-label="SSR compact requests">{{compactRequests}}</output><output aria-label="SSR compact removals">{{compactRemovals}}</output>
  <Chip v-if="mounted" id="ssr-filter-chip" :state="compactFilterModel(chipSelected)" @request="compactRequests++" @intent="detail=>{if(detail.kind==='select')chipSelected=detail.selected;}" />
  <Chip v-if="mounted" id="ssr-input-chip" :state="compactInputModel" @request="compactRequests++" @intent="detail=>{if(detail.kind==='remove')compactRemovals++;}" />
  <Badge v-if="mounted" id="ssr-badge" :state="compactBadgeModel" @press-request="compactRequests++" />
  <output aria-label="SSR selected">{{selected}}</output><output aria-label="SSR transient requests">{{transientRequests}}</output>
  <Menu v-if="mounted" id="ssr-menu" :state="menuModel(menuOpen)" @open-request="transientRequests++" @open-change="detail=>menuOpen=detail.open" @select="detail=>selected=detail.id" />
  <Expansion v-if="mounted" id="ssr-expansion" :state="expansionModel(expanded)" @expanded-request="transientRequests++" @expanded-change="detail=>expanded=detail.expanded"><input aria-label="SSR draft" value="SSR draft" /></Expansion>
  <form aria-label="Barcode form"><TextField :state="barcodeState" v-model="barcode" name="barcode" /></form>
  <output aria-label="Multiline requests">{{noteEvents}}</output>
  <form v-if="mounted" aria-label="Multiline form"><TextArea :state="noteState" v-model="note" name="note" :default-value="'Initial\n😀'" @value-request="noteEvents++" /><button type="reset">Reset multiline note</button></form>
  <button type="button" @click="mounted=!mounted">Toggle controls</button>
  <output aria-label="Selection requests">{{count}}</output>
  <Tabs v-if="mounted" :state="state" @selection-request="select">
    <span slot="overview">Household overview</span><span slot="tasks">Household tasks</span>
  </Tabs>
</template>
