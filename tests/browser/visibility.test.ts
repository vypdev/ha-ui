import {afterEach, expect, it, vi} from 'vitest';
import {page} from 'vitest/browser';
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
