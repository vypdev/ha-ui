import {Tooltip} from '@vypdev/ha-ui-angular';
import {tooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import {registerTooltip,type TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
import {InteractiveRow,List} from '@vypdev/ha-ui-angular';
import {interactiveRowState,listState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import type {RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import {ButtonToggleGroup,Radio,RadioGroup} from '@vypdev/ha-ui-angular';
import {toggleGroupFixtureState,rejectList,type ButtonToggleGroupValue} from './toggle-group-model.js';
import {registerButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
import {radioState,radioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import {registerRadioGroup,type RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import type {RadioChangeEvent} from '@vypdev/ha-ui/radio';
import {IconButton} from '@vypdev/ha-ui-angular';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
import {Switch} from '@vypdev/ha-ui-angular';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {registerSwitch,type SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {Component,computed,signal} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {Tabs,TextField,Button,Select,Checkbox,Dialog,Card,Grid,Row,Feedback} from '@vypdev/ha-ui-angular';
import {registerTabs,type NavigationSelectionEvent} from '@vypdev/ha-ui/tabs';
import {FormControl,FormGroup,ReactiveFormsModule} from '@angular/forms';
import {registerField,type FieldValueEvent} from '@vypdev/ha-ui/field';
import {registerButton,type ButtonPressEvent} from '@vypdev/ha-ui/button';
import {registerCheckbox,type CheckboxChangeEvent} from '@vypdev/ha-ui/checkbox';
import {registerSelect,type SelectValueEvent} from '@vypdev/ha-ui/select';
import type {SelectMode,SelectSelection} from '@vypdev/ha-ui/select-contracts';
import {model,fieldModel,actionModel,resetModel,categoryModel,categoryAction,checkModel,checkAction} from './model.js';
import {registerDialog,type DialogRequestEvent} from '@vypdev/ha-ui/dialog';
import {dialogState,type DialogRequestDetail} from '@vypdev/ha-ui/dialog-contracts';
import {registerCard} from '@vypdev/ha-ui/card';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {registerGrid,registerRow} from '@vypdev/ha-ui/layout';
import {gridState,rowState} from '@vypdev/ha-ui/layout-contracts';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
registerSwitch();registerTabs();registerField();registerButton();registerSelect();registerCheckbox();registerDialog();registerCard();registerGrid();registerRow();registerFeedback();
@Component({selector:'fixture-app',standalone:true,imports:[Tabs,TextField,Button,Select,Checkbox,Dialog,Card,Grid,Row,Feedback,ReactiveFormsModule],template:`
  <section [style.--error-color]="dark()?'#f28b82':'#b3261e'" [style.background-color]="dark()?'rgb(20,20,20)':'rgb(255,255,255)'" [style.--divider-color]="dark()?'rgb(66,66,66)':'rgb(224,224,224)'" [style.--primary-text-color]="dark()?'rgb(235,235,235)':'rgb(28,28,28)'" [style.--secondary-text-color]="dark()?'rgb(189,189,189)':'rgb(89,89,89)'" [style.--card-background-color]="dark()?'rgb(20,20,20)':'rgb(255,255,255)'">
    <button (click)="disclosureBusy.set(!disclosureBusy())">Toggle disclosure busy</button><button (click)="disclosureDisabled.set(!disclosureDisabled())">Toggle disclosure disabled</button><button (click)="disclosureReject.set(!disclosureReject())">Reject disclosure</button><button (click)="disclosureVisible.set(!disclosureVisible())">Toggle disclosure mount</button>
    @if(disclosureVisible()){<vyp-ha-button id="bound-disclosure" [state]="disclosureState()" [disabled]="disclosureDisabled()" (pressRequest)="disclosureRequest($event)" (press)="expanded.set(!expanded())" />}
    <section id="bound-details" role="region" aria-label="Integration details" [hidden]="!expanded()"><button>Edit integration details</button></section><output aria-label="Disclosure requests">{{disclosureRequests()}}</output>
    <button (click)="language()">Switch language</button><button (click)="dark.set(!dark())">Toggle theme</button>
    <button (click)="toggleDisabled()">Toggle disabled</button><button (click)="visible.set(!visible())">Toggle component</button>
    <output aria-label="Selection events">{{count()}}</output>
    @if(visible()){<vyp-ha-tabs [state]="state()" (selectionRequest)="select($event)"><button slot="tasks">Add task</button></vyp-ha-tabs>}
    <button (click)="group.controls.task.setValue('Programmatic')">Set field value</button><button (click)="reject.set(!reject())">Reject field changes</button>
    <button (click)="toggleFieldDisabled()">Toggle field disabled</button><button (click)="fieldVisible.set(!fieldVisible())">Toggle field</button>
    <output aria-label="Field model">{{group.controls.task.value}}</output><output aria-label="Field events">{{fieldEvents()}}</output><output aria-label="Saved task">{{saved()}}</output>
    <button (click)="busy.set(!busy())">Toggle button busy</button><button (click)="buttonDisabled.set(!buttonDisabled())">Toggle button disabled</button><button (click)="cancelPress.set(!cancelPress())">Cancel button request</button><button (click)="icons.set(!icons())">Toggle button icons</button><button (click)="buttonVisible.set(!buttonVisible())">Toggle action button</button>
    <output aria-label="Press events">{{presses()}}</output><output aria-label="Accepted presses">{{accepted()}}</output><output aria-label="Submit events">{{submits()}}</output><output aria-label="Button metadata">{{metadata()}}</output>
    <form [formGroup]="group" aria-label="Task form" (ngSubmit)="save($event)">
      @if(fieldVisible()){<vyp-ha-field [state]="fieldState()" name="task" defaultValue="Native baseline" formControlName="task" (valueRequest)="observe($event)" />}
      @if(buttonVisible()){<vyp-ha-button id="bound-submit" [state]="actionState()" type="submit" name="action" value="save" [disabled]="buttonDisabled()" (pressRequest)="press($event)" (press)="accepted.set(accepted()+1)">@if(icons()){<span slot="leading">+</span>}</vyp-ha-button>}<vyp-ha-button [state]="resetState" type="reset" />
    </form>
    <vyp-ha-feedback id="bound-feedback" [state]="taskFeedback()"><button slot="action" (click)="feedbackReady.set(true)">Continue after feedback</button></vyp-ha-feedback>
    <vyp-ha-grid id="bound-layout" [state]="taskGrid()" style="width:480px"><div role="list">
      <vyp-ha-row [state]="taskRow()"><button slot="trailing" (click)="layoutReviewed.set(true)">Review list row</button></vyp-ha-row></div></vyp-ha-grid>
    <button (click)="cardVisible.set(!cardVisible())">Toggle task card</button>
    @if(cardVisible()){<vyp-ha-card id="bound-card" [state]="taskCard()"><p>Check the shared shopping list.</p>
      @if(!cardReviewed()){<button slot="actions" (click)="cardReviewed.set(true)">Review card task</button>}</vyp-ha-card>}
    <button (click)="showDialog()">Open task dialog</button><button (click)="dialogReject.set(!dialogReject())">Toggle confirmation rejection</button>
    <output aria-label="Dialog action">{{dialogAction()}}</output><output aria-label="Dialog requests">{{dialogRequests()}}</output>
    @if(dialogMounted()){<vyp-ha-dialog id="bound-dialog" [state]="taskDialog" [open]="dialogOpen()" (dialogRequest)="requestDialog($event)" (dialogAction)="acceptDialog($event)">
      <p>Task details</p><button (click)="dialogOpen.set(false);dialogMounted.set(false)">Remove task dialog</button></vyp-ha-dialog>}
    <button (click)="categoryMode()">Toggle category mode</button><button (click)="categoryGroup().controls.category.setValue(categoryMultiple()?['1',false]:false)">Set category value</button><button (click)="categoryGroup().controls.category.setValue(categoryMultiple()?[]:null)">Clear category</button><button (click)="categoryReject.set(!categoryReject())">Reject category changes</button><button (click)="categoryDisabledToggle()">Toggle category disabled</button><button (click)="categoryAvailable.set(!categoryAvailable())">Toggle category options</button><button (click)="categoryVisible.set(!categoryVisible())">Toggle category</button><button (click)="categoryPresentation.set('dropdown')">Use category dropdown</button><button (click)="categoryPresentation.set('list')">Use category list</button>
    <output aria-label="Category model">{{categoryJson()}}</output><output aria-label="Category events">{{categoryEvents()}}</output><output aria-label="Saved categories">{{categorySaved()}}</output><output aria-label="Category submits">{{categorySubmits()}}</output>
    <form ngNativeValidate [formGroup]="categoryGroup()" aria-label="Category form" (ngSubmit)="categorySave($event)">
     @if(categoryVisible()){<vyp-ha-select id="bound-category" [state]="categoryState()" name="category" [defaultValue]="categoryMultiple()?[1,false]:1" formControlName="category" (valueRequest)="categoryRequest($event)" />}
     <vyp-ha-button [state]="categorySaveState()" type="submit" /><vyp-ha-button [state]="categoryResetState()" type="reset" />
    </form>
    <button (click)="checkGroup.controls.notify.setValue(true);mixed.set(false)">Set checked</button><button (click)="mixed.set(!mixed())">Toggle partial</button><button (click)="checkReject.set(!checkReject())">Reject check changes</button><button (click)="checkDisabledToggle()">Toggle check disabled</button><button (click)="checkPayload.set(!checkPayload())">Toggle check payload</button><button (click)="checkVisible.set(!checkVisible())">Toggle checkbox</button>
    <output aria-label="Checkbox model">{{checkGroup.controls.notify.value}}</output><output aria-label="Checkbox events">{{checkEvents()}}</output><output aria-label="Saved checkbox">{{checkSaved()}}</output><output aria-label="Checkbox submits">{{checkSubmits()}}</output>
    <form ngNativeValidate [formGroup]="checkGroup" aria-label="Checkbox form" (ngSubmit)="checkSave($event)">
      @if(checkVisible()){<vyp-ha-checkbox id="bound-checkbox" [state]="checkState()" name="notify" [value]="checkPayload()?'confirmed':'on'" formControlName="notify" (checkedRequest)="checkRequest($event)" />}
      <vyp-ha-button [state]="checkSaveState()" type="submit" /><vyp-ha-button [state]="checkResetState()" type="reset" />
    </form>
  </section>`})
class Consumer {
  expanded=signal(false);disclosureBusy=signal(false);disclosureDisabled=signal(false);disclosureReject=signal(false);disclosureVisible=signal(true);disclosureRequests=signal(0);
  disclosureState=computed(()=>buttonState({label:'Extra details',expanded:this.expanded(),controlsId:'bound-details',loading:this.disclosureBusy()}));
  disclosureRequest(event:ButtonPressEvent){this.disclosureRequests.update(count=>count+1);if(this.disclosureReject())event.preventDefault();}
  state=signal(model());spanish=signal(false);dark=signal(false);disabled=signal(false);visible=signal(true);count=signal(0);
  group=new FormGroup({task:new FormControl('Kitchen',{nonNullable:true})});fieldVisible=signal(true);reject=signal(false);fieldEvents=signal(0);saved=signal('');fieldState=computed(()=>fieldModel(this.spanish()));
  busy=signal(false);buttonDisabled=signal(false);buttonVisible=signal(true);cancelPress=signal(false);icons=signal(true);presses=signal(0);accepted=signal(0);submits=signal(0);metadata=signal(false);actionState=computed(()=>actionModel(this.spanish(),this.busy()));resetState=resetModel();
  press(event:ButtonPressEvent){this.presses.update(count=>count+1);if(this.cancelPress())event.preventDefault();}
  cardReviewed=signal(false);cardVisible=signal(true);
  layoutReviewed=signal(false);
  feedbackReady=signal(false);
  taskFeedback=computed(()=>feedbackState(this.feedbackReady()?{kind:'empty',title:'No tasks yet'}:{kind:'notice',tone:'error',title:'Unable to load tasks',message:'Try loading the list again.'}));
  taskGrid=computed(()=>gridState({columns:this.layoutReviewed()?2:3,minColumnWidth:150,label:this.layoutReviewed()?'Reviewed layout':'Household layout'}));
  taskRow=computed(()=>rowState({label:this.layoutReviewed()?'Reviewed supplies':'Inspect supplies',description:'Shopping list'}));
  taskCard=computed(()=>cardState({title:this.cardReviewed()?'Reviewed tasks':'Household tasks',headingLevel:this.cardReviewed()?3:2,raised:this.cardReviewed(),actionsLayout:'settings'}));
  taskDialog=dialogState({title:'Review household task',description:'Review the task before making changes.',confirmLabel:'Confirm task'});
  dialogOpen=signal(false);dialogMounted=signal(true);dialogReject=signal(false);dialogAction=signal('');dialogRequests=signal(0);
  showDialog(){this.dialogMounted.set(true);this.dialogAction.set('');this.dialogOpen.set(true);}
  requestDialog(event:DialogRequestEvent){this.dialogRequests.update(count=>count+1);if(this.dialogReject()&&event.detail.action==='confirm')event.preventDefault();}
  acceptDialog({action}:DialogRequestDetail){this.dialogAction.set(action);this.dialogOpen.set(false);}
  categoryGroup=signal(new FormGroup({category:new FormControl<SelectSelection>(1,{nonNullable:true})}));categoryMultiple=signal(false);categoryPresentation=signal<SelectMode>('auto');categoryDisabled=signal(false);categoryVisible=signal(true);categoryReject=signal(false);categoryAvailable=signal(true);categoryEvents=signal(0);categorySaved=signal('');categorySubmits=signal(0);categoryJson=()=>JSON.stringify(this.categoryGroup().controls.category.value);categoryState=computed(()=>categoryModel(this.spanish(),this.categoryMultiple(),this.categoryAvailable(),this.categoryPresentation()));categorySaveState=computed(()=>categoryAction(this.spanish()));categoryResetState=computed(()=>categoryAction(this.spanish(),true));
  checkGroup=new FormGroup({notify:new FormControl(false,{nonNullable:true})});mixed=signal(true);checkDisabled=signal(false);checkVisible=signal(true);checkReject=signal(false);checkPayload=signal(false);checkEvents=signal(0);checkSaved=signal('');checkSubmits=signal(0);checkState=computed(()=>checkModel(this.spanish(),this.mixed()));checkSaveState=computed(()=>checkAction(this.spanish()));checkResetState=computed(()=>checkAction(this.spanish(),true));
  checkDisabledToggle(){this.checkDisabled.set(!this.checkDisabled());const control=this.checkGroup.controls.notify;if(this.checkDisabled())control.disable();else control.enable();}
  checkRequest(event:CheckboxChangeEvent){if(event.detail.reason==='reset'){const host=event.currentTarget as HTMLElement;host.dataset.angularResetModels=JSON.stringify([...JSON.parse(host.dataset.angularResetModels??'[]'),this.checkGroup.controls.notify.value]);}this.checkEvents.update(count=>count+1);if(this.checkReject())event.preventDefault();else this.mixed.set(false);}
  checkSave(event:Event){event.preventDefault();this.checkSaved.set(JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]));this.checkSubmits.update(count=>count+1);}
  categoryMode(){this.categoryMultiple.set(!this.categoryMultiple());this.categoryGroup.set(new FormGroup({category:new FormControl<SelectSelection>(this.categoryMultiple()?[1,false]:1,{nonNullable:true})}));this.categoryDisabled.set(false);}
  categoryDisabledToggle(){this.categoryDisabled.set(!this.categoryDisabled());const control=this.categoryGroup().controls.category;if(this.categoryDisabled())control.disable();else control.enable();}
  categoryRequest(event:SelectValueEvent){this.categoryEvents.update(count=>count+1);if(this.categoryReject())event.preventDefault();}
  categorySave(event:Event){event.preventDefault();this.categorySaved.set(JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]));this.categorySubmits.update(count=>count+1);}
  observe(event:FieldValueEvent){this.fieldEvents.update(count=>count+1);if(this.reject())event.preventDefault();}
  toggleFieldDisabled(){const control=this.group.controls.task;if(control.disabled)control.enable();else control.disable();}
  save(event:Event){event.preventDefault();const form=event.currentTarget as HTMLFormElement;if(form.reportValidity()){this.saved.set(JSON.stringify([...new FormData(form,(event as SubmitEvent).submitter)]));this.submits.update(count=>count+1);this.metadata.set((event as SubmitEvent).submitter===form.querySelector('vyp-ha-button')!.submitter);}}
  select(event:NavigationSelectionEvent){event.preventDefault();this.state.set(model(this.spanish(),event.detail.id,this.disabled()));this.count.update(value=>value+1);}
  language(){this.spanish.set(!this.spanish());this.state.set(model(this.spanish(),this.state().selected!,this.disabled()));}
  toggleDisabled(){this.disabled.set(!this.disabled());this.state.set(model(this.spanish(),'overview',this.disabled()));}
}
void bootstrapApplication(Consumer);

@Component({selector:'switch-fixture',standalone:true,imports:[Switch,ReactiveFormsModule],template:`
 <section><button (click)="reject.set(!reject())">Reject switch changes</button><button (click)="toggleDisabled()">Toggle switch disabled</button><button (click)="visible.set(!visible())">Toggle switch</button>
 <output aria-label="Switch model">{{group.controls.alerts.value}}</output><output aria-label="Switch events">{{events()}}</output><output aria-label="Saved switch">{{saved()}}</output>
 <form ngNativeValidate [formGroup]="group" (ngSubmit)="save($event)">@if(visible()){<vyp-ha-switch id="bound-switch" [state]="state" name="alerts" formControlName="alerts" (checkedRequest)="observe($event)" />}<button type="submit">Save switch</button><button type="reset">Reset switch</button></form></section>`})
class SwitchFixture{
 group=new FormGroup({alerts:new FormControl(false,{nonNullable:true})});state=switchState({label:'Enable household alerts',required:true});reject=signal(false);visible=signal(true);events=signal(0);saved=signal('');
 observe(event:SwitchChangeEvent){this.events.update(count=>count+1);if(this.reject())event.preventDefault();}
 toggleDisabled(){const control=this.group.controls.alerts;if(control.disabled)control.enable();else control.disable();}
 save(event:Event){event.preventDefault();this.saved.set(JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]));}
}
document.body.append(document.createElement('switch-fixture'));void bootstrapApplication(SwitchFixture);

registerIconButton();
@Component({selector:'icon-fixture',standalone:true,imports:[IconButton],template:`
 <section><button (click)="reject.set(!reject())">Reject icon changes</button><button (click)="disabled.set(!disabled())">Toggle icon disabled</button><button (click)="busy.set(!busy())">Toggle icon busy</button><button (click)="visible.set(!visible())">Toggle icon</button>
 <output aria-label="Icon model">{{pressed()}}</output><output aria-label="Icon requests">{{requests()}}</output><output aria-label="Icon accepted">{{accepted()}}</output><output aria-label="Icon submits">{{submits()}}</output><output aria-label="Saved icon">{{saved()}}</output><output aria-label="Icon submitter">{{metadata()}}</output>
 <form aria-label="Icon action form" (submit)="save($event)">@if(visible()){<vyp-ha-icon-button id="bound-icon-button" [state]="state()" type="submit" name="action" value="pin" [disabled]="disabled()" (pressRequest)="observe($event)" (press)="accept()"><svg slot="leading" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19 11H13V5H11V11H5V13H11V19H13V13H19Z" /></svg></vyp-ha-icon-button>}</form></section>`})
class IconFixture{
 pressed=signal(false);disabled=signal(false);busy=signal(false);reject=signal(false);visible=signal(true);requests=signal(0);accepted=signal(0);submits=signal(0);saved=signal('');metadata=signal(false);state=computed(()=>iconButtonState({label:'Pin item',pressed:this.pressed(),loading:this.busy()}));
 observe(event:ButtonPressEvent){this.requests.update(v=>v+1);if(this.reject())event.preventDefault();}
 accept(){this.accepted.update(v=>v+1);this.pressed.update(v=>!v);}
 save(event:Event){event.preventDefault();const form=event.currentTarget as HTMLFormElement,submitter=(event as SubmitEvent).submitter as HTMLButtonElement;this.saved.set(JSON.stringify([...new FormData(form,submitter)]));this.metadata.set(submitter===form.querySelector('vyp-ha-icon-button')!.submitter);this.submits.update(v=>v+1);}
}
document.body.append(document.createElement('icon-fixture'));void bootstrapApplication(IconFixture);

registerRadioGroup();
@Component({selector:'radio-fixture',standalone:true,imports:[Radio,RadioGroup,ReactiveFormsModule],template:`
 <section><button (click)="reject.set(!reject())">Reject radio changes</button><button (click)="toggleDisabled()">Toggle radio disabled</button><button (click)="visible.set(!visible())">Toggle radios</button>
 <output aria-label="Radio model">{{json(group.controls.mode.value)}}</output><output aria-label="Digest model">{{json(group.controls.digest.value)}}</output><output aria-label="Radio events">{{events()}}</output><output aria-label="Digest events">{{digestEvents()}}</output><output aria-label="Saved radios">{{saved()}}</output>
 <form ngNativeValidate [formGroup]="group" aria-label="Radio form" (submit)="save($event)">@if(visible()){
 <vyp-ha-radio-group id="bound-radio-group" [state]="state" name="mode" formControlName="mode" (valueRequest)="observe($event)" />
 <vyp-ha-radio id="bound-radio-off" [state]="off" name="digest" value="off" formControlName="digest" (checkedRequest)="digestObserve($event)" />
 <vyp-ha-radio id="bound-radio-on" [state]="on" name="digest" value="on" formControlName="digest" (checkedRequest)="digestObserve($event)" />
 }<button type="submit">Save radios</button><button type="reset">Reset radios</button></form></section>`})
class RadioFixture{
 group=new FormGroup({mode:new FormControl<RadioSelection>(null),digest:new FormControl<string|null>(null)});state=radioGroupState({label:'Notification mode',required:true,appearance:'cards',columns:2,options:[{label:'Quiet',value:false,description:'No alerts'},{label:'Mentions',value:1},{label:'All',value:'all'}]});off=radioState({label:'Disable digest'});on=radioState({label:'Enable digest'});reject=signal(false);visible=signal(true);events=signal(0);digestEvents=signal(0);saved=signal('');
 json(value:unknown){return JSON.stringify(value);}
 observe(event:RadioValueEvent){this.events.update(n=>n+1);if(this.reject())event.preventDefault();}
 digestObserve(event:RadioChangeEvent){this.digestEvents.update(n=>n+1);if(this.reject())event.preventDefault();}
 toggleDisabled(){if(this.group.disabled)this.group.enable();else this.group.disable();}
 save(event:Event){event.preventDefault();this.saved.set(JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]));}
}
document.body.append(document.createElement('radio-fixture'));void bootstrapApplication(RadioFixture);

