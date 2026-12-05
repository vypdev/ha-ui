import {afterEach,expect,test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {registerSelect,type HaSelect} from '../../packages/core/src/components/select.js';
import {selectState} from '../../packages/core/src/select-contracts.js';
afterEach(()=>document.body.replaceChildren());
async function mount(width:number,clearable=true,rtl=false){
 registerSelect();const form=document.createElement('form');form.style.cssText=`width:${width}px;max-width:100%;display:flex;flex-wrap:wrap;gap:8px 16px`;form.dir=rtl?'rtl':'ltr';
 const select=document.createElement('vyp-ha-select');select.style.cssText='flex:1;min-width:0;max-width:100%';select.name='period';select.state=selectState({label:'A long translated selector label',clearable,options:[{value:'10',label:'Every 10 minutes with a long translated value'},{value:'30',label:'Every 30 minutes'}]});select.value='10';
 const label=document.createElement('label');label.style.cssText='display:inline-flex;align-items:center;gap:8px';const check=document.createElement('input');check.type='checkbox';label.append(check,'Enable automatic synchronization');form.append(select,label);document.body.append(form);await select.updateComplete;return {select,form};
}
function containment(select:HaSelect){
 const host=select.getBoundingClientRect(),root=select.shadowRoot!;
 for(const selector of ['.trigger','.text','.arrow','.clear']){
  const element=root.querySelector<HTMLElement>(selector);if(element===null)continue;
  const box=element.getBoundingClientRect();expect(box.left,selector).toBeGreaterThanOrEqual(host.left-.5);expect(box.right,selector).toBeLessThanOrEqual(host.right+.5);
  if(selector==='.text')expect(box.width).toBeGreaterThanOrEqual(24);
 }
 expect(root.querySelector('.trigger')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
 if(root.querySelector('.clear'))expect(root.querySelector('.clear')!.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
}
test.each([256,288,296,320,360])('keeps label, value, arrow and clear inside the real wrapping form at %ipx',async width=>{
 const {select,form}=await mount(width);containment(select);expect(select.getBoundingClientRect().height).toBeLessThan(100);expect(new FormData(form).get('period')).toBe('10');
 await userEvent.click(select.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!);await select.updateComplete;expect(select.shadowRoot!.querySelector('.popup')!.matches(':popover-open')).toBe(true);await userEvent.keyboard('{Escape}');
 const requests:string[]=[];select.addEventListener('ha-select-request',event=>{requests.push(String(event.detail.value));select.value=event.detail.value;});
 await userEvent.click(select.shadowRoot!.querySelector<HTMLButtonElement>('.clear')!);await select.updateComplete;expect(select.value).toBeNull();expect(requests).toEqual(['null']);expect(new FormData(form).get('period')).toBeNull();
});
test.each([true,false])('keeps RTL and doubled font size usable with clear=%s',async clearable=>{
 const {select}=await mount(288,clearable,true);select.style.setProperty('--ha-font-size-m','28px');containment(select);
 expect(getComputedStyle(select).direction).toBe('rtl');
});
test('separates the clear button from long RTL text and the caret, and wraps narrow menu options',async()=>{
 const {select}=await mount(296,true,true);
 const longOption='Frecuencia de actualización: '+ 'extraordinariamente'.repeat(10);
 select.state=selectState({...select.state,label:'Frecuencia de actualización de los sensores de temperatura de la integración',
  options:[{value:'10',label:longOption},{value:'30',label:'Actualizar cada treinta minutos'}]});
 await select.updateComplete;
 const root=select.shadowRoot!;
 const box=(selector:string)=>root.querySelector(selector)!.getBoundingClientRect();
 expect(box('.clear').right).toBeLessThanOrEqual(box('.trigger').left);
 expect(box('.arrow').right).toBeLessThanOrEqual(box('.text').left);
 expect(box('.clear').width).toBe(44);
 await userEvent.click(root.querySelector<HTMLButtonElement>('.trigger')!);
 const popup=root.querySelector<HTMLElement>('#options')!;
 await expect.poll(()=>popup.matches(':popover-open')).toBe(true);
 expect(popup.querySelector('[role=option]')!.getBoundingClientRect().height).toBeGreaterThan(40);
 expect(popup.scrollWidth).toBe(popup.clientWidth);
});
test('explicitly tiny owned containers reflow the clear action and keep a text region',async()=>{
 const {select,form}=await mount(128);form.lastElementChild!.remove();containment(select);
 const trigger=select.shadowRoot!.querySelector('.trigger')!.getBoundingClientRect(),clear=select.shadowRoot!.querySelector('.clear')!.getBoundingClientRect();expect(clear.top).toBeGreaterThanOrEqual(trigger.bottom-.5);
});
