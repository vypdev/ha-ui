import {writeFile} from 'node:fs/promises';

const cornerSurface = 'var(--ha-data-table-background, var(--data-table-background-color, var(--vyp-ha-surface-raised, var(--card-background-color, #fff))))';
const compact = '@container ((width <= 870px) and (not style(--ha-integrated-table-layout: wide)))';
const toolbarSurface = 'var(--ha-compact-toolbar-background, var(--_surface))';
const compactGrid = `
 .toolbar {background:var(--primary-background-color)!important}
 .table-search {grid-area:1 / 1;z-index:1}
 .table-commands {grid-area:2 / 1;z-index:1}
 .toolbar::before,.toolbar::after {content:"";pointer-events:none;align-self:stretch;background:${toolbarSurface}}
 .toolbar::before {grid-area:1 / 1}
 .toolbar::after {grid-area:2 / 1}
`;
const roundedCorners = 'border-start-start-radius:var(--ha-border-radius-sm,4px);border-start-end-radius:var(--ha-border-radius-sm,4px)';
const clippedCorners = 'clip-path:inset(0 round var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px) 0 0)';
const rules = {
 baseline: {},
 siblingBorderRadius: {toolbar:`${compact}{${compactGrid}.toolbar::after{${roundedCorners}}}`},
 siblingClipPath: {toolbar:`${compact}{${compactGrid}.toolbar::after{${clippedCorners}}}`},
 siblingNaturalOrder: {toolbar:`${compact}{${compactGrid.replace('z-index:1','').replace('z-index:1','')}.toolbar::after{${roundedCorners};order:-1}}`},
 siblingTableSurface: {toolbar:`${compact}{${compactGrid}.toolbar::after{background:${cornerSurface};${roundedCorners}}}`},
 railBelowPseudo: {toolbar:`${compact}{${compactGrid}.toolbar::before {z-index:-1}.toolbar::after{${roundedCorners};z-index:-1}.toolbar{isolation:isolate}.table-search,.table-commands{z-index:auto}}`},

 bottomParent: {toolbar:'.results{background:var(--primary-background-color)}',table:'.frame[data-integrated]{border-end-start-radius:var(--ha-border-radius-sm,4px);border-end-end-radius:var(--ha-border-radius-sm,4px);overflow:hidden}'},
 bottomParentClip: {toolbar:'.results{background:var(--primary-background-color)}',table:'.frame[data-integrated]{clip-path:inset(0 round 0 0 var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px))}'},
 bottomParentExtend: {toolbar:'.results{background:var(--primary-background-color)}',table:'.frame[data-integrated]{clip-path:inset(0 0 -1px round 0 0 var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px))}'},
 compactTopBorder: {toolbar:`@container ((width <= 870px) and (not style(--ha-integrated-table-layout: wide))) {.toolbar {background:linear-gradient(to bottom,var(--ha-compact-toolbar-background, var(--_surface)) 55px,var(--_divider) 55px 56px,var(--primary-background-color) 56px)!important}.table-commands {background:${cornerSurface};box-shadow:none;border-start-start-radius:var(--ha-border-radius-sm,4px);border-start-end-radius:var(--ha-border-radius-sm,4px)}}`},
 compactTopBorderClip: {toolbar:`@container ((width <= 870px) and (not style(--ha-integrated-table-layout: wide))) {.toolbar {background:linear-gradient(to bottom,var(--ha-compact-toolbar-background, var(--_surface)) 55px,var(--_divider) 55px 56px,var(--primary-background-color) 56px)!important}.table-commands {background:${cornerSurface};box-shadow:none;clip-path:inset(0 round var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px) 0 0)}}`},
 numericFeatures: {table:'.frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric] {font-variant-numeric:normal}'},
 numericLtr: {table:'.frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric]:dir(rtl) {direction:ltr;text-align:left}'},
 numericLtrFeatures: {table:'.frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric]:dir(rtl) {direction:ltr;text-align:left;font-variant-numeric:normal}'},
 numericLtrZero: {table:'.frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric]:dir(rtl) {direction:ltr;text-align:left;padding-block:0}'},
 numericLtrCombined: {table:'.frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric]:dir(rtl) {direction:ltr;text-align:left;padding-block:0;font-variant-numeric:normal}'},
 bottomRadius: {table:'.frame[data-integrated]{background:var(--primary-background-color)}.frame[data-integrated] > .scroller{background:var(--_table-surface);border-end-start-radius:var(--ha-border-radius-sm,4px);border-end-end-radius:var(--ha-border-radius-sm,4px)}'},
 bottomClipPath: {table:'.frame[data-integrated]{background:var(--primary-background-color)}.frame[data-integrated]>.scroller{background:var(--_table-surface);clip-path:inset(0 round 0 0 var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px))}'},
 bottomExtend: {table:'.frame[data-integrated]{background:var(--primary-background-color)}.frame[data-integrated]>.scroller{position:relative;background:var(--_table-surface);clip-path:inset(0 0 -1px round 0 0 var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px))}'},
 compactTop: {toolbar:`@container (width <= 870px) {.toolbar {background:linear-gradient(to bottom,var(--ha-compact-toolbar-background, var(--_surface)) 56px,var(--primary-background-color) 56px)!important}.table-commands {background:${cornerSurface};border-start-start-radius:var(--ha-border-radius-sm,4px);border-start-end-radius:var(--ha-border-radius-sm,4px)}}`},
 compactTopClip: {toolbar:`@container (width <= 870px) {.toolbar {background:linear-gradient(to bottom,var(--ha-compact-toolbar-background, var(--_surface)) 56px,var(--primary-background-color) 56px)!important}.table-commands {background:${cornerSurface};clip-path:inset(0 round var(--ha-border-radius-sm,4px) var(--ha-border-radius-sm,4px) 0 0)}}`},
 numericZero: {table:'.frame[data-integrated][data-flex-columns] .cell[data-numeric] {padding-block:0}'},
 numericNatural: {table:'.frame[data-integrated][data-flex-columns] .data-row .cell[data-numeric] {padding-block:0; direction:ltr; text-align: var(--float-end, end)}'},
 numericNoSlot: {noSlot:true},
 numericZeroNoSlot: {noSlot:true,table:'.frame[data-integrated][data-flex-columns] .cell[data-numeric] {padding-block:0}'},
 labelHidden: {label:true,table:'.paint-label {display:inline-block;max-inline-size:100%; overflow:hidden;vertical-align:top;text-overflow:ellipsis}'},
 labelClip: {label:true,table:'.paint-label {display:inline-block;max-inline-size:100%;overflow:clip;vertical-align:top;text-overflow:ellipsis}'},
 labelInset: {label:true,table:'.paint-label {display:inline-block;max-inline-size:100%;clip-path:inset(0);vertical-align:top;text-overflow:ellipsis}'},
 labelPaint: {label:true,table:'.paint-label {display:inline-block;max-inline-size:100%;contain:paint;vertical-align:top;text-overflow:ellipsis}'},
 stockButtonVisible: {stock:'.row-button{overflow:visible!important}'},
 stockCellVisible: {stock:'.mdc-data-table__cell,.primary{overflow:visible!important}'},
 stockNoClip: {stock:'.row-button,.mdc-data-table__cell,.primary{overflow:visible!important}'},
 corners: {
  shell:'.main {background:var(--primary-background-color)!important;box-shadow:none!important}',
  table:'.frame[data-integrated]{border-end-start-radius:var(--ha-border-radius-sm,4px);border-end-end-radius:var(--ha-border-radius-sm,4px);overflow:hidden}',
  toolbar:`@container (width > 870px) {.toolbar {border-start-start-radius:var(--ha-border-radius-sm,4px);border-start-end-radius:var(--ha-border-radius-sm,4px)}}
  @container (width <= 870px) {.toolbar {background:transparent!important}.toolbar::before {content:"";position:absolute;inset:0 0 auto;block-size:56px;background:var(--ha-compact-toolbar-background, var(--_surface));pointer-events:none;z-index:-1}.toolbar {position:relative;isolation:isolate}.table-commands {background:${cornerSurface};border-start-start-radius:var(--ha-border-radius-sm,4px);border-start-end-radius:var(--ha-border-radius-sm,4px)}}`,
 },
 stockSquare: {stock:'.mdc-data-table{border-radius:0!important}'},
};

