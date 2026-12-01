import {registerTooltip} from '@vypdev/ha-ui/tooltip';
import {tooltipState} from '@vypdev/ha-ui/tooltip-contracts';
import {registerMenu} from '@vypdev/ha-ui/menu';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import {registerInteractiveRow} from '@vypdev/ha-ui/interactive-row';
import {interactiveRowState,listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerIconButton} from '@vypdev/ha-ui/icon-button';
import {registerRadio} from '@vypdev/ha-ui/radio';
import {registerRadioGroup} from '@vypdev/ha-ui/radio-group';
import {radioState,radioGroupState} from '@vypdev/ha-ui/radio-contracts';
import {componentCohort,buttonState,textFieldState,textAreaState,selectState,checkboxState,switchState,iconButtonState} from '@vypdev/ha-ui';
import {registerButton,HaButton} from '@vypdev/ha-ui/button';
import {registerField} from '@vypdev/ha-ui/field';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {registerTabs} from '@vypdev/ha-ui/tabs';
import {registerSelect} from '@vypdev/ha-ui/select';
import {registerSwitch} from '@vypdev/ha-ui/switch';
import {registerCheckbox} from '@vypdev/ha-ui/checkbox';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerGrid,registerRow} from '@vypdev/ha-ui/layout';
import {registerFeedback} from '@vypdev/ha-ui/feedback';

