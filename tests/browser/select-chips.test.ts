import {afterEach,expect,test,vi} from 'vitest';
import {page,userEvent} from 'vitest/browser';
import {selectState} from '../../packages/core/src/select-contracts.js';
import {registerSelect,type HaSelect,type SelectValueEvent} from '../../packages/core/src/components/select.js';
import {SelectionDialog} from '../../packages/core/src/components/selection-dialog.js';
const options=[{value:1,label:'Maintenance'},{value:'1',label:'Shopping'},{value:false,label:'Other'},{value:'archived',label:'Archived',disabled:true}];
async function mount(patch:Record<string,unknown>={}){
 registerSelect();const form=document.createElement('form'),host=document.createElement('vyp-ha-select');host.style.width='320px';host.state=selectState({label:'Category',multiple:true,mode:'dropdown',options,...patch});host.name='category';host.value=[1,false];form.append(host);document.body.append(form);await host.updateComplete;
 const seen:SelectValueEvent[]=[];host.addEventListener('ha-select-request',event=>seen.push(event));return{host,form,seen};
}
const add=(host:HaSelect)=>page.elementLocator(host).getByRole('button',{name:'Category',exact:true});
const dialog=(host:HaSelect)=>page.elementLocator(host).getByRole('dialog',{name:'Category',exact:true,includeHidden:true});
const search=(host:HaSelect)=>page.elementLocator(host).getByRole('combobox',{name:'Search options',exact:true});
afterEach(()=>{document.body.replaceChildren();vi.restoreAllMocks();});
test('multiple dropdown paints selected chips and opens a named modal search without a hidden native select',async()=>{
 const{host,seen}=await mount();expect(host.shadowRoot!.querySelector('select')).toBe(null);
 const remove=page.elementLocator(host).getByRole('button',{name:'Remove Maintenance',exact:true});expect(remove.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);expect(remove.element().getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
 await expect.element(dialog(host)).not.toBeVisible();await add(host).click();await expect.element(dialog(host)).toBeVisible();expect(host.shadowRoot!.activeElement).toBe(search(host).element());
 await expect.element(page.elementLocator(host).getByRole('option',{name:'Maintenance',exact:true})).not.toBeInTheDocument();await expect.element(page.elementLocator(host).getByRole('option',{name:'Archived',exact:true})).toBeDisabled();expect(seen).toHaveLength(0);
});
test('multiple action keeps the field name on its group and names the button by visible text',async()=>{
 const {host}=await mount({label:'State content',actionLabel:'Add'});
 const group=page.elementLocator(host).getByRole('group',{name:'State content',exact:true});
 const trigger=group.getByRole('button',{name:'Add',exact:true});
 expect(trigger.element().textContent).toBe('Add');
 await trigger.click();
 await expect.element(page.elementLocator(host).getByRole('dialog',{name:'State content',exact:true})).toBeVisible();
});
test('search and keyboard commit propose one immutable typed addition without accepting it for the app',async()=>{
 const{host,seen,form}=await mount();await add(host).click();await search(host).fill('shop');await userEvent.keyboard('{ArrowDown}{Enter}');
 expect(seen).toHaveLength(1);expect(seen[0].detail).toEqual({value:[1,false,'1'],reason:'change'});expect(Object.isFrozen(seen[0].detail.value)).toBe(true);expect(host.value).toEqual([1,false]);expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);await expect.element(dialog(host)).not.toBeVisible();expect(host.shadowRoot!.activeElement).toBe(add(host).element());
});
test('category buttons combine with search, preserve selection and restore trigger focus',async()=>{
 const {host,seen,form}=await mount({chipLayout:'inline',categoryFilter:{label:'Filter targets',options:[
  {id:'people',label:'People'},{id:'places',label:'Places'},{id:'empty',label:'Devices'},
 ]},options:[
  {value:1,label:'Home resident',category:'people'},{value:false,label:'Office',category:'places'},
  {value:2,label:'Home visitor',category:'people'},{value:3,label:'Home zone',category:'places'},
 ]});
 const scope=page.elementLocator(host);
 const categories=scope.getByRole('group',{name:'Filter targets'});
 const places=categories.getByRole('button',{name:'Places',exact:true});
 const visitor=scope.getByRole('option',{name:'Home visitor'});
 const zone=scope.getByRole('option',{name:'Home zone'});
 await add(host).click();
 await search(host).fill('home');
 await expect.element(visitor).toBeVisible();
 await userEvent.keyboard('{Tab}{Tab}{Tab}');
 expect(host.shadowRoot!.activeElement).toBe(places.element());
 await userEvent.keyboard('{Space}');
 await expect.element(places).toHaveAttribute('aria-pressed','true');
 await expect.element(visitor).not.toBeInTheDocument();
 await expect.element(zone).toBeVisible();
 expect((search(host).element() as HTMLInputElement).value).toBe('home');
 expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);
 await userEvent.keyboard('{Escape}');
 await expect.element(dialog(host)).not.toBeVisible();
 expect(host.shadowRoot!.activeElement).toBe(add(host).element());
 expect(seen).toHaveLength(0);
 await add(host).click();
 await expect.element(places).toHaveAttribute('aria-pressed','true');
 await categories.getByRole('button',{name:'Devices'}).click();
 await expect.element(scope.getByRole('status')).toHaveTextContent('No options available.');
 await categories.getByRole('button',{name:'Devices'}).click();
 await expect.element(visitor).toBeVisible();
 await visitor.click();
 expect(seen.map(event=>event.detail.value)).toEqual([[1,false,2]]);
 expect(host.shadowRoot!.activeElement).toBe(add(host).element());
});
test('a replaced category configuration ignores retired controls and clears obsolete filters',async()=>{
 const {host,seen}=await mount({chipLayout:'inline',categoryFilter:{label:'Filter targets',options:[
  {id:'places',label:'Places'},{id:'people',label:'People'},
 ]},options:[
  {value:1,label:'Home resident',category:'people'},{value:false,label:'Office',category:'places'},
  {value:2,label:'Home visitor',category:'people'},{value:3,label:'Home zone',category:'places'},
 ]});
 const scope=page.elementLocator(host);
 const places=scope.getByRole('button',{name:'Places',exact:true});
 await add(host).click();
 await places.click();
 await expect.element(places).toHaveAttribute('aria-pressed','true');
 const retired=places.element() as HTMLButtonElement;
 host.state=selectState({label:'Category',multiple:true,mode:'dropdown',chipLayout:'inline',options});
 retired.click();
 await host.updateComplete;
 await add(host).click();
 await expect.element(scope.getByRole('group',{name:'Filter targets'})).not.toBeInTheDocument();
 await expect.element(scope.getByRole('option',{name:'Shopping'})).toBeVisible();
 expect(seen).toHaveLength(0);
});
test('chip removal stays cancelable and successful entries follow option order after accepted changes',async()=>{
 const{host,seen,form}=await mount();const remove=page.elementLocator(host).getByRole('button',{name:'Remove Maintenance',exact:true});const cancel=(event:SelectValueEvent)=>event.preventDefault();host.addEventListener('ha-select-request',cancel);
 await remove.click();expect(seen[0].detail).toEqual({value:[false],reason:'change'});expect(host.value).toEqual([1,false]);host.removeEventListener('ha-select-request',cancel);host.addEventListener('ha-select-request',event=>{host.value=event.detail.value;});await remove.click();await host.updateComplete;expect(host.value).toEqual([false]);
 await add(host).click();await page.elementLocator(host).getByRole('option',{name:'Maintenance',exact:true}).click();await host.updateComplete;expect(host.value).toEqual([false,1]);expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);expect(seen).toHaveLength(3);
});
test('inline chips wrap in option order without changing controlled selection order',async()=>{
 const {host,seen,form}=await mount({chipLayout:'inline'});
 host.style.width='400px';
 host.value=[false,'missing',1];
 await host.updateComplete;
 const labels=()=>Array.from(host.shadowRoot!.querySelectorAll('.multi-chip-label'),chip=>chip.textContent);
 expect(labels()).toEqual(['Maintenance','Other','Select an available option.']);
 expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);
 host.value=[false,1];
 await host.updateComplete;
 const scope=page.elementLocator(host);
 const remove=scope.getByRole('button',{name:'Remove Maintenance',exact:true});
 const chip=remove.element().parentElement!;
 const trigger=add(host).element() as HTMLButtonElement;
 const y=(element:Element)=>element.getBoundingClientRect().y;
 expect(y(chip)).toBe(y(trigger));
 (remove.element() as HTMLButtonElement).focus();
 host.dir='rtl';
 host.style.width='145px';
 expect(y(trigger)).toBeGreaterThan(y(chip));
 expect(host.shadowRoot!.activeElement).toBe(remove.element());
 host.addEventListener('ha-select-request',event=>{host.value=event.detail.value;});
 await userEvent.keyboard('{Enter}');
 await host.updateComplete;
 expect(seen[0].detail.value).toEqual([false]);
 expect(labels()).toEqual(['Other']);
 expect(host.shadowRoot!.activeElement).toBe(trigger);
});
test('reorderable inline chips keep model order and propose keyboard and pointer moves',async()=>{
 const {host,seen,form}=await mount({chipLayout:'inline',reorderable:true,moveLabel:'Move'});
 host.value=[false,1];await host.updateComplete;
 const labels=()=>Array.from(host.shadowRoot!.querySelectorAll('.multi-chip-label'),chip=>chip.textContent);
 expect(labels()).toEqual(['Other','Maintenance']);
 expect([...new FormData(form)]).toEqual([['category','false'],['category','1']]);
 const scope=page.elementLocator(host),other=scope.getByRole('button',{name:'Move Other',exact:true});
 other.element().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',altKey:true,bubbles:true,cancelable:true}));
 expect(seen.at(-1)?.detail.value).toEqual([1,false]);
 expect(host.value).toEqual([false,1]);
 host.value=seen.at(-1)!.detail.value;await host.updateComplete;
 expect(labels()).toEqual(['Maintenance','Other']);
 const move=scope.getByRole('button',{name:'Move Maintenance',exact:true}).element() as HTMLButtonElement;
 vi.spyOn(move,'setPointerCapture').mockImplementation(()=>{});
 vi.spyOn(move,'hasPointerCapture').mockReturnValue(true);
 const release=vi.spyOn(move,'releasePointerCapture').mockImplementation(()=>{});
 const target=scope.getByRole('button',{name:'Move Other',exact:true}).element().getBoundingClientRect();
 const source=move.getBoundingClientRect();
 const emit=(type:string,x:number,y:number)=>move.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,
  pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y}));
 emit('pointerdown',source.x+source.width/2,source.y+source.height/2);
 emit('pointermove',target.x+target.width/2,target.y+target.height/2);
 emit('pointerup',target.x+target.width/2,target.y+target.height/2);
 expect(seen.at(-1)?.detail.value).toEqual([false,1]);
 expect(host.value).toEqual([1,false]);
 expect(release).toHaveBeenCalledWith(7);
});
test('ordered chip drag targets remain usable beside the remove control for short labels',async()=>{
 const {host}=await mount({chipLayout:'inline',reorderable:true,
  options:[{value:1,label:'X'},{value:false,label:'Y'}]});
 const scope=page.elementLocator(host);
 const move=scope.getByRole('button',{name:'Move X',exact:true}).element().getBoundingClientRect();
 const remove=scope.getByRole('button',{name:'Remove X',exact:true}).element().getBoundingClientRect();
 const chip=host.shadowRoot!.querySelector('.multi-chip')!.getBoundingClientRect();
 const icon=scope.getByRole('button',{name:'Move X',exact:true}).element().querySelector('.multi-icon')!.getBoundingClientRect();
 expect([move.width,move.height,icon.width,icon.height]).toEqual([44,44,18,18]);
 expect(chip.width).toBeGreaterThanOrEqual(88);
 expect(move.right).toBeLessThan(remove.left);
});
test('ordered chips reject stale, canceled and out-of-field drags without changing the model',async()=>{
 const {host,seen}=await mount({chipLayout:'inline',reorderable:true});
 const handle=page.elementLocator(host).getByRole('button',{name:'Move Maintenance',exact:true}).element() as HTMLButtonElement;
 vi.spyOn(handle,'setPointerCapture').mockImplementation(()=>{});
 const source=handle.getBoundingClientRect(),field=host.shadowRoot!.querySelector('.multi')!.getBoundingClientRect();
 const x=source.x+source.width/2,y=source.y+source.height/2;
 const send=(type:string,clientX=x,clientY=y,pointerId=9,button=0,isPrimary=true)=>
  handle.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId,pointerType:'touch',
   button,isPrimary,clientX,clientY}));
 send('pointerdown',x,y,9,2);
 send('pointermove',x+60,y);
 send('pointerup',x+60,y);
 send('pointerdown',x,y,9,0,false);
 send('pointermove',x+60,y);
 send('pointerup',x+60,y);
 expect(seen).toHaveLength(0);
 send('pointerdown');
 send('pointerdown');
 send('pointermove',x+60,y,10);
 send('pointerup',x+60,y,10);
 send('pointermove',x+1,y);
 send('pointerup',x+1,y);
 expect(seen).toHaveLength(0);
 send('pointerdown');
 send('pointermove',x+5,y);
 send('pointerup',x+5,y);
 expect(seen).toHaveLength(0);
 send('pointerdown');
 send('pointermove',x+60,y);
 send('pointerup',field.right+10,y);
 expect(seen).toHaveLength(0);
 send('pointerdown');
 send('pointermove',x+60,y);
 send('pointercancel');
 expect(seen).toHaveLength(0);
 send('pointerdown');
 send('pointermove',x+60,y);
 handle.dispatchEvent(new Event('lostpointercapture'));
 expect(seen).toHaveLength(0);
 send('pointerdown');
 send('pointermove',x+60,y);
 host.value=[false,1];
 send('pointermove',x+80,y);
 send('pointerup',x+80,y);
 expect(seen).toHaveLength(0);
 await host.updateComplete;
 expect(host.value).toEqual([false,1]);
 const current=page.elementLocator(host).getByRole('button',{name:'Move Maintenance',exact:true}).element() as HTMLButtonElement;
 const stale=(type:string)=>current.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:11,isPrimary:true,button:0}));
 current.disabled=true;stale('pointerdown');current.disabled=false;
 current.remove();stale('pointerdown');
 expect(seen).toHaveLength(0);
});
test('ordered chip keyboard moves respect RTL, model boundaries and modifier keys',async()=>{
 const {host,seen,form}=await mount({chipLayout:'inline',reorderable:true});
 const scope=page.elementLocator(host);
 const first=scope.getByRole('button',{name:'Move Maintenance',exact:true}).element() as HTMLButtonElement;
 const second=scope.getByRole('button',{name:'Move Other',exact:true}).element() as HTMLButtonElement;
 const key=(handle:HTMLButtonElement,key:string,extra:KeyboardEventInit={})=>
  handle.dispatchEvent(new KeyboardEvent('keydown',{key,altKey:true,bubbles:true,cancelable:true,...extra}));
 for(const extra of [{altKey:false},{ctrlKey:true},{metaKey:true},{shiftKey:true}])key(first,'ArrowRight',extra);
 key(first,'Home');key(first,'ArrowLeft');key(second,'ArrowRight');
 expect(seen).toHaveLength(0);
 key(first,'ArrowRight');key(first,'ArrowDown');key(second,'ArrowUp');
 expect(seen.map(event=>event.detail.value)).toEqual([[false,1],[false,1],[false,1]]);
 expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);
 host.dir='rtl';
 key(first,'ArrowRight');key(second,'ArrowLeft');
 expect(seen).toHaveLength(3);
 key(first,'ArrowLeft');key(second,'ArrowRight');
 expect(seen).toHaveLength(5);
 host.disabled=true;
 key(first,'ArrowLeft');
 expect(seen).toHaveLength(5);
});
test('the add action centers each wrapped line of a right-to-left label',async()=>{
 const name='أضف تسمية جديدة';
 const {host,form}=await mount({chipLayout:'inline',label:name});
 host.dir='rtl';
 host.lang='ar';
 form.style.width='115px';
 host.value=[];
 await host.updateComplete;
 const trigger=page.elementLocator(host).getByRole('button',{name,exact:true}).element();
 const label=trigger.querySelector('.multi-add-label')!;
 const range=document.createRange();
 range.selectNodeContents(label);
 const lines=[...range.getClientRects()];
 const bounds=label.getBoundingClientRect();
 expect(lines.length).toBeGreaterThan(1);
 expect(lines.some(line=>bounds.width-line.width>2)).toBe(true);
 for(const line of lines){
  expect(line.left-bounds.left).toBeCloseTo(bounds.right-line.right,0);
 }
 expect(trigger.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
});
test('decorated choices keep native-style paint and accessible controlled values',async()=>{
 const iconPath='M2 2H22V22Z';
 const {host,form,seen}=await mount({chipLayout:'inline',options:[
  {value:1,label:'Maintenance',color:'#005a64',iconPath},
  {value:false,label:'Other',color:'#ffc107'},
  {value:'1',label:'Shopping',color:'#005a64',iconPath},
  {value:'archived',label:'Archived',iconPath,disabled:true},
 ]});
 const [dark,light]=host.shadowRoot!.querySelectorAll('[part=chip]');
 expect(getComputedStyle(dark,'::before').backgroundColor).toBe('rgb(0, 90, 100)');
 expect(getComputedStyle(dark).color).toBe('rgb(255, 255, 255)');
 expect(getComputedStyle(light).color).toBe('rgb(0, 0, 0)');
 expect(dark.querySelector('[part=chip-icon] svg')?.getAttribute('aria-hidden')).toBe('true');
 expect(dark.querySelector('[part=chip-icon]')?.getBoundingClientRect().width).toBe(18);
 expect(light.querySelector('[part=chip-icon]')).toBeNull();
 expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);
 await add(host).click();
 const scope=page.elementLocator(host);
 const choice=scope.getByRole('option',{name:'Shopping',exact:true});
 const swatch=choice.element().querySelector('[part=option-color]')!;
 expect(swatch.getBoundingClientRect().width).toBe(20);
 expect(getComputedStyle(swatch).backgroundColor).toBe('rgb(0, 90, 100)');
 expect(choice.element().querySelector('[part=option-icon] path')?.getAttribute('d')).toBe(iconPath);
 await expect.element(scope.getByRole('option',{name:'Archived',exact:true})).toBeDisabled();
 await search(host).fill('shop');
 await userEvent.keyboard('{ArrowDown}{Enter}');
 expect(seen).toHaveLength(1);
 expect(seen[0].detail.value).toEqual([1,false,'1']);
 expect(host.value).toEqual([1,false]);
 expect(host.shadowRoot!.activeElement).toBe(add(host).element());
});
test('inline picker keeps its search and focused option through responsive sheet placement',async()=>{
 const previous=[innerWidth,innerHeight] as const;
 await page.viewport(320,800);
 const {host,seen,form}=await mount({chipLayout:'inline',closeLabel:'Cerrar'});
 const popup=host.shadowRoot!.querySelector<HTMLElement>('[part=popup]')!;
 const scope=page.elementLocator(host);
 const close=scope.getByRole('button',{name:'Cerrar',exact:true});
 try{
  await add(host).click();
  await expect.element(close).toBeVisible();
  const input=search(host).element();
  expect(host.shadowRoot!.activeElement).toBe(input);
  const rect=popup.getBoundingClientRect();
  expect([rect.x,rect.y,rect.width,rect.bottom]).toEqual([0,48,320,800]);
  expect(getComputedStyle(popup).borderTopLeftRadius).toBe('20px');
  await search(host).fill('shop');
  await userEvent.keyboard('{ArrowDown}');
  const active=input.getAttribute('aria-activedescendant');
  expect(active).toBeTruthy();
  await page.viewport(1280,800);
  await expect.poll(()=>popup.dataset.placement).toBe('bottom');
  expect(popup.getBoundingClientRect().width).toBe(320);
  expect(popup.getBoundingClientRect().top).toBe(host.shadowRoot!.querySelector('[part=multiple]')!.getBoundingClientRect().bottom);
  expect(host.shadowRoot!.activeElement).toBe(input);
  expect(getComputedStyle(popup.querySelector('[part=sheet-close]')!).display).toBe('none');
  await page.viewport(1280,480);
  await expect.poll(()=>popup.dataset.placement).toBe('sheet');
  expect(popup.getBoundingClientRect().width).toBe(600);
  expect(popup.getBoundingClientRect().left).toBe(340);
  expect(input.getAttribute('aria-activedescendant')).toBe(active);
  await expect.element(search(host)).toHaveValue('shop');
  await userEvent.keyboard('{Enter}');
  await expect.element(dialog(host)).not.toBeVisible();
  expect(host.shadowRoot!.activeElement).toBe(add(host).element());
  expect(seen.map(event=>event.detail.value)).toEqual([[1,false,'1']]);
  expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);
  await add(host).click();
  await close.click();
  await expect.element(dialog(host)).not.toBeVisible();
  expect(host.shadowRoot!.activeElement).toBe(add(host).element());
  expect(seen).toHaveLength(1);
 }finally{await page.viewport(...previous);}
});
test('create and edit actions send typed intents independently of selection and removal',async()=>{
 const optionsWithDisabled=options.map(option=>option.value===false?{...option,disabled:true}:option);
 const {host,seen,form}=await mount({chipLayout:'inline',editChipLabel:'Edit',createOption:{label:'New option',suggestion:'Create “{query}”'},options:optionsWithDisabled});
 const actions: CustomEvent[]=[];
 host.addEventListener('ha-select-action-request',event=>{event.preventDefault();actions.push(event);});
 const scope=page.elementLocator(host);
 const edit=scope.getByRole('button',{name:'Edit Maintenance'});
 await edit.click();
 expect(host.shadowRoot!.activeElement).toBe(edit.element());
 await expect.element(scope.getByRole('button',{name:'Edit Other'})).not.toBeInTheDocument();
 expect(typeof actions[0].detail.value).toBe('number');
 expect(actions[0].detail).toEqual({kind:'edit',value:1});
 expect(Object.isFrozen(actions[0].detail)).toBe(true);
 expect(actions[0].defaultPrevented).toBe(true);
 await add(host).click();
 await search(host).fill('  <b>$&</b>  ');
 await expect.element(scope.getByRole('option',{name:'Create “<b>$&</b>”'})).toBeVisible();
 await userEvent.keyboard('{ArrowDown}{Enter}');
 expect(actions.at(-1)?.detail).toEqual({kind:'create',query:'<b>$&</b>'});
 expect(host.shadowRoot!.activeElement).toBe(add(host).element());
 await add(host).click();
 await search(host).fill('MAINTENANCE');
 await scope.getByRole('option',{name:'New option'}).click();
 expect(actions.at(-1)?.detail).toEqual({kind:'create',query:''});
 expect(host.value).toEqual([1,false]);
 expect([...new FormData(form)]).toEqual([['category','1']]);
 expect(seen).toHaveLength(0);
 const previousEdit=edit.element() as HTMLButtonElement;
 host.disabled=true;
 previousEdit.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 expect(actions).toHaveLength(3);
});
test('a create row without suggested copy still provides the current query',async()=>{
 const {host}=await mount({createOption:{label:'New option'}});
 const details: unknown[]=[];
 host.addEventListener('ha-select-action-request',event=>details.push(event.detail));
 await add(host).click();
 await search(host).fill('Unknown');
 await page.elementLocator(host).getByRole('option',{name:'New option'}).click();
 expect(details).toEqual([{kind:'create',query:'Unknown'}]);
});
test('focus-driven state changes retire a create or edit action before it is sent',async()=>{
 const config={chipLayout:'inline',editChipLabel:'Edit',createOption:{label:'New option'}};
 const {host}=await mount(config);
 const action=vi.fn();
 host.addEventListener('ha-select-action-request',action);
 const trigger=add(host).element() as HTMLButtonElement;
 const edit=page.elementLocator(host).getByRole('button',{name:'Edit Maintenance'}).element() as HTMLButtonElement;
 trigger.focus();
 edit.addEventListener('focus',()=>{host.state=selectState({label:'Category',multiple:true,mode:'dropdown',options,...config});},{once:true});
 edit.click();
 expect(action).not.toHaveBeenCalled();
 await host.updateComplete;
 await add(host).click();
 await expect.element(search(host)).toBeVisible();
 trigger.addEventListener('focus',()=>{host.disabled=true;},{once:true});
 await userEvent.keyboard('{ArrowUp}{Enter}');
 expect(action).not.toHaveBeenCalled();
 expect(host.disabled).toBe(true);
});
test('a short editable chip offers separate pointer targets for its label and removal',async()=>{
 const {host,seen}=await mount({chipLayout:'inline',editChipLabel:'Edit',options:[{value:1,label:'X'}]});
 host.value=[1];
 await host.updateComplete;
 const scope=page.elementLocator(host);
 const action=vi.fn();
 host.addEventListener('ha-select-action-request',action);
 await scope.getByRole('button',{name:'Edit X',exact:true}).click();
 expect(action).toHaveBeenCalledTimes(1);
 expect(seen).toHaveLength(0);
 await scope.getByRole('button',{name:'Remove X',exact:true}).click();
 expect(action).toHaveBeenCalledTimes(1);
 expect(seen.map(event=>event.detail.value)).toEqual([[]]);
});
test('inline sheet follows the visual viewport and allows drag dismissal from its handle',async()=>{
 const previous=[innerWidth,innerHeight] as const;
 await page.viewport(360,800);
 const {host,seen}=await mount({chipLayout:'inline'});
 const viewport=Object.assign(new EventTarget(),{height:540,offsetTop:10}) as VisualViewport;
 const port=vi.spyOn(window,'visualViewport','get').mockReturnValue(viewport);
 const popup=host.shadowRoot!.querySelector<HTMLElement>('[part=popup]')!;
 const close=page.elementLocator(host).getByRole('button',{name:'Close',exact:true});
 const touch=(target:Element,type:string,y:number,time:number)=>{
  const point=new Touch({identifier:1,target,clientX:180,clientY:y});
  const event=new TouchEvent(type,{bubbles:true,composed:true,cancelable:true,touches:type==='touchend'?[]:[point],changedTouches:[point]});
  Object.defineProperty(event,'timeStamp',{value:time});
  target.dispatchEvent(event);
  return event;
 };
 try{
  await add(host).click();
  await expect.element(close).toBeVisible();
  expect(popup.getBoundingClientRect().bottom).toBe(550);
  expect(popup.getBoundingClientRect().top).toBe(58);
  Object.assign(viewport,{height:490,offsetTop:12});
  viewport.dispatchEvent(new Event('resize'));
  viewport.dispatchEvent(new Event('scroll'));
  expect(popup.getBoundingClientRect().bottom).toBe(502);
  expect(popup.getBoundingClientRect().top).toBe(60);
  Object.assign(viewport,{height:856,offsetTop:0});
  viewport.dispatchEvent(new Event('resize'));
  expect(popup.getBoundingClientRect().bottom).toBe(800);
  expect(popup.getBoundingClientRect().top).toBe(48);
  port.mockReturnValue(null);
  window.dispatchEvent(new Event('resize'));
  expect(popup.getBoundingClientRect().bottom).toBe(800);
  const handle=close.element();
  touch(handle,'touchstart',55,100);
  expect(touch(handle,'touchmove',127,145).defaultPrevented).toBe(true);
  expect(popup.getBoundingClientRect().top).toBe(120);
  await page.viewport(1280,800);
  await expect.poll(()=>popup.dataset.placement).toBe('bottom');
  expect(popup.style.getPropertyValue('--_sheet-offset')).toBe('');
  touch(handle,'touchstart',55,160);
  expect(touch(handle,'touchmove',127,180).defaultPrevented).toBe(false);
  await page.viewport(360,800);
  await expect.poll(()=>popup.dataset.placement).toBe('sheet');
  touch(handle,'touchstart',55,210);
  touch(handle,'touchmove',127,255);
  touch(handle,'touchend',127,266);
  await expect.element(dialog(host)).not.toBeVisible();
  expect(host.shadowRoot!.activeElement).toBe(add(host).element());
  expect(seen).toHaveLength(0);
  await add(host).click();
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog(host)).not.toBeVisible();
 }finally{port.mockRestore();await page.viewport(...previous);}
});
test('disabled fieldsets block every action and omit successful entries',async()=>{
 const{host,seen,form}=await mount();const fieldset=document.createElement('fieldset');fieldset.disabled=true;form.append(fieldset);fieldset.append(host);await host.updateComplete;
 expect((add(host).element() as HTMLButtonElement).disabled).toBe(true);const remove=page.elementLocator(host).getByRole('button',{name:'Remove Maintenance',exact:true});expect((remove.element() as HTMLButtonElement).disabled).toBe(true);add(host).element().dispatchEvent(new MouseEvent('click',{bubbles:true}));remove.element().dispatchEvent(new MouseEvent('click',{bubbles:true}));await expect.element(dialog(host)).not.toBeVisible();expect(seen).toHaveLength(0);expect([...new FormData(form)]).toEqual([]);
});
test('Escape, reset, restoration and disconnection retire the modal without a stray selection request',async()=>{
 const{host,seen,form}=await mount();await add(host).click();await userEvent.keyboard('{Tab}');expect(host.shadowRoot!.activeElement).toBe(search(host).element());await userEvent.keyboard('{Escape}');await expect.element(dialog(host)).not.toBeVisible();expect(host.shadowRoot!.activeElement).toBe(add(host).element());expect(seen).toHaveLength(0);
 await add(host).click();form.reset();await expect.element(dialog(host)).not.toBeVisible();expect(seen).toHaveLength(1);expect(seen[0].detail.reason).toBe('reset');
 await add(host).click();host.formStateRestoreCallback('["1"]','restore');await expect.element(dialog(host)).not.toBeVisible();expect(seen).toHaveLength(2);expect(seen[1].detail.value).toEqual(['1']);
 await add(host).click();const old=search(host).element(),modal=dialog(host).element() as HTMLDialogElement;host.remove();old.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));expect(modal.open).toBe(false);expect(seen).toHaveLength(2);
});
test('localized search and empty results preserve the controlled model when there is no choice',async()=>{
 const{host,seen}=await mount({searchLabel:'Buscar categorías',searchPlaceholder:'Buscar',notFoundMessage:'Sin coincidencias.',removeLabel:'Eliminar'});await expect.element(page.elementLocator(host).getByRole('button',{name:'Eliminar Maintenance',exact:true})).toBeVisible();await add(host).click();const input=page.elementLocator(host).getByRole('combobox',{name:'Buscar categorías',exact:true});await input.fill('unmatched');await expect.element(page.elementLocator(host).getByRole('status')).toHaveTextContent('Sin coincidencias.');await userEvent.keyboard('{ArrowDown}{Enter}');expect(host.value).toEqual([1,false]);expect(seen).toHaveLength(0);await expect.element(dialog(host)).toBeVisible();
});