function installProbe(element,{css,variant,behavior}) {
 const root=element.shadowRoot;
 root.querySelector('#local-paint-probe')?.remove();
 if(css){const style=document.createElement('style');style.id='local-paint-probe';style.textContent=css;root.append(style);}
 if(behavior!=='table') return;
 for(const label of root.querySelectorAll('.paint-label'))label.replaceWith(...label.childNodes);
 for(const slot of root.querySelectorAll('slot[data-local-detached]'))slot.removeAttribute('data-local-detached');
 for(const fallback of root.querySelectorAll('[data-local-fallback]'))fallback.remove();
 if(variant.label) for(const button of root.querySelectorAll('.row-command')){
  const label=document.createElement('span');label.className='paint-label';label.append(...button.childNodes);button.append(label);
 }
 if(variant.noSlot)for(const slot of root.querySelectorAll('.data-row .cell[data-numeric] > slot')){
  if(slot.assignedNodes().length)continue;
  const text=document.createElement('span');text.setAttribute('data-local-fallback','');text.textContent=slot.textContent;
  slot.setAttribute('data-local-detached','');slot.before(text);
  const style=root.querySelector('#local-paint-probe') ?? document.createElement('style');
  if(!style.id){style.id='local-paint-probe';style.textContent='slot[data-local-detached]{display:none}';root.append(style);}
  else if(!style.textContent.includes('slot[data-local-detached]'))style.textContent+='\nslot[data-local-detached]{display:none}';
 }
}

