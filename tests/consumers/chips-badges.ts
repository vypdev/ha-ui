import assert from 'node:assert/strict';
import type {Browser,Page} from 'playwright';
import type {HaChip} from '@vypdev/ha-ui/chip';
import type {HaBadge} from '@vypdev/ha-ui/badge';
import {configureCompact,exerciseChipFirstTab,exerciseCompactVisual} from './chip-badge-visual.ts';
import {exerciseInstalledTransient,qualifyPackedTransient} from './transients.ts';

async function nativeCompactAX(page:Page,selector:string,role:string,name:string){
 const session=await page.context().newCDPSession(page);
 try{
  await session.send('Accessibility.enable');
  const target=await session.send('Runtime.evaluate',{expression:'document.getElementById("measured-compact").shadowRoot.querySelector('+JSON.stringify(selector)+')'});assert.ok(target.result.objectId);
  const node=await session.send('DOM.describeNode',{objectId:target.result.objectId}),tree=await session.send('Accessibility.getPartialAXTree',{backendNodeId:node.node.backendNodeId,fetchRelatives:false}),native=tree.nodes.find(item=>item.backendDOMNodeId===node.node.backendNodeId);assert.ok(native);assert.equal(native.role?.value,role);assert.equal(native.name?.value,name);
  return{actualNativeBackendNode:true,role:native.role?.value,name:native.name?.value,properties:native.properties};
 }finally{await session.detach();}
}
async function chipBehavior(page:Page,engine:string){
 const html=page.locator('html'),priorMotion=await html.getAttribute('data-vyp-ha-motion');
 await html.evaluate(e=>e.setAttribute('data-vyp-ha-motion','system'));await page.emulateMedia({reducedMotion:'no-preference'});
 await configureCompact(page,false,'chip',{id:'ordinary-motion',kind:'assist'});
 await page.locator('#measured-compact').evaluate(e=>{(e as HTMLElement).style.removeProperty('--vyp-ha-motion-duration');(e as HTMLElement).style.removeProperty('--wa-transition-fast');});
 const ordinaryMotion=await page.locator('#measured-compact .primary').evaluate(e=>({duration:getComputedStyle(e).transitionDuration,easing:getComputedStyle(e).transitionTimingFunction}));assert.deepEqual(ordinaryMotion,{duration:'0.15s',easing:'ease-out'});
 await page.locator('#measured-compact').evaluate(e=>(e as HTMLElement).style.setProperty('--vyp-ha-motion-duration','0ms'));assert.equal(await page.locator('#measured-compact .primary').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await page.locator('#measured-compact').evaluate(e=>(e as HTMLElement).style.removeProperty('--vyp-ha-motion-duration'));await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('#measured-compact .primary').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await html.evaluate((e,value)=>{if(value===null)e.removeAttribute('data-vyp-ha-motion');else e.setAttribute('data-vyp-ha-motion',value);},priorMotion);
 await configureCompact(page,false,'chip',{id:'behavior',kind:'status'});
 assert.equal(await page.locator('#measured-compact button,#measured-compact [role=button],#measured-compact [tabindex]').count(),0);
 await configureCompact(page,false,'chip',{id:'behavior',kind:'filter'});
 await page.evaluate(async()=>{
  const host=document.getElementById('measured-compact') as HaChip,fixture=document.getElementById('fixture')!,form=document.createElement('form'),input=document.createElement('input');form.id='compact-form';input.name='draft';input.value='Application draft';fixture.append(form);form.append(host,input);fixture.dataset.requests='0';fixture.dataset.accepted='0';fixture.dataset.submits='0';fixture.dataset.reject='true';
  form.addEventListener('submit',e=>{e.preventDefault();fixture.dataset.submits=String(Number(fixture.dataset.submits)+1);});
  host.addEventListener('ha-chip-request',event=>{fixture.dataset.requests=String(Number(fixture.dataset.requests)+1);fixture.dataset.last=JSON.stringify(event.detail);fixture.dataset.frozen=String(Object.isFrozen(event.detail));if(fixture.dataset.reject==='true'){event.preventDefault();return;}fixture.dataset.accepted=String(Number(fixture.dataset.accepted)+1);if(event.detail.kind==='select')host.state={...host.state!,selected:event.detail.selected};});await host.updateComplete;
 });
 const primary=page.locator('#measured-compact .primary'),remove=page.locator('#measured-compact .remove');await primary.focus();await page.keyboard.press('Enter');await page.keyboard.press('Space');assert.equal(await page.locator('#fixture').getAttribute('data-requests'),'2');assert.equal(await primary.getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#fixture').getAttribute('data-accepted'),'0');
 const filterAX=engine==='chromium'?await nativeCompactAX(page,'.primary','button','Living room'):null;
 await page.locator('#fixture').evaluate(element=>{(element as HTMLElement).dataset.reject='false';});await primary.press('Enter');await page.waitForFunction(()=>document.querySelector<HaChip>('#measured-compact')!.state!.selected);assert.equal(await primary.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#fixture').getAttribute('data-frozen'),'true');
 await page.evaluate(async()=>{const host=document.querySelector<HaChip>('#measured-compact')!;host.state={...host.state!,kind:'input',selected:false,removeLabel:'Remove Living room'};await host.updateComplete;});
 await primary.focus();await page.keyboard.press('ArrowRight');assert.equal(await remove.evaluate(e=>e.matches(':focus')),true);await page.keyboard.press('Enter');assert.equal(await page.locator('#fixture').getAttribute('data-last'),JSON.stringify({id:'room',kind:'remove'}));assert.equal(await page.locator('#measured-compact').count(),1);
 const removeAX=engine==='chromium'?await nativeCompactAX(page,'.remove','button','Remove Living room'):null;
 await page.keyboard.press('ArrowLeft');assert.equal(await primary.evaluate(e=>e.matches(':focus')),true);await page.locator('#measured-compact').evaluate(host=>{host.setAttribute('dir','rtl');});await page.keyboard.press('ArrowLeft');assert.equal(await remove.evaluate(e=>e.matches(':focus')),true);await page.keyboard.press('ArrowRight');assert.equal(await primary.evaluate(e=>e.matches(':focus')),true);
 await page.keyboard.press('Enter');assert.equal(await page.locator('#fixture').getAttribute('data-last'),JSON.stringify({id:'room',kind:'press'}));
 const ownership=await page.evaluate(async()=>{
  const host=document.querySelector<HaChip>('#measured-compact')!,fixture=document.getElementById('fixture')!,native=host.focusTarget!,before=fixture.dataset.requests;host.state={...host.state!,disabled:true};native.click();await host.updateComplete;const disabledSilent=before===fixture.dataset.requests;host.state={...host.state!,disabled:false};await host.updateComplete;const remove=host.shadowRoot!.querySelector<HTMLButtonElement>('.remove')!;host.remove();native.click();remove.click();const detachedSilent=before===fixture.dataset.requests;document.querySelector('#compact-form')!.prepend(host);await host.updateComplete;native.click();return{disabledSilent,detachedSilent,singularRemount:Number(fixture.dataset.requests)===Number(before)+1,retainedDraft:new FormData(document.querySelector<HTMLFormElement>('#compact-form')!).get('draft'),neverSubmits:fixture.dataset.submits==='0'};
 });assert.deepEqual(ownership,{disabledSilent:true,detachedSilent:true,singularRemount:true,retainedDraft:'Application draft',neverSubmits:true});
 return{ordinaryMotion,explicitZeroMotion:true,systemReducedZeroMotion:true,inertStatus:true,nativeKeyboard:true,acceptedSelection:true,noOptimisticSelection:true,controlledRemoval:true,independentLocalizedRemove:true,logicalRTLArrows:true,cancellation:true,filterAX,removeAX,...ownership};
}
async function badgeBehavior(page:Page,engine:string){
 await configureCompact(page,false,'badge',{id:'behavior'});assert.equal(await page.locator('#measured-compact button,#measured-compact [role=button],#measured-compact [tabindex]').count(),0);
 await configureCompact(page,false,'badge',{id:'behavior',label:true,action:true});
 await page.evaluate(()=>{
  const host=document.getElementById('measured-compact')!,fixture=document.getElementById('fixture')!,form=document.createElement('form');form.id='compact-form';fixture.append(form);form.append(host);fixture.dataset.requests='0';fixture.dataset.submits='0';
  form.addEventListener('submit',e=>{e.preventDefault();fixture.dataset.submits=String(Number(fixture.dataset.submits)+1);});host.addEventListener('ha-badge-request',event=>{fixture.dataset.requests=String(Number(fixture.dataset.requests)+1);fixture.dataset.last=JSON.stringify(event.detail);fixture.dataset.frozen=String(Object.isFrozen(event.detail));event.preventDefault();});
 });
 const native=page.locator('#measured-compact button.badge');await native.focus();await page.keyboard.press('Enter');await page.keyboard.press('Space');assert.equal(await page.locator('#fixture').getAttribute('data-requests'),'2');assert.equal(await page.locator('#fixture').getAttribute('data-last'),JSON.stringify({id:'climate'}));assert.equal(await page.locator('#fixture').getAttribute('data-frozen'),'true');
 const nativeAX=engine==='chromium'?await nativeCompactAX(page,'button.badge','button','Climate 21 °C'):null;
 const ownership=await page.evaluate(async()=>{
  const host=document.querySelector<HaBadge>('#measured-compact')!,fixture=document.getElementById('fixture')!,button=host.focusTarget!,before=fixture.dataset.requests;host.state={...host.state!,disabled:true};button.click();await host.updateComplete;const disabledSilent=before===fixture.dataset.requests;host.state={...host.state!,disabled:false};await host.updateComplete;host.remove();button.click();const detachedSilent=before===fixture.dataset.requests;document.querySelector('#compact-form')!.append(host);await host.updateComplete;button.click();return{disabledSilent,detachedSilent,singularRemount:Number(fixture.dataset.requests)===Number(before)+1,neverSubmits:fixture.dataset.submits==='0',noImplicitValueChange:host.state!.value==='21 °C'};
 });assert.deepEqual(ownership,{disabledSilent:true,detachedSilent:true,singularRemount:true,neverSubmits:true,noImplicitValueChange:true});
 await page.evaluate(async()=>{const host=document.querySelector<HaBadge>('#measured-compact')!;host.state={...host.state!,kind:'status',iconOnly:true,iconPath:'M3 3H21V21H3Z',accessibleLabel:'Climate status'};await host.updateComplete;});assert.equal(await page.getByRole('img',{name:'Climate status',exact:true}).count(),1);
 const statusAX=engine==='chromium'?await nativeCompactAX(page,'.badge','image','Climate status'):null;
 return{inertStatus:true,namedIconOnlyStatus:true,actualNativeKeyboard:true,originalDIVKeyboardGapIntentionallyFixed:true,cancelableFrozenIntent:true,nativeAX,statusAX,...ownership};
}
export const exerciseInstalledChip=(root:string,consumer:string,browser:Browser)=>exerciseInstalledTransient(root,consumer,browser,'chip',(a,b,c,d,e)=>exerciseCompactVisual(a,b,c,d,e,'chip'),chipBehavior,exerciseChipFirstTab);
export const exerciseInstalledBadge=(root:string,consumer:string,browser:Browser)=>exerciseInstalledTransient(root,consumer,browser,'badge',(a,b,c,d,e)=>exerciseCompactVisual(a,b,c,d,e,'badge'),badgeBehavior);
export const qualifyPackedChip=(root:string)=>qualifyPackedTransient(root,'chip',exerciseInstalledChip);
export const qualifyPackedBadge=(root:string)=>qualifyPackedTransient(root,'badge',exerciseInstalledBadge);

/** Each selected adapter owns real application state; these journeys run against its clean compiled archive. */
export async function exerciseFrameworkCompact(page:Page){
 const filter=page.locator('#bound-filter-chip .primary'),input=page.locator('#bound-input-chip .remove'),badge=page.locator('#bound-badge button');
 const inputPrimary=page.locator('#bound-input-chip .primary');
 const active=async(locator:typeof filter)=>assert.equal(await locator.evaluate(el=>el.matches(':focus')),true);
 const read=async(label:string)=>(await page.getByLabel(label,{exact:true}).textContent())!,click=async(label:string)=>page.getByRole('button',{name:label,exact:true}).click();
 const output=async(label:string,value:string)=>{await page.waitForFunction(({label,value})=>document.querySelector('[aria-label="'+label+'"]')!.textContent===value,{label,value});assert.equal(await read(label),value);};
 await filter.waitFor();await input.waitFor();await badge.waitFor();
 const toolbar=page.getByRole('toolbar',{name:'Compact filters'});
 assert.equal(await toolbar.locator(':scope > vyp-ha-chip[tabindex="0"]').count(),1);
 await page.getByRole('button',{name:'Compact Spanish',exact:true}).focus();
 await page.keyboard.press('Tab');await active(filter);
 await page.keyboard.press('ArrowRight');await active(inputPrimary);
 await page.keyboard.press('End');await active(input);
 await page.keyboard.press('Home');await active(filter);
 await page.keyboard.press('Tab');await active(badge);
 await filter.press('Enter');await page.waitForFunction(()=>document.querySelector('[aria-label="Compact selected"]')!.textContent==='true');assert.equal(await read('Compact chip requests'),'1');assert.equal(await read('Compact chip accepted'),'1');
 await click('Reject compact changes');await filter.press('Space');await output('Compact chip requests','2');assert.equal(await read('Compact chip requests'),'2');assert.equal(await read('Compact selected'),'true');assert.equal(await read('Compact chip accepted'),'1');
 await input.click();await output('Compact chip requests','3');assert.equal(await read('Compact chip requests'),'3');assert.equal(await read('Compact removals'),'0');assert.equal(await page.locator('#bound-input-chip').count(),1);
 await click('Reject compact changes');await input.click();await output('Compact removals','1');assert.equal(await read('Compact chip requests'),'4');assert.equal(await read('Compact chip accepted'),'2');assert.equal(await read('Compact removals'),'1');assert.equal(await page.locator('#bound-input-chip').count(),1);
 await badge.press('Enter');await output('Compact badge accepted','1');assert.equal(await read('Compact badge requests'),'1');assert.equal(await read('Compact badge accepted'),'1');await click('Reject compact changes');await badge.press('Space');await output('Compact badge requests','2');assert.equal(await read('Compact badge requests'),'2');assert.equal(await read('Compact badge accepted'),'1');await click('Reject compact changes');
 await click('Toggle compact disabled');await page.waitForFunction(()=>document.querySelector<HaChip>('#bound-filter-chip')!.focusTarget!.disabled);await filter.evaluate(e=>(e as HTMLButtonElement).click());await badge.evaluate(e=>(e as HTMLButtonElement).click());assert.equal(await read('Compact chip requests'),'4');assert.equal(await read('Compact badge requests'),'2');await click('Toggle compact disabled');
 await click('Compact Spanish');await page.waitForFunction(()=>document.querySelector<HaChip>('#bound-filter-chip')!.state!.label==='Salón');assert.equal(await page.locator('#bound-filter-chip').getAttribute('lang'),'es');assert.equal(await input.getAttribute('aria-label'),'Quitar Salón');assert.ok((await badge.textContent())!.includes('Clima'));
 assert.equal(await toolbar.getAttribute('dir'),'rtl');await filter.focus();await page.keyboard.press('ArrowLeft');await active(inputPrimary);
 const retained=await filter.elementHandle();assert.ok(retained);try{
  await click('Toggle compact components');await page.waitForFunction(()=>document.getElementById('bound-filter-chip')===null);await retained.evaluate(e=>(e as HTMLButtonElement).click());assert.equal(await read('Compact chip requests'),'4');assert.equal(await read('Compact badge requests'),'2');
  await click('Toggle compact components');await filter.waitFor();await filter.press('Enter');await page.waitForFunction(()=>document.querySelector('[aria-label="Compact selected"]')!.textContent==='false');assert.equal(await read('Compact chip requests'),'5');assert.equal(await read('Compact chip accepted'),'3');assert.equal(await retained.evaluate(e=>e.isConnected),false);
 }finally{await retained.dispose();}
 return{actualCompiledBinding:true,nativeKeyboard:true,chipSetRovingFocus:true,acceptedSelection:true,canceledSelection:true,controlledLocalizedRemoval:true,nativeBadgeCommand:true,cancellationBeforeAcceptance:true,disabledSilent:true,runtimeSpanish:true,detachedSilent:true,singularRemount:true};
}