registerButtonToggleGroup();
@Component({
  selector:'toggle-group-fixture',
  standalone:true,
  imports:[ButtonToggleGroup],
  template:'<vyp-ha-button-toggle-group id="bound-toggle-group" [state]="state" [(value)]="value" (valueRequest)="rejectList($event)" />',
})
class ToggleGroupFixture {
  state = toggleGroupFixtureState;
  value: ButtonToggleGroupValue = 1;
  rejectList = rejectList;
}
document.body.append(document.createElement('toggle-group-fixture'));
void bootstrapApplication(ToggleGroupFixture);

registerList();
@Component({selector:'list-fixture',standalone:true,imports:[InteractiveRow,List],template:`
 <section><button (click)="reject.set(!reject())">Reject list changes</button><button (click)="disabled.set(!disabled())">Toggle list disabled</button><button (click)="visible.set(!visible())">Toggle interactive list</button><button (click)="spanish.set(!spanish())">Translate list</button>
 <output aria-label="List current">{{current()}}</output><output aria-label="Row pressed">{{pressed()}}</output><output aria-label="List requests">{{requests()}}</output><output aria-label="List accepted">{{accepted()}}</output><output aria-label="List secondary">{{secondary()}}</output>
 @if(visible()){
 <vyp-ha-interactive-row id="bound-interactive-row" [state]="row()" (pressRequest)="observe($event)" (press)="accept($event)"><button slot="secondary" type="button" (click)="secondary.set(secondary()+1)">Row secondary</button></vyp-ha-interactive-row>
 <vyp-ha-list id="bound-interactive-list" [state]="list()" (pressRequest)="observe($event)" (press)="accept($event)"><button slot="secondary-second" type="button" (click)="secondary.set(secondary()+1)">List secondary</button></vyp-ha-list>
 }</section>`})
