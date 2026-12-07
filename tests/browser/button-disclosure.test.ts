import {afterEach,expect,test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {buttonState} from '../../packages/core/src/button-contracts.js';
import {registerButton,type HaButton} from '../../packages/core/src/components/button.js';

afterEach(()=>document.body.replaceChildren());
const native=(host:HaButton)=>host.shadowRoot!.querySelector('button')!;
const linked=(host:HaButton)=>native(host).ariaControlsElements??[];
async function mount(target='details-panel'){
 registerButton();const host=document.createElement('vyp-ha-button');host.state=buttonState({label:'Details',expanded:false,controlsId:target});document.body.append(host);await host.updateComplete;return host;
}
function panel(id='details-panel'){
 const element=document.createElement('section');element.id=id;element.setAttribute('role','region');element.setAttribute('aria-label','Extra details');element.textContent='Application-owned details';return element;
}
test('resolves the actual external panel from the native shadow button and preserves independent pressed state',async()=>{
 const content=panel();document.body.append(content);const host=await mount();
 expect(linked(host)).toEqual([content]);expect(native(host).getAttribute('aria-expanded')).toBe('false');
 expect(native(host).getAttribute('aria-controls')).not.toBe(content.id);
 host.state=buttonState({...host.state,pressed:true,expanded:true});await host.updateComplete;
 expect(native(host).getAttribute('aria-expanded')).toBe('true');expect(native(host).getAttribute('aria-pressed')).toBe('true');expect(linked(host)).toEqual([content]);
 host.state=buttonState({label:'Independent toggle',pressed:false});await host.updateComplete;
 expect(native(host).hasAttribute('aria-expanded')).toBe(false);expect(native(host).getAttribute('aria-pressed')).toBe('false');expect(linked(host)).toEqual([]);
});
test('tracks late insertion, id changes and replacement without stale element references',async()=>{
 const host=await mount('integration:details.main');expect(linked(host)).toEqual([]);
 const content=panel('integration:details.main');document.body.append(content);await expect.poll(()=>linked(host)[0]===content).toBe(true);
 content.id='renamed';await expect.poll(()=>linked(host).length).toBe(0);
 const replacement=panel('integration:details.main');content.replaceWith(replacement);await expect.poll(()=>linked(host)[0]===replacement).toBe(true);
 host.state=buttonState({...host.state,controlsId:'other'});await host.updateComplete;expect(linked(host)).toEqual([]);
 replacement.id='other';await expect.poll(()=>linked(host)[0]===replacement).toBe(true);
});
test('uses the owning shadow root, clears on detach and resolves the new owning tree on remount',async()=>{
 registerButton();const outer=panel('details-panel');document.body.append(outer);
 const shell=document.createElement('div'),root=shell.attachShadow({mode:'open'}),inner=panel('details-panel');
 const host=document.createElement('vyp-ha-button');host.state=buttonState({label:'Details',expanded:false,controlsId:'details-panel'});
 root.append(host,inner);document.body.append(shell);await host.updateComplete;expect(linked(host)).toEqual([inner]);
 host.focus();expect(host.shadowRoot!.activeElement).toBe(native(host));host.remove();expect(linked(host)).toEqual([]);
 document.body.append(host);await host.updateComplete;expect(linked(host)).toEqual([outer]);
 host.remove();expect(linked(host)).toEqual([]);outer.id='retired';document.body.append(host);await host.updateComplete;expect(linked(host)).toEqual([]);
});
test('requests singular keyboard activation, leaves panel visibility app-owned and preserves disabled/loading state',async()=>{
 const content=panel();content.hidden=true;document.body.append(content);const host=await mount();
 const reject=(event:Event)=>event.preventDefault();host.addEventListener('ha-press-request',reject);host.click();await host.updateComplete;
 expect(host.state.expanded).toBe(false);expect(content.hidden).toBe(true);host.removeEventListener('ha-press-request',reject);
 let count=0;host.addEventListener('ha-press-request',()=>{count++;host.state=buttonState({...host.state,expanded:!host.state.expanded});content.hidden=!host.state.expanded;});
 host.focus();await userEvent.keyboard('{Enter}');await host.updateComplete;
 expect(count).toBe(1);expect(native(host).getAttribute('aria-expanded')).toBe('true');expect(content.hidden).toBe(false);expect(linked(host)).toEqual([content]);
 expect(host.shadowRoot!.activeElement).toBe(native(host));
 host.disabled=true;await host.updateComplete;host.click();expect(count).toBe(1);
 host.disabled=false;host.state=buttonState({...host.state,loading:true});await host.updateComplete;host.click();expect(count).toBe(1);expect(linked(host)).toEqual([content]);
 host.state=buttonState({...host.state,loading:false});await host.updateComplete;host.focus();await userEvent.keyboard(' ');await host.updateComplete;expect(count).toBe(2);expect(content.hidden).toBe(true);
});
test('fails before changing accepted state when invoked disclosure reflection is unsupported, retaining normal commands',async()=>{
 registerButton();const host=document.createElement('vyp-ha-button');document.body.append(host);await host.updateComplete;
 const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'ariaControlsElements')!;expect(descriptor.configurable).toBe(true);
 Reflect.deleteProperty(Element.prototype,'ariaControlsElements');
 try{
  const previous=host.state;expect(()=>{host.state=buttonState({label:'Details',expanded:false,controlsId:'panel'});}).toThrow('button_disclosure_requires_element_reflection');expect(host.state).toBe(previous);
  host.state=buttonState({label:'Normal command'});await host.updateComplete;expect(native(host).hasAttribute('aria-expanded')).toBe(false);expect(native(host).hasAttribute('aria-controls')).toBe(false);
 }finally{Object.defineProperty(Element.prototype,'ariaControlsElements',descriptor);}
});
