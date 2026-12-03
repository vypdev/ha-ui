import assert from 'node:assert/strict';
import type {Page} from 'playwright';
import type {HaFormRow} from '@vypdev/ha-ui/settings';
import {transientView,transientFrames,isolatedTransientState} from './transient-visual.ts';
import {exerciseInstalledTransient,qualifyPackedTransient} from './transients.ts';
export interface RowView{id:string;description?:boolean;threeLine?:boolean;slim?:boolean;narrow?:boolean;inlineNarrow?:boolean;rtl?:boolean;long?:boolean;prefix?:boolean;empty?:boolean;}
export const settingsVisualStates:readonly RowView[]=[{id:'one-line'},{id:'two-line',description:true},{id:'three-line',description:true,threeLine:true},{id:'slim',description:true,slim:true},{id:'narrow',description:true,narrow:true},{id:'inline-narrow',inlineNarrow:true},{id:'rtl',description:true,rtl:true},{id:'long-localized',description:true,long:true,narrow:true},{id:'prefix',description:true,prefix:true},
 {id:'informational-wide',description:true,long:true,empty:true},
 {id:'informational-rtl',description:true,long:true,rtl:true,empty:true},
 {id:'informational-stacked',description:true,long:true,narrow:true,empty:true}];
async function configure(page:Page,original:boolean,config:RowView){
 await transientView(page,config);
 await page.evaluate(async({original,config})=>{
  const fixture=document.getElementById('fixture')!;fixture.replaceChildren();fixture.style.display='block';fixture.style.width=config.narrow?'min(320px,100%)':config.inlineNarrow?'320px':'640px';
  const host=document.createElement(original?'ha-settings-row':'vyp-ha-form-row'),heading=config.long?'Nombre para mostrar en esta aplicación y en todos los ajustes de su integración':'Application name',description=config.description?(config.long?'Este nombre aparece solo en esta aplicación y en los ajustes de su integración.':'Only shown in this application.') : '';
  host.id='measured-settings-row';
  if(original){
   const reference=host as HTMLElement&{narrow:boolean;slim:boolean;threeLine:boolean;wrapHeading:boolean;empty:boolean};reference.narrow=config.narrow===true;reference.slim=config.slim===true;reference.threeLine=config.threeLine===true;reference.wrapHeading=true;reference.empty=config.empty===true;
   const title=document.createElement('span');title.slot='heading';title.textContent=heading;host.append(title);if(description){const help=document.createElement('span');help.slot='description';help.textContent=description;host.append(help);}
  }else (host as HaFormRow).state={heading,description,error:'',layout:config.narrow?'stacked':'inline',slim:config.slim===true,threeLine:config.threeLine===true,empty:config.empty===true};
  if(config.prefix){const prefix=document.createElement('span');prefix.slot='prefix';prefix.textContent='Aa';host.append(prefix);}
  if(!config.empty){const command=document.createElement('button');command.type='button';command.textContent='Edit';command.style.cssText='font:inherit;white-space:nowrap;';host.append(command);}
  fixture.append(host);
  await(host as HaFormRow).updateComplete;await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 },{original,config});
}
async function paint(page:Page){return page.evaluate(()=>{
 const host=document.getElementById('measured-settings-row')!,body=host.shadowRoot!.querySelector('.body')!,control=host.querySelector('button');
 const box=(e:Element)=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};},styles=getComputedStyle(body),description=host.shadowRoot!.querySelector('.description,.secondary');
 return{host:box(host),body:box(body),control:control?box(control):null,font:styles.font,fontSize:styles.fontSize,lineHeight:styles.lineHeight,padding:styles.padding,description:description?{fontSize:getComputedStyle(description).fontSize,lineHeight:getComputedStyle(description).lineHeight,color:getComputedStyle(description).color}:null,documentScrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 });}
export async function exerciseSettingsState(original:Page,candidate:Page,output:string,engine:string,theme:string,state:RowView){
 return isolatedTransientState(original,candidate,async(reference,installed)=>{
  await configure(reference,true,state);await configure(installed,false,state);const a=await paint(reference),b=await paint(installed);
  const frames=await transientFrames(reference,installed,output,'settings-row',engine,theme,state.id,{reference:a,actual:b});
  for(const measured of [a,b])assert.equal(measured.documentScrollWidth,measured.viewport,engine+'/'+theme+'/'+state.id+' contained reference and SDK documents');
  assert.deepEqual(b,a,engine+'/'+theme+'/'+state.id+' original settings geometry and typography');
  return{engine,theme,state:state.id,reference:a,actual:b,...frames};
 });
}
export async function exerciseSettingsVisual(original:Page,candidate:Page,output:string,engine:string,theme:string){
 const receipts=[];
 for(const state of settingsVisualStates)receipts.push(await exerciseSettingsState(original,candidate,output,engine,theme,state));
 return receipts;
}
export async function qualifyPackedSettings(root:string){return qualifyPackedTransient(root,'settings-row',(root,consumer,browser)=>exerciseInstalledTransient(root,consumer,browser,'settings-row',exerciseSettingsVisual,async(page)=>{
 await configure(page,false,{id:'behavior',description:true});
 const host=page.locator('#measured-settings-row'),button=host.getByRole('button',{name:'Edit',exact:true});await button.focus();assert.equal(await button.evaluate(e=>document.activeElement===e),true);await page.keyboard.press('Enter');return{projectedNativeKeyboard:true,scope:'Row paint only. Sections/actions and whole pages require their separate qualification.'};
}));}
