import assert from 'node:assert/strict';
import {join} from 'node:path';
import {chromium,type Browser,type Page} from 'playwright';
import type {HaChip} from '@vypdev/ha-ui/chip';
import type {HaBadge} from '@vypdev/ha-ui/badge';
import {captureSettledElement} from '../storybook/screenshot.ts';
import {transientView,transientFrames,isolatedTransientState,type TransientView} from './transient-visual.ts';

export interface CompactVisualState extends TransientView {
 id:string;kind?:'status'|'assist'|'filter'|'input';selected?:boolean;disabled?:boolean;
 removeOnly?:boolean;icon?:boolean;action?:boolean;iconOnly?:boolean;label?:boolean;
 long?:boolean;focus?:boolean;hover?:boolean;pressed?:boolean;custom?:boolean;generic?:boolean;
}
export const chipVisualStates:readonly CompactVisualState[]=[
 {id:'status',kind:'status'},
 {id:'assist',kind:'assist'},{id:'assist-icon',kind:'assist',icon:true},
 {id:'assist-custom',kind:'assist',icon:true,custom:true},{id:'assist-generic-override',kind:'assist',icon:true,custom:true,generic:true},
 {id:'assist-disabled',kind:'assist',disabled:true},{id:'assist-hover',kind:'assist',hover:true},
 {id:'assist-active',kind:'assist',pressed:true},{id:'assist-focus',kind:'assist',focus:true},
 {id:'assist-icon-focus',kind:'assist',icon:true,focus:true},
 {id:'assist-long-narrow-focus',kind:'assist',focus:true,long:true,narrow:true},
 {id:'assist-rtl-focus',kind:'assist',icon:true,focus:true,rtl:true},{id:'filter',kind:'filter'},
 {id:'filter-selected',kind:'filter',selected:true},{id:'filter-selected-disabled',kind:'filter',selected:true,disabled:true},
 {id:'filter-selected-focus',kind:'filter',selected:true,focus:true},
 {id:'filter-custom',kind:'filter',selected:true,custom:true},
 {id:'input',kind:'input'},{id:'input-icon',kind:'input',icon:true},
 {id:'input-selected',kind:'input',selected:true},{id:'input-selected-disabled',kind:'input',selected:true,disabled:true},
 {id:'input-remove-only',kind:'input',removeOnly:true},{id:'input-rtl',kind:'input',icon:true,rtl:true},
 {id:'input-scaled',kind:'input',selected:true,scale:1.25},
 {id:'input-long-narrow',kind:'input',long:true,narrow:true},{id:'input-custom',kind:'input',selected:true,icon:true,custom:true},
];
export const badgeVisualStates:readonly CompactVisualState[]=[
 {id:'status'},{id:'label',label:true},{id:'icon',label:true,icon:true},
 {id:'action',label:true,action:true},{id:'icon-only',icon:true,iconOnly:true,action:true},
 {id:'hover',label:true,action:true,hover:true},{id:'focus',label:true,action:true,focus:true},
 {id:'rtl',label:true,icon:true,rtl:true},{id:'scaled',label:true,icon:true,scale:1.25},
 {id:'custom',label:true,icon:true,custom:true},
];
type OriginalCompact=HTMLElement&{
 updateComplete:Promise<boolean>;selected:boolean;disabled:boolean;removeOnly:boolean;
 type:'badge'|'button';label:string;iconOnly:boolean;accessibleLabel:string;
};
/** Shared fixture content and external theme variables only; original component paint is untouched. */
export async function configureCompact(page:Page,original:boolean,family:'chip'|'badge',config:CompactVisualState){
 await transientView(page,config);
 await page.evaluate(async({original,family,config})=>{
  const fixture=document.getElementById('fixture')!;fixture.replaceChildren();fixture.style.display='flex';fixture.style.alignItems='center';
  const kind=config.kind??'assist',host=document.createElement(original?(family==='badge'?'ha-badge':'ha-'+(kind==='status'?'assist':kind)+'-chip'):'vyp-ha-'+family);host.id='measured-compact';
  // HA forces1ms for reduced chip motion. Match that effective capture input
  // in both runtimes; the kit's stronger0ms profile is checked in the catalog.
  const captureDuration=family==='chip'?'1ms':'0ms';host.style.setProperty('--wa-transition-fast',captureDuration);host.style.setProperty('--vyp-ha-motion-duration',captureDuration);
  const label=config.long?'Living room preferences for this application':'Living room',path='M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z';
  // The actual original icon consumes --mdc-icon-size from the original badge.
  // An unsized external SVG would test its300px default, not HA icon composition.
  const icon=()=>{const icon=document.createElement('ha-svg-icon') as HTMLElement&{path:string};icon.path=path;icon.slot='icon';icon.setAttribute('aria-hidden','true');return icon;};
  if(original){
   const reference=host as OriginalCompact;
   if(family==='chip'){reference.textContent=label;reference.selected=config.selected===true;reference.disabled=config.disabled===true;reference.removeOnly=config.removeOnly===true;}
   else{reference.textContent='21 °C';reference.label=config.label?'Climate':'';reference.type=config.action?'button':'badge';reference.iconOnly=config.iconOnly===true;reference.accessibleLabel='Climate status';}
   if(config.icon)host.append(icon());
  }else if(family==='chip'){
   (host as HaChip).state={id:'room',label,kind,selected:config.selected===true,disabled:config.disabled===true,removeOnly:config.removeOnly===true,removeLabel:kind==='input'?'Remove Living room':'',iconPath:config.icon?path:null};
  }else (host as HaBadge).state={id:'climate',value:'21 °C',label:config.label?'Climate':'',kind:config.action?'action':'status',disabled:false,iconOnly:config.iconOnly===true,accessibleLabel:config.iconOnly?'Climate status':'',iconPath:config.icon?path:null};
  if(config.custom){
   const variables=family==='badge'?{'--badge-color':'#176b48','--ha-badge-size':'40px','--ha-badge-border-radius':'10px','--ha-card-border-color':'#176b48'}:kind==='assist'?{'--ha-assist-chip-label-text-color':'#176b48','--ha-assist-chip-container-color':'#cfe8d8','--ha-assist-chip-container-opacity':'.72','--ha-assist-chip-outline-color':'#176b48','--ha-assist-chip-icon-label-space':'12px','--ha-assist-chip-leading-space':'20px','--ha-assist-chip-trailing-space':'24px','--ha-assist-chip-container-shape':'10px'}:kind==='filter'?{'--ha-filter-chip-selected-container-color':'#cfe8d8','--ha-filter-chip-selected-outline-width':'2px','--ha-chip-outline-color':'#176b48'}:{'--ha-input-chip-selected-container-color':'#cfe8d8','--ha-input-chip-selected-container-opacity':'.72','--ha-input-chip-selected-outline-width':'2px','--ha-input-chip-icon-size':'24px','--ha-chip-outline-color':'#176b48'};
   for(const[key,value]of Object.entries(variables))host.style.setProperty(key,value);
  }
  if(config.generic)for(const[key,value]of Object.entries({'--ha-chip-label-color':'#176b48','--ha-chip-container-color':'#d8e5f2','--ha-chip-container-opacity':'.8','--ha-chip-outline-color':'#28368f','--ha-chip-icon-label-space':'6px','--ha-button-border-radius':'6px','--ha-button-height':'36px','--ha-chip-icon-size':'24px'}))host.style.setProperty(key,value);
  fixture.append(host);await(host as OriginalCompact|HaChip|HaBadge).updateComplete;
  await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 },{original,family,config});
 const target=page.locator('#measured-compact').locator(family==='badge'?'.badge':'.primary');
 if(config.focus){await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');assert.equal(await target.evaluate(e=>e.matches(':focus-visible')),true);}
 if(config.hover||config.pressed)await target.hover();
 if(config.pressed)await page.mouse.down();
}
async function measure(page:Page,family:'chip'|'badge'){
 return page.evaluate(family=>{
  const host=document.getElementById('measured-compact')!,root=host.shadowRoot!,surface=root.querySelector(family==='badge'?'.badge':'.container')!,label=root.querySelector('.label'),value=family==='badge'?root.querySelector('.value,.content'):label;
  const box=(e:Element)=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};
  const text=(e:Element|null)=>{if(!e)return null;const s=getComputedStyle(e);return{fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,fontWeight:s.fontWeight,color:s.color,paddingBlockStart:s.paddingBlockStart,paddingBlockEnd:s.paddingBlockEnd};};
  const styles=getComputedStyle(surface),before=getComputedStyle(surface,'::before'),after=getComputedStyle(surface,'::after');
  const command=(root.querySelector('.primary,.remove,.badge')??root.querySelector('.content'))!;
  const primary=getComputedStyle(command);
  const focus={visible:command.matches(':focus-visible'),color:primary.outlineColor,style:primary.outlineStyle,
   width:primary.outlineWidth,offset:primary.outlineOffset};
  return{box:box(surface),commandBox:box(command),label:text(label),value:text(value),borderRadius:styles.borderRadius,background:styles.backgroundColor,primary:{background:primary.backgroundColor,color:primary.color,transitionDuration:primary.transitionDuration},focus,before:{background:before.backgroundColor,opacity:before.opacity},after:{borderWidth:after.borderWidth,borderColor:after.borderColor},originalRegistered:customElements.get('ha-badge')!==undefined,sdkRegistered:customElements.get('vyp-ha-'+family)!==undefined,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 },family);
}

async function revisitFocusedAssistChip(page:Page) {
 const button=page.locator('#measured-compact .primary');
 await button.hover();
 assert.equal(await button.evaluate(element=>element.matches(':hover:focus-visible')),true);
 await page.mouse.move(0,0);
 assert.equal(await button.evaluate(element=>element.matches(':focus-visible:not(:hover)')),true);
}

type FocusCapture = {kind:'first-tab-full-raster';browser:Browser} | {kind:'first-tab-default'} | {kind:'keyboard-reentry'};

async function returnToAssistChip(page:Page){
 await page.keyboard.press('Shift+Tab');
 assert.equal(await page.locator('#before').evaluate(element=>element.matches(':focus-visible')),true);
 await page.keyboard.press('Tab');
 assert.equal(await page.locator('#measured-compact .primary').evaluate(element=>element.matches(':focus-visible:not(:hover)')),true);
}

async function exerciseCompactState(original:Page,candidate:Page,output:string,engine:string,theme:string,family:'chip'|'badge',state:CompactVisualState,focusCapture?:FocusCapture){
 return isolatedTransientState(original,candidate,async(reference,installed)=>{
   await configureCompact(reference,true,family,state);await configureCompact(installed,false,family,state);
   let initialFocusFrames;
   if(focusCapture?.kind==='keyboard-reentry'){
    // Let default Chromium settle the first trusted Tab before leaving focus.
    const suffix=[engine,theme,state.id].join('-')+'.initial-focus.png';
    initialFocusFrames={
     reference:await captureSettledElement(reference,'html',join(output,'chip-keyboard-reentry-original-'+suffix)),
     installed:await captureSettledElement(installed,'html',join(output,'chip-keyboard-reentry-installed-'+suffix)),
    };
    await returnToAssistChip(reference);await returnToAssistChip(installed);
   }
   const a=await measure(reference,family),b=await measure(installed,family),label=family+'/'+engine+'/'+theme+'/'+state.id;
   assert.equal(a.originalRegistered&&!a.sdkRegistered,true);assert.equal(b.sdkRegistered&&!b.originalRegistered,true);
   if(family==='chip'&&state.kind!=='status')for(const paint of [a,b])assert.equal(paint.primary.transitionDuration,'0.001s',label+' same effective native capture motion');
   for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(a.box[key]-b.box[key])<=.1,label+' surface '+key);
   for(const key of ['label','value','borderRadius','background'] as const)assert.deepEqual(b[key],a[key],label+' effective '+key);
   if(family==='chip'){assert.deepEqual(b.before,a.before,label+' background layer');assert.deepEqual(b.after,a.after,label+' outline layer');}
   if(family==='chip'&&state.focus){
    assert.equal(a.focus.visible,true,label+' visible native keyboard focus');
    assert.equal(a.focus.style,'solid',label+' native focus outline');
    assert.ok(Number.parseFloat(a.focus.width)>0,label+' native focus outline width');
    assert.deepEqual(b.focus,a.focus,label+' computed focus outline');
    for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(a.commandBox[key]-b.commandBox[key])<=.1,label+' focused command '+key);
   }
   assert.equal(b.scrollWidth,b.viewport,label+' document overflow');
   // Chromium can rasterize the same native keyboard focus differently after
   // a pointer passes over the chip. Retain the first Tab frame and two native
   // hover exits with focus intact, independent of the installed frame.
   const renderOriginal=!focusCapture&&family==='chip'&&engine==='chromium'&&state.kind==='assist'&&state.focus
     ?()=>revisitFocusedAssistChip(reference):undefined;
   const originalFocusHistory=focusCapture?.kind==='keyboard-reentry'?['tab','shift-tab','tab']:
    focusCapture?['tab']:renderOriginal?['tab','hover-and-exit','repeat-hover-and-exit']:undefined;
   const captureFamily=focusCapture?'chip-'+focusCapture.kind:family;
   const frames=await transientFrames(reference,installed,output,captureFamily,engine,theme,state.id,{reference:a,actual:b,originalFocusHistory,initialFocusFrames},renderOriginal);
   return{engine,theme,state:state.id,reference:a,actual:b,...frames,originalFocusHistory,initialFocusFrames,policy:'Separate immutable original and clean installed runtimes. Every pixel must match one raw whole original frame exactly.'};
 },focusCapture?.kind==='first-tab-full-raster'?focusCapture.browser:undefined);
}

