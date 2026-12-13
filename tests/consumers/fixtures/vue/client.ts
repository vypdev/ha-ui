import {Tooltip} from '@vypdev/ha-ui-vue';
import {tooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import {registerTooltip,type TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
import {InteractiveRow,List} from '@vypdev/ha-ui-vue';
import {interactiveRowState,listState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import type {RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import {ButtonToggleGroup,Radio,RadioGroup} from '@vypdev/ha-ui-vue';
import {toggleGroupFixtureState,rejectList,type ButtonToggleGroupValue} from './toggle-group-model.js';
import {registerButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
import {radioState,radioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import {registerRadioGroup,type RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import type {RadioChangeEvent} from '@vypdev/ha-ui/radio';
import {IconButton} from '@vypdev/ha-ui-vue';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
import {Switch} from '@vypdev/ha-ui-vue';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {registerSwitch,type SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {createApp,defineComponent,h,ref,shallowRef} from 'vue';
import {Tabs,TextField,Button,Select,Checkbox,Dialog,Card,Grid,Row,Feedback} from '@vypdev/ha-ui-vue';
import {registerTabs,type NavigationSelectionEvent} from '@vypdev/ha-ui/tabs';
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
registerSwitch();registerTabs();registerField();registerButton();registerSelect();registerCheckbox();registerDialog();registerCard();registerGrid();registerRow();registerFeedback();
import {buttonState} from '@vypdev/ha-ui/button-contracts';
const taskDialog=dialogState({title:'Review household task',description:'Review the task before making changes.',confirmLabel:'Confirm task'});
const nativeHostAttributes={title:'Vue host attributes','aria-description':'Installed Vue host attributes','data-host-attributes':'forwarded'};
createApp({setup(){
  const state=shallowRef(model()),spanish=shallowRef(false),dark=shallowRef(false),disabled=shallowRef(false),visible=shallowRef(true),count=shallowRef(0);
  const expanded=shallowRef(false),disclosureBusy=shallowRef(false),disclosureDisabled=shallowRef(false),disclosureReject=shallowRef(false),disclosureVisible=shallowRef(true),disclosureRequests=shallowRef(0);
  const disclosureRequest=(event:ButtonPressEvent)=>{disclosureRequests.value++;if(disclosureReject.value)event.preventDefault();};
  const dialogOpen=shallowRef(false),dialogMounted=shallowRef(true),dialogReject=shallowRef(false),dialogAction=shallowRef(''),dialogRequests=shallowRef(0);
  const cardReviewed=shallowRef(false),cardVisible=shallowRef(true);
  const layoutReviewed=shallowRef(false);
  const feedbackReady=shallowRef(false);
  const showDialog=()=>{dialogMounted.value=true;dialogAction.value='';dialogOpen.value=true;};
  const dialogRequest=(event:DialogRequestEvent)=>{dialogRequests.value++;if(dialogReject.value&&event.detail.action==='confirm')event.preventDefault();};
  const acceptDialog=({action}:DialogRequestDetail)=>{dialogAction.value=action;dialogOpen.value=false;};
  const value=shallowRef('Kitchen'),fieldDisabled=shallowRef(false),fieldVisible=shallowRef(true),reject=shallowRef(false),fieldEvents=shallowRef(0),saved=shallowRef('');
  const busy=shallowRef(false),buttonDisabled=shallowRef(false),buttonVisible=shallowRef(true),cancelPress=shallowRef(false),icons=shallowRef(true),presses=shallowRef(0),accepted=shallowRef(0),submits=shallowRef(0),metadata=shallowRef(false);
  const press=(event:ButtonPressEvent)=>{presses.value++;if(cancelPress.value)event.preventDefault();};
  const category=shallowRef<SelectSelection>(1),categoryMultiple=shallowRef(false),categoryPresentation=shallowRef<SelectMode>('auto'),categoryDisabled=shallowRef(false),categoryVisible=shallowRef(true),categoryReject=shallowRef(false),categoryAvailable=shallowRef(true),categoryEvents=shallowRef(0),categorySaved=shallowRef(''),categorySubmits=shallowRef(0);
  const checked=shallowRef(false),mixed=shallowRef(true),checkDisabled=shallowRef(false),checkVisible=shallowRef(true),checkReject=shallowRef(false),checkPayload=shallowRef(false),checkEvents=shallowRef(0),checkSaved=shallowRef(''),checkSubmits=shallowRef(0);
  const checkRequest=(event:CheckboxChangeEvent)=>{checkEvents.value++;if(checkReject.value)event.preventDefault();};
  const checkAccept=(next:boolean)=>{checked.value=next;mixed.value=false;};
  const checkSave=(event:Event)=>{event.preventDefault();checkSaved.value=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);checkSubmits.value++;};
  const categoryRequest=(event:SelectValueEvent)=>{categoryEvents.value++;if(categoryReject.value)event.preventDefault();};
  const categorySave=(event:Event)=>{event.preventDefault();categorySaved.value=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);categorySubmits.value++;};
  const observe=(event:FieldValueEvent)=>{fieldEvents.value++;if(reject.value)event.preventDefault();};
  const save=(event:Event)=>{event.preventDefault();const form=event.currentTarget as HTMLFormElement;if(form.reportValidity()){saved.value=JSON.stringify([...new FormData(form,(event as SubmitEvent).submitter)]);submits.value++;metadata.value=(event as SubmitEvent).submitter===form.querySelector('vyp-ha-button')!.submitter;}};
  const select=(event:NavigationSelectionEvent)=>{event.preventDefault();state.value=model(spanish.value,event.detail.id,disabled.value);count.value++;};
  const language=()=>{spanish.value=!spanish.value;state.value=model(spanish.value,state.value.selected!,disabled.value);};
  const toggleDisabled=()=>{disabled.value=!disabled.value;state.value=model(spanish.value,'overview',disabled.value);};
  return ()=>h('section',{style:{backgroundColor:dark.value?'rgb(20,20,20)':'rgb(255,255,255)','--error-color':dark.value?'#f28b82':'#b3261e','--divider-color':dark.value?'rgb(66,66,66)':'rgb(224,224,224)','--primary-text-color':dark.value?'rgb(235,235,235)':'rgb(28,28,28)','--secondary-text-color':dark.value?'rgb(189,189,189)':'rgb(89,89,89)','--card-background-color':dark.value?'rgb(20,20,20)':'rgb(255,255,255)'}},[
    h('button',{onClick:()=>disclosureBusy.value=!disclosureBusy.value},'Toggle disclosure busy'),h('button',{onClick:()=>disclosureDisabled.value=!disclosureDisabled.value},'Toggle disclosure disabled'),h('button',{onClick:()=>disclosureReject.value=!disclosureReject.value},'Reject disclosure'),h('button',{onClick:()=>disclosureVisible.value=!disclosureVisible.value},'Toggle disclosure mount'),
    disclosureVisible.value?h(Button,{...nativeHostAttributes,id:'bound-disclosure',state:buttonState({label:'Extra details',expanded:expanded.value,controlsId:'bound-details',loading:disclosureBusy.value}),disabled:disclosureDisabled.value,onPressRequest:disclosureRequest,onPress:()=>expanded.value=!expanded.value}):null,
    h('section',{id:'bound-details',role:'region','aria-label':'Integration details',hidden:!expanded.value},[h('button',null,'Edit integration details')]),h('output',{'aria-label':'Disclosure requests'},String(disclosureRequests.value)),
    h('button',{onClick:language},'Switch language'),h('button',{onClick:()=>dark.value=!dark.value},'Toggle theme'),
    h('button',{onClick:toggleDisabled},'Toggle disabled'),h('button',{onClick:()=>visible.value=!visible.value},'Toggle component'),
    h('output',{'aria-label':'Selection events'},String(count.value)),
    visible.value?h(Tabs,{...nativeHostAttributes,state:state.value,onSelectionRequest:select},{default:()=>h('button',{slot:'tasks'},'Add task')}):null,
    h('button',{onClick:()=>value.value='Programmatic'},'Set field value'),h('button',{onClick:()=>reject.value=!reject.value},'Reject field changes'),
    h('button',{onClick:()=>fieldDisabled.value=!fieldDisabled.value},'Toggle field disabled'),h('button',{onClick:()=>fieldVisible.value=!fieldVisible.value},'Toggle field'),
    h('output',{'aria-label':'Field model'},value.value),h('output',{'aria-label':'Field events'},String(fieldEvents.value)),h('output',{'aria-label':'Saved task'},saved.value),
    h('button',{onClick:()=>busy.value=!busy.value},'Toggle button busy'),h('button',{onClick:()=>buttonDisabled.value=!buttonDisabled.value},'Toggle button disabled'),h('button',{onClick:()=>cancelPress.value=!cancelPress.value},'Cancel button request'),h('button',{onClick:()=>icons.value=!icons.value},'Toggle button icons'),h('button',{onClick:()=>buttonVisible.value=!buttonVisible.value},'Toggle action button'),
    h('output',{'aria-label':'Press events'},String(presses.value)),h('output',{'aria-label':'Accepted presses'},String(accepted.value)),h('output',{'aria-label':'Submit events'},String(submits.value)),h('output',{'aria-label':'Button metadata'},String(metadata.value)),
    h('form',{'aria-label':'Task form',onSubmit:save},[fieldVisible.value?h(TextField,{...nativeHostAttributes,state:fieldModel(spanish.value),modelValue:value.value,'onUpdate:modelValue':(next:string)=>value.value=next,name:'task',defaultValue:'Kitchen',disabled:fieldDisabled.value,onValueRequest:observe}):null,
      buttonVisible.value?h(Button,{...nativeHostAttributes,id:'bound-submit',state:actionModel(spanish.value,busy.value),type:'submit',name:'action',value:'save',disabled:buttonDisabled.value,onPressRequest:press,onPress:()=>accepted.value++},icons.value?{leading:()=>h('span','+')}:{}):null,h(Button,{...nativeHostAttributes,state:resetModel(),type:'reset'})]),
    h(Feedback,{id:'bound-feedback',state:feedbackState(feedbackReady.value?{kind:'empty',title:'No tasks yet'}:{kind:'notice',tone:'error',title:'Unable to load tasks',message:'Try loading the list again.'})},
      {action:()=>h('button',{onClick:()=>feedbackReady.value=true},'Continue after feedback')}),
    h(Grid,{id:'bound-layout',style:{width:'480px'},state:gridState({columns:layoutReviewed.value?2:3,minColumnWidth:150,label:layoutReviewed.value?'Reviewed layout':'Household layout'})},
      {default:()=>h('div',{role:'list'},[h(Row,{state:rowState({label:layoutReviewed.value?'Reviewed supplies':'Inspect supplies',description:'Shopping list'})},
       {trailing:()=>h('button',{onClick:()=>layoutReviewed.value=true},'Review list row')})])}),
    h('button',{onClick:()=>cardVisible.value=!cardVisible.value},'Toggle task card'),
    cardVisible.value?h(Card,{id:'bound-card',state:cardState({title:cardReviewed.value?'Reviewed tasks':'Household tasks',headingLevel:cardReviewed.value?3:2,raised:cardReviewed.value,actionsLayout:'settings'})},
      {default:()=>h('p','Check the shared shopping list.'),actions:()=>cardReviewed.value?null:h('button',{onClick:()=>cardReviewed.value=true},'Review card task')}):null,
    h('button',{onClick:showDialog},'Open task dialog'),h('button',{onClick:()=>dialogReject.value=!dialogReject.value},'Toggle confirmation rejection'),
    h('output',{'aria-label':'Dialog action'},dialogAction.value),h('output',{'aria-label':'Dialog requests'},String(dialogRequests.value)),
    dialogMounted.value?h(Dialog,{id:'bound-dialog',state:taskDialog,open:dialogOpen.value,onRequest:dialogRequest,onAction:acceptDialog},{default:()=>[
      h('p','Task details'),h('button',{onClick:()=>{dialogOpen.value=false;dialogMounted.value=false;}},'Remove task dialog')]}):null,
    h('button',{onClick:()=>{categoryMultiple.value=!categoryMultiple.value;category.value=categoryMultiple.value?[1,false]:1;}},'Toggle category mode'),h('button',{onClick:()=>category.value=categoryMultiple.value?['1',false]:false},'Set category value'),h('button',{onClick:()=>category.value=categoryMultiple.value?[]:null},'Clear category'),h('button',{onClick:()=>categoryReject.value=!categoryReject.value},'Reject category changes'),h('button',{onClick:()=>categoryDisabled.value=!categoryDisabled.value},'Toggle category disabled'),h('button',{onClick:()=>categoryAvailable.value=!categoryAvailable.value},'Toggle category options'),h('button',{onClick:()=>categoryVisible.value=!categoryVisible.value},'Toggle category'),h('button',{onClick:()=>categoryPresentation.value='dropdown'},'Use category dropdown'),h('button',{onClick:()=>categoryPresentation.value='list'},'Use category list'),
    h('output',{'aria-label':'Category model'},JSON.stringify(category.value)),h('output',{'aria-label':'Category events'},String(categoryEvents.value)),h('output',{'aria-label':'Saved categories'},categorySaved.value),h('output',{'aria-label':'Category submits'},String(categorySubmits.value)),
    h('form',{'aria-label':'Category form',onSubmit:categorySave},[categoryVisible.value?h(Select,{...nativeHostAttributes,id:'bound-category',state:categoryModel(spanish.value,categoryMultiple.value,categoryAvailable.value,categoryPresentation.value),modelValue:category.value,'onUpdate:modelValue':(next:SelectSelection)=>category.value=next,name:'category',defaultValue:categoryMultiple.value?[1,false]:1,disabled:categoryDisabled.value,onValueRequest:categoryRequest}):null,h(Button,{...nativeHostAttributes,state:categoryAction(spanish.value),type:'submit'}),h(Button,{...nativeHostAttributes,state:categoryAction(spanish.value,true),type:'reset'})]),
    h('button',{onClick:()=>checked.value=true},'Set checked'),h('button',{onClick:()=>mixed.value=!mixed.value},'Toggle partial'),h('button',{onClick:()=>checkReject.value=!checkReject.value},'Reject check changes'),h('button',{onClick:()=>checkDisabled.value=!checkDisabled.value},'Toggle check disabled'),h('button',{onClick:()=>checkPayload.value=!checkPayload.value},'Toggle check payload'),h('button',{onClick:()=>checkVisible.value=!checkVisible.value},'Toggle checkbox'),
    h('output',{'aria-label':'Checkbox model'},String(checked.value)),h('output',{'aria-label':'Checkbox events'},String(checkEvents.value)),h('output',{'aria-label':'Saved checkbox'},checkSaved.value),h('output',{'aria-label':'Checkbox submits'},String(checkSubmits.value)),
    h('form',{'aria-label':'Checkbox form',onSubmit:checkSave},[checkVisible.value?h(Checkbox,{...nativeHostAttributes,id:'bound-checkbox',state:checkModel(spanish.value,mixed.value),modelValue:checked.value,'onUpdate:modelValue':checkAccept,name:'notify',value:checkPayload.value?'confirmed':'on',disabled:checkDisabled.value,onCheckedRequest:checkRequest}):null,h(Button,{...nativeHostAttributes,state:checkAction(spanish.value),type:'submit'}),h(Button,{...nativeHostAttributes,state:checkAction(spanish.value,true),type:'reset'})]),
  ]);
}}).mount(document.querySelector('main')!);

const switchTarget=document.createElement('section');document.body.append(switchTarget);
createApp({setup(){
 const checked=shallowRef(false),disabled=shallowRef(false),reject=shallowRef(false),visible=shallowRef(true),events=shallowRef(0),saved=shallowRef('');
 const observe=(event:SwitchChangeEvent)=>{events.value++;if(reject.value)event.preventDefault();};
 return()=>h('section',[
  h('button',{onClick:()=>reject.value=!reject.value},'Reject switch changes'),h('button',{onClick:()=>disabled.value=!disabled.value},'Toggle switch disabled'),h('button',{onClick:()=>visible.value=!visible.value},'Toggle switch'),
  h('output',{'aria-label':'Switch model'},String(checked.value)),h('output',{'aria-label':'Switch events'},String(events.value)),h('output',{'aria-label':'Saved switch'},saved.value),
  h('form',{onSubmit:(event:Event)=>{event.preventDefault();saved.value=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);}},[
   visible.value?h(Switch,{id:'bound-switch',state:switchState({label:'Enable household alerts',required:true}),modelValue:checked.value,'onUpdate:modelValue':(value:boolean)=>checked.value=value,disabled:disabled.value,name:'alerts',onCheckedRequest:observe}):null,
   h('button',{type:'submit'},'Save switch'),h('button',{type:'reset'},'Reset switch')])]);
}}).mount(switchTarget);

registerIconButton();
const iconTarget=document.createElement('section');document.body.append(iconTarget);
createApp({setup(){
 const pressed=shallowRef(false),disabled=shallowRef(false),busy=shallowRef(false),reject=shallowRef(false),visible=shallowRef(true),requests=shallowRef(0),accepted=shallowRef(0),submits=shallowRef(0),saved=shallowRef(''),metadata=shallowRef(false);
 return()=>h('section',[
 h('button',{onClick:()=>reject.value=!reject.value},'Reject icon changes'),h('button',{onClick:()=>disabled.value=!disabled.value},'Toggle icon disabled'),h('button',{onClick:()=>busy.value=!busy.value},'Toggle icon busy'),h('button',{onClick:()=>visible.value=!visible.value},'Toggle icon'),
 ...[['Icon model',String(pressed.value)],['Icon requests',String(requests.value)],['Icon accepted',String(accepted.value)],['Icon submits',String(submits.value)],['Saved icon',saved.value],['Icon submitter',String(metadata.value)]].map(([label,value])=>h('output',{'aria-label':label},value)),
 h('form',{'aria-label':'Icon action form',onSubmit:(event:Event)=>{event.preventDefault();const form=event.currentTarget as HTMLFormElement,submitter=(event as SubmitEvent).submitter as HTMLButtonElement;saved.value=JSON.stringify([...new FormData(form,submitter)]);metadata.value=submitter===form.querySelector('vyp-ha-icon-button')!.submitter;submits.value++;}},[
 visible.value?h(IconButton,{id:'bound-icon-button',state:iconButtonState({label:'Pin item',pressed:pressed.value,loading:busy.value}),type:'submit',name:'action',value:'pin',disabled:disabled.value,onPressRequest:(event:ButtonPressEvent)=>{requests.value++;if(reject.value)event.preventDefault();},onPress:()=>{accepted.value++;pressed.value=!pressed.value;}},{icon:()=>h('svg',{viewBox:'0 0 24 24',fill:'currentColor','aria-hidden':true,focusable:false},[h('path',{d:'M19 11H13V5H11V11H5V13H11V19H13V13H19Z'})])}):null])]);
}}).mount(iconTarget);

registerRadioGroup();
const radioTarget=document.createElement('section');document.body.append(radioTarget);
createApp({setup(){
 const mode=shallowRef<RadioSelection>(null),digest=shallowRef<string|null>(null),disabled=shallowRef(false),reject=shallowRef(false),visible=shallowRef(true),events=shallowRef(0),digestEvents=shallowRef(0),saved=shallowRef('');
 const observe=(event:RadioValueEvent)=>{events.value++;if(reject.value)event.preventDefault();},digestObserve=(event:RadioChangeEvent)=>{digestEvents.value++;if(reject.value)event.preventDefault();};
 return()=>h('section',[
 h('button',{onClick:()=>reject.value=!reject.value},'Reject radio changes'),h('button',{onClick:()=>disabled.value=!disabled.value},'Toggle radio disabled'),h('button',{onClick:()=>visible.value=!visible.value},'Toggle radios'),
 ...[['Radio model',JSON.stringify(mode.value)],['Digest model',JSON.stringify(digest.value)],['Radio events',String(events.value)],['Digest events',String(digestEvents.value)],['Saved radios',saved.value]].map(([label,value])=>h('output',{'aria-label':label},value)),
 h('form',{'aria-label':'Radio form',onSubmit:(event:Event)=>{event.preventDefault();saved.value=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);}},[
 visible.value?h(RadioGroup,{id:'bound-radio-group',state:radioGroupState({label:'Notification mode',required:true,appearance:'cards',columns:2,options:[{label:'Quiet',value:false,description:'No alerts'},{label:'Mentions',value:1},{label:'All',value:'all'}]}),modelValue:mode.value,disabled:disabled.value,name:'mode',onValueRequest:observe,'onUpdate:modelValue':(value:RadioSelection)=>mode.value=value}):null,
 ...(visible.value?['off','on'].map((value,index)=>h(Radio,{key:value,id:'bound-radio-'+value,state:radioState({label:index===0?'Disable digest':'Enable digest'}),name:'digest',value,modelValue:digest.value===value,disabled:disabled.value,onCheckedRequest:digestObserve,'onUpdate:modelValue':(checked:boolean)=>digest.value=checked?value:null})):[]),
 h('button',{type:'submit'},'Save radios'),h('button',{type:'reset'},'Reset radios')])]);
}}).mount(radioTarget);

registerButtonToggleGroup();
const toggleGroupTarget = document.createElement('section');
document.body.append(toggleGroupTarget);
createApp({setup() {
  const value = shallowRef<ButtonToggleGroupValue>(1);
  return () => h(ButtonToggleGroup, {id:'bound-toggle-group', state:toggleGroupFixtureState, modelValue:value.value,
    onValueRequest:rejectList, 'onUpdate:modelValue':next => { value.value = next; }});
}}).mount(toggleGroupTarget);

registerList();
const listTarget=document.createElement('section');document.body.append(listTarget);
createApp({setup(){
 const current=shallowRef('first'),pressed=shallowRef(false),reject=shallowRef(false),disabled=shallowRef(false),visible=shallowRef(true),spanish=shallowRef(false),requests=shallowRef(0),accepted=shallowRef(0),secondary=shallowRef(0);
 const observe=(event:RowPressEvent)=>{requests.value++;if(reject.value)event.preventDefault();},accept=(detail:RowPressDetail)=>{accepted.value++;if(detail.kind==='action')pressed.value=!pressed.value;else current.value=detail.id;};
 return()=>h('section',[
 ...[['Reject list changes',()=>reject.value=!reject.value],['Toggle list disabled',()=>disabled.value=!disabled.value],['Toggle interactive list',()=>visible.value=!visible.value],['Translate list',()=>spanish.value=!spanish.value]].map(([label,action])=>h('button',{onClick:action},String(label))),
 ...[['List current',current.value],['Row pressed',String(pressed.value)],['List requests',String(requests.value)],['List accepted',String(accepted.value)],['List secondary',String(secondary.value)]].map(([label,value])=>h('output',{'aria-label':label},value)),
 visible.value?h(InteractiveRow,{id:'bound-interactive-row',state:interactiveRowState({id:'action',label:spanish.value?'Abrir preferencias':'Open preferences',description:spanish.value?'Preferencias locales':'Local preferences',pressed:pressed.value,disabled:disabled.value}),onPressRequest:observe,onPress:accept},{secondary:()=>h('button',{type:'button',onClick:()=>secondary.value++},'Row secondary')}):null,
 visible.value?h(List,{id:'bound-interactive-list',state:listState({label:spanish.value?'Configuración':'Configuration',kind:'navigation',items:[{id:'first',label:spanish.value?'Primera sección':'First section',href:'#first',current:current.value==='first',disabled:disabled.value},{id:'second',label:spanish.value?'Segunda sección':'Second section',href:'#second',current:current.value==='second',disabled:disabled.value}]}),onPressRequest:observe,onPress:accept},{'secondary-second':()=>h('button',{type:'button',onClick:()=>secondary.value++},'List secondary')}):null]);
}}).mount(listTarget);

registerTooltip();
const tooltipTarget=document.createElement('section');document.body.append(tooltipTarget);
createApp({setup(){
 const open=shallowRef(false),reject=shallowRef(false),disabled=shallowRef(false),visible=shallowRef(true),spanish=shallowRef(false),requests=shallowRef(0),accepted=shallowRef(0);
 const observe=(event:TooltipRequestEvent)=>{requests.value++;if(reject.value)event.preventDefault();},accept=(detail:TooltipRequestDetail)=>{accepted.value++;open.value=detail.open;};
 return()=>h('section',[
 ...[['Tooltip open',String(open.value)],['Tooltip requests',String(requests.value)],['Tooltip accepted',String(accepted.value)]].map(([label,value])=>h('output',{'aria-label':label},value)),
 h('button',{type:'button',onClick:()=>reject.value=!reject.value},'Reject tooltip changes'),h('button',{type:'button',onClick:()=>disabled.value=!disabled.value},'Toggle tooltip disabled'),h('button',{type:'button',onClick:()=>visible.value=!visible.value},'Toggle tooltip'),h('button',{type:'button',onClick:()=>spanish.value=!spanish.value},'Tooltip Spanish'),
 visible.value?h(Tooltip,{id:'bound-tooltip',lang:spanish.value?'es':'en',state:tooltipState({content:spanish.value?'Ayuda adicional de la aplicación':'Additional application help',open:open.value,disabled:disabled.value}),onOpenRequest:observe,onOpenChange:accept},{default:()=>h(Button,{...nativeHostAttributes,state:buttonState({label:spanish.value?'Abrir preferencias':'Show preferences'})})}):null]);
}}).mount(tooltipTarget);

import {Menu,Expansion} from '@vypdev/ha-ui-vue';

import {menuBindingModel,expansionBindingModel} from './model.js';
import {registerMenu,type MenuRequestEvent,type MenuSelectEvent} from '@vypdev/ha-ui/menu';
import type {MenuRequestDetail,MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import {registerExpansion,type ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
import type {ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
registerMenu();registerExpansion();

const menuTarget=document.createElement('section');document.body.append(menuTarget);
createApp({setup(){
 const open=shallowRef(false),reject=shallowRef(false),disabled=shallowRef(false),visible=shallowRef(true),spanish=shallowRef(false),requests=shallowRef(0),accepted=shallowRef(0),selected=shallowRef(''),selections=shallowRef(0);
 const observe=(event:MenuRequestEvent)=>{requests.value++;if(reject.value)event.preventDefault();},accept=(detail:MenuRequestDetail)=>{accepted.value++;open.value=detail.open;},selectObserve=(event:MenuSelectEvent)=>{selections.value++;if(reject.value)event.preventDefault();},select=(detail:MenuSelectDetail)=>{selected.value=JSON.stringify(detail);};
 return()=>h('section',{'data-vyp-ha-context':'standalone','data-vyp-ha-theme':spanish.value?'dark':'light'},[
 ...[['Menu open',String(open.value)],['Menu requests',String(requests.value)],['Menu accepted',String(accepted.value)],['Menu selected',selected.value],['Menu selections',String(selections.value)]].map(([label,value])=>h('output',{'aria-label':label},value)),
 h('button',{type:'button',onClick:()=>reject.value=!reject.value},'Reject menu changes'),h('button',{type:'button',onClick:()=>disabled.value=!disabled.value},'Toggle menu disabled'),h('button',{type:'button',onClick:()=>visible.value=!visible.value},'Toggle menu'),h('button',{type:'button',onClick:()=>spanish.value=!spanish.value},'Menu Spanish'),
 visible.value?h(Menu,{id:'bound-menu',lang:spanish.value?'es':'en',state:menuBindingModel(spanish.value,open.value,disabled.value),onOpenRequest:observe,onOpenChange:accept,onSelectRequest:selectObserve,onSelect:select}):null]);
}}).mount(menuTarget);
const expansionTarget=document.createElement('section');document.body.append(expansionTarget);
createApp({setup(){
 const expanded=shallowRef(false),reject=shallowRef(false),disabled=shallowRef(false),visible=shallowRef(true),spanish=shallowRef(false),requests=shallowRef(0),accepted=shallowRef(0),secondary=shallowRef(0);
 const observe=(event:ExpansionRequestEvent)=>{requests.value++;if(reject.value)event.preventDefault();},accept=(detail:ExpansionRequestDetail)=>{accepted.value++;expanded.value=detail.expanded;};
 return()=>h('section',{'data-vyp-ha-context':'standalone','data-vyp-ha-theme':spanish.value?'dark':'light'},[
 ...[['Expansion expanded',String(expanded.value)],['Expansion requests',String(requests.value)],['Expansion accepted',String(accepted.value)],['Expansion secondary',String(secondary.value)]].map(([label,value])=>h('output',{'aria-label':label},value)),
 h('button',{type:'button',onClick:()=>reject.value=!reject.value},'Reject expansion changes'),h('button',{type:'button',onClick:()=>disabled.value=!disabled.value},'Toggle expansion disabled'),h('button',{type:'button',onClick:()=>visible.value=!visible.value},'Toggle expansion'),h('button',{type:'button',onClick:()=>spanish.value=!spanish.value},'Expansion Spanish'),
 visible.value?h(Expansion,{id:'bound-expansion',lang:spanish.value?'es':'en',state:expansionBindingModel(spanish.value,expanded.value,disabled.value),onExpandedRequest:observe,onExpandedChange:accept},{default:()=>h('input',{'aria-label':'Expansion draft',defaultValue:'Draft'}),leading:()=>h('span','+'),actions:()=>h(Button,{...nativeHostAttributes,state:buttonState({label:'Expansion secondary action'}),onPress:()=>secondary.value++})}):null]);
}}).mount(expansionTarget);

import type {ChipRequestEvent} from '@vypdev/ha-ui/chip';
import {registerChipSet} from '@vypdev/ha-ui/chip-set';
import {registerBadge,type BadgeRequestEvent} from '@vypdev/ha-ui/badge';
import type {ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import {compactFilterModel,compactInputModel,compactBadgeModel} from './model.js';
registerChipSet();registerBadge();

import {Chip,ChipSet,Badge} from '@vypdev/ha-ui-vue';
const compactTarget=document.createElement('section');document.body.append(compactTarget);
createApp(defineComponent({setup(){
 const selected=ref(false),reject=ref(false),disabled=ref(false),visible=ref(true),spanish=ref(false),requests=ref(0),accepted=ref(0),removals=ref(0),badgeRequests=ref(0),badgeAccepted=ref(0);
 const observe=(event:ChipRequestEvent)=>{requests.value++;if(reject.value)event.preventDefault();},accept=(detail:ChipIntent)=>{accepted.value++;if(detail.kind==='select')selected.value=detail.selected;if(detail.kind==='remove')removals.value++;},badgeObserve=(event:BadgeRequestEvent)=>{badgeRequests.value++;if(reject.value)event.preventDefault();};
 return()=>h('section',{'data-vyp-ha-context':'standalone','data-vyp-ha-theme':spanish.value?'dark':'light'},[
 ...[['Compact selected',String(selected.value)],['Compact chip requests',String(requests.value)],['Compact chip accepted',String(accepted.value)],['Compact removals',String(removals.value)],['Compact badge requests',String(badgeRequests.value)],['Compact badge accepted',String(badgeAccepted.value)]].map(([label,value])=>h('output',{'aria-label':label},value)),
 ...[['Reject compact changes',()=>{reject.value=!reject.value;}],['Toggle compact disabled',()=>{disabled.value=!disabled.value;}],['Toggle compact components',()=>{visible.value=!visible.value;}],['Compact Spanish',()=>{spanish.value=!spanish.value;}]].map(([label,action])=>h('button',{type:'button',onClick:action as ()=>void},String(label))),
 visible.value?h('div',null,[h(ChipSet,{'aria-label':'Compact filters',dir:spanish.value?'rtl':'ltr'}, {default:()=>[
  h(Chip,{id:'bound-filter-chip',lang:spanish.value?'es':'en',state:compactFilterModel(spanish.value,selected.value,disabled.value),onRequest:observe,onIntent:accept}),
  h(Chip,{id:'bound-input-chip',lang:spanish.value?'es':'en',state:compactInputModel(spanish.value,disabled.value),onRequest:observe,onIntent:accept})]}),
  h(Badge,{id:'bound-badge',lang:spanish.value?'es':'en',state:compactBadgeModel(spanish.value,disabled.value),onPressRequest:badgeObserve,onPress:()=>{badgeAccepted.value++;}})]):null]);
}})).mount(compactTarget);

import {settingsSectionState,formRowState,pageActionsState} from '@vypdev/ha-ui/settings-contracts';
import {registerSettingsSection,registerFormRow,registerPageActions} from '@vypdev/ha-ui/settings';
registerSettingsSection();registerFormRow();registerPageActions();

import {progressState} from '@vypdev/ha-ui';
import {registerSections,registerSectionsView} from '@vypdev/ha-ui/sections';
import {registerProgress} from '@vypdev/ha-ui/progress';
registerSections();registerSectionsView();registerProgress();
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import {registerAppShell} from '@vypdev/ha-ui/shell';
registerAppShell();
import {SettingsSection,FormRow,PageActions,Sections,SectionsView,Progress,AppShell,DataTable,SearchFilters,Picker,Heading,StateDisplay,Tile,DateField,DateRangeField,TimeField,NumberField,Slider,Toast} from '@vypdev/ha-ui-vue';
import {dateFieldState,dateRangeFieldState,dateRangeValue,timeFieldState,numberFieldState,sliderState,toastState,type ToastIntent,type NumberFieldValue,type DateFieldValue,type TimeFieldValue,type DateRangeValue} from '@vypdev/ha-ui';
import {registerDateField,type DateFieldEvent} from '@vypdev/ha-ui/date-field';
import type {PickerIntent} from '@vypdev/ha-ui/picker-contracts';
import type {DashboardIntent} from '@vypdev/ha-ui/dashboard-contracts';
import {registerCoverControls} from '@vypdev/ha-ui/cover-controls';
import {registerHeading,registerStateDisplay,registerTile} from '@vypdev/ha-ui/dashboard';
import type {SectionsViewPanel} from '@vypdev/ha-ui/sections-contracts';
import {installedDashboard,installedDashboardDisplay,installedDashboardHeading,installedDashboardBadge,installedSectionsView,installedSidebarView,installedSectionCards,installedSummaryCards,acceptInstalledDashboard,guardInstalledDashboard} from './dashboard-fixture.js';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {installedPickers,acceptInstalledArea,acceptInstalledPicker,guardInstalledPicker,openInstalledAreaEditor} from './picker-fixture.js';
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
const setpointState=numberFieldState({label:'Installed setpoint',min:-10,max:35,step:0.25,required:true});
const startDateState=dateFieldState({label:'Installed start date',min:'2024-02-01',max:'2024-04-30',today:'2024-02-28'});
 const startTimeState=timeFieldState({label:'Installed start time',clock:24,precision:'millisecond'});
 const defaultRange=dateRangeValue({start:{date:'2024-02-28'},end:{date:'2024-03-01'}})!;
 const rangeState=dateRangeFieldState({label:'Installed history range',today:'2024-02-28',appearance:'toolbar'});
 const brightnessState=sliderState({label:'Installed brightness',step:5});
const settingsTarget=document.createElement('section');document.body.append(settingsTarget);
createApp(defineComponent({setup(){const drawerOpen=ref(false),spanish=ref(false),visible=ref(true),name=ref('Kitchen'),saved=ref(''),submits=ref(0);
 const detailsHidden=ref(false);
 const cardsOrder=shallowRef<readonly string[]>(),sectionsOrder=shallowRef<readonly string[]>();
 const jobInSummary=ref(false);
 const activePanel=ref<SectionsViewPanel>('content');
 const dashboard=shallowRef(installedDashboard);
 const acceptDashboard=(intent:DashboardIntent)=>{dashboard.value=acceptInstalledDashboard(dashboard.value,intent);};
 const pickers=shallowRef(installedPickers);
 const search=shallowRef(installedSearch);
 const table=shallowRef(installedTable),tableAction=ref('');
 function acceptTable(detail:DataTableIntent){
  table.value=applyInstalledTable(table.value,detail);
  if(detail.kind==='row-action')tableAction.value=detail.rowId+' · '+detail.actionId;
 }
 const setpoint=ref<NumberFieldValue>(2.5),brightness=ref(35),date=ref<DateFieldValue>('2024-02-28'),time=ref<TimeFieldValue>('08:05:07.04'),range=ref<DateRangeValue>(defaultRange),notice=ref<'alert'|'status'|'closed'>('alert');return()=>h('section',[
 h('button',{onClick:()=>spanish.value=!spanish.value},'Settings Spanish'),h('button',{onClick:()=>visible.value=!visible.value},'Toggle settings components'),h('output',{'aria-label':'Settings saved'},saved.value),h('output',{'aria-label':'Settings submits'},String(submits.value)),
 h('button',{type:'button',onClick:()=>{detailsHidden.value=!detailsHidden.value;}},'Toggle dashboard details'),
 h('button',{type:'button',onClick:()=>{cardsOrder.value=['job','controls'];sectionsOrder.value=['activity','summary'];}},'Edit dashboard order'),
 visible.value?h(AppShell,{id:'bound-shell',style:{width:'320px'},state:shellState({title:'App workspace',context:'standalone',drawerOpen:drawerOpen.value}),
  onIntent:detail=>drawerOpen.value=detail.open},{sidebar:()=>h('a',{href:'#settings-pane'},'Settings page'),
   'floating-actions':()=>h('button',{type:'button'},'Installed floating action')}):null,
 visible.value?h(SectionsView,{id:'bound-sections-view',style:{width:'800px'},state:installedSectionsView(spanish.value,detailsHidden.value,sectionsOrder.value),
  onReorderRequest:event=>{sectionsOrder.value=event.detail.items.map(item=>item.id);},
  onTransferRequest:event=>{if(event.detail.cardId==='job')jobInSummary.value=event.detail.toSectionId==='summary';}},{default:()=>[
  h('div',{slot:'activity'},[h(Sections,{id:'bound-dashboard',style:{width:'500px'},state:installedSectionCards(detailsHidden.value,cardsOrder.value,jobInSummary.value),
   onReorderRequest:event=>{cardsOrder.value=event.detail.items.map(item=>item.id);}},{default:()=>[
  !jobInSummary.value&&h('div',{slot:'job'},[h(Progress,{state:progressState(spanish.value?{label:'Importación',value:3,max:4}:{label:'Import'})})]),
  h('button',{slot:'controls',type:'button'},'Import options')]})]),
  h('div',{slot:'summary'},[h(Sections,{id:'bound-dashboard-summary',state:installedSummaryCards(jobInSummary.value)},{default:()=>[
   h('div',{slot:'heading'},'Import summary'),
   jobInSummary.value&&h('div',{slot:'job'},[h(Progress,{state:progressState(spanish.value?{label:'Importación',value:3,max:4}:{label:'Import'})})]),
  ]})])]}):null,
 visible.value?h('div',{id:'sections-sidebar-fixture',hidden:true},[
 h(SectionsView,{id:'bound-sections-sidebar',style:{width:'320px'},state:installedSidebarView(activePanel.value),
  onPanelChange:event=>{activePanel.value=event.detail.panel;}},{default:()=>[
   h('input',{slot:'main','aria-label':'Installed main draft'}),
   h('input',{slot:'dashboard-side','aria-label':'Installed sidebar draft'})]})]):null,
 h('form',{onSubmit:(event:SubmitEvent)=>{event.preventDefault();saved.value=JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)]);submits.value++;}},visible.value?[h(SettingsSection,{id:'bound-settings',lang:spanish.value?'es':'en',style:{width:'800px'},state:settingsSectionState({heading:spanish.value?'Preferencias de integración':'Integration preferences',description:spanish.value?'Solo esta app':'This app only'})},{default:()=>[
 h(FormRow,{state:formRowState({heading:spanish.value?'Nombre para mostrar':'Display name',description:name.value})},{default:()=>h('input',{'aria-label':'Settings application name',name:'application',value:name.value,onInput:(event:Event)=>name.value=(event.target as HTMLInputElement).value})}),
 h(PageActions,{state:pageActionsState({label:spanish.value?'Acciones de preferencias':'Preference actions'})},{default:()=>h('button',{type:'submit'},'Save settings')})]})]:[]),
 visible.value?h('form',{id:'bound-numeric-form',dir:spanish.value?'rtl':'ltr'},[
   h(NumberField,{state:setpointState,modelValue:setpoint.value,defaultValue:2.5,name:'setpoint',
    'onUpdate:modelValue':(value:NumberFieldValue)=>{setpoint.value=value;},onValueRequest:(event:NumberFieldEvent)=>{if(event.detail.value===12)event.preventDefault();}}),
   h(DateField,{state:startDateState,modelValue:date.value,defaultValue:'2024-02-28',name:'start',
    'onUpdate:modelValue':(value:DateFieldValue)=>{date.value=value;},onValueRequest:(event:DateFieldEvent)=>{if(event.detail.value==='2024-03-01')event.preventDefault();}}),
   h(TimeField,{state:startTimeState,modelValue:time.value,defaultValue:'08:05:07.04',name:'time',
    'onUpdate:modelValue':(value:TimeFieldValue)=>{time.value=value;},onValueRequest:(event:TimeFieldEvent)=>{if(event.detail.value==='08:59:07.04')event.preventDefault();}}),
   h(DateRangeField,{state:rangeState,modelValue:range.value,defaultValue:defaultRange,name:'window',
    'onUpdate:modelValue':(value:DateRangeValue)=>{range.value=value;},onValueRequest:(event:DateRangeEvent)=>{if(event.detail.value?.end.date==='2024-03-02')event.preventDefault();}}),
   h(Slider,{state:brightnessState,modelValue:brightness.value,defaultValue:35,name:'brightness',
    'onUpdate:modelValue':(value:number)=>{brightness.value=value;},onValueRequest:(event:SliderEvent)=>{if(event.detail.value===25)event.preventDefault();}}),
 ]):null,
 visible.value?h(DataTable,{id:'bound-data-table',state:table.value,onIntent:acceptTable,
  onRequest:(event:DataTableEvent)=>{if(event.detail.kind==='row-action'&&event.detail.actionId==='edit')event.preventDefault();}},
  {default:()=>[h('img',{slot:'icon-light-10',alt:'',src:installedTableIcon}),
    h('span',{slot:'row-extra-light-10'},'Calibration'),
    h('span',{slot:'cell-power:light-10'},'12.5 watts')]}):null,
 h('output',{'aria-label':'Installed table action'},tableAction.value),
 visible.value?h(SearchFilters,{id:'bound-search',style:{width:'320px'},state:search.value,
  onRequest:(event:SearchFilterEvent)=>{if(event.detail.kind==='query'&&event.detail.value==='blocked')event.preventDefault();},
  onIntent:(detail:SearchFilterIntent)=>{search.value=acceptInstalledSearch(search.value,detail);}},
  {default:()=>h('p',null,'Installed device results')}):null,
 visible.value?pickers.value.map(state=>h(Picker,{key:state.kind,state,style:{width:'320px'},onRequest:guardInstalledPicker,
  onIntent:(detail:PickerIntent)=>{pickers.value=acceptInstalledPicker(pickers.value,detail);},
  onAddAreaRequest:event=>openInstalledAreaEditor(event,name=>{pickers.value=acceptInstalledArea(pickers.value,name);})})):null,
 visible.value?h('div',{id:'installed-dashboard-presentation',style:{width:'320px'}},[
  h(Heading,{state:installedDashboardHeading,onIntent:acceptDashboard},{default:()=>h(Badge,{state:installedDashboardBadge,onPress:()=>{dashboard.value={...dashboard.value,last:'badge'};}})}),
  h(Tile,{state:dashboard.value.tile,onRequest:guardInstalledDashboard,onIntent:acceptDashboard},
   {default:()=>h('button',{type:'button',onClick:()=>{dashboard.value={...dashboard.value,last:'feature'};}},'Tile feature')}),
  h(StateDisplay,{state:installedDashboardDisplay}),h('output',{'aria-label':'Dashboard action'},dashboard.value.last)]):null,
 visible.value?h(Toast,{id:'bound-toast',state:toastState({placement:'inline',open:notice.value!=='closed',tone:notice.value==='alert'?'alert':'status',
   message:notice.value==='alert'?'Settings sync paused.':'Settings synced.',actionLabel:notice.value==='alert'?'Retry settings':'',dismissLabel:'Close settings notice'}),
   onIntent:(detail:ToastIntent)=>{notice.value=detail.reason==='action'?'status':'closed';}}):null]);}})).mount(settingsTarget);
