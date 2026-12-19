import {afterEach,expect,test,vi} from 'vitest';
import {page,userEvent} from 'vitest/browser';
import {RadioInputError,radioGroupState,radioState} from '../../packages/core/src/radio-contracts.js';
import {HaRadioGroup,registerRadioGroup,type RadioValueEvent} from '../../packages/core/src/components/radio-group.js';
import type {HaRadio} from '../../packages/core/src/components/radio.js';
const state=(patch:Record<string,unknown>={})=>radioGroupState({label:'Notification mode',options:[{label:'Off',value:false},{label:'Mentions only',value:1},{label:'All updates',value:'all'}],...patch});
const radios=(group:HaRadioGroup)=>[...group.shadowRoot!.querySelectorAll('vyp-ha-radio')];
const input=(radio:HaRadio)=>radio.shadowRoot!.querySelector('input')!;
async function settled(group:HaRadioGroup){await group.updateComplete;await Promise.all(radios(group).map(radio=>radio.updateComplete));}
async function mount(patch:Record<string,unknown>={}){registerRadioGroup();const form=document.createElement('form'),group=document.createElement('vyp-ha-radio-group');group.state=state(patch);group.name='mode';form.append(group);document.body.append(form);await settled(group);return{group,form};}
function accept(group:HaRadioGroup){group.addEventListener('ha-radio-group-request',event=>{if(!event.defaultPrevented)group.value=event.detail.value;});}
const entries=(form:HTMLFormElement)=>[...new FormData(form)];
afterEach(()=>document.body.replaceChildren());
test('all 256 supported options mount, select and recover without repeated whole-cohort traversal',async()=>{
 const options=Array.from({length:256},(_,index)=>({label:'Choice '+index,value:index}));
 const {group,form}=await mount({options,required:true});accept(group);expect(radios(group)).toHaveLength(256);
 group.value=255;await settled(group);expect(radios(group).filter(radio=>radio.checked)).toEqual([radios(group)[255]]);expect(entries(form)).toEqual([['mode','255']]);expect(group.checkValidity()).toBe(true);
 group.state=state({options:options.map(option=>({...option,disabled:option.value===255})),required:true});await settled(group);expect(group.value).toBe(255);expect(entries(form)).toEqual([]);expect(group.validity.customError).toBe(true);
 group.focus();await userEvent.keyboard('{ArrowRight}');await settled(group);expect(group.value).toBe(1);expect(entries(form)).toEqual([['mode','1']]);expect(radios(group).filter(radio=>input(radio).tabIndex===0)).toEqual([radios(group)[1]]);
},15_000);
test('default construction, canonical registration and external labels retain explicit ownership',async()=>{
 registerRadioGroup();const group=new HaRadioGroup();group.focus();group.blur();expect(group.state.options).toEqual([]);expect(group.name).toBe('');expect(group.value).toBe(null);expect(group.defaultValue).toBe(null);expect(group.disabled).toBe(false);expect(group.form).toBe(null);expect(registerRadioGroup(customElements)).toBe(HaRadioGroup);expect(()=>registerRadioGroup({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
 const form=document.createElement('form');form.id='owner';document.body.append(form,group);await settled(group);group.setAttribute('form',form.id);expect(group.form).toBe(form);const label=document.createElement('label');group.id='mode';label.htmlFor=group.id;label.textContent='External mode';document.body.append(label);expect([...group.labels]).toEqual([label]);group.removeAttribute('form');expect(group.form).toBe(null);
});
test('a real legend names the radiogroup; all text stays literal and children reuse the independent renderer',async()=>{
 const {group}=await mount({label:'Mode <b>literal</b>',description:'Help <script>literal</script>',error:'Review <i>mode</i>',required:true});expect(group.shadowRoot!.querySelector('legend')!.textContent).toBe('Mode <b>literal</b>');expect(group.shadowRoot!.querySelector('b,script,i')).toBe(null);expect(group.shadowRoot!.querySelector('fieldset')!.getAttribute('role')).toBe('radiogroup');expect(group.shadowRoot!.querySelector('fieldset')!.getAttribute('aria-describedby')).toBe('help error');expect(group.shadowRoot!.querySelector('fieldset')!.getAttribute('aria-required')).toBe('true');expect(radios(group)).toHaveLength(3);expect(radios(group)[0].state).toEqual(radioState({label:'Off'}));expect(input(radios(group)[0]).type).toBe('radio');
});
test('typed controlled values submit once; clicks and arrows emit only the parent intent',async()=>{
 const {group,form}=await mount();accept(group);const seen:RadioValueEvent[]=[],child=vi.fn();document.body.addEventListener('ha-radio-request',child);group.addEventListener('ha-radio-group-request',event=>seen.push(event));await userEvent.click(input(radios(group)[1]));await settled(group);expect(group.value).toBe(1);expect(entries(form)).toEqual([['mode','1']]);expect(seen[0].detail).toEqual({value:1,reason:'change'});expect(Object.isFrozen(seen[0].detail)).toBe(true);expect(seen[0].bubbles&&seen[0].composed&&seen[0].cancelable).toBe(true);expect(child).not.toHaveBeenCalled();group.focus();await userEvent.keyboard('{ArrowRight}');await settled(group);expect(group.value).toBe('all');await userEvent.keyboard('{ArrowRight}');await settled(group);expect(group.value).toBe(false);expect(entries(form)).toEqual([['mode','false']]);expect(radios(group).filter(radio=>radio.checked)).toHaveLength(1);group.blur();document.body.removeEventListener('ha-radio-request',child);
});
test('unhandled and canceled attempts retain accepted selection and current form data',async()=>{
 const {group,form}=await mount();group.value=false;await settled(group);radios(group)[1].click();expect(group.value).toBe(false);expect(radios(group).map(radio=>radio.checked)).toEqual([true,false,false]);const cancel=(event:RadioValueEvent)=>event.preventDefault();group.addEventListener('ha-radio-group-request',cancel);radios(group)[2].click();expect(group.value).toBe(false);expect(entries(form)).toEqual([['mode','false']]);group.removeEventListener('ha-radio-group-request',cancel);group.value='all';expect(entries(form)).toEqual([['mode','all']]);
});
test('required, unavailable, custom errors and disabled recovery preserve explicit accepted values',async()=>{
 const {group,form}=await mount({required:true,requiredMessage:'Elige una opción.'});group.addEventListener('invalid',event=>event.preventDefault());expect(group.willValidate).toBe(true);expect(group.checkValidity()).toBe(false);await settled(group);expect(group.validationMessage).toBe('Elige una opción.');group.value=1;expect(group.checkValidity()).toBe(true);group.state=state({required:true,options:[{label:'Off',value:false},{label:'Mentions only',value:1,disabled:true},{label:'All updates',value:'all'}]});await settled(group);expect(group.value).toBe(1);expect(group.validity.customError).toBe(true);expect(radios(group).filter(radio=>radio.checked)).toEqual([radios(group)[1]]);expect(input(radios(group)[1]).disabled).toBe(true);expect(entries(form)).toEqual([]);accept(group);group.focus();await userEvent.keyboard('{ArrowRight}');await settled(group);expect(group.value).toBe('all');expect(group.checkValidity()).toBe(true);group.setCustomValidity('Review');expect(group.reportValidity()).toBe(false);group.setCustomValidity('');expect(group.validationMessage).toBe('');group.state=state({options:[]});await settled(group);expect(group.shadowRoot!.querySelector('[role=status]')!.textContent).toBe('No options available.');group.focus();group.blur();expect(group.validity.customError).toBe(true);
});
test('disabled and fieldset-first-legend paths gate all children and restore one form entry',async()=>{
 const {group,form}=await mount();group.value='all';group.disabled=true;group.disabled=true;await settled(group);expect(radios(group).every(radio=>input(radio).disabled)).toBe(true);expect(radios(group).map(radio=>radio.checked)).toEqual([false,false,true]);expect(group.willValidate).toBe(false);expect(entries(form)).toEqual([]);group.disabled=false;const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');form.append(fieldset);fieldset.append(legend,group);fieldset.disabled=true;await settled(group);expect(radios(group).every(radio=>input(radio).disabled)).toBe(true);expect(radios(group).map(radio=>radio.checked)).toEqual([false,false,true]);legend.append(group);await settled(group);expect(radios(group).every(radio=>!input(radio).disabled)).toBe(true);expect(entries(form)).toEqual([['mode','all']]);
});
test('pristine defaults, controlled native reset and restore preserve typed false/number/string values',async()=>{
 const {group,form}=await mount();group.defaultValue=false;group.defaultValue=false;expect(group.value).toBe(false);group.value=1;group.defaultValue='all';expect(group.value).toBe(1);const seen:RadioValueEvent[]=[];group.addEventListener('ha-radio-group-request',event=>seen.push(event));form.reset();expect(group.value).toBe(1);expect(seen[0].detail).toEqual({value:'all',reason:'reset'});accept(group);form.reset();expect(group.value).toBe('all');group.defaultValue=false;expect(group.value).toBe(false);group.formStateRestoreCallback('1','restore');expect(group.value).toBe(1);group.formStateRestoreCallback('"all"','autocomplete');expect(group.value).toBe('all');expect(()=>group.formStateRestoreCallback('1','unknown' as 'restore')).toThrow(RadioInputError);for(const raw of [new FormData(),new File(['secret'],'secret.txt'),'[1]','undefined'])expect(()=>group.formStateRestoreCallback(raw,'restore')).toThrow(RadioInputError);
});
test('reset overrides remain dirty and malformed models cannot change the accepted UI',async()=>{
 const {group}=await mount();group.defaultValue=false;group.value='all';group.addEventListener('ha-radio-group-request',event=>{if(event.detail.reason==='reset')group.value=1;});group.formResetCallback();group.defaultValue='all';expect(group.value).toBe(1);for(const [key,value] of [['state',{}],['value',[]],['defaultValue',{}],['disabled','false'],['name','secret\nname']] as const)expect(()=>Reflect.set(group,key,value)).toThrow(RadioInputError);expect(group.value).toBe(1);expect(()=>group.setCustomValidity('secret\nmessage')).toThrow(RadioInputError);group.name='';group.name='';group.name='renamed';group.value=null;expect(group.value).toBe(null);
});
test('stale presentation, value, disabled and unknown origins cannot issue a group request',async()=>{
 const {group}=await mount(),seen=vi.fn();group.addEventListener('ha-radio-group-request',seen);const [first,second]=radios(group),emit=(host:HaRadio,checked=true)=>host.dispatchEvent(new CustomEvent('ha-radio-request',{detail:{checked,reason:'change'},bubbles:true,composed:true,cancelable:true}));emit(first,false);group.value=false;emit(second);await settled(group);group.disabled=true;emit(second);group.disabled=false;group.formDisabledCallback(true);emit(second);group.formDisabledCallback(false);group.state=state({label:'New presentation',options:[{label:'Only',value:false}]});emit(second);await settled(group);const unknown=document.createElement('span');group.shadowRoot!.querySelector('.options')!.append(unknown);unknown.dispatchEvent(new CustomEvent('ha-radio-request',{detail:{checked:true,reason:'change'},bubbles:true,composed:true}));emit(radios(group)[0]);group.remove();emit(radios(group)[0]);expect(seen).not.toHaveBeenCalled();
});
test('horizontal wrapping retains one roving native target per enabled group',async()=>{
 const {group}=await mount({orientation:'horizontal'});group.style.width='140px';await settled(group);expect(getComputedStyle(group.shadowRoot!.querySelector('.options')!).flexDirection).toBe('row');expect(group.shadowRoot!.querySelector('fieldset')!.getAttribute('aria-orientation')).toBe('horizontal');expect(radios(group).filter(radio=>input(radio).tabIndex===0)).toHaveLength(1);group.state=state({options:[{label:'Disabled',value:'x',disabled:true}]});await settled(group);group.focus();expect(radios(group).every(radio=>input(radio).tabIndex===-1)).toBe(true);
});
test('option cards preserve accessible description, layout, native activation and accepted state',async()=>{
 const options=[{label:'Metric system',value:'metric',description:'Celsius and kilograms'},{label:'Disabled',value:'disabled',disabled:true},{label:'US customary',value:'customary',description:'Fahrenheit and pounds'}];
 const {group,form}=await mount({appearance:'cards',columns:2,options});group.dir='rtl';group.style.width='246px';group.defaultValue='metric';accept(group);await settled(group);
 const [metric,unavailable,customary]=radios(group),grid=group.shadowRoot!.querySelector('[part=radios]')!;
 expect(getComputedStyle(grid).gridTemplateColumns).toBe('117px 117px');
 const target=page.getByRole('radio',{name:'Metric system',exact:true});await expect.element(target).toHaveAccessibleDescription('Celsius and kilograms');
 expect(input(metric).getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
 expect(input(metric).getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
 expect(group.scrollWidth).toBe(246);expect(grid.parentElement!.hasAttribute('aria-orientation')).toBe(false);
 const opacity=(radio:HaRadio,selector:string)=>getComputedStyle(radio.shadowRoot!.querySelector(selector)!).opacity;
 expect(opacity(metric,'.card-content')).toBe('1');
 expect(opacity(unavailable,'.card-content')).toBe('0.5');
 group.disabled=true;await settled(group);
 expect(input(metric).checked).toBe(true);
 expect(opacity(metric,'.card-content')).toBe('0.5');
 expect(opacity(metric,'[part=control]')).toBe('0.5');
 expect(opacity(metric,'.copy')).toBe('1');
 expect(entries(form)).toEqual([]);
 group.disabled=false;await settled(group);
 metric.focus();await userEvent.keyboard('{ArrowRight}');await settled(group);expect(entries(form)).toEqual([['mode','customary']]);
 expect(customary.shadowRoot!.activeElement).toBe(input(customary));
 group.state=state({options});await settled(group);expect(customary.shadowRoot!.activeElement).toBe(input(customary));
 expect(entries(form)).toEqual([['mode','customary']]);form.reset();await settled(group);expect(entries(form)).toEqual([['mode','metric']]);
 group.state=state({appearance:'cards',options:[]});await settled(group);expect(group.shadowRoot!.querySelector('[role=status]')!.textContent).toBe('No options available.');
});
test('illustrated cards follow supplied appearance and RTL, recover from image failure, and retain a disabled selection',async()=>{
 const picture=(fill:string)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="94" height="48"><rect width="94" height="48" fill="${fill}"/></svg>`);
 const light=picture('white'),dark=picture('black');
 const options=[{label:'Bottom',value:'bottom',description:'Stacked features',image:{src:light,src_dark:dark,flip_rtl:true}},
  {label:'Inline',value:'inline',description:'Two columns',image:light}];
 const {group,form}=await mount({appearance:'illustrated',columns:2,theme:'light',options});group.style.width='396px';group.value='bottom';accept(group);await settled(group);
 const [bottom,inline]=radios(group),grid=group.shadowRoot!.querySelector('[part=radios]')!;
 expect(getComputedStyle(grid).gridTemplateColumns).toBe('192px 192px');
 await expect.element(page.getByRole('radio',{name:'Bottom',exact:true})).toHaveAccessibleDescription('Stacked features');
 expect(bottom.shadowRoot!.querySelector<HTMLImageElement>('img[part=image]')?.src).toBe(light);
 expect(bottom.shadowRoot!.querySelector('img')?.getAttribute('alt')).toBe('');
 group.state=state({appearance:'illustrated',columns:2,theme:'dark',options});group.dir='rtl';await settled(group);
 const image=bottom.shadowRoot!.querySelector<HTMLImageElement>('img[part=image]')!;
 expect(image.src).toBe(dark);expect(getComputedStyle(image).transform).toMatch(/matrix\(-1,/u);
 inline.click();await settled(group);expect(group.value).toBe('inline');expect(entries(form)).toEqual([['mode','inline']]);
 group.value='bottom';group.state=state({appearance:'illustrated',columns:2,theme:'dark',options:[{...options[0],disabled:true},options[1]]});await settled(group);
 expect(bottom.checked).toBe(true);expect(input(bottom).disabled).toBe(true);expect(entries(form)).toEqual([]);
 group.state=state({appearance:'illustrated',columns:2,options:[{label:'Bottom',value:'bottom'},options[1]]});await settled(group);
 expect(bottom.shadowRoot!.querySelector('img')).toBeNull();
 group.state=state({appearance:'illustrated',columns:2,options:[{label:'Bottom',value:'bottom',image:'/missing.svg'},options[1]]});await settled(group);
 const stale=bottom.shadowRoot!.querySelector('img')!;
 bottom._imageSrc=light;
 stale.dispatchEvent(new Event('error'));await bottom.updateComplete;
 expect(bottom.shadowRoot!.querySelector<HTMLImageElement>('img')?.src).toBe(light);
 group.state=state({appearance:'illustrated',columns:2,options:[{label:'Bottom',value:'bottom',image:'/missing.svg'},options[1]]});await settled(group);
 bottom.shadowRoot!.querySelector('img')!.dispatchEvent(new Event('error'));await bottom.updateComplete;
 expect(bottom.shadowRoot!.querySelector('img')).toBeNull();expect(bottom.shadowRoot!.querySelector('.label')!.textContent).toBe('Bottom');
});
test('malformed name attributes roll back atomically before form serialization',async()=>{
 const {group}=await mount(),errors:unknown[]=[],capture=(event:ErrorEvent)=>{event.preventDefault();errors.push(event.error);};window.addEventListener('error',capture);
 try{group.setAttribute('name','secret\nname');expect(group.name).toBe('mode');expect(group.getAttribute('name')).toBe('mode');const fresh=new HaRadioGroup();fresh.setAttribute('name','secret\nname');expect(fresh.hasAttribute('name')).toBe(false);expect(errors).toHaveLength(2);}finally{window.removeEventListener('error',capture);}
 group.setAttribute('name','changed');expect(group.name).toBe('changed');group.removeAttribute('name');expect(group.name).toBe('');
});