class ListFixture{
 current=signal('first');pressed=signal(false);reject=signal(false);disabled=signal(false);visible=signal(true);spanish=signal(false);requests=signal(0);accepted=signal(0);secondary=signal(0);
 row=computed(()=>interactiveRowState({id:'action',label:this.spanish()?'Abrir preferencias':'Open preferences',description:this.spanish()?'Preferencias locales':'Local preferences',pressed:this.pressed(),disabled:this.disabled()}));
 list=computed(()=>listState({label:this.spanish()?'Configuración':'Configuration',kind:'navigation',items:[{id:'first',label:this.spanish()?'Primera sección':'First section',href:'#first',current:this.current()==='first',disabled:this.disabled()},{id:'second',label:this.spanish()?'Segunda sección':'Second section',href:'#second',current:this.current()==='second',disabled:this.disabled()}]}));
 observe(event:RowPressEvent){this.requests.update(v=>v+1);if(this.reject())event.preventDefault();}
 accept(detail:RowPressDetail){this.accepted.update(v=>v+1);if(detail.kind==='action')this.pressed.update(v=>!v);else this.current.set(detail.id);}
}
document.body.append(document.createElement('list-fixture'));void bootstrapApplication(ListFixture);

registerTooltip();
@Component({selector:'tooltip-fixture',standalone:true,imports:[Tooltip,Button],template:`
 <output aria-label="Tooltip open">{{open()}}</output><output aria-label="Tooltip requests">{{requests()}}</output><output aria-label="Tooltip accepted">{{accepted()}}</output>
 <button type="button" (click)="reject.set(!reject())">Reject tooltip changes</button><button type="button" (click)="disabled.set(!disabled())">Toggle tooltip disabled</button><button type="button" (click)="visible.set(!visible())">Toggle tooltip</button><button type="button" (click)="spanish.set(!spanish())">Tooltip Spanish</button>
 @if(visible()){<vyp-ha-tooltip id="bound-tooltip" [attr.lang]="spanish()?'es':'en'" [state]="help()" (openRequest)="observe($event)" (openChange)="accept($event)"><vyp-ha-button [state]="button()" /></vyp-ha-tooltip>}
`})
class TooltipFixture{
 open=signal(false);reject=signal(false);disabled=signal(false);visible=signal(true);spanish=signal(false);requests=signal(0);accepted=signal(0);
 help=computed(()=>tooltipState({content:this.spanish()?'Ayuda adicional de la aplicación':'Additional application help',open:this.open(),disabled:this.disabled()}));button=computed(()=>buttonState({label:this.spanish()?'Abrir preferencias':'Show preferences'}));
 observe(event:TooltipRequestEvent){this.requests.update(v=>v+1);if(this.reject())event.preventDefault();}accept(detail:TooltipRequestDetail){this.accepted.update(v=>v+1);this.open.set(detail.open);}
}
document.body.append(document.createElement('tooltip-fixture'));void bootstrapApplication(TooltipFixture);