test('imperative focus, blur and native modal closure preserve the model and reconcile expanded state',async()=>{
 const{host,seen}=await mount({description:'Choose categories.',error:'Review categories.'});host.focus();expect(host.shadowRoot!.activeElement).toBe(add(host).element());
 await expect.element(page.elementLocator(host).getByText('Choose categories.',{exact:true})).toBeVisible();await expect.element(page.elementLocator(host).getByText('Review categories.',{exact:true})).toBeVisible();await expect.element(add(host)).toHaveAttribute('aria-invalid','true');
 await add(host).click();host.focus();expect(host.shadowRoot!.activeElement).toBe(search(host).element());host.blur();await expect.element(dialog(host)).not.toBeVisible();expect(seen).toHaveLength(0);
 await add(host).click();(dialog(host).element() as HTMLDialogElement).close();await expect.element(add(host)).toHaveAttribute('aria-expanded','false');expect(host.value).toEqual([1,false]);expect(seen).toHaveLength(0);
});
test('empty and wrong-mode models remain untouched until an explicit available addition',async()=>{
 const{host,seen}=await mount({options:[],emptyMessage:'No categories.'});host.value=null;await host.updateComplete;await add(host).click();await expect.element(page.elementLocator(host).getByRole('status')).toHaveTextContent('No categories.');await userEvent.keyboard('{ArrowDown}{ArrowUp}{Home}{End}{Enter}');await expect.element(search(host)).not.toHaveAttribute('aria-activedescendant');expect(host.value).toBe(null);expect(seen).toHaveLength(0);
 host.state=selectState({label:'Category',multiple:true,mode:'dropdown',options});host.value='wrong mode';await host.updateComplete;expect(host.checkValidity()).toBe(false);await add(host).click();await page.elementLocator(host).getByRole('option',{name:'Maintenance',exact:true}).click();expect(seen).toHaveLength(1);expect(seen[0].detail.value).toEqual([1]);expect(host.value).toBe('wrong mode');
});
test('search navigation skips disabled choices, clamps, and preserves browser command modifiers',async()=>{
 const{host,seen}=await mount({options:[...options,{value:true,label:'Extra'}]});await add(host).click();await userEvent.keyboard('{ArrowDown}');await expect.element(search(host)).toHaveAttribute('aria-activedescendant','multi-option-1');await userEvent.keyboard('{End}{ArrowDown}');await expect.element(search(host)).toHaveAttribute('aria-activedescendant','multi-option-4');await userEvent.keyboard('{Home}{ArrowUp}');await expect.element(search(host)).toHaveAttribute('aria-activedescendant','multi-option-1');
 for(const modifier of ['altKey','ctrlKey','metaKey'])for(const key of ['Tab','ArrowDown']){const event=new KeyboardEvent('keydown',{key,[modifier]:true,bubbles:true,cancelable:true});search(host).element().dispatchEvent(event);expect(event.defaultPrevented).toBe(false);}
 await expect.element(search(host)).toHaveAttribute('aria-activedescendant','multi-option-1');await userEvent.keyboard('{Enter}');expect(seen).toHaveLength(1);expect(seen[0].detail.value).toEqual([1,false,'1']);
});
test('the maximum model count cannot overflow through a forged available-option activation',async()=>{
 const{host,seen}=await mount({options:[{value:999,label:'Next'}]});host.value=Array.from({length:256},(_,index)=>index);await host.updateComplete;await add(host).click();const option=page.elementLocator(host).getByRole('option',{name:'Next',exact:true});await expect.element(option).toHaveAttribute('aria-disabled','true');(option.element() as HTMLElement).click();await userEvent.keyboard('{ArrowDown}{Enter}');expect(host.value).toHaveLength(256);expect(seen).toHaveLength(0);
});
test('replaced state, values and modes reject retired controls and reconnect requires a fresh render',async()=>{
 const{host,seen}=await mount();await add(host).click();const oldInput=search(host).element(),oldOption=page.elementLocator(host).getByRole('option',{name:'Shopping',exact:true}).element() as HTMLElement,oldRemove=host.shadowRoot!.getElementById('multi-remove-0')!;
 host.state=selectState({...host.state,description:'Replacement'});oldOption.click();oldInput.dispatchEvent(new Event('input',{bubbles:true}));oldInput.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));expect(seen).toHaveLength(0);await host.updateComplete;
 host.value=[false];oldRemove.click();expect(seen).toHaveLength(0);await host.updateComplete;
 const retiredAdd=add(host).element() as HTMLButtonElement;host.state=selectState({...host.state,mode:'list'});await host.updateComplete;retiredAdd.click();expect(seen).toHaveLength(0);await expect.element(page.elementLocator(host).getByRole('checkbox',{name:'Other',exact:true})).toBeChecked();
 host.state=selectState({...host.state,mode:'dropdown'});await host.updateComplete;retiredAdd.click();expect(seen).toHaveLength(0);const beforeReconnect=add(host).element() as HTMLButtonElement;host.remove();beforeReconnect.click();document.body.append(host);beforeReconnect.click();expect(seen).toHaveLength(0);await host.updateComplete;await add(host).click();await expect.element(dialog(host)).toBeVisible();
});
test('removed current nodes cannot replay option, removal, search or opening events',async()=>{
 const{host,seen}=await mount();await add(host).click();const option=page.elementLocator(host).getByRole('option',{name:'Shopping',exact:true}).element() as HTMLElement;option.remove();option.click();expect(seen).toHaveLength(0);
 const remove=host.shadowRoot!.getElementById('multi-remove-0')!;remove.remove();remove.click();expect(seen).toHaveLength(0);
 const input=search(host).element() as HTMLInputElement;input.remove();input.value='shop';input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));host.focus();expect(seen).toHaveLength(0);host.blur();
 const trigger=add(host).element() as HTMLButtonElement;trigger.remove();trigger.click();expect(seen).toHaveLength(0);
});
test.each(['disabled','fieldset','value','state','disconnect'])('a synchronous focus observer can retire a chip-removal intent through %s',async action=>{
 const{host,form,seen}=await mount();const fieldset=document.createElement('fieldset');form.append(fieldset);fieldset.append(host);await host.updateComplete;
 add(host).element().addEventListener('focus',()=>{if(action==='disabled')host.disabled=true;else if(action==='fieldset')fieldset.disabled=true;else if(action==='value')host.value=['1'];else if(action==='state')host.state=selectState({...host.state,description:'New configuration'});else host.remove();},{once:true});
 await page.elementLocator(host).getByRole('button',{name:'Remove Maintenance',exact:true}).click();expect(seen).toHaveLength(0);
});
test('model ownership survives a synchronous focus observer when a chosen option closes the dialog',async()=>{
 const{host,seen}=await mount();await add(host).click();add(host).element().addEventListener('focus',()=>{host.value=[false];},{once:true});await search(host).fill('shop');await userEvent.keyboard('{ArrowDown}{Enter}');expect(seen).toHaveLength(0);expect(host.value).toEqual([false]);await expect.element(dialog(host)).not.toBeVisible();
});

