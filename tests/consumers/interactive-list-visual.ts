import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Page} from 'playwright';
import type {HaInteractiveRow} from '@vypdev/ha-ui/interactive-row';
import type {HaIconButton} from '@vypdev/ha-ui/icon-button';
import type {HaList} from '@vypdev/ha-ui/list';
import type {InteractiveRowState} from '@vypdev/ha-ui/interactive-row-contracts';
import {captureSettledElement} from '../storybook/screenshot.ts';
import type {rasterAgreement} from '../../tooling/raster.mjs';
export interface InteractiveListVisualState {id:string;family:'interactive-row'|'list';link?:boolean;mixed?:boolean;disabled?:boolean;selected?:boolean;compact?:boolean;icons?:boolean;metadata?:boolean;secondary?:boolean;long?:boolean;dir?:'rtl';scale?:number;interaction?:'hover'|'focus'|'press';custom?:boolean;}
export const interactiveListVisualStates:readonly InteractiveListVisualState[]=[
 ...[{id:'rest'},{id:'hover',interaction:'hover' as const},{id:'focus',interaction:'focus' as const},{id:'press',interaction:'press' as const},{id:'disabled',disabled:true},{id:'link',link:true},{id:'link-focus',link:true,interaction:'focus' as const},{id:'disabled-link',link:true,disabled:true},{id:'selected',link:true,selected:true},{id:'selected-hover',link:true,selected:true,interaction:'hover' as const},{id:'selected-focus',link:true,selected:true,interaction:'focus' as const},{id:'rtl',dir:'rtl' as const,icons:true,metadata:true},{id:'scaled',scale:1.25},{id:'long-label',long:true,icons:true,metadata:true},{id:'compact',compact:true,icons:true},{id:'compact-selected',compact:true,icons:true,link:true,selected:true},{id:'compact-selected-focus',compact:true,icons:true,link:true,selected:true,interaction:'focus' as const},{id:'secondary',secondary:true},{id:'secondary-rtl',secondary:true,dir:'rtl' as const,long:true},{id:'custom',custom:true}].map(s=>({...s,family:'interactive-row' as const})),
 ...[{id:'navigation',link:true},{id:'actions'},{id:'mixed',mixed:true},{id:'focus',link:true,interaction:'focus' as const},{id:'disabled',link:true,disabled:true},{id:'rtl',link:true,dir:'rtl' as const,icons:true,metadata:true},{id:'long-label',link:true,long:true,icons:true,metadata:true},{id:'compact',link:true,compact:true,icons:true,selected:true},{id:'compact-focus',link:true,compact:true,icons:true,selected:true,interaction:'focus' as const},{id:'secondary',link:true,secondary:true}].map(s=>({...s,family:'list' as const})),
];
type OriginalRow=HTMLElement&{headline:string;supportingText:string|undefined;href:string|undefined;disabled:boolean;updateComplete:Promise<boolean>};
// Selection follows the pinned sidebar context, including its layer below the native base.
const selectedContext='.reference-selected{position:relative}.reference-selected::part(headline){color:var(--sidebar-selected-icon-color)}.reference-selected::before{border-radius:var(--ha-border-radius-sm);position:absolute;inset:0;pointer-events:none;content:"";background-color:var(--sidebar-selected-icon-color);opacity:var(--dark-divider-opacity)}.reference-selected svg{color:var(--sidebar-selected-icon-color)}';
export async function configureVisualInteractiveList(page:Page,original:boolean,config:InteractiveListVisualState){
 await page.evaluate(async({original,config,selectedContext})=>{
  const root=document.documentElement;root.dir=config.dir??'ltr';root.style.direction=root.dir;root.style.setProperty('--ha-font-size-scale',String(config.scale??1));for(const speed of ['fast','normal','slow'])root.style.setProperty('--ha-animation-duration-'+speed,'0ms');
  let styles=document.getElementById('row-reference-context');if(!styles){styles=document.createElement('style');styles.id='row-reference-context';document.head.append(styles);}styles.textContent=selectedContext;
  const fixture=document.getElementById('fixture')!;fixture.style.display='block';fixture.replaceChildren();
  const items:InteractiveRowState[]=(config.family==='list'?['General','Automations','Areas']:['General']).map((label,index)=>({id:'item-'+index,label:config.long&&index===0?'Gestiona las preferencias, áreas compartidas y dispositivos de esta aplicación':label,description:config.compact?'':config.metadata?'Configure three application preferences':'Configure this application',href:config.link||config.mixed&&index!==0?'#item-'+index:null,disabled:!!config.disabled||index===1,current:!!config.selected&&index===0,pressed:null,iconPath:null}));
  if(!original&&config.family==='list')await customElements.whenDefined('vyp-ha-list');
  const host=original?document.createElement('ha-list-nav'):config.family==='list'?document.createElement('vyp-ha-list'):document.createElement('div');host.id='measured-list';
  if(!original&&config.family==='list')(host as HaList).state={kind:config.link?'navigation':'list',label:'Configuration',items,wrapFocus:false};
  if(original)host.setAttribute('aria-label','Configuration');fixture.append(host);
  if(!original&&config.family==='list')await (host as HaList).updateComplete;
  const rows:HTMLElement[]=[];
  for(const [index,item]of items.entries()){
   const row=original?document.createElement('ha-list-item-button'):config.family==='list'?host.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')[index]:document.createElement('vyp-ha-interactive-row');row.id='measured-row-'+index;
   if(original){const native=row as OriginalRow;native.headline=item.label;native.supportingText=item.description||undefined;native.href=item.href??undefined;native.disabled=item.disabled;host.append(row);}else if(config.family==='interactive-row'){(row as HaInteractiveRow).state=item;host.append(row);}
   if(config.selected&&index===0){if(original)row.classList.add('reference-selected');}
   if(config.compact){row.style.cssText='--ha-row-item-min-height:40px;--ha-row-item-padding-block:0;--ha-row-item-padding-inline:12px';if(original)row.style.marginBottom='4px';}
   if(config.custom)row.style.cssText='--ha-row-item-gap:20px;--ha-row-item-padding-inline:20px;--ha-list-item-focus-background:rgb(224,242,255)';
   const projection=(name:'leading'|'trailing',node:Element)=>{node.setAttribute('slot',original?(name==='leading'?'start':'end'):name);row.append(node);};
   if(config.icons){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width','24');svg.setAttribute('height','24');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','currentColor');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M3 3H21V7H3ZM3 10H21V14H3ZM3 17H21V21H3Z');svg.append(path);projection('leading',svg);}
   if(config.metadata){const meta=document.createElement('span');meta.textContent='3';projection('trailing',meta);}
   if(config.secondary){
    const path='M12 3A2 2 0 1 1 12 7A2 2 0 0 1 12 3M12 10A2 2 0 1 1 12 14A2 2 0 0 1 12 10M12 17A2 2 0 1 1 12 21A2 2 0 0 1 12 17',command=document.createElement(original?'ha-icon-button':'vyp-ha-icon-button');
    if(original){const originalCommand=command as HTMLElement&{label:string;path:string};originalCommand.label='More options';originalCommand.path=path;const wrapper=document.createElement('div'),secondary=document.createElement('span');wrapper.style.cssText='display:flex;flex-wrap:wrap;min-width:0';row.before(wrapper);row.style.flex='1 1 0%';row.style.minWidth='0';wrapper.append(row,secondary);secondary.style.cssText='display:flex;align-items:center;padding-inline-end:16px';secondary.append(command);}
    else{const button=command as HaIconButton;button.state={...button.state,label:'More options'};const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),shape=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','24');svg.setAttribute('height','24');svg.setAttribute('fill','currentColor');svg.setAttribute('slot','leading');shape.setAttribute('d',path);svg.append(shape);button.append(svg);command.slot='secondary';row.append(command);}
    await (command as HaIconButton).updateComplete;if(original)await (command.shadowRoot!.querySelector('ha-button') as HTMLElement&{updateComplete:Promise<boolean>}).updateComplete;
   }
   await (row as HaInteractiveRow).updateComplete;rows.push(row);
  }
  await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));await Promise.all(rows.map(row=>(row as HaInteractiveRow).updateComplete));
  await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;
 },{original,config,selectedContext});
 await page.mouse.move(0,0);
 const row=page.locator('#measured-row-0'),native=original?row:row.locator('.primary');
 if(config.interaction==='hover')await native.hover();
 if(config.interaction==='focus'){await page.locator('#before').focus();await page.keyboard.press(process.platform==='darwin'&&page.context().browser()!.browserType().name()==='webkit'?'Alt+Tab':'Tab');await native.focus();assert.equal(await native.evaluate(e=>e.matches(':focus-visible')),true,'Actual keyboard focus required');}
 if(config.interaction==='press'){await native.hover();await page.mouse.down();}
}
async function measure(page:Page,original:boolean){
 return page.locator('#fixture').evaluate((fixture,original)=>{
  const outer=fixture.getBoundingClientRect(),box=(e:Element)=>{const b=e.getBoundingClientRect();return{x:b.x-outer.x,y:b.y-outer.y,width:b.width,height:b.height};};
  const items=[...fixture.querySelectorAll(original?'ha-list-item-button':'vyp-ha-interactive-row')];
  if(!original&&items.length===0)items.push(...fixture.querySelector('vyp-ha-list')!.shadowRoot!.querySelectorAll('vyp-ha-interactive-row'));
  return{items:items.map(host=>{const surface=host.shadowRoot!.querySelector(original?'.base':'.surface')!,headline=host.shadowRoot!.querySelector('[part~=headline]')!,supporting=host.shadowRoot!.querySelector('[part~=supporting-text]'),target=original?host:host.shadowRoot!.querySelector('.primary')!,s=getComputedStyle(surface),h=getComputedStyle(headline);return{surface:box(surface),headline:box(headline),supporting:supporting?box(supporting):null,target:box(target),styles:{fontFamily:h.fontFamily,fontSize:h.fontSize,fontWeight:h.fontWeight,lineHeight:h.lineHeight,color:h.color,gap:s.gap,paddingBlock:s.paddingBlock,paddingInline:s.paddingInline,background:s.backgroundColor,outline:s.outline,outlineOffset:s.outlineOffset,borderRadius:s.borderRadius},focused:target.matches(':focus-visible')};}),originalRegistered:customElements.get('ha-list-nav')!==undefined,sdkRegistered:customElements.get('vyp-ha-list')!==undefined,loadedFonts:Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>({family:f.family,weight:f.weight}))};
 },original);
}
async function agreement(page:Page,a:Buffer,b:Buffer):Promise<ReturnType<typeof rasterAgreement>>{
 return page.evaluate(async urls=>{
  const compare:typeof rasterAgreement=(await import(new URL('./comparison-raster.mjs',location.href).href)).rasterAgreement;
  const data=await Promise.all(urls.map(async src=>{const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const context=canvas.getContext('2d',{willReadFrequently:true})!;context.drawImage(image,0,0);const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;return{width:canvas.width,height:canvas.height,pixels:new Uint8Array(rgba.buffer,rgba.byteOffset,rgba.byteLength)};}));return compare(data[0],data[1]);
 },[a,b].map(x=>'data:image/png;base64,'+x.toString('base64')));
}
export async function exerciseInteractiveListVisual(original:Page,candidate:Page,output:string,engine:string,theme:string,family:InteractiveListVisualState['family']){
 const receipts=[];
 for(const state of interactiveListVisualStates.filter(s=>s.family===family)){
  try{
   await configureVisualInteractiveList(original,true,state);await configureVisualInteractiveList(candidate,false,state);
   const reference=await measure(original,true),actual=await measure(candidate,false),prefix=engine+'/'+theme+'/'+family+'/'+state.id;
   assert.equal(reference.originalRegistered,true);assert.equal(reference.sdkRegistered,false);assert.equal(actual.originalRegistered,false);assert.equal(actual.sdkRegistered,true);assert.equal(actual.items.length,reference.items.length);
   for(const [index,item]of actual.items.entries()){
    const expected=reference.items[index];assert.deepEqual(item.styles,expected.styles,prefix+' paint '+index);assert.equal(item.focused,expected.focused);
    assert.ok(item.target.width>=44&&item.target.height>=44,prefix+' native primary target');
    for(const name of ['surface','headline','supporting'] as const){if(item[name]===null||expected[name]===null){assert.equal(item[name],expected[name]);continue;}for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(item[name]![key]-expected[name]![key])<=.1,prefix+' '+index+' '+name+' '+key);}
   }
   for(const record of [reference,actual])for(const weight of ['400','500'])assert.ok(record.loadedFonts.some(f=>(f.family==='Roboto'||f.family==='"Roboto"')&&f.weight===weight),prefix+' loaded Roboto '+weight);
   const a=join(output,'row-original-'+engine+'-'+theme+'-'+family+'-'+state.id+'.png'),b=join(output,'row-installed-'+engine+'-'+theme+'-'+family+'-'+state.id+'.png'),originalImage=await captureSettledElement(original,'#fixture',a),candidateImage=await captureSettledElement(candidate,'#fixture',b),pixels=await agreement(candidate,await readFile(a),await readFile(b));assert.equal(pixels.exact,true,prefix+' exact independent original pixels');
   receipts.push({engine,theme,family,state:state.id,reference,actual,originalImage,candidateImage,pixels,context:{selection:'Pinned HA sidebar selected pseudo-layer below native base; headline and leading icon selected color.',secondary:'Authored independent-sibling composition of original HA row and original HA icon button; no nested controls, not a whole-page claim.',compact:'Original 40px painted row plus 4px bottom margin; SDK 40px painted row within actual 44px native primary target.',capture:'Separate unmodified-original and installed SDK pages, 296px card, local fonts, system reduced motion; raw unmasked pixels, no resampling.'},intentionalDifferences:['SDK focus and command semantics live on the actual native button/link.','SDK lists use native UL/LI and optional NAV; HA originals use generic hosts.']});
  }finally{if(state.interaction==='press')for(const page of [original,candidate])await page.mouse.up();}
 }
 return receipts;
}