import {Menu,Expansion} from '@vypdev/ha-ui-angular';

import {menuBindingModel,expansionBindingModel} from './model.js';
import {registerMenu,type MenuRequestEvent,type MenuSelectEvent} from '@vypdev/ha-ui/menu';
import type {MenuRequestDetail,MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import {registerExpansion,type ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
import type {ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
registerMenu();registerExpansion();

@Component({selector:'menu-fixture',standalone:true,imports:[Menu],template:`
 <section data-vyp-ha-context="standalone" [attr.data-vyp-ha-theme]="spanish()?'dark':'light'">
 <output aria-label="Menu open">{{open()}}</output><output aria-label="Menu requests">{{requests()}}</output><output aria-label="Menu accepted">{{accepted()}}</output><output aria-label="Menu selected">{{selected()}}</output><output aria-label="Menu selections">{{selections()}}</output>
 <button type="button" (click)="reject.set(!reject())">Reject menu changes</button><button type="button" (click)="disabled.set(!disabled())">Toggle menu disabled</button><button type="button" (click)="visible.set(!visible())">Toggle menu</button><button type="button" (click)="spanish.set(!spanish())">Menu Spanish</button>
 @if(visible()){<vyp-ha-menu id="bound-menu" [attr.lang]="spanish()?'es':'en'" [state]="menu()" (openRequest)="observe($event)" (openChange)="accept($event)" (selectRequest)="selectObserve($event)" (select)="select($event)" />}
 </section>`})
class MenuFixture{
 open=signal(false);reject=signal(false);disabled=signal(false);visible=signal(true);spanish=signal(false);requests=signal(0);accepted=signal(0);selected=signal('');selections=signal(0);menu=computed(()=>menuBindingModel(this.spanish(),this.open(),this.disabled()));
 observe(event:MenuRequestEvent){this.requests.update(v=>v+1);if(this.reject())event.preventDefault();}accept(detail:MenuRequestDetail){this.accepted.update(v=>v+1);this.open.set(detail.open);}selectObserve(event:MenuSelectEvent){this.selections.update(v=>v+1);if(this.reject())event.preventDefault();}select(detail:MenuSelectDetail){this.selected.set(JSON.stringify(detail));}
}
document.body.append(document.createElement('menu-fixture'));void bootstrapApplication(MenuFixture);
@Component({selector:'expansion-fixture',standalone:true,imports:[Expansion,Button],template:`
 <section data-vyp-ha-context="standalone" [attr.data-vyp-ha-theme]="spanish()?'dark':'light'">
 <output aria-label="Expansion expanded">{{expanded()}}</output><output aria-label="Expansion requests">{{requests()}}</output><output aria-label="Expansion accepted">{{accepted()}}</output><output aria-label="Expansion secondary">{{secondary()}}</output>
 <button type="button" (click)="reject.set(!reject())">Reject expansion changes</button><button type="button" (click)="disabled.set(!disabled())">Toggle expansion disabled</button><button type="button" (click)="visible.set(!visible())">Toggle expansion</button><button type="button" (click)="spanish.set(!spanish())">Expansion Spanish</button>
 @if(visible()){<vyp-ha-expansion id="bound-expansion" [attr.lang]="spanish()?'es':'en'" [state]="expansion()" (expandedRequest)="observe($event)" (expandedChange)="accept($event)"><span slot="leading-icon">+</span><input aria-label="Expansion draft" value="Draft" /><vyp-ha-button slot="actions" [state]="secondaryState" (press)="secondary.set(secondary()+1)" /></vyp-ha-expansion>}
 </section>`})
class ExpansionFixture{
 expanded=signal(false);reject=signal(false);disabled=signal(false);visible=signal(true);spanish=signal(false);requests=signal(0);accepted=signal(0);secondary=signal(0);expansion=computed(()=>expansionBindingModel(this.spanish(),this.expanded(),this.disabled()));secondaryState=buttonState({label:'Expansion secondary action'});
 observe(event:ExpansionRequestEvent){this.requests.update(v=>v+1);if(this.reject())event.preventDefault();}accept(detail:ExpansionRequestDetail){this.accepted.update(v=>v+1);this.expanded.set(detail.expanded);}
}
document.body.append(document.createElement('expansion-fixture'));void bootstrapApplication(ExpansionFixture);

import type {ChipRequestEvent} from '@vypdev/ha-ui/chip';
import {registerChipSet} from '@vypdev/ha-ui/chip-set';
import {registerBadge,type BadgeRequestEvent} from '@vypdev/ha-ui/badge';
import type {ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import {compactFilterModel,compactInputModel,compactBadgeModel} from './model.js';
registerChipSet();registerBadge();

import {Chip,ChipSet,Badge} from '@vypdev/ha-ui-angular';
@Component({selector:'compact-fixture',standalone:true,imports:[Chip,ChipSet,Badge],template:`
<section data-vyp-ha-context="standalone" [attr.data-vyp-ha-theme]="spanish()?'dark':'light'">
<output aria-label="Compact selected">{{selected()}}</output><output aria-label="Compact chip requests">{{requests()}}</output><output aria-label="Compact chip accepted">{{accepted()}}</output><output aria-label="Compact removals">{{removals()}}</output><output aria-label="Compact badge requests">{{badgeRequests()}}</output><output aria-label="Compact badge accepted">{{badgeAccepted()}}</output>
<button type="button" (click)="toggleReject()">Reject compact changes</button><button type="button" (click)="toggleDisabled()">Toggle compact disabled</button><button type="button" (click)="toggleVisible()">Toggle compact components</button><button type="button" (click)="toggleSpanish()">Compact Spanish</button>
@if(visible()){
<vyp-ha-chip-set aria-label="Compact filters" [attr.dir]="spanish()?'rtl':'ltr'">
<vyp-ha-chip id="bound-filter-chip" [attr.lang]="spanish()?'es':'en'" [state]="filter()" (request)="observe($event)" (intent)="accept($event)"></vyp-ha-chip>
<vyp-ha-chip id="bound-input-chip" [attr.lang]="spanish()?'es':'en'" [state]="input()" (request)="observe($event)" (intent)="accept($event)"></vyp-ha-chip>
</vyp-ha-chip-set>
<vyp-ha-badge id="bound-badge" [attr.lang]="spanish()?'es':'en'" [state]="badge()" (pressRequest)="badgeObserve($event)" (press)="badgeAccept()"></vyp-ha-badge>
}</section>`})
class CompactFixture{
 readonly selected=signal(false);readonly reject=signal(false);readonly disabled=signal(false);readonly visible=signal(true);readonly spanish=signal(false);readonly requests=signal(0);readonly accepted=signal(0);readonly removals=signal(0);readonly badgeRequests=signal(0);readonly badgeAccepted=signal(0);
 readonly filter=computed(()=>compactFilterModel(this.spanish(),this.selected(),this.disabled()));readonly input=computed(()=>compactInputModel(this.spanish(),this.disabled()));readonly badge=computed(()=>compactBadgeModel(this.spanish(),this.disabled()));
 observe(event:ChipRequestEvent){this.requests.update(v=>v+1);if(this.reject())event.preventDefault();}accept(detail:ChipIntent){this.accepted.update(v=>v+1);if(detail.kind==='select')this.selected.set(detail.selected);if(detail.kind==='remove')this.removals.update(v=>v+1);}badgeObserve(event:BadgeRequestEvent){this.badgeRequests.update(v=>v+1);if(this.reject())event.preventDefault();}badgeAccept(){this.badgeAccepted.update(v=>v+1);}
 toggleReject(){this.reject.update(v=>!v);}toggleDisabled(){this.disabled.update(v=>!v);}toggleVisible(){this.visible.update(v=>!v);}toggleSpanish(){this.spanish.update(v=>!v);}
}
const compactTarget=document.createElement('compact-fixture');document.body.append(compactTarget);await bootstrapApplication(CompactFixture);

import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
import {registerSettingsSection,registerFormRow,registerPageActions} from '@vypdev/ha-ui/settings';
registerSettingsSection();registerFormRow();registerPageActions();

import {progressState} from '@vypdev/ha-ui';
import {registerSections,registerSectionsView,type SectionCardsReorderEvent,type SectionsReorderEvent,type SectionCardTransferEvent} from '@vypdev/ha-ui/sections';
import {registerProgress} from '@vypdev/ha-ui/progress';
registerSections();registerSectionsView();registerProgress();
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import {registerAppShell} from '@vypdev/ha-ui/shell';
registerAppShell();
import {SettingsSection,FormRow,PageActions,Sections,SectionsView,Progress,AppShell,DataTable,SearchFilters,Picker,Heading,StateDisplay,Tile,DateField,DateRangeField,TimeField,NumberField,Slider,Toast} from '@vypdev/ha-ui-angular';
import {dateFieldState,dateRangeFieldState,dateRangeValue,timeFieldState,numberFieldState,sliderState,toastState,type DateFieldValue,type TimeFieldValue,type DateRangeValue} from '@vypdev/ha-ui';
import {registerDateField,type DateFieldEvent} from '@vypdev/ha-ui/date-field';
import type {PickerIntent} from '@vypdev/ha-ui/picker-contracts';
import type {DashboardIntent} from '@vypdev/ha-ui/dashboard-contracts';
import {registerCoverControls} from '@vypdev/ha-ui/cover-controls';
import {registerHeading,registerStateDisplay,registerTile} from '@vypdev/ha-ui/dashboard';
import type {SectionsViewPanel} from '@vypdev/ha-ui/sections-contracts';
import {installedDashboard,installedDashboardDisplay,installedDashboardHeading,installedDashboardBadge,installedSectionsView,installedSidebarView,installedSectionCards,installedSummaryCards,acceptInstalledDashboard,guardInstalledDashboard} from './dashboard-fixture.js';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {installedPickers,acceptInstalledArea,acceptInstalledPicker,guardInstalledPicker,openInstalledAreaEditor} from './picker-fixture.js';
import type {AreaPickerAddEvent} from '@vypdev/ha-ui/picker';
import {registerSearchFilters,type SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
import type {SearchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
import {installedSearch,acceptInstalledSearch} from './search-filters-fixture.js';
import {registerDataTable,type DataTableEvent} from '@vypdev/ha-ui/data-table';
import type {DataTableIntent} from '@vypdev/ha-ui/data-table-contracts';
import {installedTable,installedTableIcon,applyInstalledTable} from './data-table-fixture.js';
import {registerDateRangeField,type DateRangeEvent} from '@vypdev/ha-ui/date-range-field';
import {registerTimeField,type TimeFieldEvent} from '@vypdev/ha-ui/time-field';
import {registerNumberField,type NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import {registerSlider,type SliderEvent} from '@vypdev/ha-ui/slider';
import {registerToast} from '@vypdev/ha-ui/toast';
registerDateField();registerDateRangeField();registerDataTable();registerSearchFilters();registerPicker();registerHeading();registerStateDisplay();registerTile();registerCoverControls();registerTimeField();registerNumberField();registerSlider();registerToast();
@Component({selector:'settings-fixture',standalone:true,imports:[SettingsSection,FormRow,PageActions,Sections,SectionsView,Progress,AppShell,DataTable,SearchFilters,Picker,Heading,StateDisplay,Tile,Badge,DateField,DateRangeField,TimeField,NumberField,Slider,Toast,ReactiveFormsModule],template:`
<section><button type="button" (click)="spanish.set(!spanish())">Settings Spanish</button><button type="button" (click)="visible.set(!visible())">Toggle settings components</button><output aria-label="Settings saved">{{saved()}}</output><output aria-label="Settings submits">{{submits()}}</output>
<button type="button" (click)="detailsHidden.set(!detailsHidden())">Toggle dashboard details</button>
<button type="button" (click)="editDashboardOrder()">Edit dashboard order</button>
@if(visible()){<vyp-ha-app-shell id="bound-shell" style="width:320px" [state]="shell()" (intent)="drawerOpen.set($event.open)">
 <a slot="sidebar" href="#settings-pane">Settings page</a>
 <button type="button" slot="floating-actions">Installed floating action</button>
 </vyp-ha-app-shell>}
@if(visible()){<vyp-ha-sections-view id="bound-sections-view" style="width:800px" [state]="dashboardView()" (reorderRequest)="reorderSections($event)" (transferRequest)="transferCard($event)">
 <vyp-ha-sections slot="activity" id="bound-dashboard" style="width:500px" [state]="dashboard()" (reorderRequest)="reorderCards($event)">
 @if(!jobInSummary()){<div slot="job"><vyp-ha-progress [state]="progress()"></vyp-ha-progress></div>}
 <button slot="controls" type="button">Import options</button>
</vyp-ha-sections>
<vyp-ha-sections id="bound-dashboard-summary" slot="summary" [state]="summaryCards()">
 <div slot="heading">Import summary</div>
 @if(jobInSummary()){<div slot="job"><vyp-ha-progress [state]="progress()"></vyp-ha-progress></div>}
</vyp-ha-sections></vyp-ha-sections-view>
<div id="sections-sidebar-fixture" hidden><vyp-ha-sections-view id="bound-sections-sidebar" style="width:320px" [state]="sidebarView()" (panelChange)="activePanel.set($event.detail.panel)">
  <input slot="main" aria-label="Installed main draft" />
  <input slot="dashboard-side" aria-label="Installed sidebar draft" />
</vyp-ha-sections-view></div>}
<form (submit)="save($event)">@if(visible()){<vyp-ha-settings-section id="bound-settings" [attr.lang]="spanish()?'es':'en'" style="width:800px" [state]="section()"><vyp-ha-form-row [state]="row()"><input aria-label="Settings application name" name="application" [value]="name()" (input)="edit($event)" /></vyp-ha-form-row><vyp-ha-page-actions [state]="actions()"><button type="submit">Save settings</button></vyp-ha-page-actions></vyp-ha-settings-section>}</form>
@if(visible()){<form id="bound-numeric-form" [attr.dir]="spanish()?'rtl':'ltr'" [formGroup]="numeric">
 <vyp-ha-number-field [state]="setpointState" [defaultValue]="2.5" name="setpoint" formControlName="setpoint" (valueRequest)="checkSetpoint($event)" />
 <vyp-ha-date-field [state]="startDateState" defaultValue="2024-02-28" name="start" formControlName="start" (valueRequest)="checkDate($event)" />
 <vyp-ha-time-field [state]="startTimeState" defaultValue="08:05:07.04" name="time" formControlName="time" (valueRequest)="checkTime($event)" />
 <vyp-ha-date-range-field [state]="rangeState" [defaultValue]="defaultRange" name="window" formControlName="window" (valueRequest)="checkRange($event)" />
 <vyp-ha-slider [state]="brightnessState" [defaultValue]="35" name="brightness" formControlName="brightness" (valueRequest)="checkBrightness($event)" />
</form><vyp-ha-data-table id="bound-data-table" [state]="table()" (request)="checkTable($event)" (intent)="acceptTable($event)">
<img slot="icon-light-10" alt="" [src]="tableIcon" /><span slot="row-extra-light-10">Calibration</span><span slot="cell-power:light-10">12.5 watts</span></vyp-ha-data-table>
<output aria-label="Installed table action">{{tableAction()}}</output><vyp-ha-search-filters id="bound-search" style="width:320px" [state]="search()"
  (request)="checkSearch($event)" (intent)="acceptSearch($event)"><p>Installed device results</p></vyp-ha-search-filters>
@for (item of pickers(); track item.kind) {
  <vyp-ha-picker [state]="item" style="width:320px" (request)="checkPicker($event)" (intent)="acceptPicker($event)" (addAreaRequest)="addArea($event)" />
}
<div id="installed-dashboard-presentation" style="width:320px">
 <vyp-ha-heading [state]="dashboardHeading" (intent)="acceptDashboard($event)"><vyp-ha-badge [state]="dashboardBadge" (press)="acceptDashboardBadge()" /></vyp-ha-heading>
 <vyp-ha-tile [state]="presentation().tile" (request)="checkDashboard($event)" (intent)="acceptDashboard($event)">
  <button type="button" (click)="dashboardFeature()">Tile feature</button>
 </vyp-ha-tile>
 <vyp-ha-state-display [state]="dashboardDisplay" />
 <output aria-label="Dashboard action">{{presentation().last}}</output>
</div>
<vyp-ha-toast id="bound-toast" [state]="toast()" (intent)="notice.set($event.reason==='action'?'status':'closed')" />}</section>`})
class SettingsFixture{
 readonly spanish=signal(false);readonly visible=signal(true);readonly name=signal('Kitchen');readonly saved=signal('');readonly submits=signal(0);
 readonly drawerOpen=signal(false);
 readonly setpointState=numberFieldState({label:'Installed setpoint',min:-10,max:35,step:0.25,required:true});
 readonly startDateState=dateFieldState({label:'Installed start date',min:'2024-02-01',max:'2024-04-30',today:'2024-02-28'});
 readonly startTimeState=timeFieldState({label:'Installed start time',clock:24,precision:'millisecond'});
 readonly defaultRange=dateRangeValue({start:{date:'2024-02-28'},end:{date:'2024-03-01'}})!;
 readonly rangeState=dateRangeFieldState({label:'Installed history range',today:'2024-02-28',appearance:'toolbar'});
 readonly brightnessState=sliderState({label:'Installed brightness',step:5});
 readonly numeric=new FormGroup({setpoint:new FormControl(2.5,{nonNullable:true}),start:new FormControl<DateFieldValue>('2024-02-28',{nonNullable:true}),time:new FormControl<TimeFieldValue>('08:05:07.04',{nonNullable:true}),window:new FormControl<DateRangeValue>(this.defaultRange,{nonNullable:true}),brightness:new FormControl(35,{nonNullable:true})});
 readonly presentation=signal(installedDashboard);
 readonly dashboardHeading=installedDashboardHeading;
 readonly dashboardBadge=installedDashboardBadge;
 readonly dashboardDisplay=installedDashboardDisplay;
 readonly checkDashboard=guardInstalledDashboard;
 acceptDashboard(detail:DashboardIntent){this.presentation.update(current=>acceptInstalledDashboard(current,detail));}
 acceptDashboardBadge(){this.presentation.update(current=>({...current,last:'badge'}));}
 dashboardFeature(){this.presentation.update(current=>({...current,last:'feature'}));}
 readonly pickers=signal(installedPickers);
 readonly checkPicker=guardInstalledPicker;
 acceptPicker(detail:PickerIntent){this.pickers.update(current=>acceptInstalledPicker(current,detail));}
 addArea(event:AreaPickerAddEvent){openInstalledAreaEditor(event,name=>this.pickers.update(current=>acceptInstalledArea(current,name)));}
 readonly search=signal(installedSearch);
 checkSearch(event:SearchFilterEvent){if(event.detail.kind==='query'&&event.detail.value==='blocked')event.preventDefault();}
 acceptSearch(detail:SearchFilterIntent){this.search.update(current=>acceptInstalledSearch(current,detail));}
 readonly table=signal(installedTable);
 readonly tableIcon=installedTableIcon;
 readonly tableAction=signal('');
 checkTable(event:DataTableEvent){if(event.detail.kind==='row-action'&&event.detail.actionId==='edit')event.preventDefault();}
 acceptTable(detail:DataTableIntent){
  this.table.update(current=>applyInstalledTable(current,detail));
  if(detail.kind==='row-action')this.tableAction.set(detail.rowId+' · '+detail.actionId);
 }
 readonly notice=signal<'alert'|'status'|'closed'>('alert');
 readonly toast=computed(()=>toastState({placement:'inline',open:this.notice()!=='closed',tone:this.notice()==='alert'?'alert':'status',
  message:this.notice()==='alert'?'Settings sync paused.':'Settings synced.',actionLabel:this.notice()==='alert'?'Retry settings':'',dismissLabel:'Close settings notice'}));
 checkSetpoint(event:NumberFieldEvent){if(event.detail.value===12)event.preventDefault();}
 checkDate(event:DateFieldEvent){if(event.detail.value==='2024-03-01')event.preventDefault();}
 checkTime(event:TimeFieldEvent){if(event.detail.value==='08:59:07.04')event.preventDefault();}
 checkRange(event:DateRangeEvent){if(event.detail.value?.end.date==='2024-03-02')event.preventDefault();}
 checkBrightness(event:SliderEvent){if(event.detail.value===25)event.preventDefault();}
 readonly shell=computed(()=>shellState({title:'App workspace',context:'standalone',drawerOpen:this.drawerOpen()}));
 readonly detailsHidden=signal(false);
 readonly cardsOrder=signal<readonly string[] | undefined>(undefined);
 readonly sectionsOrder=signal<readonly string[] | undefined>(undefined);
 readonly jobInSummary=signal(false);
 readonly activePanel=signal<SectionsViewPanel>('content');
 readonly sidebarView=computed(()=>installedSidebarView(this.activePanel()));
 editDashboardOrder(){this.cardsOrder.set(['job','controls']);this.sectionsOrder.set(['activity','summary']);}
 reorderCards(event:SectionCardsReorderEvent){this.cardsOrder.set(event.detail.items.map(item=>item.id));}
 reorderSections(event:SectionsReorderEvent){this.sectionsOrder.set(event.detail.items.map(item=>item.id));}
 transferCard(event:SectionCardTransferEvent){if(event.detail.cardId==='job')this.jobInSummary.set(event.detail.toSectionId==='summary');}
 readonly dashboard=computed(()=>installedSectionCards(this.detailsHidden(),this.cardsOrder(),this.jobInSummary()));
 readonly summaryCards=computed(()=>installedSummaryCards(this.jobInSummary()));
 readonly dashboardView=computed(()=>installedSectionsView(this.spanish(),this.detailsHidden(),this.sectionsOrder()));
 readonly progress=computed(()=>progressState(this.spanish()?{label:'Importación',value:3,max:4}:{label:'Import'}));
 readonly section=computed(()=>settingsSectionState({heading:this.spanish()?'Preferencias de integración':'Integration preferences',description:this.spanish()?'Solo esta app':'This app only'}));readonly row=computed(()=>formRowState({heading:this.spanish()?'Nombre para mostrar':'Display name',description:this.name()}));readonly actions=computed(()=>pageActionsState({label:this.spanish()?'Acciones de preferencias':'Preference actions'}));
 edit(event:Event){this.name.set((event.target as HTMLInputElement).value);}save(event:SubmitEvent){event.preventDefault();this.saved.set(JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]));this.submits.update(v=>v+1);}
}
const settingsTarget=document.createElement('settings-fixture');document.body.append(settingsTarget);await bootstrapApplication(SettingsFixture);