function dialogPorts(){
 registerSelect();const host=document.createElement('vyp-ha-select'),anchor=document.createElement('button'),modal=document.createElement('dialog'),surface=document.createElement('div');anchor.textContent='Port anchor';anchor.style.cssText='position:fixed;right:0;bottom:8px';modal.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0';surface.style.cssText='position:fixed;height:100px;background:white';
 const first=document.createElement('input'),last=document.createElement('button');first.autofocus=true;last.textContent='Last';surface.append(first,last);return{host,anchor,modal,surface,first,last};
}
test('modal adapter guards detached ports, flips/clamps and removes every observer on close/disconnect',async()=>{
 const{host,anchor,modal,surface,first,last}=dialogPorts();const dismiss=vi.fn(()=>controller.close()),controller=new SelectionDialog(host,dismiss);controller.position();controller.close();controller.show(anchor,modal,surface);expect(controller.opened).toBe(false);
 document.body.append(host,anchor);controller.show(anchor,modal,surface);expect(controller.opened).toBe(false);document.body.append(modal);controller.show(anchor,modal,surface);expect(controller.opened).toBe(false);modal.append(surface);
 anchor.focus();controller.show(anchor,modal,surface);expect(controller.opened).toBe(true);expect(surface.dataset.placement).toBe('top');expect(surface.getBoundingClientRect().width).toBe(250);expect(parseFloat(surface.style.left)).toBeGreaterThanOrEqual(16);expect(surface.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth-16);expect(document.activeElement).toBe(first);
 anchor.style.bottom='auto';anchor.style.top='8px';window.dispatchEvent(new Event('resize'));expect(surface.dataset.placement).toBe('bottom');expect(parseFloat(surface.style.top)).toBe(anchor.getBoundingClientRect().bottom);anchor.style.top='20px';window.dispatchEvent(new Event('scroll'));expect(parseFloat(surface.style.top)).toBe(anchor.getBoundingClientRect().bottom);
 surface.click();expect(controller.opened).toBe(true);await userEvent.click(modal);expect(controller.opened).toBe(false);expect(dismiss).toHaveBeenCalledTimes(1);const top=surface.style.top;anchor.style.top='40px';window.dispatchEvent(new Event('resize'));expect(surface.style.top).toBe(top);
 controller.show(anchor,modal,surface);modal.close();controller.show(anchor,modal,surface);await new Promise(requestAnimationFrame);expect(controller.opened).toBe(true);expect(dismiss).toHaveBeenCalledTimes(1);
 await userEvent.keyboard('{Escape}');expect(controller.opened).toBe(false);expect(dismiss).toHaveBeenCalledTimes(2);controller.show(anchor,modal,surface);host.remove();expect(modal.open).toBe(false);expect(controller.opened).toBe(false);controller.position();controller.close();expect(last.isConnected).toBe(true);
});
test('modal focus navigation cycles only visible enabled controls and keeps browser shortcuts intact',async()=>{
 const{host,anchor,modal,surface,first,last}=dialogPorts();const disabled=document.createElement('input'),hidden=document.createElement('button'),negative=document.createElement('input');disabled.disabled=true;hidden.hidden=true;negative.tabIndex=-1;surface.append(disabled,hidden,negative);modal.append(surface);document.body.append(host,anchor,modal);
 const controller=new SelectionDialog(host,()=>controller.close());controller.show(anchor,modal,surface);first.focus();await userEvent.keyboard('{Tab}');expect(document.activeElement).toBe(last);await userEvent.keyboard('{Tab}');expect(document.activeElement).toBe(first);await userEvent.keyboard('{Shift>}{Tab}{/Shift}');expect(document.activeElement).toBe(last);
 surface.replaceChildren();modal.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));expect(document.activeElement).toBe(modal);controller.close();
});
test('synchronous native autofocus closure does not register orphaned modal listeners',()=>{
 const{host,anchor,modal,surface,first}=dialogPorts();modal.append(surface);document.body.append(host,anchor,modal);const controller=new SelectionDialog(host,()=>controller.close());first.addEventListener('focus',()=>controller.close(),{once:true});const listeners=vi.spyOn(window,'addEventListener');controller.show(anchor,modal,surface);expect(controller.opened).toBe(false);expect(modal.open).toBe(false);expect(listeners.mock.calls.filter(([type])=>type==='resize')).toHaveLength(0);
});
test.each(['anchor','modal','surface','native-close'])('autofocus retiring the %s port reconciles without listeners',retired=>{
 const ports=dialogPorts();ports.modal.append(ports.surface);document.body.append(ports.host,ports.anchor,ports.modal);const dismiss=vi.fn(()=>controller.close()),controller=new SelectionDialog(ports.host,dismiss);ports.first.addEventListener('focus',()=>{if(retired==='native-close')ports.modal.close();else ports[retired as 'anchor'|'modal'|'surface'].remove();},{once:true});const listeners=vi.spyOn(window,'addEventListener');controller.show(ports.anchor,ports.modal,ports.surface);expect(controller.opened).toBe(false);expect(dismiss).toHaveBeenCalledTimes(1);expect(listeners.mock.calls.filter(([type])=>type==='resize')).toHaveLength(0);
});

