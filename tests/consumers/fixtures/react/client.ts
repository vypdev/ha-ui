import {Tooltip} from '@vypdev/ha-ui-react';
import {tooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import {registerTooltip,type TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
import {InteractiveRow,List} from '@vypdev/ha-ui-react';
import {interactiveRowState,listState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import type {RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import {ButtonToggleGroup,Radio,RadioGroup} from '@vypdev/ha-ui-react';
import {toggleGroupFixtureState,rejectList,type ButtonToggleGroupValue} from './toggle-group-model.js';
import {registerButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
import {radioState,radioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import {registerRadioGroup,type RadioValueEvent} from '@vypdev/ha-ui/radio-group';
import type {RadioChangeEvent} from '@vypdev/ha-ui/radio';
import {IconButton} from '@vypdev/ha-ui-react';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
import {Switch} from '@vypdev/ha-ui-react';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {registerSwitch,type SwitchChangeEvent} from '@vypdev/ha-ui/switch';
import {createElement,useState,StrictMode,type CSSProperties,type SyntheticEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {Tabs,TextField,Button,Select,Checkbox,Dialog,Card,Grid,Row,Feedback} from '@vypdev/ha-ui-react';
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
function Consumer() {
  const [state,setState]=useState(model()),[spanish,setSpanish]=useState(false),[dark,setDark]=useState(false),[disabled,setDisabled]=useState(false),[visible,setVisible]=useState(true),[count,setCount]=useState(0);
  const [expanded,setExpanded]=useState(false),[disclosureBusy,setDisclosureBusy]=useState(false),[disclosureDisabled,setDisclosureDisabled]=useState(false),[disclosureReject,setDisclosureReject]=useState(false),[disclosureVisible,setDisclosureVisible]=useState(true),[disclosureRequests,setDisclosureRequests]=useState(0);
  const disclosureRequest=(event:ButtonPressEvent)=>{setDisclosureRequests(count=>count+1);if(disclosureReject)event.preventDefault();};
  const [dialogOpen,setDialogOpen]=useState(false),[dialogMounted,setDialogMounted]=useState(true),[dialogReject,setDialogReject]=useState(false),[dialogAction,setDialogAction]=useState(''),[dialogRequests,setDialogRequests]=useState(0);
  const [cardReviewed,setCardReviewed]=useState(false),[cardVisible,setCardVisible]=useState(true);
  const [layoutReviewed,setLayoutReviewed]=useState(false);
  const [feedbackReady,setFeedbackReady]=useState(false);
  const showDialog=()=>{setDialogMounted(true);setDialogAction('');setDialogOpen(true);};
  const dialogRequest=(event:DialogRequestEvent)=>{setDialogRequests(count=>count+1);if(dialogReject&&event.detail.action==='confirm')event.preventDefault();};
  const acceptDialog=({action}:DialogRequestDetail)=>{setDialogAction(action);setDialogOpen(false);};
  const [value,setValue]=useState('Kitchen'),[fieldDisabled,setFieldDisabled]=useState(false),[fieldVisible,setFieldVisible]=useState(true),[reject,setReject]=useState(false),[fieldEvents,setFieldEvents]=useState(0),[saved,setSaved]=useState('');
  const [busy,setBusy]=useState(false),[buttonDisabled,setButtonDisabled]=useState(false),[buttonVisible,setButtonVisible]=useState(true),[cancelPress,setCancelPress]=useState(false),[icons,setIcons]=useState(true),[presses,setPresses]=useState(0),[accepted,setAccepted]=useState(0),[submits,setSubmits]=useState(0),[metadata,setMetadata]=useState(false);
  const press=(event:ButtonPressEvent)=>{setPresses(count=>count+1);if(cancelPress)event.preventDefault();};
  const [category,setCategory]=useState<SelectSelection>(1),[categoryMultiple,setCategoryMultiple]=useState(false),[categoryPresentation,setCategoryPresentation]=useState<SelectMode>('auto'),[categoryDisabled,setCategoryDisabled]=useState(false),[categoryVisible,setCategoryVisible]=useState(true),[categoryReject,setCategoryReject]=useState(false),[categoryAvailable,setCategoryAvailable]=useState(true),[categoryEvents,setCategoryEvents]=useState(0),[categorySaved,setCategorySaved]=useState(''),[categorySubmits,setCategorySubmits]=useState(0);
  const [checked,setChecked]=useState(false),[mixed,setMixed]=useState(true),[checkDisabled,setCheckDisabled]=useState(false),[checkVisible,setCheckVisible]=useState(true),[checkReject,setCheckReject]=useState(false),[checkPayload,setCheckPayload]=useState(false),[checkEvents,setCheckEvents]=useState(0),[checkSaved,setCheckSaved]=useState(''),[checkSubmits,setCheckSubmits]=useState(0);
  const checkRequest=(event:CheckboxChangeEvent)=>{setCheckEvents(count=>count+1);if(checkReject)event.preventDefault();};
  const checkAccept=(next:boolean)=>{setChecked(next);setMixed(false);};
  const checkSave=(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();setCheckSaved(JSON.stringify([...new FormData(event.currentTarget)]));setCheckSubmits(count=>count+1);};
  const categoryRequest=(event:SelectValueEvent)=>{setCategoryEvents(count=>count+1);if(categoryReject)event.preventDefault();};
  const categorySave=(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();setCategorySaved(JSON.stringify([...new FormData(event.currentTarget)]));setCategorySubmits(count=>count+1);};
  const observe=(event:FieldValueEvent)=>{setFieldEvents(count=>count+1);if(reject)event.preventDefault();};
  const save=(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();const form=event.currentTarget;if(form.reportValidity()){setSaved(JSON.stringify([...new FormData(form,(event.nativeEvent as SubmitEvent).submitter)]));setSubmits(count=>count+1);setMetadata((event.nativeEvent as SubmitEvent).submitter===form.querySelector('vyp-ha-button')!.submitter);}};
  const select=(event:NavigationSelectionEvent)=>{event.preventDefault();setState(model(spanish,event.detail.id,disabled));setCount(value=>value+1);};
  const language=()=>{setSpanish(!spanish);setState(model(!spanish,state.selected!,disabled));};
  const toggleDisabled=()=>{setDisabled(!disabled);setState(model(spanish,'overview',!disabled));};
  const style={backgroundColor:dark?'rgb(20,20,20)':'rgb(255,255,255)','--error-color':dark?'#f28b82':'#b3261e','--divider-color':dark?'rgb(66,66,66)':'rgb(224,224,224)','--primary-text-color':dark?'rgb(235,235,235)':'rgb(28,28,28)','--secondary-text-color':dark?'rgb(189,189,189)':'rgb(89,89,89)','--card-background-color':dark?'rgb(20,20,20)':'rgb(255,255,255)'} as CSSProperties;
  return createElement('section',{style},
    createElement('button',{onClick:()=>setDisclosureBusy(!disclosureBusy)},'Toggle disclosure busy'),createElement('button',{onClick:()=>setDisclosureDisabled(!disclosureDisabled)},'Toggle disclosure disabled'),createElement('button',{onClick:()=>setDisclosureReject(!disclosureReject)},'Reject disclosure'),createElement('button',{onClick:()=>setDisclosureVisible(!disclosureVisible)},'Toggle disclosure mount'),
    disclosureVisible?createElement(Button,{id:'bound-disclosure',state:buttonState({label:'Extra details',expanded,controlsId:'bound-details',loading:disclosureBusy}),disabled:disclosureDisabled,onPressRequest:disclosureRequest,onPress:()=>setExpanded(!expanded)}):null,
    createElement('section',{id:'bound-details',role:'region','aria-label':'Integration details',hidden:!expanded},createElement('button',null,'Edit integration details')),createElement('output',{'aria-label':'Disclosure requests'},String(disclosureRequests)),
    createElement('button',{onClick:language},'Switch language'),createElement('button',{onClick:()=>setDark(!dark)},'Toggle theme'),
    createElement('button',{onClick:toggleDisabled},'Toggle disabled'),createElement('button',{onClick:()=>setVisible(!visible)},'Toggle component'),
    createElement('output',{'aria-label':'Selection events'},String(count)),
    visible?createElement(Tabs,{state,onSelectionRequest:select},createElement('button',{slot:'tasks'},'Add task')):null,
    createElement('button',{onClick:()=>setValue('Programmatic')},'Set field value'),createElement('button',{onClick:()=>setReject(!reject)},'Reject field changes'),
    createElement('button',{onClick:()=>setFieldDisabled(!fieldDisabled)},'Toggle field disabled'),createElement('button',{onClick:()=>setFieldVisible(!fieldVisible)},'Toggle field'),
    createElement('output',{'aria-label':'Field model'},value),createElement('output',{'aria-label':'Field events'},String(fieldEvents)),createElement('output',{'aria-label':'Saved task'},saved),
    createElement('button',{onClick:()=>setBusy(!busy)},'Toggle button busy'),createElement('button',{onClick:()=>setButtonDisabled(!buttonDisabled)},'Toggle button disabled'),createElement('button',{onClick:()=>setCancelPress(!cancelPress)},'Cancel button request'),createElement('button',{onClick:()=>setIcons(!icons)},'Toggle button icons'),createElement('button',{onClick:()=>setButtonVisible(!buttonVisible)},'Toggle action button'),
    createElement('output',{'aria-label':'Press events'},String(presses)),createElement('output',{'aria-label':'Accepted presses'},String(accepted)),createElement('output',{'aria-label':'Submit events'},String(submits)),createElement('output',{'aria-label':'Button metadata'},String(metadata)),
    createElement('form',{'aria-label':'Task form',onSubmit:save},fieldVisible?createElement(TextField,{state:fieldModel(spanish),value,name:'task',defaultValue:'Kitchen',disabled:fieldDisabled,onValueRequest:observe,onValueChange:setValue}):null,
      buttonVisible?createElement(Button,{id:'bound-submit',state:actionModel(spanish,busy),type:'submit',name:'action',value:'save',disabled:buttonDisabled,onPressRequest:press,onPress:()=>setAccepted(count=>count+1),leading:icons?createElement('span',null,'+'):undefined}):null,createElement(Button,{state:resetModel(),type:'reset'})),
    createElement(Feedback,{id:'bound-feedback',state:feedbackState(feedbackReady?{kind:'empty',title:'No tasks yet'}:{kind:'notice',tone:'error',title:'Unable to load tasks',message:'Try loading the list again.'}),
      action:createElement('button',{onClick:()=>setFeedbackReady(true)},'Continue after feedback')}),
    createElement(Grid,{id:'bound-layout',style:{width:'480px'},state:gridState({columns:layoutReviewed?2:3,minColumnWidth:150,label:layoutReviewed?'Reviewed layout':'Household layout'})},
      createElement('div',{role:'list'},createElement(Row,{state:rowState({label:layoutReviewed?'Reviewed supplies':'Inspect supplies',description:'Shopping list'}),
       trailing:createElement('button',{onClick:()=>setLayoutReviewed(true)},'Review list row')}))),
    createElement('button',{onClick:()=>setCardVisible(!cardVisible)},'Toggle task card'),
    cardVisible?createElement(Card,{id:'bound-card',state:cardState({title:cardReviewed?'Reviewed tasks':'Household tasks',headingLevel:cardReviewed?3:2,raised:cardReviewed,actionsLayout:'settings'}),
      actions:cardReviewed?null:createElement('button',{onClick:()=>setCardReviewed(true)},'Review card task')},createElement('p',null,'Check the shared shopping list.')):null,
    createElement('button',{onClick:showDialog},'Open task dialog'),createElement('button',{onClick:()=>setDialogReject(!dialogReject)},'Toggle confirmation rejection'),
    createElement('output',{'aria-label':'Dialog action'},dialogAction),createElement('output',{'aria-label':'Dialog requests'},String(dialogRequests)),
    dialogMounted?createElement(Dialog,{id:'bound-dialog',state:taskDialog,open:dialogOpen,onRequest:dialogRequest,onAction:acceptDialog},
      createElement('p',null,'Task details'),createElement('button',{onClick:()=>{setDialogOpen(false);setDialogMounted(false);}},'Remove task dialog')):null,
    createElement('button',{onClick:()=>{setCategoryMultiple(!categoryMultiple);setCategory(!categoryMultiple?[1,false]:1);}},'Toggle category mode'),createElement('button',{onClick:()=>setCategory(categoryMultiple?['1',false]:false)},'Set category value'),createElement('button',{onClick:()=>setCategory(categoryMultiple?[]:null)},'Clear category'),createElement('button',{onClick:()=>setCategoryReject(!categoryReject)},'Reject category changes'),createElement('button',{onClick:()=>setCategoryDisabled(!categoryDisabled)},'Toggle category disabled'),createElement('button',{onClick:()=>setCategoryAvailable(!categoryAvailable)},'Toggle category options'),createElement('button',{onClick:()=>setCategoryVisible(!categoryVisible)},'Toggle category'),createElement('button',{onClick:()=>setCategoryPresentation('dropdown')},'Use category dropdown'),createElement('button',{onClick:()=>setCategoryPresentation('list')},'Use category list'),
    createElement('output',{'aria-label':'Category model'},JSON.stringify(category)),createElement('output',{'aria-label':'Category events'},String(categoryEvents)),createElement('output',{'aria-label':'Saved categories'},categorySaved),createElement('output',{'aria-label':'Category submits'},String(categorySubmits)),
    createElement('form',{'aria-label':'Category form',onSubmit:categorySave},categoryVisible?createElement(Select,{id:'bound-category',state:categoryModel(spanish,categoryMultiple,categoryAvailable,categoryPresentation),value:category,name:'category',defaultValue:categoryMultiple?[1,false]:1,disabled:categoryDisabled,onValueRequest:categoryRequest,onValueChange:setCategory}):null,createElement(Button,{state:categoryAction(spanish),type:'submit'}),createElement(Button,{state:categoryAction(spanish,true),type:'reset'})),
    createElement('button',{onClick:()=>setChecked(true)},'Set checked'),createElement('button',{onClick:()=>setMixed(!mixed)},'Toggle partial'),createElement('button',{onClick:()=>setCheckReject(!checkReject)},'Reject check changes'),createElement('button',{onClick:()=>setCheckDisabled(!checkDisabled)},'Toggle check disabled'),createElement('button',{onClick:()=>setCheckPayload(!checkPayload)},'Toggle check payload'),createElement('button',{onClick:()=>setCheckVisible(!checkVisible)},'Toggle checkbox'),
    createElement('output',{'aria-label':'Checkbox model'},String(checked)),createElement('output',{'aria-label':'Checkbox events'},String(checkEvents)),createElement('output',{'aria-label':'Saved checkbox'},checkSaved),createElement('output',{'aria-label':'Checkbox submits'},String(checkSubmits)),
    createElement('form',{'aria-label':'Checkbox form',onSubmit:checkSave},checkVisible?createElement(Checkbox,{id:'bound-checkbox',state:checkModel(spanish,mixed),checked,name:'notify',value:checkPayload?'confirmed':'on',disabled:checkDisabled,onCheckedRequest:checkRequest,onCheckedChange:checkAccept}):null,createElement(Button,{state:checkAction(spanish),type:'submit'}),createElement(Button,{state:checkAction(spanish,true),type:'reset'})));


}
createRoot(document.querySelector('main')!).render(createElement(StrictMode,null,createElement(Consumer)));

function SwitchFixture(){
 const [checked,setChecked]=useState(false),[disabled,setDisabled]=useState(false),[reject,setReject]=useState(false),[visible,setVisible]=useState(true),[events,setEvents]=useState(0),[saved,setSaved]=useState('');
 const observe=(event:SwitchChangeEvent)=>{setEvents(count=>count+1);if(reject)event.preventDefault();};
 return createElement('section',null,
  createElement('button',{onClick:()=>setReject(!reject)},'Reject switch changes'),createElement('button',{onClick:()=>setDisabled(!disabled)},'Toggle switch disabled'),createElement('button',{onClick:()=>setVisible(!visible)},'Toggle switch'),
  createElement('output',{'aria-label':'Switch model'},String(checked)),createElement('output',{'aria-label':'Switch events'},String(events)),createElement('output',{'aria-label':'Saved switch'},saved),
 createElement('form',{onSubmit:(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();setSaved(JSON.stringify([...new FormData(event.currentTarget)]));}},
   visible?createElement(Switch,{id:'bound-switch',state:switchState({label:'Enable household alerts',required:true}),checked,disabled,name:'alerts',onCheckedRequest:observe,onCheckedChange:setChecked}):null,
   createElement('button',{type:'submit'},'Save switch'),createElement('button',{type:'reset'},'Reset switch')));
}
const switchTarget=document.createElement('section');document.body.append(switchTarget);createRoot(switchTarget).render(createElement(StrictMode,null,createElement(SwitchFixture)));

registerIconButton();
function IconFixture(){
 const [pressed,setPressed]=useState(false),[disabled,setDisabled]=useState(false),[busy,setBusy]=useState(false),[reject,setReject]=useState(false),[visible,setVisible]=useState(true),[requests,setRequests]=useState(0),[accepted,setAccepted]=useState(0),[submits,setSubmits]=useState(0),[saved,setSaved]=useState(''),[metadata,setMetadata]=useState(false);
 return createElement('section',null,
  createElement('button',{onClick:()=>setReject(v=>!v)},'Reject icon changes'),createElement('button',{onClick:()=>setDisabled(v=>!v)},'Toggle icon disabled'),createElement('button',{onClick:()=>setBusy(v=>!v)},'Toggle icon busy'),createElement('button',{onClick:()=>setVisible(v=>!v)},'Toggle icon'),
  ...[['Icon model',String(pressed)],['Icon requests',String(requests)],['Icon accepted',String(accepted)],['Icon submits',String(submits)],['Saved icon',saved],['Icon submitter',String(metadata)]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
  createElement('form',{'aria-label':'Icon action form',onSubmit:(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();const form=event.currentTarget,submitter=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;setSaved(JSON.stringify([...new FormData(form,submitter)]));setMetadata(submitter===form.querySelector('vyp-ha-icon-button')!.submitter);setSubmits(v=>v+1);}},visible?createElement(IconButton,{id:'bound-icon-button',state:iconButtonState({label:'Pin item',pressed,loading:busy}),type:'submit',name:'action',value:'pin',disabled,onPressRequest:(event:ButtonPressEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();},onPress:()=>{setAccepted(v=>v+1);setPressed(v=>!v);},icon:createElement('svg',{viewBox:'0 0 24 24',fill:'currentColor','aria-hidden':true,focusable:false},createElement('path',{d:'M19 11H13V5H11V11H5V13H11V19H13V13H19Z'}))}):null));
}
const iconTarget=document.createElement('section');document.body.append(iconTarget);createRoot(iconTarget).render(createElement(IconFixture));

registerRadioGroup();
function RadioFixture(){
 const [mode,setMode]=useState<RadioSelection>(null),[digest,setDigest]=useState<string|null>(null),[disabled,setDisabled]=useState(false),[reject,setReject]=useState(false),[visible,setVisible]=useState(true),[events,setEvents]=useState(0),[digestEvents,setDigestEvents]=useState(0),[saved,setSaved]=useState('');
 const observe=(event:RadioValueEvent)=>{setEvents(n=>n+1);if(reject)event.preventDefault();},digestObserve=(event:RadioChangeEvent)=>{setDigestEvents(n=>n+1);if(reject)event.preventDefault();};
 return createElement('section',null,
  createElement('button',{onClick:()=>setReject(v=>!v)},'Reject radio changes'),createElement('button',{onClick:()=>setDisabled(v=>!v)},'Toggle radio disabled'),createElement('button',{onClick:()=>setVisible(v=>!v)},'Toggle radios'),
  ...[['Radio model',JSON.stringify(mode)],['Digest model',JSON.stringify(digest)],['Radio events',String(events)],['Digest events',String(digestEvents)],['Saved radios',saved]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
  createElement('form',{'aria-label':'Radio form',onSubmit:(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();setSaved(JSON.stringify([...new FormData(event.currentTarget)]));}},
   visible?createElement(RadioGroup,{id:'bound-radio-group',state:radioGroupState({label:'Notification mode',required:true,appearance:'cards',columns:2,options:[{label:'Quiet',value:false,description:'No alerts'},{label:'Mentions',value:1},{label:'All',value:'all'}]}),value:mode,disabled,name:'mode',onValueRequest:observe,onValueChange:setMode}):null,
   ...(visible?['off','on'].map((value,index)=>createElement(Radio,{key:value,id:'bound-radio-'+value,state:radioState({label:index===0?'Disable digest':'Enable digest'}),name:'digest',value,checked:digest===value,disabled,onCheckedRequest:digestObserve,onCheckedChange:(checked:boolean)=>setDigest(checked?value:null)})):[]),
   createElement('button',{type:'submit'},'Save radios'),createElement('button',{type:'reset'},'Reset radios')));
}
const radioTarget=document.createElement('section');document.body.append(radioTarget);createRoot(radioTarget).render(createElement(RadioFixture));

registerButtonToggleGroup();
function ToggleGroupFixture() {
  const [value,setValue] = useState<ButtonToggleGroupValue>(1);
  return createElement(ButtonToggleGroup, {id:'bound-toggle-group', state:toggleGroupFixtureState, value,
    onValueRequest:rejectList, onValueChange:setValue});
}
const toggleGroupTarget = document.createElement('section');
document.body.append(toggleGroupTarget);
createRoot(toggleGroupTarget).render(createElement(ToggleGroupFixture));

registerList();
function ListFixture(){
 const [current,setCurrent]=useState('first'),[pressed,setPressed]=useState(false),[reject,setReject]=useState(false),[disabled,setDisabled]=useState(false),[visible,setVisible]=useState(true),[spanish,setSpanish]=useState(false),[requests,setRequests]=useState(0),[accepted,setAccepted]=useState(0),[secondary,setSecondary]=useState(0);
 const rowObserve=(event:RowPressEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();},accept=(detail:RowPressDetail)=>{setAccepted(v=>v+1);if(detail.kind==='action')setPressed(v=>!v);else setCurrent(detail.id);};
 const navigation=(event:RowPressEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();};
 return createElement('section',null,
 ...[['Reject list changes',()=>setReject(v=>!v)],['Toggle list disabled',()=>setDisabled(v=>!v)],['Toggle interactive list',()=>setVisible(v=>!v)],['Translate list',()=>setSpanish(v=>!v)]].map(([label,action])=>createElement('button',{key:String(label),onClick:action as ()=>void},String(label))),
 ...[['List current',current],['Row pressed',String(pressed)],['List requests',String(requests)],['List accepted',String(accepted)],['List secondary',String(secondary)]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
 visible?createElement(InteractiveRow,{id:'bound-interactive-row',state:interactiveRowState({id:'action',label:spanish?'Abrir preferencias':'Open preferences',description:spanish?'Preferencias locales':'Local preferences',pressed,disabled}),onPressRequest:rowObserve,onPress:accept,secondary:createElement('button',{type:'button',onClick:()=>setSecondary(v=>v+1)},'Row secondary')}):null,
 visible?createElement(List,{id:'bound-interactive-list',state:listState({label:spanish?'Configuración':'Configuration',kind:'navigation',items:[{id:'first',label:spanish?'Primera sección':'First section',href:'#first',current:current==='first',disabled},{id:'second',label:spanish?'Segunda sección':'Second section',href:'#second',current:current==='second',disabled}]}),onPressRequest:navigation,onPress:accept,secondary:{second:createElement('button',{type:'button',onClick:()=>setSecondary(v=>v+1)},'List secondary')}}):null);
}
const listTarget=document.createElement('section');document.body.append(listTarget);createRoot(listTarget).render(createElement(StrictMode,null,createElement(ListFixture)));

registerTooltip();
function TooltipFixture(){
 const[open,setOpen]=useState(false),[reject,setReject]=useState(false),[disabled,setDisabled]=useState(false),[visible,setVisible]=useState(true),[spanish,setSpanish]=useState(false),[requests,setRequests]=useState(0),[accepted,setAccepted]=useState(0);
 const observe=(event:TooltipRequestEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();},accept=(detail:TooltipRequestDetail)=>{setAccepted(v=>v+1);setOpen(detail.open);};
 return createElement('section',null,
 ...[['Tooltip open',String(open)],['Tooltip requests',String(requests)],['Tooltip accepted',String(accepted)]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
 ...[['Reject tooltip changes',()=>setReject(v=>!v)],['Toggle tooltip disabled',()=>setDisabled(v=>!v)],['Toggle tooltip',()=>setVisible(v=>!v)],['Tooltip Spanish',()=>setSpanish(v=>!v)]].map(([label,action])=>createElement('button',{key:String(label),type:'button',onClick:action as ()=>void},String(label))),
 visible?createElement(Tooltip,{id:'bound-tooltip',lang:spanish?'es':'en',state:tooltipState({content:spanish?'Ayuda adicional de la aplicación':'Additional application help',open,disabled}),onOpenRequest:observe,onOpenChange:accept},createElement(Button,{state:buttonState({label:spanish?'Abrir preferencias':'Show preferences'})})):null);
}
const tooltipTarget=document.createElement('section');document.body.append(tooltipTarget);createRoot(tooltipTarget).render(createElement(StrictMode,null,createElement(TooltipFixture)));

import {Menu,Expansion} from '@vypdev/ha-ui-react';

import {menuBindingModel,expansionBindingModel} from './model.js';
import {registerMenu,type MenuRequestEvent,type MenuSelectEvent} from '@vypdev/ha-ui/menu';
import type {MenuRequestDetail,MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import {registerExpansion,type ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
import type {ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
registerMenu();registerExpansion();

function MenuFixture(){
 const[open,setOpen]=useState(false),[reject,setReject]=useState(false),[disabled,setDisabled]=useState(false),[visible,setVisible]=useState(true),[spanish,setSpanish]=useState(false),[requests,setRequests]=useState(0),[accepted,setAccepted]=useState(0),[selected,setSelected]=useState(''),[selections,setSelections]=useState(0);
 const observe=(event:MenuRequestEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();},accept=(detail:MenuRequestDetail)=>{setAccepted(v=>v+1);setOpen(detail.open);},selectObserve=(event:MenuSelectEvent)=>{setSelections(v=>v+1);if(reject)event.preventDefault();},select=(detail:MenuSelectDetail)=>setSelected(JSON.stringify(detail));
 return createElement('section',{'data-vyp-ha-context':'standalone','data-vyp-ha-theme':spanish?'dark':'light'},
 ...[['Menu open',String(open)],['Menu requests',String(requests)],['Menu accepted',String(accepted)],['Menu selected',selected],['Menu selections',String(selections)]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
 ...[['Reject menu changes',()=>setReject(v=>!v)],['Toggle menu disabled',()=>setDisabled(v=>!v)],['Toggle menu',()=>setVisible(v=>!v)],['Menu Spanish',()=>setSpanish(v=>!v)]].map(([label,action])=>createElement('button',{key:String(label),type:'button',onClick:action as ()=>void},String(label))),
 visible?createElement(Menu,{id:'bound-menu',lang:spanish?'es':'en',state:menuBindingModel(spanish,open,disabled),onOpenRequest:observe,onOpenChange:accept,onSelectRequest:selectObserve,onSelect:select}):null);
}
const menuTarget=document.createElement('section');document.body.append(menuTarget);createRoot(menuTarget).render(createElement(StrictMode,null,createElement(MenuFixture)));
function ExpansionFixture(){
 const[expanded,setExpanded]=useState(false),[reject,setReject]=useState(false),[disabled,setDisabled]=useState(false),[visible,setVisible]=useState(true),[spanish,setSpanish]=useState(false),[requests,setRequests]=useState(0),[accepted,setAccepted]=useState(0),[secondary,setSecondary]=useState(0);
 const observe=(event:ExpansionRequestEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();},accept=(detail:ExpansionRequestDetail)=>{setAccepted(v=>v+1);setExpanded(detail.expanded);};
 return createElement('section',{'data-vyp-ha-context':'standalone','data-vyp-ha-theme':spanish?'dark':'light'},
 ...[['Expansion expanded',String(expanded)],['Expansion requests',String(requests)],['Expansion accepted',String(accepted)],['Expansion secondary',String(secondary)]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
 ...[['Reject expansion changes',()=>setReject(v=>!v)],['Toggle expansion disabled',()=>setDisabled(v=>!v)],['Toggle expansion',()=>setVisible(v=>!v)],['Expansion Spanish',()=>setSpanish(v=>!v)]].map(([label,action])=>createElement('button',{key:String(label),type:'button',onClick:action as ()=>void},String(label))),
 visible?createElement(Expansion,{id:'bound-expansion',lang:spanish?'es':'en',state:expansionBindingModel(spanish,expanded,disabled),onExpandedRequest:observe,onExpandedChange:accept,leading:createElement('span',null,'+'),actions:createElement(Button,{state:buttonState({label:'Expansion secondary action'}),onPress:()=>setSecondary(v=>v+1)})},createElement('input',{'aria-label':'Expansion draft',defaultValue:'Draft'})):null);
}
const expansionTarget=document.createElement('section');document.body.append(expansionTarget);createRoot(expansionTarget).render(createElement(StrictMode,null,createElement(ExpansionFixture)));

import type {ChipRequestEvent} from '@vypdev/ha-ui/chip';
import {registerChipSet} from '@vypdev/ha-ui/chip-set';
import {registerBadge,type BadgeRequestEvent} from '@vypdev/ha-ui/badge';
import type {ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import {compactFilterModel,compactInputModel,compactBadgeModel} from './model.js';
registerChipSet();registerBadge();

import {Chip,ChipSet,Badge} from '@vypdev/ha-ui-react';
function CompactFixture(){
 const[selected,setSelected]=useState(false),[reject,setReject]=useState(false),[disabled,setDisabled]=useState(false),[visible,setVisible]=useState(true),[spanish,setSpanish]=useState(false),[requests,setRequests]=useState(0),[accepted,setAccepted]=useState(0),[removals,setRemovals]=useState(0),[badgeRequests,setBadgeRequests]=useState(0),[badgeAccepted,setBadgeAccepted]=useState(0);
 const observe=(event:ChipRequestEvent)=>{setRequests(v=>v+1);if(reject)event.preventDefault();},accept=(detail:ChipIntent)=>{setAccepted(v=>v+1);if(detail.kind==='select')setSelected(detail.selected);if(detail.kind==='remove')setRemovals(v=>v+1);},badgeObserve=(event:BadgeRequestEvent)=>{setBadgeRequests(v=>v+1);if(reject)event.preventDefault();};
 return createElement('section',{'data-vyp-ha-context':'standalone','data-vyp-ha-theme':spanish?'dark':'light'},
 ...[['Compact selected',String(selected)],['Compact chip requests',String(requests)],['Compact chip accepted',String(accepted)],['Compact removals',String(removals)],['Compact badge requests',String(badgeRequests)],['Compact badge accepted',String(badgeAccepted)]].map(([label,value])=>createElement('output',{'aria-label':label,key:label},value)),
 ...[['Reject compact changes',()=>setReject(v=>!v)],['Toggle compact disabled',()=>setDisabled(v=>!v)],['Toggle compact components',()=>setVisible(v=>!v)],['Compact Spanish',()=>setSpanish(v=>!v)]].map(([label,action])=>createElement('button',{key:String(label),type:'button',onClick:action as ()=>void},String(label))),
 visible?createElement('div',null,createElement(ChipSet,{'aria-label':'Compact filters',dir:spanish?'rtl':'ltr'},
  createElement(Chip,{id:'bound-filter-chip',lang:spanish?'es':'en',state:compactFilterModel(spanish,selected,disabled),onRequest:observe,onIntent:accept}),
  createElement(Chip,{id:'bound-input-chip',lang:spanish?'es':'en',state:compactInputModel(spanish,disabled),onRequest:observe,onIntent:accept})),
  createElement(Badge,{id:'bound-badge',lang:spanish?'es':'en',state:compactBadgeModel(spanish,disabled),onPressRequest:badgeObserve,onPress:()=>setBadgeAccepted(v=>v+1)})):null);
}
const compactTarget=document.createElement('section');document.body.append(compactTarget);createRoot(compactTarget).render(createElement(StrictMode,null,createElement(CompactFixture)));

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
import {SettingsSection,FormRow,PageActions,Sections,SectionsView,Progress,AppShell,DataTable,SearchFilters,Picker,Heading,StateDisplay,Tile,DateField,DateRangeField,TimeField,NumberField,Slider,Toast} from '@vypdev/ha-ui-react';
import {dateFieldState,dateRangeFieldState,dateRangeValue,timeFieldState,numberFieldState,sliderState,toastState,type NumberFieldValue,type DateFieldValue,type TimeFieldValue,type DateRangeValue} from '@vypdev/ha-ui';
import {registerDateField} from '@vypdev/ha-ui/date-field';
import {registerCoverControls} from '@vypdev/ha-ui/cover-controls';
import {registerHeading,registerStateDisplay,registerTile} from '@vypdev/ha-ui/dashboard';
import type {SectionsViewPanel} from '@vypdev/ha-ui/sections-contracts';
import {installedDashboard,installedDashboardDisplay,installedDashboardHeading,installedDashboardBadge,installedSectionsView,installedSidebarView,installedSectionCards,installedSummaryCards,acceptInstalledDashboard,guardInstalledDashboard} from './dashboard-fixture.js';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {installedPickers,acceptInstalledArea,acceptInstalledPicker,guardInstalledPicker,openInstalledAreaEditor} from './picker-fixture.js';
import {registerSearchFilters} from '@vypdev/ha-ui/search-filters';
import {installedSearch,acceptInstalledSearch} from './search-filters-fixture.js';
import {registerDataTable} from '@vypdev/ha-ui/data-table';
import type {DataTableIntent} from '@vypdev/ha-ui/data-table-contracts';
import {installedTable,installedTableIcon,applyInstalledTable} from './data-table-fixture.js';
import {registerDateRangeField} from '@vypdev/ha-ui/date-range-field';
import {registerTimeField} from '@vypdev/ha-ui/time-field';
import {registerNumberField} from '@vypdev/ha-ui/number-field';
import {registerSlider} from '@vypdev/ha-ui/slider';
import {registerToast} from '@vypdev/ha-ui/toast';
registerDateField();registerDateRangeField();registerDataTable();registerSearchFilters();registerPicker();registerHeading();registerStateDisplay();registerTile();registerCoverControls();registerTimeField();registerNumberField();registerSlider();registerToast();
const setpointState=numberFieldState({label:'Installed setpoint',min:-10,max:35,step:0.25,required:true});
const startDateState=dateFieldState({label:'Installed start date',min:'2024-02-01',max:'2024-04-30',today:'2024-02-28'});
 const startTimeState=timeFieldState({label:'Installed start time',clock:24,precision:'millisecond'});
 const defaultRange=dateRangeValue({start:{date:'2024-02-28'},end:{date:'2024-03-01'}})!;
 const rangeState=dateRangeFieldState({label:'Installed history range',today:'2024-02-28',appearance:'toolbar'});
 const brightnessState=sliderState({label:'Installed brightness',step:5});
function SettingsFixture(){
 const [dashboard,setDashboard]=useState(installedDashboard);
 const [detailsHidden,setDetailsHidden]=useState(false);
 const [cardsOrder,setCardsOrder]=useState<readonly string[]>(),[sectionsOrder,setSectionsOrder]=useState<readonly string[]>();
 const [jobInSummary,setJobInSummary]=useState(false);
 const [activePanel,setActivePanel]=useState<SectionsViewPanel>('content');
 const [pickers,setPickers]=useState(installedPickers);
 const [search,setSearch]=useState(installedSearch);
 const [table,setTable]=useState(installedTable),[tableAction,setTableAction]=useState('');
 function acceptTable(detail:DataTableIntent){
  setTable(current=>applyInstalledTable(current,detail));
  if(detail.kind==='row-action')setTableAction(detail.rowId+' · '+detail.actionId);
 }
 const [drawerOpen,setDrawerOpen]=useState(false);
 const [setpoint,setSetpoint]=useState<NumberFieldValue>(2.5),[brightness,setBrightness]=useState(35),[date,setDate]=useState<DateFieldValue>('2024-02-28'),[time,setTime]=useState<TimeFieldValue>('08:05:07.04'),[range,setRange]=useState<DateRangeValue>(defaultRange);
 const [notice,setNotice]=useState<'alert'|'status'|'closed'>('alert');
 const [spanish,setSpanish]=useState(false),[visible,setVisible]=useState(true),[name,setName]=useState('Kitchen'),[saved,setSaved]=useState(''),[submits,setSubmits]=useState(0);
 return createElement('section',null,createElement('button',{onClick:()=>setSpanish(!spanish)},'Settings Spanish'),createElement('button',{onClick:()=>setVisible(!visible)},'Toggle settings components'),createElement('output',{'aria-label':'Settings saved'},saved),createElement('output',{'aria-label':'Settings submits'},String(submits)),
 createElement('button',{type:'button',onClick:()=>setDetailsHidden(hidden=>!hidden)},'Toggle dashboard details'),
 createElement('button',{type:'button',onClick:()=>{setCardsOrder(['job','controls']);setSectionsOrder(['activity','summary']);}},'Edit dashboard order'),
 visible?createElement(AppShell,{id:'bound-shell',style:{width:320},state:shellState({title:'App workspace',context:'standalone',drawerOpen}),
  floatingActions:createElement('button',{type:'button'},'Installed floating action'),
  sidebar:createElement('a',{href:'#settings-pane'},'Settings page'),onIntent:detail=>setDrawerOpen(detail.open)}):null,
 visible?createElement(SectionsView,{id:'bound-sections-view',style:{width:800},state:installedSectionsView(spanish,detailsHidden,sectionsOrder),
  onReorderRequest:event=>setSectionsOrder(event.detail.items.map(item=>item.id)),
  onTransferRequest:event=>{if(event.detail.cardId==='job')setJobInSummary(event.detail.toSectionId==='summary');}},
  createElement('div',{slot:'activity'},createElement(Sections,{id:'bound-dashboard',style:{width:500},state:installedSectionCards(detailsHidden,cardsOrder,jobInSummary),
   onReorderRequest:event=>setCardsOrder(event.detail.items.map(item=>item.id))},
   !jobInSummary&&createElement('div',{slot:'job'},createElement(Progress,{state:progressState(spanish?{label:'Importación',value:3,max:4}:{label:'Import'})})),
   createElement('button',{slot:'controls',type:'button'},'Import options'))),
  createElement('div',{slot:'summary'},createElement(Sections,{id:'bound-dashboard-summary',state:installedSummaryCards(jobInSummary)},
   createElement('div',{slot:'heading'},'Import summary'),
   jobInSummary&&createElement('div',{slot:'job'},createElement(Progress,{state:progressState(spanish?{label:'Importación',value:3,max:4}:{label:'Import'})}))))):null,
 visible?createElement('div',{id:'sections-sidebar-fixture',hidden:true},
 createElement(SectionsView,{id:'bound-sections-sidebar',style:{width:320},state:installedSidebarView(activePanel),
  onPanelChange:event=>setActivePanel(event.detail.panel)},
  createElement('input',{slot:'main','aria-label':'Installed main draft'}),
  createElement('input',{slot:'dashboard-side','aria-label':'Installed sidebar draft'}))):null,
 createElement('form',{onSubmit:(event:SyntheticEvent<HTMLFormElement>)=>{event.preventDefault();setSaved(JSON.stringify([...new FormData(event.currentTarget)]));setSubmits(v=>v+1);}},visible?createElement(SettingsSection,{id:'bound-settings',lang:spanish?'es':'en',style:{width:800},state:settingsSectionState({heading:spanish?'Preferencias de integración':'Integration preferences',description:spanish?'Solo esta app':'This app only'})},
 createElement(FormRow,{state:formRowState({heading:spanish?'Nombre para mostrar':'Display name',description:name})},createElement('input',{'aria-label':'Settings application name',name:'application',value:name,onInput:(event:SyntheticEvent<HTMLInputElement>)=>setName(event.currentTarget.value)})),
 createElement(PageActions,{state:pageActionsState({label:spanish?'Acciones de preferencias':'Preference actions'})},createElement('button',{type:'submit'},'Save settings'))):null),
 visible?createElement('form',{id:'bound-numeric-form',dir:spanish?'rtl':'ltr'},
   createElement(NumberField,{state:setpointState,value:setpoint,defaultValue:2.5,name:'setpoint',onValueChange:setSetpoint,
    onValueRequest:event=>{if(event.detail.value===12)event.preventDefault();}}),
   createElement(DateField,{state:startDateState,value:date,defaultValue:'2024-02-28',name:'start',onValueChange:setDate,
    onValueRequest:event=>{if(event.detail.value==='2024-03-01')event.preventDefault();}}),
   createElement(TimeField,{state:startTimeState,value:time,defaultValue:'08:05:07.04',name:'time',onValueChange:setTime,
    onValueRequest:event=>{if(event.detail.value==='08:59:07.04')event.preventDefault();}}),
   createElement(DateRangeField,{state:rangeState,value:range,defaultValue:defaultRange,name:'window',onValueChange:setRange,
    onValueRequest:event=>{if(event.detail.value?.end.date==='2024-03-02')event.preventDefault();}}),
   createElement(Slider,{state:brightnessState,value:brightness,defaultValue:35,name:'brightness',onValueChange:setBrightness,
    onValueRequest:event=>{if(event.detail.value===25)event.preventDefault();}})):null,
 visible?createElement(DataTable,{id:'bound-data-table',state:table,onIntent:acceptTable,
  onRequest:event=>{if(event.detail.kind==='row-action'&&event.detail.actionId==='edit')event.preventDefault();}},
  createElement('img',{slot:'icon-light-10',alt:'',src:installedTableIcon}),
  createElement('span',{slot:'row-extra-light-10'},'Calibration'),
  createElement('span',{slot:'cell-power:light-10'},'12.5 watts')):null,
 createElement('output',{'aria-label':'Installed table action'},tableAction),
 visible?createElement(SearchFilters,{id:'bound-search',style:{width:320},state:search,
  onRequest:event=>{if(event.detail.kind==='query'&&event.detail.value==='blocked')event.preventDefault();},
  onIntent:detail=>setSearch(current=>acceptInstalledSearch(current,detail))},
  createElement('p',null,'Installed device results')):null,
 visible?pickers.map(state=>createElement(Picker,{key:state.kind,state,style:{width:320},onRequest:guardInstalledPicker,
  onIntent:detail=>setPickers(current=>acceptInstalledPicker(current,detail)),
  onAddAreaRequest:event=>openInstalledAreaEditor(event,name=>setPickers(current=>acceptInstalledArea(current,name)))})):null,
 visible?createElement('div',{id:'installed-dashboard-presentation',style:{width:320}},
  createElement(Heading,{state:installedDashboardHeading,onIntent:detail=>setDashboard(current=>acceptInstalledDashboard(current,detail))},
    createElement(Badge,{state:installedDashboardBadge,onPress:()=>setDashboard(current=>({...current,last:'badge'}))})),
  createElement(Tile,{state:dashboard.tile,onRequest:guardInstalledDashboard,onIntent:detail=>setDashboard(current=>acceptInstalledDashboard(current,detail))},
    createElement('button',{type:'button',onClick:()=>setDashboard(current=>({...current,last:'feature'}))},'Tile feature')),
  createElement(StateDisplay,{state:installedDashboardDisplay}),
  createElement('output',{'aria-label':'Dashboard action'},dashboard.last)):null,
 visible?createElement(Toast,{id:'bound-toast',state:toastState({placement:'inline',open:notice!=='closed',tone:notice==='alert'?'alert':'status',
   message:notice==='alert'?'Settings sync paused.':'Settings synced.',actionLabel:notice==='alert'?'Retry settings':'',dismissLabel:'Close settings notice'}),
   onIntent:detail=>setNotice(detail.reason==='action'?'status':'closed')}):null);
}
const settingsTarget=document.createElement('section');document.body.append(settingsTarget);createRoot(settingsTarget).render(createElement(SettingsFixture));
