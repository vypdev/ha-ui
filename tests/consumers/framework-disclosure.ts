import assert from 'node:assert/strict';
import type {Page} from 'playwright';

/** Confirm a cross-shadow relation in the real Chromium AX tree, not just serialized attributes. */
async function axDisclosure(page:Page,expanded:boolean){
 const session=await page.context().newCDPSession(page);
 try{
  await session.send('DOM.enable');await session.send('Accessibility.enable');
  const {root}=await session.send('DOM.getDocument',{depth:0});
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#bound-details'});
  const {node}=await session.send('DOM.describeNode',{nodeId});
  const {nodes}=await session.send('Accessibility.getFullAXTree');
  const button=nodes.find(item=>!item.ignored&&item.role?.value==='button'&&item.name?.value==='Extra details');assert.ok(button);
  assert.equal(button.properties?.find(item=>item.name==='expanded')?.value.value,expanded);
  const related=button.properties?.find(item=>item.name==='controls')?.value.relatedNodes??[];
  if(expanded)assert.ok(related.some(item=>item.backendDOMNodeId===node.backendNodeId),'AX controls must reference the actual app-owned panel');
  return{expanded,actualPanelRelated:related.some(item=>item.backendDOMNodeId===node.backendNodeId)};
 }finally{await session.detach();}
}
export async function exerciseFrameworkDisclosure(page:Page){
 const host=page.locator('#bound-disclosure'),button=host.getByRole('button',{name:'Extra details',exact:true});
 const count=async()=>Number(await page.getByLabel('Disclosure requests',{exact:true}).textContent());
 const wait=async(expanded:boolean,requests:number)=>{
  await page.waitForFunction(({expanded,requests})=>{
   const host=document.querySelector('#bound-disclosure'),control=host?.shadowRoot?.querySelector('button'),panel=document.querySelector<HTMLElement>('#bound-details');
   return !!control&&!!panel&&control.getAttribute('aria-expanded')===String(expanded)&&control.ariaControlsElements?.[0]===panel&&panel.hidden===!expanded&&document.querySelector('output[aria-label="Disclosure requests"]')!.textContent===String(requests);
  },{expanded,requests});
 };
 await wait(false,0);const collapsed=await axDisclosure(page,false);
 await page.getByRole('button',{name:'Reject disclosure',exact:true}).click();await button.focus();await page.keyboard.press('Enter');await wait(false,1);
 await page.getByRole('button',{name:'Reject disclosure',exact:true}).click();await button.focus();await page.keyboard.press('Space');await wait(true,2);
 const open=await axDisclosure(page,true);
 assert.equal(await host.evaluate(element=>element.shadowRoot!.activeElement===element.shadowRoot!.querySelector('button')),true);
 await page.keyboard.press('Tab');assert.equal(await page.getByRole('button',{name:'Edit integration details',exact:true}).evaluate(element=>document.activeElement===element),true);
 await page.getByRole('button',{name:'Toggle disclosure disabled',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#bound-disclosure')!.shadowRoot!.querySelector('button')!.disabled);
 await host.evaluate(element=>(element as HTMLElement).click());assert.equal(await count(),2);
 await page.getByRole('button',{name:'Toggle disclosure disabled',exact:true}).click();
 await page.getByRole('button',{name:'Toggle disclosure busy',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#bound-disclosure')!.shadowRoot!.querySelector('button')!.getAttribute('aria-busy')==='true');
 await host.evaluate(element=>(element as HTMLElement).click());assert.equal(await count(),2);
 await page.getByRole('button',{name:'Toggle disclosure busy',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('#bound-disclosure')!.shadowRoot!.querySelector('button')!.getAttribute('aria-busy')==='false');
 await button.focus();await page.keyboard.press('Enter');await wait(false,3);
 const retained=await host.elementHandle();assert.ok(retained);await page.getByRole('button',{name:'Toggle disclosure mount',exact:true}).click();await host.waitFor({state:'detached'});
 assert.equal(await retained.evaluate(element=>element.shadowRoot!.querySelector('button')!.ariaControlsElements?.length??0),0);
 await retained.evaluate(element=>element.dispatchEvent(new CustomEvent('ha-press-request',{detail:{type:'button'},cancelable:true})));assert.equal(await count(),3);
 await page.getByRole('button',{name:'Toggle disclosure mount',exact:true}).click();await wait(false,3);await button.focus();await page.keyboard.press('Space');await wait(true,4);
 const remounted=await axDisclosure(page,true);
 return{collapsed,open,remounted,actualElementReference:true,singularKeyboardActivation:true,cancellation:true,disabledAndLoading:true,appOwnedPanel:true,focusOrder:true,staleEventRejected:true,teardown:true};
}