test('required collection instructions and native validity follow the accepted selection, separately from search text',async()=>{
 const{host,form}=await mount({required:true,requiredMessage:'Choose at least one category.'});host.value=[];host.addEventListener('ha-select-request',event=>{host.value=event.detail.value;});await host.updateComplete;host.addEventListener('invalid',event=>event.preventDefault());expect(form.checkValidity()).toBe(false);await expect.element(add(host)).toHaveAttribute('aria-describedby','error multi-required');
 await add(host).click();await expect.element(search(host)).toHaveAttribute('aria-required','true');await expect.element(search(host)).toHaveAttribute('aria-describedby','error multi-required');await page.elementLocator(host).getByRole('option',{name:'Maintenance',exact:true}).click();await host.updateComplete;expect(form.checkValidity()).toBe(true);await add(host).click();await expect.element(search(host)).toHaveAttribute('aria-required','false');await userEvent.keyboard('{Escape}');expect(host.value).toEqual([1]);
});

test('leaving an empty required collection reveals validation without emitting a selection request',async()=>{
 const{host,form,seen}=await mount({required:true,requiredMessage:'Choose a category.'});host.value=[];await host.updateComplete;expect(host.shadowRoot!.getElementById('error')).toBe(null);const outside=document.createElement('button');outside.textContent='Continue';form.append(outside);host.focus();await userEvent.keyboard('{Tab}');expect(document.activeElement).toBe(outside);await expect.element(page.elementLocator(host).getByText('Choose a category.',{exact:true}).last()).toBeVisible();expect(host.shadowRoot!.getElementById('error')!.textContent).toBe('Choose a category.');expect(host.validity.valueMissing).toBe(true);expect(seen).toHaveLength(0);
});
test('search clear preserves the accepted value, restores options and traps focus across the temporary clear action',async()=>{
 const{host,seen,form}=await mount({clearLabel:'Clear query'});await add(host).click();const popup=host.shadowRoot!.querySelector<HTMLElement>('.multi-popup')!,height=popup.getBoundingClientRect().height;await search(host).fill('unmatched');await host.updateComplete;expect(popup.getBoundingClientRect().height).toBe(height);
 const clear=page.elementLocator(host).getByRole('button',{name:'Clear query',exact:true}),target=clear.element().getBoundingClientRect();expect(target.width).toBeGreaterThanOrEqual(44);expect(target.height).toBeGreaterThanOrEqual(44);await userEvent.keyboard('{Tab}');expect(host.shadowRoot!.activeElement).toBe(clear.element());await userEvent.keyboard('{Tab}');expect(host.shadowRoot!.activeElement).toBe(search(host).element());await clear.click();await expect.element(search(host)).toHaveValue('');await expect.element(page.elementLocator(host).getByRole('option',{name:'Shopping',exact:true})).toBeVisible();expect(host.shadowRoot!.activeElement).toBe(search(host).element());expect(host.value).toEqual([1,false]);expect([...new FormData(form)]).toEqual([['category','1'],['category','false']]);expect(seen).toHaveLength(0);
});
test('retired clear controls and synchronous focus observers cannot alter a replacement query or model',async()=>{
 const{host,seen}=await mount();await add(host).click();await search(host).fill('shop');const retired=host.shadowRoot!.querySelector<HTMLButtonElement>('.multi-search-clear')!;host.state=selectState({...host.state,description:'Replacement'});retired.click();await host.updateComplete;await expect.element(dialog(host)).not.toBeVisible();await add(host).click();await search(host).fill('other');retired.click();expect((search(host).element() as HTMLInputElement).value).toBe('other');
 const current=host.shadowRoot!.querySelector<HTMLButtonElement>('.multi-search-clear')!;current.focus();search(host).element().addEventListener('focus',()=>{host.disabled=true;},{once:true});current.click();await host.updateComplete;await expect.element(dialog(host)).not.toBeVisible();expect(host.value).toEqual([1,false]);expect(seen).toHaveLength(0);
});
test.each(['ltr','rtl'])('modal search uses the whole %s field as its anchor and reserves the initial result height',async dir=>{
 const{host}=await mount();host.dir=dir;host.style.width='180px';await add(host).click();const popup=host.shadowRoot!.querySelector<HTMLElement>('.multi-popup')!,anchor=host.shadowRoot!.querySelector<HTMLElement>('.multi-add-wrap')!,box=anchor.getBoundingClientRect(),rectangle=popup.getBoundingClientRect();expect(rectangle.width).toBe(250);expect(rectangle.left).toBe(Math.max(16,box.left+(box.width-250)/2));expect(rectangle.top).toBe(box.bottom);await search(host).fill('shop');await host.updateComplete;expect(popup.getBoundingClientRect().height).toBe(rectangle.height);
});
