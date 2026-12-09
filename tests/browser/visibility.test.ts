import {afterEach, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {HaVisibilityEditor, registerVisibilityEditor} from '../../packages/core/src/components/visibility.js';
import {visibilityEditorState, type VisibilityEditorRequest, type VisibilityEditorState} from '../../packages/core/src/visibility-contracts.js';

const options = [{id:'numeric',label:'Numeric state'}, {id:'state',label:'Entity state'}];
const row = {id:'humidity',label:'Humidity',status:'Condition passes',tone:'success',expanded:true};
const other = {id:'temperature',label:'Temperature',status:'Condition did not pass',tone:'warning',expanded:false};
const snapshot = (patch: Record<string,unknown> = {}) => visibilityEditorState({options,...patch});

function focusedControl(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

afterEach(()=>document.body.replaceChildren());

it('registers independently and leaves an unconfigured element empty', async()=>{
  expect(registerVisibilityEditor()).toBe(HaVisibilityEditor);
  expect(registerVisibilityEditor(customElements)).toBe(HaVisibilityEditor);
  expect(()=>registerVisibilityEditor({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow();
  const element=document.createElement('vyp-ha-visibility-editor');
  document.body.append(element);
  await element.updateComplete;
  expect(element.shadowRoot!.childElementCount).toBe(0);
  expect(element.state).toBeUndefined();
  element.state=snapshot();
  expect(()=>{element.state={} as VisibilityEditorState;}).toThrow('invalid_visibility_editor');
  expect(element.state).toEqual(snapshot());
});

it('matches the visibility banner and reserves a compact row around the add hit target', async()=>{
  registerVisibilityEditor();
  const editor=document.createElement('vyp-ha-visibility-editor');
  editor.style.inlineSize='292px';
  document.body.append(editor);
  const paths=new Set<string>();
  const message='Hay condiciones sin cumplir.';
  for (const tone of ['success','warning','info','error'] as const) {
    editor.state=snapshot({summary:{kind:'notice',tone,title:'Visibilidad actual',message}});
    await expect.element(page.getByRole(tone==='error'?'alert':'status').getByText(message,{exact:true})).toBeVisible();
    const notice=editor.shadowRoot!.querySelector('vyp-ha-feedback')!;
    const title=notice.shadowRoot!.querySelector<HTMLElement>('[part=title]')!;
    const supporting=notice.shadowRoot!.querySelector<HTMLElement>('[part=supporting-text]')!;
    const icon=notice.shadowRoot!.querySelector<HTMLElement>('[part=icon]')!;
    expect(getComputedStyle(title).fontWeight).toBe('500');
    expect(getComputedStyle(supporting).fontSize).toBe('12px');
    expect(getComputedStyle(supporting).fontWeight).toBe('400');
    expect(getComputedStyle(icon).alignSelf).toBe('center');
    paths.add(notice.querySelector('svg[slot=icon] path')!.getAttribute('d')!);
  }
  expect(paths.size).toBe(4);
  const add=page.getByRole('button',{name:'Add condition',exact:true});
  const hit=add.element().getBoundingClientRect();
  const paint=add.element().querySelector('[part=surface]')!.getBoundingClientRect();
  expect(hit.height).toBe(44);
  expect(paint.height).toBe(40);
  expect(paint.top-hit.top).toBe(2);
  await add.click({position:{x:hit.width/2,y:1}});
  await expect.element(page.getByRole('menuitem',{name:'Numeric state',exact:true})).toBeVisible();
});

it('requests native row actions, retains projected drafts, and focuses the add trigger after deletion',async()=>{
  registerVisibilityEditor();
  const editor=document.createElement('vyp-ha-visibility-editor');
  editor.state=snapshot({rows:[row,other],summary:{kind:'notice',tone:'success',title:'Visible',message:'All rules match.'}});
  const field=document.createElement('input');
  field.setAttribute('aria-label','Humidity threshold');
  field.value='65.5';
  field.slot='condition-humidity';
  editor.append(field);
  document.body.append(editor);
  const observed:VisibilityEditorRequest[]=[];
  editor.addEventListener('ha-visibility-request',event=>{
    const d=event.detail;
    observed.push(d);
    expect(Object.isFrozen(d)).toBe(true);
    const current=editor.state!;
    const rows=[...current.rows];
    if(d.type==='move') rows.reverse();
    if(d.type==='expand') rows[0]={...rows[0],expanded:d.expanded};
    editor.state=visibilityEditorState({...current,rows:d.type==='remove'?rows.filter(row=>row.id!==d.id):rows});
  });
  await expect.element(page.getByText('All rules match.')).toBeVisible();
  expect(editor.shadowRoot!.querySelector('slot[name=condition-humidity]')).toBeInstanceOf(HTMLSlotElement);
  const menu=(label:string)=>page.getByRole('button',{name:'Condition actions · '+label,exact:true});
  await menu('Humidity').click();
  await expect.element(page.getByRole('menuitem',{name:'Move up',exact:true})).toBeDisabled();
  await page.getByRole('menuitem',{name:'Move down',exact:true}).click();
  await expect.poll(()=>focusedControl()).toBe(page.getByRole('button',{name:'Humidity',exact:true}).element());
  await menu('Humidity').click();
  await expect.element(page.getByRole('menuitem',{name:'Move down',exact:true})).toBeDisabled();
  await page.getByRole('menuitem',{name:'Move up',exact:true}).click();
  await menu('Humidity').click();
  await page.getByRole('menuitem',{name:'Duplicate',exact:true}).click();
  const disclosure=page.getByRole('button',{name:'Humidity',exact:true});
  await disclosure.click();
  await expect.element(disclosure).toHaveAttribute('aria-expanded','false');
  expect(editor.shadowRoot!.querySelector('vyp-ha-expansion')!.shadowRoot!.querySelector<HTMLElement>('[part=content]')!.inert).toBe(true);
  await disclosure.click();
  await expect.element(page.getByRole('textbox',{name:'Humidity threshold'})).toHaveValue('65.5');
  expect(editor.querySelector('input')).toBe(field);
  await menu('Temperature').click();
  await page.getByRole('menuitem',{name:'Delete',exact:true}).click();
  await expect.poll(()=>focusedControl()).toBe(page.getByRole('button',{name:'Add condition',exact:true}).element());
  expect(observed).toEqual([
    {type:'move',id:'humidity',direction:'later'},{type:'move',id:'humidity',direction:'earlier'},
    {type:'duplicate',id:'humidity'},{type:'expand',id:'humidity',expanded:false},
    {type:'expand',id:'humidity',expanded:true},{type:'remove',id:'temperature'},
  ]);
});

it('focuses newly accepted rows and lets the application veto or defer a request',async()=>{
  registerVisibilityEditor();
  const editor=document.createElement('vyp-ha-visibility-editor');
  editor.state=snapshot();
  document.body.append(editor);
  const observer=vi.fn();
  const add=page.getByRole('button',{name:'Add condition',exact:true});
  const intent=()=>page.getByRole('menuitem',{name:'Numeric state',exact:true});
  const handle=(event: HTMLElementEventMap['ha-visibility-request'])=>{
    observer(event.detail);
    editor.state=snapshot({rows:[row]});
  };
  await add.click();
  await intent().click();
  expect(editor.state.rows).toHaveLength(0);
  editor.addEventListener('ha-visibility-request',event=>event.preventDefault(),{once:true});
  await add.click();
  await intent().click();
  expect(editor.state.rows).toHaveLength(0);
  editor.addEventListener('ha-visibility-request',handle,{once:true});
  await add.click();
  await intent().click();
  await expect.poll(()=>focusedControl()).toBe(page.getByRole('button',{name:'Humidity',exact:true}).element());
  expect(observer).toHaveBeenCalledWith({type:'add',option:'numeric'});
  editor.addEventListener('ha-visibility-request',event=>event.preventDefault(),{once:true});
  await page.getByRole('button',{name:'Condition actions · Humidity',exact:true}).click();
  await page.getByRole('menuitem',{name:'Delete',exact:true}).click();
  expect(editor.state.rows).toHaveLength(1);
  await page.getByRole('button',{name:'Condition actions · Humidity',exact:true}).click();
  await page.getByRole('menuitem',{name:'Delete',exact:true}).click();
  expect(editor.state.rows).toHaveLength(1);

  editor.addEventListener('ha-visibility-request',()=>{
    editor.state=snapshot({rows:[row,other]});
    editor.remove();
  },{once:true});
  await add.click();
  await intent().click();
  await editor.updateComplete;
  expect(editor.isConnected).toBe(false);
  expect(editor.state.rows).toHaveLength(2);
});

it('does not forward events from projected elements as requests from the visibility editor', async()=>{
  registerVisibilityEditor();
  const editor=document.createElement('vyp-ha-visibility-editor');
  editor.state=snapshot({rows:[row]});
  document.body.append(editor);
  await editor.updateComplete;
  const seen=vi.fn();
  editor.addEventListener('ha-visibility-request',seen);
  const add=editor.shadowRoot!.querySelector('vyp-ha-menu.add')!;
  const sibling=editor.shadowRoot!.querySelector('vyp-ha-menu:not(.add)')!;
  const expansion=editor.shadowRoot!.querySelector('vyp-ha-expansion')!;
  const dispatch=(target:Element,type:string,detail:unknown,vetoed=false)=>{
    const event=new CustomEvent(type,{detail,bubbles:true,composed:true,cancelable:true});
    if(vetoed)event.preventDefault();
    target.dispatchEvent(event);
  };
  const ornament=add.querySelector('svg')!;
  dispatch(ornament,'ha-menu-select',{id:'numeric'});
  dispatch(ornament,'ha-menu-request',{open:true});
  dispatch(add,'ha-menu-request',{open:true},true);
  dispatch(add,'ha-menu-select',{id:'numeric'},true);
  dispatch(sibling,'ha-menu-select',{id:'remove'},true);
  editor.addEventListener('ha-visibility-request',event=>event.preventDefault(),{once:true});
  dispatch(sibling,'ha-menu-select',{id:'earlier'});
  dispatch(sibling,'ha-menu-select',{id:'unknown'});
  dispatch(expansion,'ha-expansion-request',{expanded:false},true);
  dispatch(sibling,'ha-menu-request',{open:false});
  expect(seen).toHaveBeenCalledTimes(1);
  expect(seen.mock.calls[0][0].defaultPrevented).toBe(true);
});

const conditionGroup = {id:'group',label:'And',status:'Condition passes',expanded:true};

async function mountOrder() {
  registerVisibilityEditor();
  const editor=document.createElement('vyp-ha-visibility-editor');
  const nested=document.createElement('vyp-ha-visibility-editor');
  nested.state=snapshot({rows:[{...row,expanded:false},other]});
  nested.slot='condition-group';
  editor.style.width='420px';
  editor.style.setProperty('--vyp-ha-motion-duration','0ms');
  editor.state=snapshot({rows:[{...row,id:'outside',label:'Outside',expanded:false},conditionGroup]});
  editor.append(nested);
  document.body.append(editor);
  await Promise.all([editor.updateComplete,nested.updateComplete]);
  return {editor,nested};
}

const holder=(host:HaVisibilityEditor,id:string)=>host.shadowRoot!.querySelector<HTMLElement>(`[data-condition="${id}"]`)!;
const dragHandle=(host:HaVisibilityEditor,id:string)=>holder(host,id).querySelector<HTMLButtonElement>('.drag-handle')!;
const at=(element:Element,fraction=.5)=>{
  const box=element.getBoundingClientRect();
  return {clientX:box.left+box.width/2,clientY:box.top+box.height*fraction};
};

function gesture(button: HTMLButtonElement) {
  const capture=vi.spyOn(button,'setPointerCapture').mockImplementation(()=>{});
  vi.spyOn(button,'hasPointerCapture').mockReturnValue(true);
  const release=vi.spyOn(button,'releasePointerCapture').mockImplementation(()=>{});
  const emit=(type:string,patch:PointerEventInit={})=>button.dispatchEvent(new PointerEvent(type,{
    pointerId:41,isPrimary:true,pointerType:'touch',bubbles:true,composed:true,...at(button),...patch,
  }));
  return {emit,capture,release};
}

it('reorders immediately with the selected handle or Alt and keeps the editor open on Escape',async()=>{
  const {editor}=await mountOrder();
  const seen=vi.fn((event:HTMLElementEventMap['ha-visibility-request'])=>{
    if(event.defaultPrevented)return;
    const state=editor.state!;
    editor.state=visibilityEditorState({...state,rows:[...state.rows].reverse()});
    expect(event.detail.type).toBe('move');
  });
  editor.addEventListener('ha-visibility-request',seen);
  const button=page.getByRole('button',{name:'Move · Outside'});
  const press=async (keys:string)=>{
    (button.element() as HTMLButtonElement).focus();
    await userEvent.keyboard(keys);
  };
  await press('{ArrowDown}');
  expect(seen).not.toHaveBeenCalled();
  await press(' ');
  await expect.element(button).toHaveAttribute('aria-pressed','true');
  await press('{ArrowUp}');
  await press('{Control>}{ArrowDown}{/Control}');
  await press('{Meta>}{ArrowDown}{/Meta}');
  await press('{Shift>}{ArrowDown}{/Shift}');
  expect(seen).not.toHaveBeenCalled();
  await press('{ArrowDown}');
  await expect.poll(focusedControl).toBe(button.element());
  expect(editor.state!.rows.at(-1)?.id).toBe('outside');
  await press('{Escape}');
  await expect.element(button).toHaveAttribute('aria-pressed','false');
  expect(editor.state!.rows.at(-1)?.id).toBe('outside');
  await press('{Alt>}{ArrowUp}{/Alt}');
  expect(seen).toHaveBeenCalledTimes(2);
  editor.addEventListener('ha-visibility-request',event=>event.preventDefault(),{once:true,capture:true});
  await press('{Alt>}{ArrowDown}{/Alt}');
  expect(seen.mock.calls.at(-1)?.[0].defaultPrevented).toBe(true);
  await press('  ');
  await expect.element(button).toHaveAttribute('aria-pressed','false');
});

it('proposes one atomic drop between nested and root lists without changing the model',async()=>{
  const {editor,nested}=await mountOrder();
  const events:VisibilityEditorRequest[]=[];
  editor.addEventListener('ha-visibility-request',event=>{
    expect(event.composedPath()[0]).toBe(editor);
    events.push(event.detail);
    event.preventDefault();
  });
  const source=dragHandle(nested,'humidity');
  const {emit,capture,release}=gesture(source);
  const destination=at(holder(editor,'outside'),.15);
  emit('pointerdown');
  emit('pointermove',destination);
  expect(editor.shadowRoot!.querySelector('.drag-preview')!.matches(':popover-open')).toBe(true);
  expect(holder(editor,'outside').hasAttribute('data-visibility-drop')).toBe(true);
  emit('pointerup',destination);
  expect(events).toEqual([{type:'reorder',source:['group','humidity'],destination:[],index:0}]);
  expect(Object.isFrozen(events[0])).toBe(true);
  if(events[0].type==='reorder') expect(Object.isFrozen(events[0].source)&&Object.isFrozen(events[0].destination)).toBe(true);
  expect(nested.state!.rows[0].id).toBe('humidity');
  expect(capture).toHaveBeenCalledExactlyOnceWith(41);
  expect(release).toHaveBeenCalledExactlyOnceWith(41);
  expect(editor.shadowRoot!.querySelector('.drag-preview')!.matches(':popover-open')).toBe(false);
  source.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
  expect(source.getAttribute('aria-pressed')).toBe('false');
});

it('opens and animates a row-sized gap and restores the list on Escape',async()=>{
  const {editor,nested}=await mountOrder();
  editor.style.removeProperty('--vyp-ha-motion-duration');
  const source=holder(nested,'humidity');
  const neighbor=holder(nested,'temperature');
  const gap=nested.shadowRoot!.querySelector<HTMLElement>('.drop-slot')!;
  const before=neighbor.getBoundingClientRect().top;
  const originalHeight=source.getBoundingClientRect().height;
  const seen=vi.fn();
  editor.addEventListener('ha-visibility-request',seen);
  const {emit,release}=gesture(dragHandle(nested,'humidity'));
  emit('pointerdown');
  emit('pointermove',at(neighbor,.9));
  expect(gap.hidden).toBe(false);
  expect(gap.getBoundingClientRect().height).toBe(originalHeight);
  expect(nested.state!.rows.map(item=>item.id)).toEqual(['humidity','temperature']);
  expect(seen).not.toHaveBeenCalled();

  const [animation]=neighbor.getAnimations();
  expect(animation.effect!.getTiming().duration).toBe(150);
  animation.pause();
  animation.currentTime=0;
  expect(neighbor.getBoundingClientRect().top).toBeCloseTo(before);
  animation.currentTime=75;
  const moving=neighbor.getBoundingClientRect().top;
  expect(moving).toBeLessThan(before);
  emit('pointermove',at(gap));
  expect(neighbor.getAnimations()[0]).toBe(animation);
  animation.currentTime=150;
  expect(neighbor.getBoundingClientRect().top).toBeLessThan(moving);
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
  expect(gap.hidden).toBe(true);
  expect(neighbor.getAnimations()).toEqual([]);
  expect(neighbor.getBoundingClientRect().top).toBeCloseTo(before);
  expect(seen).not.toHaveBeenCalled();
  expect(release).toHaveBeenCalledOnce();
});

it('previews a group move immediately with reduced motion and clears it on a draft update',async()=>{
  const {editor,nested}=await mountOrder();
  editor.style.setProperty('--vyp-ha-motion-duration','1s');
  const source=holder(editor,'outside');
  const neighbor=holder(nested,'humidity');
  const gap=nested.shadowRoot!.querySelector<HTMLElement>('.drop-slot')!;
  const target=at(neighbor,.25);
  const seen=vi.fn();
  editor.addEventListener('ha-visibility-request',seen);
  const original=window.matchMedia.bind(window);
  const media=vi.spyOn(window,'matchMedia').mockImplementation(query=>
    query==='(prefers-reduced-motion: reduce)' ? {...original(query),matches:true} : original(query));
  const {emit,release}=gesture(dragHandle(editor,'outside'));
  try {
    emit('pointerdown');
    emit('pointermove',target);
    expect(gap.hidden).toBe(false);
    expect(gap.offsetTop).toBeLessThan(neighbor.offsetTop);
    expect(neighbor.getAnimations()).toEqual([]);
    expect(source.hasAttribute('data-visibility-displaced')).toBe(true);
    nested.state=visibilityEditorState({...nested.state!,rows:[other]});
    await nested.updateComplete;
    expect(gap.hidden).toBe(true);
    expect(source.hasAttribute('data-visibility-displaced')).toBe(false);
    emit('pointerup',target);
    expect(seen).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledOnce();

    media.mockRestore();
    emit('pointerdown');
    emit('pointermove',at(holder(nested,'temperature'),.25));
    expect(holder(nested,'temperature').getAnimations()[0].effect!.getTiming().duration).toBe(1000);
    emit('pointercancel');
  } finally {media.mockRestore();}
});

it('clears markers on cancellation and rejects unrelated lists, descendants and unchanged positions',async()=>{
  const {editor,nested}=await mountOrder();
  const others=await mountOrder();
  const seen=vi.fn();
  editor.addEventListener('ha-visibility-request',seen);
  const {emit,capture}=gesture(dragHandle(editor,'group'));
  const descendant=at(holder(nested,'temperature'));
  const unchanged=at(editor.shadowRoot!.querySelector('.add')!);
  const unrelated=at(holder(others.editor,'outside'));
  emit('pointerdown',{button:2});
  emit('pointerdown',{isPrimary:false});
  emit('pointermove',descendant);
  emit('pointerup',descendant);
  emit('lostpointercapture');
  expect(capture).not.toHaveBeenCalled();
  emit('pointerdown');
  emit('pointerdown');
  emit('pointermove',{pointerId:45,...descendant});
  emit('pointerup',{pointerId:45,...descendant});
  emit('pointercancel',{pointerId:45});
  emit('pointermove');
  emit('pointerup');
  for (const point of [descendant,unchanged,unrelated,{clientX:-20,clientY:-20}]) {
    emit('pointerdown');
    emit('pointermove',point);
    emit('pointerup',point);
  }
  const earlier=at(holder(editor,'outside'),.1);
  emit('pointerdown');
  emit('pointermove',earlier);
  emit('pointermove',unchanged);
  emit('pointermove',earlier);
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'a'}));
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
  expect(holder(editor,'outside').hasAttribute('data-visibility-drop')).toBe(false);
  emit('pointerdown');
  emit('pointermove',earlier);
  emit('pointercancel');
  emit('pointerdown');
  emit('pointermove',earlier);
  emit('pointerup',{clientX:-50,clientY:-30});
  expect(seen).not.toHaveBeenCalled();
});

it('marks append, hands focus to the accepted destination and keeps duplicate IDs out of it',async()=>{
  const {editor,nested}=await mountOrder();
  const wrapper=document.createElement('section');
  wrapper.dataset.condition='unrelated-page-control';
  document.body.append(wrapper);
  wrapper.append(editor);
  const sourceRow=editor.state!.rows[0];
  const target=nested.shadowRoot!.querySelector<HTMLElement>('.add')!;
  const {emit}=gesture(dragHandle(editor,sourceRow.id));
  const seen=vi.fn(({detail}:HTMLElementEventMap['ha-visibility-request'])=>{
    expect(detail).toEqual({type:'reorder',source:['outside'],destination:['group'],index:2});
    nested.state=visibilityEditorState({...nested.state!,rows:[...nested.state!.rows,sourceRow]});
    editor.state=visibilityEditorState({...editor.state!,rows:[editor.state!.rows[1]]});
  });
  nested.state=visibilityEditorState({...nested.state!,rows:[...nested.state!.rows,sourceRow]});
  await nested.updateComplete;
  editor.addEventListener('ha-visibility-request',seen);
  emit('pointerdown');
  emit('pointermove',at(target));
  emit('pointerup',at(target));
  expect(seen).not.toHaveBeenCalled();
  nested.state=snapshot({rows:[{...row,expanded:false},other]});
  await nested.updateComplete;
  emit('pointerdown');
  emit('pointermove',at(target));
  expect(target.hasAttribute('data-visibility-drop')).toBe(true);
  emit('pointerup',at(target));
  await nested.updateComplete;
  await expect.poll(focusedControl).toBe(dragHandle(nested,sourceRow.id));
  expect(seen).toHaveBeenCalledOnce();
});

it('scrolls the editor pane near its edge and stops scrolling after release',async()=>{
  const {editor}=await mountOrder();
  const pane=document.createElement('div');
  pane.style.cssText='width:450px; height:130px; overflow:auto';
  document.body.append(pane);
  pane.append(editor);
  const source=dragHandle(editor,'outside');
  const {emit}=gesture(source);
  const bounds=pane.getBoundingClientRect();
  emit('pointerdown');
  emit('pointermove',{clientX:bounds.left+200,clientY:bounds.top+122});
  await expect.poll(()=>pane.scrollTop).toBeGreaterThan(0);
  emit('pointermove',{clientX:-50,clientY:-50});
  await new Promise(resolve=>setTimeout(resolve,30));
  emit('pointercancel');
  const endedAt=pane.scrollTop;
  await new Promise(resolve=>setTimeout(resolve,30));
  expect(pane.scrollTop).toBe(endedAt);
});