export async function mount(target:HTMLElement,name:string,focus:boolean){
 const constructors={
  'vyp-ha-button':registerButton(),'vyp-ha-field':registerField(),'vyp-ha-textarea':registerTextArea(),
  'vyp-ha-tabs':registerTabs(),'vyp-ha-select':registerSelect(),'vyp-ha-checkbox':registerCheckbox(),
  'vyp-ha-dialog':registerDialog(),'vyp-ha-card':registerCard(),'vyp-ha-grid':registerGrid(),
  'vyp-ha-switch':registerSwitch(),'vyp-ha-row':registerRow(),'vyp-ha-feedback':registerFeedback(),'vyp-ha-icon-button':registerIconButton(),
  'vyp-ha-radio':registerRadio(),'vyp-ha-radio-group':registerRadioGroup(),
  'vyp-ha-interactive-row':registerInteractiveRow(),'vyp-ha-list':registerList(),'vyp-ha-tooltip':registerTooltip(),
  'vyp-ha-menu':registerMenu(),'vyp-ha-expansion':registerExpansion(),
 };
 const form=document.createElement('form');form.dataset.app=name;form.dataset.requests='0';
 const field=new constructors['vyp-ha-field']();field.name='task';field.defaultValue='Kitchen '+name;
 field.state=textFieldState({label:'Task '+name,required:true});
 field.addEventListener('ha-value-request',event=>{field.value=event.detail.value;});
 const textarea=new constructors['vyp-ha-textarea']();textarea.name='note';textarea.defaultValue='Note '+name+String.fromCharCode(10)+'😀';
 textarea.state=textAreaState({label:'Note '+name});textarea.addEventListener('ha-value-request',event=>{textarea.value=event.detail.value;});
 const select=new constructors['vyp-ha-select']();select.name='period';select.state=selectState({label:'Period '+name,clearable:false,options:[{value:'10',label:'Last ten days'}]});select.defaultValue='10';
 select.addEventListener('ha-select-request',event=>{select.value=event.detail.value;});
 const checkbox=new constructors['vyp-ha-checkbox']();checkbox.name='enabled';checkbox.defaultChecked=true;checkbox.state=checkboxState({label:'Enabled '+name});
 checkbox.addEventListener('ha-check-request',event=>{checkbox.checked=event.detail.checked;});
 const binary=new constructors['vyp-ha-switch']();binary.name='switch-enabled';binary.defaultChecked=true;binary.state=switchState({label:'Switch '+name});binary.addEventListener('ha-switch-request',event=>{binary.checked=event.detail.checked;});
 const activate=new constructors['vyp-ha-button']();activate.state=buttonState({label:'Activate '+name});
 activate.addEventListener('ha-press-request',()=>{form.dataset.requests=String(Number(form.dataset.requests)+1);});
 const icon=new constructors['vyp-ha-icon-button']();icon.state=iconButtonState({label:'Pin '+name,pressed:false});icon.addEventListener('ha-press-request',()=>{icon.state=iconButtonState({label:'Pin '+name,pressed:!icon.state.pressed});});
 const radio=new constructors['vyp-ha-radio']();radio.state=radioState({label:'Radio '+name});radio.name='radio';radio.addEventListener('ha-radio-request',event=>{radio.checked=event.detail.checked;});
 const group=new constructors['vyp-ha-radio-group']();group.state=radioGroupState({label:'Mode '+name,options:[{label:'First '+name,value:'first'},{label:'Second '+name,value:'second'}]});group.name='radio-group';group.addEventListener('ha-radio-group-request',event=>{group.value=event.detail.value;});
 const command=new constructors['vyp-ha-interactive-row']();command.state=interactiveRowState({id:'command',label:'Row command '+name,pressed:false});command.addEventListener('ha-row-request',()=>{command.state=interactiveRowState({...command.state!,pressed:!command.state!.pressed});});
 const list=new constructors['vyp-ha-list']();list.state=listState({label:'List '+name,items:[{id:'one',label:'List command '+name}]});list.addEventListener('ha-list-request',()=>{form.dataset.listRequests=String(Number(form.dataset.listRequests??0)+1);});
 const tooltip=new constructors['vyp-ha-tooltip'](),help=new constructors['vyp-ha-button']();help.state=buttonState({label:'Tooltip help '+name});tooltip.state=tooltipState({content:'Application help '+name});tooltip.append(help);tooltip.addEventListener('ha-tooltip-request',event=>{form.dataset.tooltipRequests=String(Number(form.dataset.tooltipRequests??0)+1);tooltip.state=tooltipState({...tooltip.state!,open:event.detail.open});});
 const menu=new constructors['vyp-ha-menu']();menu.state=menuState({label:'Menu '+name,items:[{id:'command',label:'Menu command '+name}]});menu.addEventListener('ha-menu-request',event=>{form.dataset.menuRequests=String(Number(form.dataset.menuRequests??0)+1);menu.state=menuState({...menu.state!,open:event.detail.open});});menu.addEventListener('ha-menu-select',()=>{form.dataset.menuSelections=String(Number(form.dataset.menuSelections??0)+1);});
 const expansion=new constructors['vyp-ha-expansion']();expansion.state=expansionState({label:'Expansion '+name});expansion.style.setProperty('--vyp-ha-motion-duration','0ms');const content=document.createElement('button');content.type='button';content.textContent='Expansion content '+name;expansion.append(content);expansion.addEventListener('ha-expansion-request',event=>{form.dataset.expansionRequests=String(Number(form.dataset.expansionRequests??0)+1);expansion.state=expansionState({...expansion.state!,expanded:event.detail.expanded});});
 const submit=new constructors['vyp-ha-button']();submit.type='submit';submit.name='action';submit.value=name;submit.state=buttonState({label:'Submit '+name});
 const reset=new constructors['vyp-ha-button']();reset.type='reset';reset.state=buttonState({label:'Reset '+name});
 form.append(field,textarea,select,checkbox,binary,activate,icon,radio,group,command,list,tooltip,menu,expansion,submit,reset);
 form.addEventListener('submit',event=>{event.preventDefault();form.dataset.submitted=JSON.stringify([...new FormData(form,event.submitter as HTMLButtonElement)]);});
 target.replaceChildren(form);
 await Promise.all([field,textarea,select,checkbox,binary,activate,icon,radio,group,command,list,tooltip,menu,expansion,help,submit,reset].map(control=>control.updateComplete));await Promise.all([...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(control=>control.updateComplete));
 await Promise.all([...list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(control=>control.updateComplete));
 tooltip.anchor=help.shadowRoot!.querySelector('button')!;
 if(focus){field.value='Preserved '+name;await field.updateComplete;field.focus();}
 return {constructors,rawButton:HaButton,cohort:componentCohort,canonicalConstruction:menu.constructor===constructors['vyp-ha-menu']&&expansion.constructor===constructors['vyp-ha-expansion']&&tooltip.constructor===constructors['vyp-ha-tooltip']&&activate.constructor===constructors['vyp-ha-button']&&icon.constructor===constructors['vyp-ha-icon-button']&&radio.constructor===constructors['vyp-ha-radio']&&group.constructor===constructors['vyp-ha-radio-group']&&command.constructor===constructors['vyp-ha-interactive-row']&&list.constructor===constructors['vyp-ha-list']&&list.shadowRoot!.querySelector('vyp-ha-interactive-row')!.constructor===constructors['vyp-ha-interactive-row']};
}