export async function exerciseChipSet(original:Page,candidate:Page,output:string,engine:string,theme:string,narrow:boolean){
 return isolatedTransientState(original,candidate,async(reference,installed)=>{
  async function prepare(page:Page,stock:boolean){
   await transientView(page,{narrow,rtl:narrow});
   await page.evaluate(async({stock,narrow})=>{
    const definitions=[
     {id:'living',kind:'filter',label:'Living room',disabled:false,removeLabel:''},
     {id:'garden',kind:'assist',label:'Unavailable',disabled:true,removeLabel:''},
     {id:'kitchen',kind:'input',label:'Kitchen sensors',disabled:false,removeLabel:'Remove kitchen sensors'},
    ] as const;
    const group=document.createElement(stock?'ha-chip-set':'vyp-ha-chip-set');
    group.setAttribute('aria-label','Area filters');group.style.inlineSize='100%';
    const children=definitions.map(({kind,label,id,disabled,removeLabel})=>{
     const chip=document.createElement(stock?'ha-'+kind+'-chip':'vyp-ha-chip');chip.id=id;
     if(stock){const native=chip as OriginalCompact;native.textContent=label;native.disabled=disabled;
      if(removeLabel)native.setAttribute('aria-label-remove',removeLabel);}
     else (chip as HaChip).state={id,label,kind,disabled,removeLabel,removeOnly:false,selected:false,iconPath:null};
     return chip as OriginalCompact|HaChip;
    });
    group.append(...children);
    const fixture=document.getElementById('fixture')!;
    fixture.style.width=narrow?'min(240px,100%)':'min(480px,100%)';
    fixture.replaceChildren(group);
    const after=document.createElement('button');after.id='group-after';after.type='button';after.textContent='After toolbar';
    after.style.cssText='position:fixed;left:4px;bottom:4px';fixture.after(after);
    await Promise.all(children.map(chip=>chip.updateComplete));
   },{stock,narrow});
   const toolbar=page.getByRole('toolbar',{name:'Area filters'});
   await toolbar.waitFor();
   await page.waitForFunction(()=>['living','garden','kitchen'].map(id=>document.getElementById(id)!.tabIndex).join(',')==='0,-1,-1');
   return toolbar.evaluate(group=>{
    const list=[...group.children];const boxes=list.map(item=>{const b=item.getBoundingClientRect();return[b.x,b.y,b.width,b.height];});
    const style=getComputedStyle(group);
    return {boxes,gap:style.columnGap,wrap:style.flexWrap,direction:style.direction,rows:new Set(boxes.map(box=>box[1])).size};
   });
  }
  const native=await prepare(reference,true),actual=await prepare(installed,false);
  assert.deepEqual(actual,native);assert.equal(actual.rows,narrow?2:1);assert.equal(actual.gap,'8px');
  const state=narrow?'narrow-rtl':'wide-ltr';
  const frames=await transientFrames(reference,installed,output,'chip-set',engine,theme,state,{native,actual});
  async function keyboard(page:Page){
   const tab=engine==='webkit'&&process.platform==='darwin'?'Alt+Tab':'Tab';
   const focus=async(selector:string)=>assert.equal(await page.locator(selector).evaluate(node=>node.matches(':focus')),true);
   await page.locator('#before').focus();await page.keyboard.press(tab);await focus('#living .primary');
   await page.keyboard.press(narrow?'ArrowLeft':'ArrowRight');await focus('#kitchen .primary');
   await page.keyboard.press('End');await focus('#kitchen .remove');
   await page.keyboard.press('Home');await focus('#living .primary');
   await page.keyboard.press(tab);await focus('#group-after');
  }
  await keyboard(reference);await keyboard(installed);
  return {engine,theme,state,component:'chip-set',native,actual,keyboard:true,...frames};
 });
}

