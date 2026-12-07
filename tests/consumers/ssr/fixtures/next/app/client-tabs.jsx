'use client';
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
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {registerSettingsSection,registerFormRow,registerPageActions} from '@vypdev/ha-ui/settings';
import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
registerSettingsSection();registerFormRow();registerPageActions();
import {useState} from 'react';
import {Tabs,TextField,TextArea,Menu,Expansion,Chip,Badge,SettingsSection,FormRow,PageActions,Sections,Progress,SearchFilters,Picker,Heading,StateDisplay,Tile,DataTable,DateField,DateRangeField,TimeField,NumberField,Slider,Toast} from '@vypdev/ha-ui-react';
import {registerTabs} from '@vypdev/ha-ui/tabs';
import {registerField} from '@vypdev/ha-ui/field';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
registerTabs();registerField();registerTextArea();
import {registerMenu} from '@vypdev/ha-ui/menu';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
registerMenu();registerExpansion();

import {registerChip} from '@vypdev/ha-ui/chip';
import {registerBadge} from '@vypdev/ha-ui/badge';
import {chipState,badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
registerChip();registerBadge();
const compactFilterModel=selected=>chipState({id:'filter',label:'SSR filter',kind:'filter',selected});
const compactInputModel=chipState({id:'input',label:'SSR item',kind:'input',removeLabel:'Remove SSR item'});
const compactBadgeModel=badgeState({id:'badge',value:'Ready',label:'SSR status',kind:'action'});

const menuModel=open=>menuState({label:'SSR application actions',open,items:[{id:'details',label:'SSR details'}]});
const expansionModel=expanded=>expansionState({label:'SSR preferences',expanded});
const noteState=textAreaState({label:'Notes',required:true,maxLength:1000});
const barcodeState=textFieldState({label:'Barcode number',inputMode:'numeric'});

export default function ClientTabs({initial}) {
  const [toastOpen,setToastOpen]=useState(true);

  const [dashboardTile,setDashboardTile]=useState(dashboardTileState);
  const [picker,setPicker]=useState(pickerState);
  const [search,setSearch]=useState(searchState);
  const [table,setTable]=useState(tableState);
  const [setpoint,setSetpoint]=useState(2.5),[brightness,setBrightness]=useState(35),[date,setDate]=useState('2024-02-28'),[time,setTime]=useState('08:05:07.04'),[range,setRange]=useState(defaultRange);

  const [state,setState]=useState(initial),[count,setCount]=useState(0),[mounted,setMounted]=useState(true);
  const [barcode,setBarcode]=useState('00012345'),[note,setNote]=useState('Initial\n😀'),[noteEvents,setNoteEvents]=useState(0);
  const [menuOpen,setMenuOpen]=useState(false),[selected,setSelected]=useState(''),[expanded,setExpanded]=useState(false),[transientRequests,setTransientRequests]=useState(0);
  const [chipSelected,setChipSelected]=useState(false),[compactRequests,setCompactRequests]=useState(0),[compactRemovals,setCompactRemovals]=useState(0);
  function select(event) {
    setCount(value=>value+1);
    setState(value=>({...value,selected:event.detail.id}));
  }
  const [settingsName,setSettingsName]=useState('Kitchen'),[settingsSubmits,setSettingsSubmits]=useState(0);
  return <>
        {mounted&&<><form aria-label="SSR numeric form">
      <NumberField state={setpointState} value={setpoint} defaultValue={2.5} name="setpoint" onValueChange={setSetpoint}/>
      <DateField state={dateState} value={date} defaultValue="2024-02-28" name="start" onValueChange={setDate}/>
      <TimeField state={timeState} value={time} defaultValue="08:05:07.04" name="time" onValueChange={setTime}/>
      <DateRangeField state={rangeState} value={range} defaultValue={defaultRange} name="window" onValueChange={setRange}/>
      <Slider state={brightnessState} value={brightness} defaultValue={35} name="brightness" onValueChange={setBrightness}/>
    </form>
      <SearchFilters id="ssr-search" state={search} onIntent={detail=>{if(detail.kind==='query')setSearch({...search,query:detail.value});}}>
        <DataTable id="ssr-data-table" state={table} onIntent={detail=>{if(detail.kind==='sort')setTable({...table,sort:{column:detail.column,direction:detail.direction}});}} />
      </SearchFilters>
      <Picker id="ssr-picker" state={picker} onIntent={detail=>setPicker({...picker,value:detail.value})}/>
      <Heading id="ssr-dashboard-heading" state={dashboardHeading}/>
      <Tile id="ssr-dashboard-tile" state={dashboardTile} onIntent={()=>setDashboardTile({...dashboardTile,selected:true})}/>
      <StateDisplay id="ssr-dashboard-value" state={dashboardDisplay}/></>}
    {mounted&&<Toast id="ssr-toast" state={toastState({message:'SSR sync complete',placement:'inline',open:toastOpen,dismissLabel:'Close SSR notification'})}
      onIntent={()=>setToastOpen(false)}/>}
<output aria-label="SSR settings submits">{settingsSubmits}</output>{mounted&&<form onSubmit={event=>{event.preventDefault();setSettingsSubmits(n=>n+1);}}><SettingsSection id="ssr-settings" state={settingsSectionState({heading:'SSR integration settings'})}><FormRow state={formRowState({heading:'SSR app name',description:settingsName})}><input aria-label="SSR settings name" name="application" value={settingsName} onInput={event=>setSettingsName(event.currentTarget.value)}/></FormRow><PageActions state={pageActionsState({label:'SSR settings actions'})}><button type="submit">Save SSR settings</button></PageActions><Sections state={dashboardState}><div slot="task"><Progress state={taskProgress}/></div></Sections></SettingsSection></form>}
    <output aria-label="SSR compact requests">{compactRequests}</output><output aria-label="SSR compact removals">{compactRemovals}</output>
    {mounted&&<><Chip id="ssr-filter-chip" state={compactFilterModel(chipSelected)} onRequest={()=>setCompactRequests(n=>n+1)} onIntent={detail=>{if(detail.kind==='select')setChipSelected(detail.selected);}}/><Chip id="ssr-input-chip" state={compactInputModel} onRequest={()=>setCompactRequests(n=>n+1)} onIntent={detail=>{if(detail.kind==='remove')setCompactRemovals(n=>n+1);}}/><Badge id="ssr-badge" state={compactBadgeModel} onPressRequest={()=>setCompactRequests(n=>n+1)}/></>}
    <output aria-label="SSR selected">{selected}</output><output aria-label="SSR transient requests">{transientRequests}</output>
    {mounted&&<><Menu id="ssr-menu" state={menuModel(menuOpen)} onOpenRequest={()=>setTransientRequests(n=>n+1)} onOpenChange={detail=>setMenuOpen(detail.open)} onSelect={detail=>setSelected(detail.id)} /><Expansion id="ssr-expansion" state={expansionModel(expanded)} onExpandedRequest={()=>setTransientRequests(n=>n+1)} onExpandedChange={detail=>setExpanded(detail.expanded)}><input aria-label="SSR draft" defaultValue="SSR draft" /></Expansion></>}
    <form aria-label="Barcode form">
      <TextField state={barcodeState} value={barcode} name="barcode" onValueChange={setBarcode} />
    </form>
    <output aria-label="Multiline requests">{noteEvents}</output>
    {mounted&&<form aria-label="Multiline form"><TextArea state={noteState} value={note} name="note" defaultValue={'Initial\n😀'} onValueChange={setNote} onValueRequest={()=>setNoteEvents(count=>count+1)} /><button type="reset">Reset multiline note</button></form>}
    <button type="button" onClick={()=>setMounted(value=>!value)}>Toggle controls</button>
    <output aria-label="Selection requests">{count}</output>
    {mounted&&<Tabs state={state} onSelectionRequest={select}>
      <span slot="overview">Household overview</span><span slot="tasks">Household tasks</span>
    </Tabs>}
  </>;
}
