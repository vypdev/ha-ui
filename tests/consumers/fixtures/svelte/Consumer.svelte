<script lang="ts">
 import {installedTable,installedTableIcon,applyInstalledTable} from './data-table-fixture.js';
 import type {DataTableIntent} from '@vypdev/ha-ui/data-table-contracts';
 import {SettingsSection,FormRow,PageActions,Sections,SectionsView,Progress,AppShell,DataTable,SearchFilters,Picker,Heading,StateDisplay,Tile,DateField,DateRangeField,TimeField,NumberField,Slider,Toast} from '@vypdev/ha-ui-svelte';
 import {shellState} from '@vypdev/ha-ui/shell-contracts';
 let settingsDrawer=$state(false);
 import {progressState,dateFieldState,dateRangeFieldState,dateRangeValue,timeFieldState,numberFieldState,sliderState,toastState,type NumberFieldValue,type DateFieldValue,type TimeFieldValue,type DateRangeValue} from '@vypdev/ha-ui';
 import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
 let settingsSpanish=$state(false),settingsVisible=$state(true),settingsName=$state('Kitchen'),settingsSaved=$state(''),settingsSubmits=$state(0);
 const setpointState=numberFieldState({label:'Installed setpoint',min:-10,max:35,step:0.25,required:true});
 const startDateState=dateFieldState({label:'Installed start date',min:'2024-02-01',max:'2024-04-30',today:'2024-02-28'});
 import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
 import type {SearchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
 import {installedSearch,acceptInstalledSearch} from './search-filters-fixture.js';
 import type {PickerIntent} from '@vypdev/ha-ui/picker-contracts';
 import {installedPickers,acceptInstalledArea,acceptInstalledPicker,guardInstalledPicker,openInstalledAreaEditor} from './picker-fixture.js';
 import type {DashboardIntent} from '@vypdev/ha-ui/dashboard-contracts';
 import type {SectionsViewPanel} from '@vypdev/ha-ui/sections-contracts';
 let activePanel=$state<SectionsViewPanel>('content');
import {installedDashboard,installedDashboardDisplay,installedDashboardHeading,installedDashboardBadge,installedSectionsView,installedSidebarView,installedSectionCards,installedSummaryCards,acceptInstalledDashboard,guardInstalledDashboard} from './dashboard-fixture.js';
 let detailsHidden=$state(false);
 let cardsOrder=$state.raw<readonly string[] | undefined>(undefined),sectionsOrder=$state.raw<readonly string[] | undefined>(undefined);
 let jobInSummary=$state(false);
 let presentation=$state.raw(installedDashboard);
 function acceptDashboard(detail:DashboardIntent){presentation=acceptInstalledDashboard(presentation,detail);}
 let pickers=$state.raw(installedPickers);
 function acceptPicker(detail:PickerIntent){pickers=acceptInstalledPicker(pickers,detail);}
 let search=$state.raw(installedSearch);
 function checkSearch(event:SearchFilterEvent){if(event.detail.kind==='query'&&event.detail.value==='blocked')event.preventDefault();}
 function acceptSearch(detail:SearchFilterIntent){search=acceptInstalledSearch(search,detail);}
 let table=$state.raw(installedTable),tableAction=$state('');
 function acceptTable(detail:DataTableIntent){
  table=applyInstalledTable(table,detail);
  if(detail.kind==='row-action')tableAction=detail.rowId+' · '+detail.actionId;
 }
 const startTimeState=timeFieldState({label:'Installed start time',clock:24,precision:'millisecond'});
 const defaultRange=dateRangeValue({start:{date:'2024-02-28'},end:{date:'2024-03-01'}})!;
 const rangeState=dateRangeFieldState({label:'Installed history range',today:'2024-02-28',appearance:'toolbar'});
 const brightnessState=sliderState({label:'Installed brightness',step:5});
 let setpoint=$state<NumberFieldValue>(2.5),brightness=$state(35),date=$state<DateFieldValue>('2024-02-28'),time=$state<TimeFieldValue>('08:05:07.04'),range=$state<DateRangeValue>(defaultRange);
 let notice=$state<'alert'|'status'|'closed'>('alert');
 function settingsSave(event:SubmitEvent){event.preventDefault();settingsSaved=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);settingsSubmits++;}

 import {Chip,ChipSet,Badge} from '@vypdev/ha-ui-svelte';
 import {compactFilterModel,compactInputModel,compactBadgeModel} from './model.js';
 import type {ChipRequestEvent} from '@vypdev/ha-ui/chip';
 import type {BadgeRequestEvent} from '@vypdev/ha-ui/badge';
 import type {ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
 let compactSelected=$state(false),compactReject=$state(false),compactDisabled=$state(false),compactVisible=$state(true),compactSpanish=$state(false),compactRequests=$state(0),compactAccepted=$state(0),compactRemovals=$state(0),compactBadgeRequests=$state(0),compactBadgeAccepted=$state(0);
 function compactObserve(event:ChipRequestEvent){compactRequests++;if(compactReject)event.preventDefault();}function compactAccept(detail:ChipIntent){compactAccepted++;if(detail.kind==='select')compactSelected=detail.selected;if(detail.kind==='remove')compactRemovals++;}function compactBadgeObserve(event:BadgeRequestEvent){compactBadgeRequests++;if(compactReject)event.preventDefault();}


 import {Menu,Expansion} from '@vypdev/ha-ui-svelte';
 import {menuBindingModel,expansionBindingModel} from './model.js';
 import type {MenuRequestEvent,MenuSelectEvent} from '@vypdev/ha-ui/menu';
 import type {MenuRequestDetail,MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
 import type {ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
 import type {ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
 let menuOpen=$state(false),menuReject=$state(false),menuDisabled=$state(false),menuVisible=$state(true),menuSpanish=$state(false),menuRequests=$state(0),menuAccepted=$state(0),menuSelected=$state(''),menuSelections=$state(0);
 function menuObserve(event:MenuRequestEvent){menuRequests++;if(menuReject)event.preventDefault();}
 function menuAccept(detail:MenuRequestDetail){menuAccepted++;menuOpen=detail.open;}
 function menuSelectObserve(event:MenuSelectEvent){menuSelections++;if(menuReject)event.preventDefault();}
 function menuSelect(detail:MenuSelectDetail){menuSelected=JSON.stringify(detail);}
 let expansionExpanded=$state(false),expansionReject=$state(false),expansionDisabled=$state(false),expansionVisible=$state(true),expansionSpanish=$state(false),expansionRequests=$state(0),expansionAccepted=$state(0),expansionSecondary=$state(0);
 function expansionObserve(event:ExpansionRequestEvent){expansionRequests++;if(expansionReject)event.preventDefault();}
 function expansionAccept(detail:ExpansionRequestDetail){expansionAccepted++;expansionExpanded=detail.expanded;}

 import {Tooltip} from '@vypdev/ha-ui-svelte';
 import {tooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
 import type {TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
 let tooltipOpen=$state(false),tooltipReject=$state(false),tooltipDisabled=$state(false),tooltipVisible=$state(true),tooltipSpanish=$state(false),tooltipRequests=$state(0),tooltipAccepted=$state(0);
 function tooltipObserve(event:TooltipRequestEvent){tooltipRequests++;if(tooltipReject)event.preventDefault();}
 function tooltipAccept(detail:TooltipRequestDetail){tooltipAccepted++;tooltipOpen=detail.open;}

 import {InteractiveRow,List} from '@vypdev/ha-ui-svelte';
 import {interactiveRowState,listState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
 import type {RowPressEvent} from '@vypdev/ha-ui/interactive-row';
 let listCurrent=$state('first'),rowPressed=$state(false),listReject=$state(false),listDisabled=$state(false),listVisible=$state(true),listSpanish=$state(false),listRequests=$state(0),listAccepted=$state(0),listSecondary=$state(0);
 function listObserve(event:RowPressEvent){listRequests++;if(listReject)event.preventDefault();}
 function listAccept(detail:RowPressDetail){listAccepted++;if(detail.kind==='action')rowPressed=!rowPressed;else listCurrent=detail.id;}

import {ButtonToggleGroup,Radio,RadioGroup} from '@vypdev/ha-ui-svelte';
import {toggleGroupFixtureState,rejectList,type ButtonToggleGroupValue} from './toggle-group-model.js';
let toggleGroupValue = $state<ButtonToggleGroupValue>(1);
import {radioState,radioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import type {RadioChangeEvent} from '@vypdev/ha-ui/radio';

 let radioMode=$state<RadioSelection>(null),digestMode=$state<string|null>(null),radioDisabled=$state(false),radioReject=$state(false),radiosVisible=$state(true),radioEvents=$state(0),digestEvents=$state(0),radiosSaved=$state('');
 function radioObserve(event:RadioValueEvent){radioEvents++;if(radioReject)event.preventDefault();}
 function digestObserve(event:RadioChangeEvent){digestEvents++;if(radioReject)event.preventDefault();}
 function radiosSave(event:SubmitEvent){event.preventDefault();radiosSaved=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);}

 import {IconButton} from '@vypdev/ha-ui-svelte';
 import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
 let iconPressed=$state(false),iconDisabled=$state(false),iconBusy=$state(false),iconReject=$state(false),iconVisible=$state(true),iconRequests=$state(0),iconAccepted=$state(0),iconSubmits=$state(0),iconSaved=$state(''),iconMetadata=$state(false);
 function iconObserve(event:ButtonPressEvent){iconRequests++;if(iconReject)event.preventDefault();}
 function iconSave(event:SubmitEvent){event.preventDefault();const form=event.currentTarget as HTMLFormElement,submitter=event.submitter as HTMLButtonElement;iconSaved=JSON.stringify([...new FormData(form,submitter)]);iconMetadata=submitter===form.querySelector('vyp-ha-icon-button')!.submitter;iconSubmits++;}

  import {Switch} from '@vypdev/ha-ui-svelte';
  import {switchState} from '@vypdev/ha-ui/switch-contracts';
  import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
  let switchChecked=$state(false),switchDisabled=$state(false),switchReject=$state(false),switchVisible=$state(true),switchEvents=$state(0),switchSaved=$state('');
  function switchObserve(event:SwitchChangeEvent){switchEvents++;if(switchReject)event.preventDefault();}
  function switchSave(event:SubmitEvent){event.preventDefault();switchSaved=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);}
  import {Tabs,TextField,Button,Select,Checkbox,Dialog,Card,Grid,Row,Feedback} from '@vypdev/ha-ui-svelte';
  import type {NavigationSelectionEvent} from '@vypdev/ha-ui/tabs';
  import type {FieldValueEvent} from '@vypdev/ha-ui/field';
  import type {ButtonPressEvent} from '@vypdev/ha-ui/button';
  import type {CheckboxChangeEvent} from '@vypdev/ha-ui/checkbox';
  import type {SelectValueEvent} from '@vypdev/ha-ui/select';
  import type {SelectMode,SelectSelection} from '@vypdev/ha-ui/select-contracts';
  import {model,fieldModel,actionModel,resetModel,categoryModel,categoryAction,checkModel,checkAction} from './model.js';
  import {buttonState} from '@vypdev/ha-ui/button-contracts';
  let expanded=$state(false),disclosureBusy=$state(false),disclosureDisabled=$state(false),disclosureReject=$state(false),disclosureVisible=$state(true),disclosureRequests=$state(0);
  function disclosureRequest(event:ButtonPressEvent){disclosureRequests++;if(disclosureReject)event.preventDefault();}
  let viewState=$state.raw(model()),spanish=$state(false),dark=$state(false),disabled=$state(false),visible=$state(true),count=$state(0);
  import type {DialogRequestEvent} from '@vypdev/ha-ui/dialog';
  import {dialogState,type DialogRequestDetail} from '@vypdev/ha-ui/dialog-contracts';
  import {cardState} from '@vypdev/ha-ui/card-contracts';
  let cardReviewed=$state(false),cardVisible=$state(true);
  import {gridState,rowState} from '@vypdev/ha-ui/layout-contracts';
  let layoutReviewed=$state(false);
  import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
  let feedbackReady=$state(false);
  const taskFeedback=$derived(feedbackState(feedbackReady?{kind:'empty',title:'No tasks yet'}:{kind:'notice',tone:'error',title:'Unable to load tasks',message:'Try loading the list again.'}));
  const taskGrid=$derived(gridState({columns:layoutReviewed?2:3,minColumnWidth:150,label:layoutReviewed?'Reviewed layout':'Household layout'}));
  const taskRow=$derived(rowState({label:layoutReviewed?'Reviewed supplies':'Inspect supplies',description:'Shopping list'}));
  const taskCard=$derived(cardState({title:cardReviewed?'Reviewed tasks':'Household tasks',headingLevel:cardReviewed?3:2,raised:cardReviewed,actionsLayout:'settings'}));
  const taskDialog=dialogState({title:'Review household task',description:'Review the task before making changes.',confirmLabel:'Confirm task'});
  let dialogOpen=$state(false),dialogMounted=$state(true),dialogReject=$state(false),dialogAction=$state(''),dialogRequests=$state(0);
  function showDialog(){dialogMounted=true;dialogAction='';dialogOpen=true;}
  function requestDialog(event:DialogRequestEvent){dialogRequests++;if(dialogReject&&event.detail.action==='confirm')event.preventDefault();}
  function acceptDialog({action}:DialogRequestDetail){dialogAction=action;dialogOpen=false;}
  let value=$state('Kitchen'),fieldDisabled=$state(false),fieldVisible=$state(true),reject=$state(false),fieldEvents=$state(0),saved=$state('');
  let busy=$state(false),buttonDisabled=$state(false),buttonVisible=$state(true),cancelPress=$state(false),icons=$state(true),presses=$state(0),accepted=$state(0),submits=$state(0),metadata=$state(false);
  function press(event:ButtonPressEvent){presses++;if(cancelPress)event.preventDefault();}
  let category=$state.raw<SelectSelection>(1),categoryMultiple=$state(false),categoryPresentation=$state<SelectMode>('auto'),categoryDisabled=$state(false),categoryVisible=$state(true),categoryReject=$state(false),categoryAvailable=$state(true),categoryEvents=$state(0),categorySaved=$state(''),categorySubmits=$state(0);
  let checked=$state(false),mixed=$state(true),checkDisabled=$state(false),checkVisible=$state(true),checkReject=$state(false),checkPayload=$state(false),checkEvents=$state(0),checkSaved=$state(''),checkSubmits=$state(0);
  function checkRequest(event:CheckboxChangeEvent){checkEvents++;if(checkReject)event.preventDefault();}
  function checkAccept(next:boolean){checked=next;mixed=false;}
  function checkSave(event:SubmitEvent){event.preventDefault();checkSaved=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);checkSubmits++;}
  function categoryRequest(event:SelectValueEvent){categoryEvents++;if(categoryReject)event.preventDefault();}
  function categorySave(event:SubmitEvent){event.preventDefault();categorySaved=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);categorySubmits++;}
  function observe(event:FieldValueEvent){fieldEvents++;if(reject)event.preventDefault();}
  function save(event:SubmitEvent){event.preventDefault();const form=event.currentTarget as HTMLFormElement;if(form.reportValidity()){saved=JSON.stringify([...new FormData(form,event.submitter)]);submits++;metadata=event.submitter===form.querySelector('vyp-ha-button')!.submitter;}}
  function select(event:NavigationSelectionEvent){event.preventDefault();viewState=model(spanish,event.detail.id,disabled);count++;}
  function language(){spanish=!spanish;viewState=model(spanish,viewState.selected!,disabled);}
  function toggleDisabled(){disabled=!disabled;viewState=model(spanish,'overview',disabled);}
</script>
{#snippet leading()}<span>+</span>{/snippet}
{#snippet tasks()}<button>Add task</button>{/snippet}
<section style:--error-color={dark?'#f28b82':'#b3261e'} style:background-color={dark?'rgb(20,20,20)':'rgb(255,255,255)'} style:--divider-color={dark?'rgb(66,66,66)':'rgb(224,224,224)'} style:--primary-text-color={dark?'rgb(235,235,235)':'rgb(28,28,28)'} style:--secondary-text-color={dark?'rgb(189,189,189)':'rgb(89,89,89)'} style:--card-background-color={dark?'rgb(20,20,20)':'rgb(255,255,255)'}>
  <button onclick={()=>disclosureBusy=!disclosureBusy}>Toggle disclosure busy</button><button onclick={()=>disclosureDisabled=!disclosureDisabled}>Toggle disclosure disabled</button><button onclick={()=>disclosureReject=!disclosureReject}>Reject disclosure</button><button onclick={()=>disclosureVisible=!disclosureVisible}>Toggle disclosure mount</button>
  {#if disclosureVisible}<Button id="bound-disclosure" state={buttonState({label:'Extra details',expanded,controlsId:'bound-details',loading:disclosureBusy})} disabled={disclosureDisabled} onPressRequest={disclosureRequest} onPress={()=>expanded=!expanded} />{/if}
  <section id="bound-details" role="region" aria-label="Integration details" hidden={!expanded}><button>Edit integration details</button></section><output aria-label="Disclosure requests">{disclosureRequests}</output>
  <button onclick={language}>Switch language</button><button onclick={()=>dark=!dark}>Toggle theme</button>
  <button onclick={toggleDisabled}>Toggle disabled</button><button onclick={()=>visible=!visible}>Toggle component</button>
  <output aria-label="Selection events">{count}</output>
  {#if visible}<Tabs state={viewState} onSelectionRequest={select} panels={{tasks}} />{/if}
  <button onclick={()=>value='Programmatic'}>Set field value</button><button onclick={()=>reject=!reject}>Reject field changes</button>
  <button onclick={()=>fieldDisabled=!fieldDisabled}>Toggle field disabled</button><button onclick={()=>fieldVisible=!fieldVisible}>Toggle field</button>
  <output aria-label="Field model">{value}</output><output aria-label="Field events">{fieldEvents}</output><output aria-label="Saved task">{saved}</output>
  <button onclick={()=>busy=!busy}>Toggle button busy</button><button onclick={()=>buttonDisabled=!buttonDisabled}>Toggle button disabled</button><button onclick={()=>cancelPress=!cancelPress}>Cancel button request</button><button onclick={()=>icons=!icons}>Toggle button icons</button><button onclick={()=>buttonVisible=!buttonVisible}>Toggle action button</button>
  <output aria-label="Press events">{presses}</output><output aria-label="Accepted presses">{accepted}</output><output aria-label="Submit events">{submits}</output><output aria-label="Button metadata">{String(metadata)}</output>
  <form aria-label="Task form" onsubmit={save}>
    {#if fieldVisible}<TextField state={fieldModel(spanish)} {value} name="task" defaultValue="Kitchen" disabled={fieldDisabled} onValueRequest={observe} onValueChange={(next)=>value=next} />{/if}
    {#if buttonVisible}<Button id="bound-submit" state={actionModel(spanish,busy)} type="submit" name="action" value="save" disabled={buttonDisabled} onPressRequest={press} onPress={()=>accepted++} leading={icons?leading:undefined} />{/if}<Button state={resetModel()} type="reset" />
  </form>
  {#snippet rowAction()}<button onclick={()=>layoutReviewed=true}>Review list row</button>{/snippet}
  {#snippet feedbackAction()}<button onclick={()=>feedbackReady=true}>Continue after feedback</button>{/snippet}
  <Feedback id="bound-feedback" state={taskFeedback} action={feedbackAction} />
  <Grid id="bound-layout" state={taskGrid} style="width:480px"><div role="list"><Row state={taskRow} trailing={rowAction} /></div></Grid>
  <button onclick={()=>cardVisible=!cardVisible}>Toggle task card</button>
  {#snippet reviewCard()}{#if !cardReviewed}<button onclick={()=>cardReviewed=true}>Review card task</button>{/if}{/snippet}
  {#if cardVisible}<Card id="bound-card" state={taskCard} actions={reviewCard}><p>Check the shared shopping list.</p></Card>{/if}
  <button onclick={showDialog}>Open task dialog</button><button onclick={()=>dialogReject=!dialogReject}>Toggle confirmation rejection</button>
  <output aria-label="Dialog action">{dialogAction}</output><output aria-label="Dialog requests">{dialogRequests}</output>
  {#if dialogMounted}<Dialog id="bound-dialog" state={taskDialog} open={dialogOpen} onRequest={requestDialog} onAction={acceptDialog}>
    <p>Task details</p><button onclick={()=>{dialogOpen=false;dialogMounted=false;}}>Remove task dialog</button>
  </Dialog>{/if}
  <button onclick={()=>{categoryMultiple=!categoryMultiple;category=categoryMultiple?[1,false]:1;}}>Toggle category mode</button><button onclick={()=>category=categoryMultiple?['1',false]:false}>Set category value</button><button onclick={()=>category=categoryMultiple?[]:null}>Clear category</button><button onclick={()=>categoryReject=!categoryReject}>Reject category changes</button><button onclick={()=>categoryDisabled=!categoryDisabled}>Toggle category disabled</button><button onclick={()=>categoryAvailable=!categoryAvailable}>Toggle category options</button><button onclick={()=>categoryVisible=!categoryVisible}>Toggle category</button><button onclick={()=>categoryPresentation='dropdown'}>Use category dropdown</button><button onclick={()=>categoryPresentation='list'}>Use category list</button>
  <output aria-label="Category model">{JSON.stringify(category)}</output><output aria-label="Category events">{categoryEvents}</output><output aria-label="Saved categories">{categorySaved}</output><output aria-label="Category submits">{categorySubmits}</output>
  <form aria-label="Category form" onsubmit={categorySave}>
   {#if categoryVisible}<Select id="bound-category" state={categoryModel(spanish,categoryMultiple,categoryAvailable,categoryPresentation)} value={category} defaultValue={categoryMultiple?[1,false]:1} name="category" disabled={categoryDisabled} onValueRequest={categoryRequest} onValueChange={(next)=>category=next} />{/if}
   <Button state={categoryAction(spanish)} type="submit" /><Button state={categoryAction(spanish,true)} type="reset" />
  </form>
  <button onclick={()=>checked=true}>Set checked</button><button onclick={()=>mixed=!mixed}>Toggle partial</button><button onclick={()=>checkReject=!checkReject}>Reject check changes</button><button onclick={()=>checkDisabled=!checkDisabled}>Toggle check disabled</button><button onclick={()=>checkPayload=!checkPayload}>Toggle check payload</button><button onclick={()=>checkVisible=!checkVisible}>Toggle checkbox</button>
  <output aria-label="Checkbox model">{String(checked)}</output><output aria-label="Checkbox events">{checkEvents}</output><output aria-label="Saved checkbox">{checkSaved}</output><output aria-label="Checkbox submits">{checkSubmits}</output>
  <form aria-label="Checkbox form" onsubmit={checkSave}>
    {#if checkVisible}<Checkbox id="bound-checkbox" state={checkModel(spanish,mixed)} {checked} name="notify" value={checkPayload?'confirmed':'on'} disabled={checkDisabled} onCheckedRequest={checkRequest} onCheckedChange={checkAccept} />{/if}
    <Button state={checkAction(spanish)} type="submit" /><Button state={checkAction(spanish,true)} type="reset" />
  </form>
</section>

<section>
 <button onclick={()=>switchReject=!switchReject}>Reject switch changes</button><button onclick={()=>switchDisabled=!switchDisabled}>Toggle switch disabled</button><button onclick={()=>switchVisible=!switchVisible}>Toggle switch</button>
 <output aria-label="Switch model">{String(switchChecked)}</output><output aria-label="Switch events">{switchEvents}</output><output aria-label="Saved switch">{switchSaved}</output>
 <form onsubmit={switchSave}>{#if switchVisible}<Switch id="bound-switch" state={switchState({label:'Enable household alerts',required:true})} checked={switchChecked} disabled={switchDisabled} name="alerts" onCheckedRequest={switchObserve} onCheckedChange={value=>switchChecked=value} />{/if}<button type="submit">Save switch</button><button type="reset">Reset switch</button></form>
</section>

<section><button onclick={()=>iconReject=!iconReject}>Reject icon changes</button><button onclick={()=>iconDisabled=!iconDisabled}>Toggle icon disabled</button><button onclick={()=>iconBusy=!iconBusy}>Toggle icon busy</button><button onclick={()=>iconVisible=!iconVisible}>Toggle icon</button>
<output aria-label="Icon model">{String(iconPressed)}</output><output aria-label="Icon requests">{iconRequests}</output><output aria-label="Icon accepted">{iconAccepted}</output><output aria-label="Icon submits">{iconSubmits}</output><output aria-label="Saved icon">{iconSaved}</output><output aria-label="Icon submitter">{String(iconMetadata)}</output>
<form aria-label="Icon action form" onsubmit={iconSave}>{#if iconVisible}<IconButton id="bound-icon-button" state={iconButtonState({label:'Pin item',pressed:iconPressed,loading:iconBusy})} type="submit" name="action" value="pin" disabled={iconDisabled} onPressRequest={iconObserve} onPress={()=>{iconAccepted++;iconPressed=!iconPressed;}} {icon} />{/if}</form></section>

{#snippet icon()}<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19 11H13V5H11V11H5V13H11V19H13V13H19Z" /></svg>{/snippet}

<section><button onclick={()=>radioReject=!radioReject}>Reject radio changes</button><button onclick={()=>radioDisabled=!radioDisabled}>Toggle radio disabled</button><button onclick={()=>radiosVisible=!radiosVisible}>Toggle radios</button>
<output aria-label="Radio model">{JSON.stringify(radioMode)}</output><output aria-label="Digest model">{JSON.stringify(digestMode)}</output><output aria-label="Radio events">{radioEvents}</output><output aria-label="Digest events">{digestEvents}</output><output aria-label="Saved radios">{radiosSaved}</output>
<form aria-label="Radio form" onsubmit={radiosSave}>{#if radiosVisible}
<RadioGroup id="bound-radio-group" state={radioGroupState({label:'Notification mode',required:true,appearance:'cards',columns:2,options:[{label:'Quiet',value:false,description:'No alerts'},{label:'Mentions',value:1},{label:'All',value:'all'}]})} value={radioMode} name="mode" disabled={radioDisabled} onValueRequest={radioObserve} onValueChange={value=>radioMode=value} />
<Radio id="bound-radio-off" state={radioState({label:'Disable digest'})} checked={digestMode==='off'} value="off" name="digest" disabled={radioDisabled} onCheckedRequest={digestObserve} onCheckedChange={checked=>digestMode=checked?'off':null} />
<Radio id="bound-radio-on" state={radioState({label:'Enable digest'})} checked={digestMode==='on'} value="on" name="digest" disabled={radioDisabled} onCheckedRequest={digestObserve} onCheckedChange={checked=>digestMode=checked?'on':null} />
{/if}<button type="submit">Save radios</button><button type="reset">Reset radios</button></form></section>

<ButtonToggleGroup id="bound-toggle-group" state={toggleGroupFixtureState} value={toggleGroupValue}
  onValueRequest={rejectList} onValueChange={value => toggleGroupValue = value} />

<section aria-label="Interactive list example">
 <button onclick={()=>listReject=!listReject}>Reject list changes</button><button onclick={()=>listDisabled=!listDisabled}>Toggle list disabled</button><button onclick={()=>listVisible=!listVisible}>Toggle interactive list</button><button onclick={()=>listSpanish=!listSpanish}>Translate list</button>
 <output aria-label="List current">{listCurrent}</output><output aria-label="Row pressed">{String(rowPressed)}</output><output aria-label="List requests">{listRequests}</output><output aria-label="List accepted">{listAccepted}</output><output aria-label="List secondary">{listSecondary}</output>
 {#if listVisible}
 <InteractiveRow id="bound-interactive-row" state={interactiveRowState({id:'action',label:listSpanish?'Abrir preferencias':'Open preferences',description:listSpanish?'Preferencias locales':'Local preferences',pressed:rowPressed,disabled:listDisabled})} onPressRequest={listObserve} onPress={listAccept}>
 {#snippet secondary()}<button type="button" onclick={()=>listSecondary++}>Row secondary</button>{/snippet}
 </InteractiveRow>
 {#snippet listSecondaryCommand()}<button type="button" onclick={()=>listSecondary++}>List secondary</button>{/snippet}
 <List id="bound-interactive-list" state={listState({label:listSpanish?'Configuración':'Configuration',kind:'navigation',items:[{id:'first',label:listSpanish?'Primera sección':'First section',href:'#first',current:listCurrent==='first',disabled:listDisabled},{id:'second',label:listSpanish?'Segunda sección':'Second section',href:'#second',current:listCurrent==='second',disabled:listDisabled}]})} onPressRequest={listObserve} onPress={listAccept} secondary={{second:listSecondaryCommand}} />
 {/if}
</section>

<section>
 <output aria-label="Tooltip open">{String(tooltipOpen)}</output><output aria-label="Tooltip requests">{tooltipRequests}</output><output aria-label="Tooltip accepted">{tooltipAccepted}</output>
 <button type="button" onclick={()=>tooltipReject=!tooltipReject}>Reject tooltip changes</button><button type="button" onclick={()=>tooltipDisabled=!tooltipDisabled}>Toggle tooltip disabled</button><button type="button" onclick={()=>tooltipVisible=!tooltipVisible}>Toggle tooltip</button><button type="button" onclick={()=>tooltipSpanish=!tooltipSpanish}>Tooltip Spanish</button>
 {#snippet tooltipTrigger()}<Button state={buttonState({label:tooltipSpanish?'Abrir preferencias':'Show preferences'})} />{/snippet}
 {#if tooltipVisible}<Tooltip id="bound-tooltip" lang={tooltipSpanish?'es':'en'} state={tooltipState({content:tooltipSpanish?'Ayuda adicional de la aplicación':'Additional application help',open:tooltipOpen,disabled:tooltipDisabled})} onOpenRequest={tooltipObserve} onOpenChange={tooltipAccept} children={tooltipTrigger} />{/if}
</section>

<section data-vyp-ha-context="standalone" data-vyp-ha-theme={menuSpanish?'dark':'light'}>
 <output aria-label="Menu open">{String(menuOpen)}</output><output aria-label="Menu requests">{menuRequests}</output><output aria-label="Menu accepted">{menuAccepted}</output><output aria-label="Menu selected">{menuSelected}</output><output aria-label="Menu selections">{menuSelections}</output>
 <button type="button" onclick={()=>menuReject=!menuReject}>Reject menu changes</button><button type="button" onclick={()=>menuDisabled=!menuDisabled}>Toggle menu disabled</button><button type="button" onclick={()=>menuVisible=!menuVisible}>Toggle menu</button><button type="button" onclick={()=>menuSpanish=!menuSpanish}>Menu Spanish</button>
 {#if menuVisible}<Menu id="bound-menu" lang={menuSpanish?'es':'en'} state={menuBindingModel(menuSpanish,menuOpen,menuDisabled)} onOpenRequest={menuObserve} onOpenChange={menuAccept} onSelectRequest={menuSelectObserve} onSelect={menuSelect} />{/if}
</section>
<section data-vyp-ha-context="standalone" data-vyp-ha-theme={expansionSpanish?'dark':'light'}>
 <output aria-label="Expansion expanded">{String(expansionExpanded)}</output><output aria-label="Expansion requests">{expansionRequests}</output><output aria-label="Expansion accepted">{expansionAccepted}</output><output aria-label="Expansion secondary">{expansionSecondary}</output>
 <button type="button" onclick={()=>expansionReject=!expansionReject}>Reject expansion changes</button><button type="button" onclick={()=>expansionDisabled=!expansionDisabled}>Toggle expansion disabled</button><button type="button" onclick={()=>expansionVisible=!expansionVisible}>Toggle expansion</button><button type="button" onclick={()=>expansionSpanish=!expansionSpanish}>Expansion Spanish</button>
 {#snippet expansionLeading()}<span>+</span>{/snippet}
 {#snippet expansionActions()}<Button state={buttonState({label:'Expansion secondary action'})} onPress={()=>expansionSecondary++} />{/snippet}
 {#if expansionVisible}<Expansion id="bound-expansion" lang={expansionSpanish?'es':'en'} state={expansionBindingModel(expansionSpanish,expansionExpanded,expansionDisabled)} onExpandedRequest={expansionObserve} onExpandedChange={expansionAccept} leading={expansionLeading} actions={expansionActions}><input aria-label="Expansion draft" value="Draft" /></Expansion>{/if}
</section>

<section data-vyp-ha-context="standalone" data-vyp-ha-theme={compactSpanish?'dark':'light'}>
<output aria-label="Compact selected">{String(compactSelected)}</output><output aria-label="Compact chip requests">{compactRequests}</output><output aria-label="Compact chip accepted">{compactAccepted}</output><output aria-label="Compact removals">{compactRemovals}</output><output aria-label="Compact badge requests">{compactBadgeRequests}</output><output aria-label="Compact badge accepted">{compactBadgeAccepted}</output>
<button type="button" onclick={()=>compactReject=!compactReject}>Reject compact changes</button><button type="button" onclick={()=>compactDisabled=!compactDisabled}>Toggle compact disabled</button><button type="button" onclick={()=>compactVisible=!compactVisible}>Toggle compact components</button><button type="button" onclick={()=>compactSpanish=!compactSpanish}>Compact Spanish</button>
{#if compactVisible}
 <ChipSet aria-label="Compact filters" dir={compactSpanish?'rtl':'ltr'}>
  <Chip id="bound-filter-chip" lang={compactSpanish?'es':'en'} state={compactFilterModel(compactSpanish,compactSelected,compactDisabled)} onRequest={compactObserve} onIntent={compactAccept}/>
  <Chip id="bound-input-chip" lang={compactSpanish?'es':'en'} state={compactInputModel(compactSpanish,compactDisabled)} onRequest={compactObserve} onIntent={compactAccept}/>
 </ChipSet>
 <Badge id="bound-badge" lang={compactSpanish?'es':'en'} state={compactBadgeModel(compactSpanish,compactDisabled)} onPressRequest={compactBadgeObserve} onPress={()=>compactBadgeAccepted++}/>
{/if}
</section>

<section><button type="button" onclick={()=>settingsSpanish=!settingsSpanish}>Settings Spanish</button><button type="button" onclick={()=>settingsVisible=!settingsVisible}>Toggle settings components</button><output aria-label="Settings saved">{settingsSaved}</output><output aria-label="Settings submits">{settingsSubmits}</output>
 <button type="button" onclick={()=>detailsHidden=!detailsHidden}>Toggle dashboard details</button>
 <button type="button" onclick={()=>{cardsOrder=['job','controls'];sectionsOrder=['activity','summary'];}}>Edit dashboard order</button>
 {#snippet shellSidebar()}<a href="#settings-pane">Settings page</a>{/snippet}
 {#snippet floatingAction()}<button type="button">Installed floating action</button>{/snippet}
 {#if settingsVisible}<AppShell id="bound-shell" style="width:320px" state={shellState({title:'App workspace',context:'standalone',drawerOpen:settingsDrawer})}
  sidebar={shellSidebar} floatingActions={floatingAction} onIntent={detail=>settingsDrawer=detail.open}/>{/if}
 {#snippet job()}<Progress state={progressState(settingsSpanish?{label:'Importación',value:3,max:4}:{label:'Import'})}/>{/snippet}
 {#snippet controls()}<button type="button">Import options</button>{/snippet}
 {#snippet activity()}<Sections id="bound-dashboard" style="width:500px" state={installedSectionCards(detailsHidden,cardsOrder,jobInSummary)} cards={jobInSummary ? {controls} : {job,controls}}
  onReorderRequest={event=>cardsOrder=event.detail.items.map(item=>item.id)}/>{/snippet}
 {#snippet heading()}Import summary{/snippet}
 {#snippet summary()}<Sections id="bound-dashboard-summary" state={installedSummaryCards(jobInSummary)} cards={jobInSummary ? {heading,job} : {heading}}/>{/snippet}
 {#if settingsVisible}<SectionsView id="bound-sections-view" style="width:800px" state={installedSectionsView(settingsSpanish,detailsHidden,sectionsOrder)} sections={{activity,summary}}
  onReorderRequest={event=>sectionsOrder=event.detail.items.map(item=>item.id)}
  onTransferRequest={event=>{if(event.detail.cardId==='job')jobInSummary=event.detail.toSectionId==='summary';}}/>{/if}
 {#snippet mainDraft()}<input aria-label="Installed main draft" />{/snippet}
 {#snippet sideDraft()}<input aria-label="Installed sidebar draft" />{/snippet}
 {#if settingsVisible}<div id="sections-sidebar-fixture" hidden><SectionsView id="bound-sections-sidebar" style="width:320px" state={installedSidebarView(activePanel)}
  sections={{main:mainDraft}} sidebar={sideDraft} onPanelChange={event=>activePanel=event.detail.panel}/></div>{/if}
<form onsubmit={settingsSave}>{#if settingsVisible}<SettingsSection id="bound-settings" lang={settingsSpanish?'es':'en'} style="width:800px" state={settingsSectionState({heading:settingsSpanish?'Preferencias de integración':'Integration preferences',description:settingsSpanish?'Solo esta app':'This app only'})}><FormRow state={formRowState({heading:settingsSpanish?'Nombre para mostrar':'Display name',description:settingsName})}><input aria-label="Settings application name" name="application" bind:value={settingsName}/></FormRow><PageActions state={pageActionsState({label:settingsSpanish?'Acciones de preferencias':'Preference actions'})}><button type="submit">Save settings</button></PageActions></SettingsSection>{/if}</form>
{#if settingsVisible}
 <form id="bound-numeric-form" dir={settingsSpanish?'rtl':'ltr'}>
  <NumberField state={setpointState} value={setpoint} defaultValue={2.5} name="setpoint"
   onValueChange={value=>setpoint=value} onValueRequest={event=>{if(event.detail.value===12)event.preventDefault();}} />
  <DateField state={startDateState} value={date} defaultValue="2024-02-28" name="start"
   onValueChange={value=>date=value} onValueRequest={event=>{if(event.detail.value==='2024-03-01')event.preventDefault();}} />
  <TimeField state={startTimeState} value={time} defaultValue="08:05:07.04" name="time"
   onValueChange={value=>time=value} onValueRequest={event=>{if(event.detail.value==='08:59:07.04')event.preventDefault();}} />
  <DateRangeField state={rangeState} value={range} defaultValue={defaultRange} name="window"
   onValueChange={value=>range=value} onValueRequest={event=>{if(event.detail.value?.end.date==='2024-03-02')event.preventDefault();}} />
  <Slider state={brightnessState} value={brightness} defaultValue={35} name="brightness"
   onValueChange={value=>brightness=value} onValueRequest={event=>{if(event.detail.value===25)event.preventDefault();}} />
 </form>
 <DataTable id="bound-data-table" state={table} onIntent={acceptTable}
  onRequest={event=>{if(event.detail.kind==='row-action'&&event.detail.actionId==='edit')event.preventDefault();}}>
  <img {...{slot: 'icon-light-10'}} alt="" src={installedTableIcon} />
  <span {...{slot: 'row-extra-light-10'}}>Calibration</span>
  <span {...{slot: 'cell-power:light-10'}}>12.5 watts</span>
 </DataTable>
 <output aria-label="Installed table action">{tableAction}</output>
 <SearchFilters id="bound-search" style="width:320px" state={search} onRequest={checkSearch} onIntent={acceptSearch}><p>Installed device results</p></SearchFilters>
 {#each pickers as item (item.kind)}
 <Picker state={item} style="width:320px" onRequest={guardInstalledPicker} onIntent={acceptPicker}
   onAddAreaRequest={event=>openInstalledAreaEditor(event,name=>{pickers=acceptInstalledArea(pickers,name);})}/>
 {/each}
 <div id="installed-dashboard-presentation" style="width:320px">
  <Heading state={installedDashboardHeading} onIntent={acceptDashboard}>
   <Badge state={installedDashboardBadge} onPress={()=>{presentation={...presentation,last:'badge'};}} />
  </Heading>
  <Tile state={presentation.tile} onRequest={guardInstalledDashboard} onIntent={acceptDashboard}>
   <button type="button" onclick={()=>{presentation={...presentation,last:'feature'};}}>Tile feature</button>
  </Tile>
  <StateDisplay state={installedDashboardDisplay}/>
  <output aria-label="Dashboard action">{presentation.last}</output>
 </div>
 <Toast id="bound-toast" state={toastState({placement:'inline',open:notice!=='closed',tone:notice==='alert'?'alert':'status',
  message:notice==='alert'?'Settings sync paused.':'Settings synced.',actionLabel:notice==='alert'?'Retry settings':'',dismissLabel:'Close settings notice'})}
  onIntent={detail=>notice=detail.reason==='action'?'status':'closed'} />
{/if}</section>