export async function exerciseCompactVisual(original:Page,candidate:Page,output:string,engine:string,theme:string,family:'chip'|'badge'){
  const states = family === 'chip' ? chipVisualStates : badgeVisualStates;
  const capture = (state: CompactVisualState) => exerciseCompactState(original, candidate, output, engine, theme, family, state);
  const isPassive = (state: CompactVisualState) => !state.focus && !state.hover && !state.pressed;
  const receipts = [];
  for (let index = 0; index < states.length; index++) {
    const state = states[index];
    const next = states[index + 1];
    if (!next || !isPassive(state) || !isPassive(next)) {
      receipts.push(await capture(state));
      continue;
    }
    // Passive states have fresh, independent documents. Keep interactive histories sequential.
    for (const result of await Promise.allSettled([capture(state), capture(next)])) {
      if (result.status === 'rejected') throw result.reason;
      receipts.push(result.value);
    }
    index++;
  }
  if(family==='chip')for(const narrow of [false,true])receipts.push(await exerciseChipSet(original,candidate,output,engine,theme,narrow));
  return receipts;
}

export async function exerciseChipFirstTab(original:Page,candidate:Page,output:string,engine:string,theme:string){
 // Chromium's partial raster path can change the rounded edge after hover.
 // Compare the first trusted Tab directly with full rasterization on both pages.
 const args=['--disable-partial-raster'];
 const browser=await chromium.launch({args});
 try{
  const states=chipVisualStates.filter(state=>state.kind==='assist'&&state.focus);
  const frames=[],defaultFirstTabFrames=[],keyboardReentryFrames=[];
  for(const state of states){
   frames.push(await exerciseCompactState(original,candidate,output,engine,theme,'chip',state,{kind:'first-tab-full-raster',browser}));
   defaultFirstTabFrames.push(await exerciseCompactState(original,candidate,output,engine,theme,'chip',state,{kind:'first-tab-default'}));
   keyboardReentryFrames.push(await exerciseCompactState(original,candidate,output,engine,theme,'chip',state,{kind:'keyboard-reentry'}));
  }
  return {args,frames,defaultFirstTabFrames,keyboardReentryFrames};
 }finally{await browser.close();}
}
