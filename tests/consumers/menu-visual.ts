import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import type {Page} from 'playwright';
import type {HaMenu} from '@vypdev/ha-ui/menu';
import type {HaButton} from '@vypdev/ha-ui/button';
import type {MenuItem,MenuPlacement} from '@vypdev/ha-ui/menu-contracts';
import {transientView,transientFrames,isolatedTransientState,type TransientView} from './transient-visual.ts';
export interface MenuVisualState extends TransientView {id:string;open?:boolean;disabled?:boolean;trigger?:'icon'|'button';interaction?:'focus'|'hover';target?:'first'|'danger';current?:boolean;icons?:boolean;long?:boolean;many?:boolean;safeBottom?:number;placement?:MenuPlacement;}
export const menuVisualStates:readonly MenuVisualState[]=[
 {id:'closed',open:false},{id:'open'},{id:'button-trigger',trigger:'button'},{id:'disabled',open:false,disabled:true},
 {id:'focus-first',interaction:'focus'},{id:'hover-command',interaction:'hover'},{id:'hover-danger',interaction:'hover',target:'danger'},
 {id:'focus-danger',interaction:'focus',target:'danger'},{id:'current',current:true},{id:'icons',icons:true},
 {id:'long-narrow',long:true,narrow:true},{id:'rtl-icons',rtl:true,icons:true,long:true},{id:'scaled',scale:1.25},
 {id:'scroll-to-last',many:true,interaction:'focus',target:'danger'},{id:'safe-bottom',many:true,safeBottom:24},{id:'top-flipped',anchorBottom:true},
];
const retainedFocusFrames={
 light:[
  {name:'chromium-linux-arm64-light-focus-first-home.png.base64',sha256:'eb8ef3b08f742834659e1a879b2fd168e16e001ff0c88466e53879646ede8fc6'},
  {name:'chromium-linux-arm64-light-focus-end-home.png.base64',sha256:'34d1f59ffbec339a16b5fafc6cda70843de21c147e8212609ab859bfa2582fe2'},
 ],
 dark:[
  {name:'chromium-linux-arm64-dark-focus-first-home.png.base64',sha256:'deb76dd87847f54d680596d1602d639038697772fb2a7feadd8a4e5542db2fee'},
  {name:'chromium-linux-arm64-dark-focus-end-home.png.base64',sha256:'e71730105938c353801ada190e4373be3914e0ce7e8b4b5adcbec04bced87014'},
 ],
};
type OriginalMenu=HTMLElement&{open:boolean;placement:MenuPlacement;updateComplete:Promise<boolean>};
type OriginalTrigger=HTMLElement&{label:string;path:string;disabled:boolean;updateComplete:Promise<boolean>};
type OriginalItem=HTMLElement&{value:string;href:string;disabled:boolean;selected:boolean;variant:string;updateComplete:Promise<boolean>};
export async function configureVisualMenu(page:Page,original:boolean,config:MenuVisualState){
 await transientView(page,config);
 await page.evaluate(async({original,config})=>{
  const fixture=document.getElementById('fixture')!;fixture.replaceChildren();const host=document.createElement(original?'ha-dropdown':'vyp-ha-menu');host.id='measured-menu';host.style.setProperty('--safe-area-inset-bottom',String(config.safeBottom??0)+'px');
  const iconPath='M3 11H21V13H3Z',items:MenuItem[]=(config.many?Array.from({length:24},(_,index)=>({id:String(index),label:'Application action '+index})): [{id:'0',label:config.long?'Edit the preferences and appearance of this application':'Edit'},{id:'1',label:'Unavailable'},{id:'2',label:'Details'},{id:'3',label:'Remove'}]).map((item,index)=>({...item,href:!config.many&&index===2?'#details':null,disabled:!config.many&&index===1,current:!config.many&&index===2&&config.current===true,danger:config.many?index===23:index===3,iconPath:config.icons?iconPath:null}));
  if(original){
   const reference=host as OriginalMenu,trigger=document.createElement(config.trigger==='button'?'ha-button':'ha-icon-button') as OriginalTrigger;trigger.slot='trigger';trigger.label='Application actions';trigger.disabled=config.disabled===true;if(config.trigger==='button'){trigger.textContent='Application actions';trigger.setAttribute('variant','neutral');trigger.setAttribute('appearance','outlined');}else trigger.path='M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z';reference.append(trigger);reference.placement=config.placement??'bottom-start';
   for(const item of items){const node=document.createElement('ha-dropdown-item') as OriginalItem;node.value=item.id;node.textContent=item.label;node.disabled=item.disabled||config.disabled===true;node.selected=item.current;node.variant=item.danger?'danger':'default';if(item.href!==null)node.href=item.href;if(item.iconPath!==null){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('slot','icon');svg.setAttribute('width','24');svg.setAttribute('height','24');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','currentColor');path.setAttribute('d',item.iconPath);svg.append(path);node.append(svg);}reference.append(node);}
   fixture.append(reference);await reference.updateComplete;await trigger.updateComplete;await Promise.all([...reference.querySelectorAll<OriginalItem>('ha-dropdown-item')].map(item=>item.updateComplete));reference.open=config.open!==false&&!config.disabled&&config.interaction!=='focus';await reference.updateComplete;
  }else{const candidate=host as HaMenu;candidate.state={label:'Application actions',items,open:config.open!==false&&config.interaction!=='focus',disabled:config.disabled===true,placement:config.placement??'bottom-start',trigger:config.trigger??'icon'};if(config.interaction==='focus')candidate.addEventListener('ha-menu-request',event=>{candidate.state={...candidate.state!,open:event.detail.open};});fixture.append(candidate);await candidate.updateComplete;await candidate.shadowRoot!.querySelector<HaButton>('[data-trigger]')!.updateComplete;}
  await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 },{original,config});
 await page.mouse.move(0,0);
 if(config.open!==false&&!config.disabled){
  if(config.interaction==='focus'){await page.getByRole('button',{name:'Application actions',exact:true}).focus();await page.keyboard.press('Enter');}
  await page.waitForFunction(original=>{const host=document.getElementById('measured-menu')!,surface=host.shadowRoot!.querySelector(original?'#menu':'.menu')!;return surface.getBoundingClientRect().height>0;},original);
  if(config.interaction==='focus'){await page.waitForFunction(original=>{const host=document.getElementById('measured-menu')!,first=original?host.querySelector('ha-dropdown-item'):host.shadowRoot!.querySelector('[data-item]');return first?.matches(':focus')===true;},original);await page.keyboard.press('ArrowDown');await page.keyboard.press(config.target==='danger'?'End':'Home');const item=config.target==='danger'?page.getByRole('menuitem').last():page.getByRole('menuitem').first();assert.equal(await item.evaluate(element=>element.matches(':focus-visible')),true);}
  else{await page.evaluate(()=>{let active:Element|null=document.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;if(active instanceof HTMLElement)active.blur();});if(config.interaction==='hover')await(config.target==='danger'?page.getByRole('menuitem').last():page.getByRole('menuitem').first()).hover();}
 }
}
async function measure(page:Page,original:boolean){
 return page.evaluate(original=>{
  const host=document.getElementById('measured-menu')!,surface=host.shadowRoot!.querySelector<HTMLElement>(original?'#menu':'.menu')!,properties=['fontFamily','fontSize','fontWeight','lineHeight','padding','borderWidth','borderColor','borderRadius','backgroundColor','color','boxShadow'] as const;
  const paint=(element:Element)=>{const style=getComputedStyle(element);return Object.fromEntries(properties.map(key=>[key,style[key]]));},box=(element:Element)=>{const value=element.getBoundingClientRect();return{x:value.x,y:value.y,width:value.width,height:value.height};};
  const items=Array.from(original?host.querySelectorAll<HTMLElement>('ha-dropdown-item'):surface.querySelectorAll<HTMLElement>('[data-item]'));
  return{box:box(surface),styles:paint(surface),items:items.map(item=>({box:box(item),styles:paint(item),label:item.textContent!.trim(),disabled:original?(item as OriginalItem).disabled:item.getAttribute('aria-disabled')==='true'})),scrollTop:surface.scrollTop,registeredOriginal:customElements.get('ha-dropdown')!==undefined,registeredSDK:customElements.get('vyp-ha-menu')!==undefined,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 },original);
}

async function revisitFirstMenuItem(page:Page) {
 const items=page.getByRole('menuitem');
 await page.keyboard.press('End');
 assert.equal(await items.last().evaluate(item=>item.matches(':focus-visible')),true);
 await page.keyboard.press('Home');
 assert.equal(await items.first().evaluate(item=>item.matches(':focus-visible:not(:hover)')),true);
}

export async function exerciseMenuVisual(original:Page,candidate:Page,output:string,engine:string,theme:string){
 const receipts=[];
 for(const state of menuVisualStates){
  receipts.push(await isolatedTransientState(original,candidate,async(original,candidate)=>{
  await configureVisualMenu(original,true,state);await configureVisualMenu(candidate,false,state);
  const initial={reference:await measure(original,true),actual:await measure(candidate,false)},label=engine+'/'+theme+'/'+state.id;
  // Chromium can paint the same focused first item differently after returning
  // from the last item. Capture both native keyboard histories at exact precision.
  const renderOriginal=engine==='chromium'&&state.id==='focus-first'?()=>revisitFirstMenuItem(original):undefined;
  const originalFocusHistory=renderOriginal?['initial-home','end-home','repeat-end-home']:undefined;
  const retained=renderOriginal&&(theme==='light'||theme==='dark')&&process.platform==='linux'&&process.arch==='arm64'
    &&original.context().browser()?.version()==='156.0.8078.80'?retainedFocusFrames[theme].map(({name,sha256})=>({
      file:fileURLToPath(new URL('./reference/menu/'+name,import.meta.url)),
      capture:{frames:3,twoConsecutiveEqual:true,sha256},
    })):[];
  const frames=await transientFrames(original,candidate,output,'menu',engine,theme,state.id,{...initial,originalFocusHistory},renderOriginal,false,retained);
  // WebKit can expose the previous item paint while focus is scrolling the menu.
  const reference=await measure(original,true),actual=await measure(candidate,false);
  assert.equal(reference.registeredOriginal&&!reference.registeredSDK,true);assert.equal(actual.registeredSDK&&!actual.registeredOriginal,true);assert.deepEqual(actual.styles,reference.styles,label+' original effective paint');assert.equal(actual.items.length,reference.items.length);
  for(const key of ['x','y','width','height'] as const)assert.ok(Math.abs(actual.box[key]-reference.box[key])<=.1,label+' actual menu '+key);
  for(const [index,item]of actual.items.entries()){assert.equal(item.label,reference.items[index].label);assert.equal(item.disabled,reference.items[index].disabled);assert.deepEqual(item.styles,reference.items[index].styles,label+' item '+index);}
  assert.equal(actual.scrollWidth,actual.viewport,label+' document overflow');return{engine,theme,state:state.id,reference,actual,...frames,originalFocusHistory,policy:'Separate immutable-original and installed renderers. Every pixel must match one raw whole original frame exactly.'};
  }));
 }
 return receipts;
}
