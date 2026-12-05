import assert from 'node:assert/strict';
import type {Page} from 'playwright';
import type {HaButton} from '@vypdev/ha-ui/button';

/** Real native element references across the shadow boundary in all supported engines. */
export async function exerciseInstalledDisclosure(page:Page){
 const host=page.locator('#foundation-disclosure'),button=host.getByRole('button',{name:'Integration details',exact:true});
 const relation=async()=>host.evaluate(element=>element.shadowRoot!.querySelector('button')!.ariaControlsElements?.[0]===document.querySelector('#foundation-details'));
 assert.equal(await relation(),true);
 assert.equal(await button.getAttribute('aria-expanded'),'false');
 await button.focus();await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.querySelector('#foundation-disclosure')!.shadowRoot!.querySelector('button')!.getAttribute('aria-expanded')==='true');
 assert.equal(await page.locator('#foundation-details').isVisible(),true);assert.equal(await host.getAttribute('data-requests'),'1');assert.equal(await relation(),true);
 await page.locator('#foundation-details').evaluate(panel=>{panel.id='renamed-details';});
 await page.waitForFunction(()=>(document.querySelector('#foundation-disclosure')!.shadowRoot!.querySelector('button')!.ariaControlsElements?.length??0)===0);
 await page.locator('#renamed-details').evaluate(panel=>{const replacement=panel.cloneNode(true) as HTMLElement;replacement.id='foundation-details';panel.replaceWith(replacement);});
 await page.waitForFunction(()=>document.querySelector('#foundation-disclosure')!.shadowRoot!.querySelector('button')!.ariaControlsElements?.[0]===document.querySelector('#foundation-details'));
 await host.evaluate(async element=>{const host=element as HaButton;host.disabled=true;await host.updateComplete;host.click();});assert.equal(await host.getAttribute('data-requests'),'1');
 await host.evaluate(async element=>{const host=element as HaButton;host.disabled=false;host.state={...host.state,loading:true};await host.updateComplete;host.click();});assert.equal(await host.getAttribute('data-requests'),'1');
 await host.evaluate(async element=>{const host=element as HaButton;host.state={...host.state,loading:false};await host.updateComplete;});await button.focus();await page.keyboard.press('Space');
 await page.waitForFunction(()=>document.querySelector('#foundation-disclosure')!.shadowRoot!.querySelector('button')!.getAttribute('aria-expanded')==='false');assert.equal(await host.getAttribute('data-requests'),'2');
 const retained=await host.elementHandle();assert.ok(retained);await host.evaluate(element=>element.remove());assert.equal(await retained.evaluate(element=>element.shadowRoot!.querySelector('button')!.ariaControlsElements?.length??0),0);
 await retained.evaluate(async element=>{document.querySelector('main')!.append(element);await (element as HaButton).updateComplete;});assert.equal(await relation(),true);
 return{actualExternalPanel:true,keyboardOnce:true,dynamicReplacement:true,disabledAndLoading:true,detachAndRemount:true};
}