function metrics(a,b,region) {
 const counts={pixels:0,peak:0,over6:0};
 const [x0,y0,x1,y1]=region;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const i=(y*a.width+x)*4;
  let peak=0;
  for(let offset=0;offset<4;offset++)peak=Math.max(peak,Math.abs(a.pixels[i+offset]-b.pixels[i+offset]));
  if(peak)counts.pixels++;
  if(peak>6)counts.over6++;
  counts.peak=Math.max(peak,counts.peak);
 }
 return counts;
}

function measurement(element,stock) {
 const selectors=stock?['.mdc-data-table','.header','.toolbar','.row-button','.mdc-data-table__cell--numeric']:['.frame','.header','.scroller','.row-command','.paint-label','.data-row .cell[data-numeric]'];
 const fields=['border-radius','border-color','border-width','background-color','background-clip','overflow','height','direction','font-kerning','letter-spacing','font-feature-settings','font-variant-numeric','text-overflow','clip-path','display'];
 return Object.fromEntries(selectors.flatMap(selector=>{
  const node=element.shadowRoot.querySelector(selector);
  if(!node) return [];
  const r=node.getBoundingClientRect();const style=getComputedStyle(node);
  return [[selector,{rect:[r.x,r.y,r.width,r.height],...Object.fromEntries(fields.map(key=>[key,style.getPropertyValue(key)]))}]];
 }));
}

export async function compareProbes(stock,kit,key,output,raster,settle) {
 const nativeTable=stock.locator('ha-config-devices-dashboard ha-data-table');
 const installedTable=kit.locator('vyp-ha-data-table');
 const toolbar=kit.locator('vyp-ha-data-table vyp-ha-search-filters');
 const shell=kit.locator('vyp-ha-app-shell');
 const shot=async page=>raster(await page.screenshot({animations:'disabled',caret:'hide'}));
 const cleanStock=await shot(stock);
 const cleanKit=await shot(kit);
 const native=await nativeTable.evaluate(measurement,true);
 const [tableX,top,tableWidth,tableHeight]=native['.mdc-data-table'].rect.map(Math.round);
 const [nameX,nameY,nameWidth,nameHeight]=native['.row-button'].rect.map(Math.round);
 const width=cleanStock.width, height=cleanStock.height;
 const tableRight=Math.min(width,tableX+tableWidth), bottom=Math.min(height,top+tableHeight);
 const zones={
  whole:[0,0,width,height], seam:[tableX,top-1,tableRight,top], cell:[Math.max(0,nameX-4),nameY,Math.min(width,nameX+nameWidth+4),nameY+nameHeight+4],
  topLeft:[tableX,top,tableX+6,top+5],topRight:[tableRight-6,top,tableRight,top+5],
  bottomLeft:[tableX,bottom-5,tableX+6,bottom],bottomRight:[tableRight-6,bottom-5,tableRight,bottom],
  leftBody:[tableX+7,top+65,Math.min(tableX+22,tableRight),bottom-8],
 };
 const variants={};
 for(const [name,variant] of Object.entries(rules)){
  if(process.env.PROBES&&!process.env.PROBES.split(',').includes(name))continue;
  await Promise.all([[nativeTable,variant.stock,'stock'],[installedTable,variant.table,'table'],[toolbar,variant.toolbar,'toolbar'],[shell,variant.shell,'shell']].map(([locator,css,behavior])=>locator.evaluate(installProbe,{css,behavior,variant})));
  await Promise.all([settle(stock),settle(kit)]);
  const [a,b]=await Promise.all([shot(stock),shot(kit)]);
  variants[name]={pair:Object.fromEntries(Object.entries(zones).map(([z,box])=>[z,metrics(a,b,box)])),
   nativeOwn:metrics(cleanStock,a,zones.whole),installedOwn:metrics(cleanKit,b,zones.whole),
   dom:await installedTable.evaluate(measurement,false)};
 }
 await writeFile(`${output}/${key}-variants.json`,JSON.stringify({zones,native,variants},null,2)+'\n');
}
