import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {preview} from 'vite';
import {chromium,firefox,webkit} from 'playwright';
import {createRequire} from 'node:module';
const {PNG}=createRequire(import.meta.url)('pngjs');
import {locatePaint} from './locate-paint.mjs';
import {diagnoseWideSearch} from './diagnose-wide-search.mjs';
import {probeWideSearch} from './wide-search-probe.mjs';
import {compareProbes} from './paint-variants.mjs';
import {call,closeLab,initPage,origin,root,setLocale} from './lab.mjs';
const {isolatedMacFirefoxHome}=await import(pathToFileURL(resolve('tests/consumers/browser-environment.ts')));
const {rasterAgreement}=await import(pathToFileURL(resolve('tooling/raster.mjs')));
const config=await call('get_config');
const saved=await call('frontend/get_user_data',{key:'language'});
const devices=await call('config/device_registry/list');
const ac=devices.find(row=>row.name==='AC');
assert.ok(ac,'Demo AC is not available in the isolated registry');
assert.equal(ac.area_id,null);
const language=process.env.NATIVE_LOCALE??'ar';
const direction=language==='ar'?'rtl':'ltr';
const editLabel={ar:'تعديل الإعدادات',es:'Editar dispositivo',en:'Edit device'}[language];
const cancelLabel={ar:'إلغاء',es:'Cancelar',en:'Cancel'}[language];
await setLocale(language,saved);
const server=await preview({root,configFile:false,build:{outDir:join(root,process.env.KIT_DIRECTORY??((({matched:'editor-matched',baseline:'editor-baseline',copy:'editor-copy-matched'})[process.env.PACKAGE]??'editor-fixed')))},logLevel:'error',preview:{host:'127.0.0.1',port:0}});
const kitOrigin=`http://127.0.0.1:${server.httpServer.address().port}`;
const output=join(root,process.env.RESULT??(language==='ar'?'native-arabic':'native-spanish'));
await mkdir(output,{recursive:true});
const results=[];
async function chipLabel(page,selector){
 return page.locator(selector).evaluate(node=>{
  const collect=root=>{
   const pending=[root];const matches=[];
   while(pending.length){
    const child=pending.pop();
    if(child.nodeType===Node.TEXT_NODE&&child.data.trim()==='أضف تسمية')matches.push(child);
    if(child.shadowRoot)pending.push(child.shadowRoot);
    for(const nested of Array.from(child.childNodes).reverse())pending.push(nested);
   }
   return matches;
  };
  return collect(node).flatMap(text=>{
   const range=document.createRange();range.selectNodeContents(text);
   const rect=range.getBoundingClientRect();if(!rect.width||!rect.height)return [];
   const style=getComputedStyle(text.parentElement);
   const fonts=['fontFamily','fontSize','fontWeight','lineHeight','fontKerning','fontFeatureSettings','letterSpacing','direction','webkitFontSmoothing'];
   return [{bounds:[rect.x,rect.y,rect.width,rect.height],fonts:Object.fromEntries(fonts.map(name=>[name,style[name]]))}];
  });
 });
}
const raster=buffer=>{const png=PNG.sync.read(buffer);return {width:png.width,height:png.height,pixels:png.data};};
const rect=async locator=>{const box=await locator.boundingBox();return box?[box.x,box.y,box.width,box.height]:null;};
const settle=page=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));});
async function waitStableFrame(page){
 let before=raster(await page.screenshot({animations:'disabled',caret:'hide'}));
 let equal=0;
 for(let repeat=0;repeat<12;repeat++){
  await settle(page);
  const next=raster(await page.screenshot({animations:'disabled',caret:'hide'}));
  equal=rasterAgreement(before,next).exact ? equal+1 : 0;
  if(equal===2) return;
  before=next;
 }
 throw new Error('The rendered page did not settle');
}
const assets=page=>page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode().catch(()=>null)));});
const keyPaths={stockList:'ha-config-devices-dashboard ha-data-table',kitList:'vyp-ha-data-table',stockDetail:'ha-config-device-page .container',kitDetail:'.vyp-ha-registry-columns'};
function textOf(snapshot){return snapshot.split('\n').map(l=>l.trim()).filter(l=>/^(?:- (heading|button|switch|combobox|textbox|searchbox|columnheader|dialog))/.test(l)).slice(0,30);}
async function snapshot(locator){return textOf(await locator.ariaSnapshot());}
async function columns(page,selector){return page.locator(selector).evaluateAll(nodes=>nodes.filter(e=>e.getBoundingClientRect().width>0).map(e=>{const b=e.getBoundingClientRect();return[b.x,b.y,b.width,b.height];}));}
function crop(picture,box){
 const [x,y,w,h]=box.map(Math.round);
 const inset=12,width=w-2*inset,height=h-2*inset;
 const pixels=new Uint8Array(width*height*4);
 for(let row=0; row<height; row++){
  const start=((y+inset+row)*picture.width+x+inset)*4;
  pixels.set(picture.pixels.subarray(start,start+width*4),row*width*4);
 }
 return {width,height,pixels};
}
function regionRaster(picture,x,y,width,height){
 const pixels=new Uint8Array(width*height*4);
 for(let row=0; row<height; row++){
  const start=((y+row)*picture.width+x)*4;
  pixels.set(picture.pixels.subarray(start,start+width*4),row*width*4);
 }
 return {width,height,pixels};
}
async function compactTop(stock,left,right){
 const frame=stock.locator('ha-config-devices-dashboard ha-data-table .mdc-data-table');
 const measured=await frame.boundingBox();
 assert.ok(measured);
 const top=Math.round(measured.y), start=Math.round(measured.x), end=Math.round(measured.x+measured.width);
 const regions={start:[start,top,6,5],end:[end-6,top,6,5],separator:[start,top-1,end-start,1]};
 return Object.fromEntries(Object.entries(regions).map(([name,region])=>[name,rasterAgreement(regionRaster(left,...region),regionRaster(right,...region))]));
}
async function caps(stock,kit,key,region,bounds){
 const keep=process.env.KEEP_ALL==='1'||key.startsWith('chromium-')&&key.endsWith('-dark')||region==='list'&&['webkit-320-dark','firefox-360-dark'].includes(key);
 const [a,b]=await Promise.all([stock.screenshot({path:keep?join(output,`${key}-${region}-native.png`):undefined,animations:'disabled',caret:'hide'}),kit.screenshot({path:keep?join(output,`${key}-${region}-installed.png`):undefined,animations:'disabled',caret:'hide'})]);
 const left=raster(a),right=raster(b);
 if(region==='list'&&process.env.LOCATE_PAINT==='1')await locatePaint(stock,kit,left,right,join(output,`${key}-paint.json`));
 const agreement=rasterAgreement(left,right);
 if(region==='list'&&left.width<=870&&process.env.TOP_CORNER_BOUNDS==='1')return {...agreement,compactTop:await compactTop(stock,left,right)};
 return bounds?{whole:agreement,interior:rasterAgreement(crop(left,bounds),crop(right,bounds))}:agreement;
}
try {
 for(const type of [chromium,firefox,webkit]){
  if(process.env.ENGINE&&!process.env.ENGINE.split(',').includes(type.name()))continue;
  const isolated=type.name()==='firefox'?await isolatedMacFirefoxHome():undefined;
  const chromiumArguments=[];
  if(process.env.FULL_RASTER==='1') chromiumArguments.push('--disable-partial-raster');
  if(process.env.SOFTWARE_RASTER==='1') chromiumArguments.push('--disable-gpu');
  const browser=await type.launch(type.name()==='chromium'?{args:chromiumArguments,...(process.env.CHROME_CHANNEL==='1'?{channel:'chrome'}:{})}:isolated?.options??{});
  try {
   for(const width of (process.env.WIDTHS??'320,390,768,871,1280').split(',').map(Number))for(const theme of (process.env.THEMES??'light,dark').split(',')){
    const setup={viewport:{width,height:Number(process.env.HEIGHT??840)},deviceScaleFactor:1,reducedMotion:'reduce',locale:language,timezoneId:'Europe/Madrid',colorScheme:theme};
    const stock=await browser.newPage(setup);
    const kit=await browser.newPage(setup);
    const problems=[];
    for(const [page,name,base] of [[stock,'native',origin],[kit,'installed',kitOrigin]]){
     page.setDefaultTimeout(7500);
     page.on('pageerror',err=>problems.push({name,error:String(err.message).replace(/https?:\/\/[^\s]+/g,'[url]').slice(0,160)}));
     await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    }
    const caseKey=`${type.name()}-${width}-${theme}`;
    try {
     await initPage(stock,theme);
     await Promise.all([stock.goto(`${origin}/config/devices/dashboard`),kit.goto(`${kitOrigin}/?locale=${language}&theme=${theme}&list=registry&noarea#/devices`)]);
     await stock.waitForFunction(({theme,language,direction})=>{const ha=document.querySelector('home-assistant')?.hass;return ha?.locale?.language===language&&document.dir===direction&&ha?.themes?.darkMode===(theme==='dark');},{theme,language,direction});
     await kit.locator(`#configuration[lang="${({es:'es-ES',en:'en-US'})[language]??language}"][dir="${direction}"]`).waitFor();
     const nativeList=stock.locator(keyPaths.stockList);
     const localList=kit.locator(keyPaths.kitList);
     await Promise.all([nativeList.getByRole('table').waitFor(),localList.getByRole('table').waitFor()]);
     const nativeSearch=stock.locator('ha-config-devices-dashboard ha-input-search input:visible').first();
     const localSearch=kit.getByRole('searchbox').filter({visible:true}).first();
     await Promise.all([nativeSearch.fill('AC'),localSearch.fill('AC')]);
     const aRow=nativeList.getByText('AC',{exact:true}).first();
     const bRow=localList.getByRole('button',{name:'AC',exact:true});
     await Promise.all([aRow.waitFor(),bRow.waitFor()]);
     if(['matched','baseline','copy'].includes(process.env.PACKAGE)){
      await stock.waitForFunction(table=>table._filteredData?.some(row=>row.name==='AC')&&table._filteredData.length<20,await nativeList.elementHandle());
      await kit.waitForFunction(table=>table.state.search.query==='AC'&&table.state.rows.length===12,await localList.elementHandle());
      const nativeNames=await nativeList.evaluate(table=>table._filteredData.map(row=>row.name));
      const installedNames=await localList.evaluate(table=>table.state.rows.map(row=>row.cells.name));
      assert.deepEqual(installedNames.sort(),nativeNames.sort());
      await Promise.all([nativeSearch.evaluate(el=>el.blur()),localSearch.evaluate(el=>el.blur())]);

     }
     if(process.env.RESET_POINTER!=='0') await Promise.all([stock.mouse.move(1,1),kit.mouse.move(1,1)]);
     await Promise.all([settle(stock),settle(kit)]);
     if(process.env.DIAGNOSE_WIDE_SEARCH==='1')await diagnoseWideSearch(stock,kit,caseKey,output,raster,settle,rasterAgreement);
     if(process.env.WAIT_LIST_SETTLED==='1') await Promise.all([stock,kit].map(waitStableFrame));
     const list={stockBounds:await rect(nativeSearch),kitBounds:await rect(localSearch),pixels:await caps(stock,kit,caseKey,'list')};
     if(process.env.ICON_STYLE){
      const variants={
       fit:'.vyp-ha-registry-device-brand img {object-fit:fill !important}',
       max:'.vyp-ha-registry-device-brand img {object-fit:fill !important;max-inline-size:none !important}',
       flex:'.vyp-ha-registry-device-brand {display:flex !important}',
       native:'.vyp-ha-registry-device-brand {display:flex !important}.vyp-ha-registry-device-brand img {object-fit:fill !important;max-inline-size:none !important}',
       layer:'.vyp-ha-registry-device-brand img {transform:translateZ(0) !important}',
       will:'.vyp-ha-registry-device-brand img {will-change:transform !important}',
       isolate:'.vyp-ha-registry-device-brand {isolation:isolate !important}',
      };
      assert.ok(variants[process.env.ICON_STYLE]);
      await kit.addStyleTag({content:variants[process.env.ICON_STYLE]});
     }

     if(process.env.PAINT_PROBES==='1')await compareProbes(stock,kit,caseKey,output,raster,settle);
     if(process.env.PROBE_WIDE_SEARCH==='1')await probeWideSearch(stock,kit,caseKey,output,raster,settle,rasterAgreement);
     if(process.env.LIST_ONLY==='1'){
      results.push({engine:type.name(),browser:browser.version(),width,theme,list,problems});
      console.log(JSON.stringify({caseKey,pixels:list.pixels,problems}));
      continue;
     }
     if(process.env.ROW_PROBE==='1'){
      const collect=(el,stock)=>{
       const bounds=r=>[r.x,r.y,r.width,r.height];
       const properties=['display','position','overflow-x','overflow-y','overflow-wrap','word-break','line-height','direction',
        'font-family','font-size','font-weight','letter-spacing','color','background-color','text-rendering','font-feature-settings',
        'font-kerning','white-space','opacity','transform','contain','border-width','border-radius','padding','margin','text-align',
        'height','min-height','-webkit-font-smoothing','clip-path','overflow-clip-margin','text-overflow','isolation','contain-intrinsic-size'];
       const nodeInfo=node=>{
        const style=getComputedStyle(node);
        return {name:node.localName,class:node.className,rect:bounds(node.getBoundingClientRect()),css:Object.fromEntries(properties.map(p=>[p,style.getPropertyValue(p)]))};
       };
       const selectors=stock?'.mdc-data-table__row':'.data-row';
       return Array.from(el.shadowRoot.querySelectorAll(selectors)).filter(row=>row.innerText.includes('Demo')).slice(0,3).map(row=>{
        const chain=[];
        for(let node=row;node&&chain.length<7;node=node.assignedSlot??node.parentElement??node.getRootNode()?.host)chain.push(nodeInfo(node));
        const cells=[];
        for (const cell of row.children){
         const tree=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);
         let text=tree.nextNode();
         while(text&&!text.nodeValue.trim())text=tree.nextNode();
         if (!text)continue;
         const range=new Range(); range.selectNode(text);
         const ancestors=[];
         for(let node=text.parentElement;node&&node!==row;node=node.assignedSlot??node.parentElement??node.getRootNode()?.host)ancestors.push(nodeInfo(node));
         cells.push({text:text.data,range:[...range.getClientRects()].map(bounds),ancestors});
        }
        return {chain,cells};
       });
      };
      const rowData=await Promise.all([nativeList.evaluate(collect,true),localList.evaluate(collect,false)]);
      await writeFile(join(output,caseKey+'-row-dom.json'),JSON.stringify(rowData,null,2)+'\n');

      if(process.env.TRY_CELL_CLIP==='1'){
       const reference=raster(await stock.screenshot({animations:'disabled',caret:'hide'}));
       const cssProbe={
        baseline:'',
        plainZero:'.frame[data-integrated][data-flex-columns] .cell[data-text-cell] {padding-block:0}',
        plainZeroRtl:'.frame[data-integrated][data-flex-columns] .cell[data-text-cell]:dir(rtl) {padding-block:0}',
        allValuesZero:'.frame[data-integrated][data-flex-columns] .data-row .cell[role=cell][data-column] {padding-block:0}',
        allValuesClip:' .frame[data-integrated][data-flex-columns] .data-row .cell[role=cell][data-column] {padding-block:0;overflow:clip}',
        plainClip:'.frame[data-integrated][data-flex-columns] .cell[data-text-cell] {overflow:clip}',
        contentClip:'.frame[data-integrated][data-flex-columns] .cell[data-text-cell] {overflow:clip;overflow-clip-margin:content-box}',
       };
       const variants={};
       for(const [name,css] of Object.entries(cssProbe)){
        await localList.evaluate((el,css)=>{
         const root=el.shadowRoot;
         root.querySelector('#local-probe-style')?.remove();
         if(css){const style=document.createElement('style');style.id='local-probe-style';style.textContent=css;root.append(style);}
        },css);
        await settle(kit);
        variants[name]=rasterAgreement(reference,raster(await kit.screenshot({animations:'disabled',caret:'hide'})));
       }
       await localList.evaluate(el=>el.shadowRoot.querySelector('#local-probe-style')?.remove());
       await settle(kit);
       await writeFile(join(output,caseKey+'-clip-variants.json'),JSON.stringify(variants,null,2)+'\n');
      }
     }
     if(process.env.DIAGNOSE_FAB==='1'){
      const sample=page=>page.getByRole('button',{name:'إضافة جهاز',exact:true}).evaluate(button=>{
       const chain=[];
       for(let node=button;node&&chain.length<5;node=node.parentElement??node.getRootNode()?.host){
        const style=getComputedStyle(node);
        chain.push({tag:node.localName,className:node.className,hover:node.matches(':hover'),focus:node.matches(':focus'),shadow:style.boxShadow,background:style.backgroundColor});
       }
       return chain;
      });
      list.fab={native:await sample(stock),installed:await sample(kit)};
     }
     const opener=stock.locator('ha-config-device-page #edit-settings-button');
     const kitEdit=kit.getByRole('button',{name:editLabel,exact:true});
     await Promise.all([aRow.click(),bRow.click()]);
     await Promise.all([opener.waitFor(),kitEdit.waitFor()]);
     if(process.env.WAIT_DETAIL_ARTWORK==='1'){
      const nativeLogo=stock.locator('ha-config-device-page .header-right img');
      const installedLogo=kit.locator('.vyp-ha-registry-device-brand img');
      await Promise.all([nativeLogo.waitFor(),installedLogo.waitFor()]);
      const decoded=await Promise.all([nativeLogo,installedLogo].map(logo=>logo.evaluate(async element=>{
       await element.decode();return element.complete&&element.naturalWidth>0;
      })));
      assert.deepEqual(decoded,[true,true]);
     }
     await Promise.all([assets(stock),assets(kit),settle(stock),settle(kit)]);
     if(process.env.WAIT_DETAIL_SETTLED==='1')await Promise.all([stock,kit].map(waitStableFrame));
     if(process.env.ICON_PROBE==='1'){
      const probes=await Promise.all([
       stock.locator('ha-config-device-page .header-right img'),
       kit.locator('.vyp-ha-registry-device-brand img'),
      ].map(locator=>locator.evaluate(element=>{
       const box=node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
       const keys=['display','width','height','max-width','object-fit','object-position','image-rendering','filter','opacity','transform'];
       const css=node=>Object.fromEntries(keys.map(key=>[key,getComputedStyle(node).getPropertyValue(key)]));
       return {src:element.currentSrc,box:box(element),natural:[element.naturalWidth,element.naturalHeight],css:css(element),parent:{box:box(element.parentElement),css:css(element.parentElement)}};
      })));
      await writeFile(join(output,caseKey+'-icon.json'),JSON.stringify(probes,null,2)+'\n');
     }
     const detail={stock:await columns(stock,keyPaths.stockDetail+' > .column'),kit:await columns(kit,keyPaths.kitDetail+' > div'),
      stockEdit:await rect(opener),kitEdit:await rect(kitEdit),pixels:await caps(stock,kit,caseKey,'detail')};

     if(process.env.DETAIL_PROBE==='1'){
      const relatedText='لا الأتمتة أو البرامج النصية';
      const stockPrompt=stock.locator('ha-config-device-page ha-card > .card-content').filter({hasText:relatedText});
      const kitPrompt=kit.locator('.reference-registry-related > div').filter({hasText:relatedText});
      const collect=element=>{
       const bounds=rect=>[rect.x,rect.y,rect.width,rect.height];
       const properties=['display','position','overflow-x','overflow-y','overflow-wrap','word-break','line-height','direction',
        'font-family','font-size','font-weight','letter-spacing','color','background-color','text-rendering','font-feature-settings',
        'font-kerning','white-space','opacity','transform','contain','border-width','border-radius','padding','margin','text-align',
        'lang','-webkit-font-smoothing','clip-path','isolation','backdrop-filter','filter','box-shadow','will-change','container-type'];
       const nodeInfo=el=>{
        const style=getComputedStyle(el);
        return {name:el.localName,class:el.className,lang:el.lang,rect:bounds(el.getBoundingClientRect()),css:Object.fromEntries(properties.map(p=>[p,style.getPropertyValue(p)]))};
       };
       const children=[...element.childNodes].map(n=>{
        const range=new Range();
        range.selectNode(n);
        return {type:n.nodeType,text:n.textContent,rects:[...range.getClientRects()].map(bounds)};
       });
       const chars=[];
       for(const n of element.childNodes){
        if(n.nodeType!==3)continue;
        for(let i=0;i<n.length;i++){
         const range=new Range(); range.setStart(n,i); range.setEnd(n,i+1);
         chars.push([n.data[i],...[...range.getClientRects()].map(bounds)]);
        }
       }
       const chain=[];
       for(let n=element;n&&chain.length<11;n=n.assignedSlot??n.parentElement??n.getRootNode()?.host)chain.push(nodeInfo(n));
       return {children,chars,chain};
      };
      const pair=await Promise.all([stockPrompt.evaluate(collect),kitPrompt.evaluate(collect)]);
      await writeFile(join(output,caseKey+'-related-dom.json'),JSON.stringify(pair,null,2)+'\n');

      if(process.env.TRY_SPLIT_PROMPT==='1'){
       const original=pair[1].children.map(n=>n.text).join('');
       const nativeText=pair[0].children.filter(n=>n.type===3&&n.text.trim()).map(n=>n.text);
       assert.equal(nativeText.join(' '),original);
       const reference=await stock.screenshot({animations:'disabled',caret:'hide'});
       const variants={};
       for(const variant of ['single','separate','comment','nowrap','separate-nowrap']){
        await kitPrompt.evaluate((element,{original,nativeText,variant})=>{
         element.style.overflowWrap=variant.includes('nowrap')?'normal':'';
         const [message,hint]=nativeText;
         if(variant==='single'||variant==='nowrap')element.textContent=original;
         else if(variant==='comment')element.replaceChildren(message,' ',document.createComment(''),hint);
         else element.replaceChildren(message,' ',hint);
        },{original,nativeText,variant});
        await settle(kit);
        variants[variant]={bounds:await rect(kitPrompt),pixels:rasterAgreement(raster(reference),raster(await kit.screenshot({animations:'disabled',caret:'hide'})))};
       }
       await kitPrompt.evaluate((element,original)=>{element.style.removeProperty('overflow-wrap');element.textContent=original;},original);
       await settle(kit);
       await writeFile(join(output,caseKey+'-prompt-variants.json'),JSON.stringify(variants,null,2)+'\n');
      }
     }
     const nativeEditButton=opener.getByRole('button');
     await Promise.all([nativeEditButton.press('Enter'),kitEdit.press('Enter')]);
     const aDialog=stock.getByRole('dialog').filter({visible:true}).last();
     const bDialog=kit.getByRole('dialog',{name:'AC',exact:true});
     await Promise.all([aDialog.waitFor(),bDialog.waitFor()]);
     await Promise.all([settle(stock),settle(kit)]);
     if(process.env.WAIT_EDITOR_SETTLED==='1') await Promise.all([stock,kit].map(waitStableFrame));
     const stockBounds=await rect(aDialog),kitBounds=await rect(bDialog);
     const matchingBounds=JSON.stringify(stockBounds)===JSON.stringify(kitBounds);
     const [stockNameFocused, kitNameFocused] = await Promise.all([
      stock.locator('dialog-device-registry-detail ha-input input.control').evaluate(input=>input.matches(':focus')),
      kit.locator('.vyp-ha-registry-editor-fields vyp-ha-field input[part=input]').evaluate(input=>input.matches(':focus')),
     ]);
     const editor={stockBounds,kitBounds,matchingBounds,stockNameFocused,kitNameFocused,stockText:(await stock.locator('body').ariaSnapshot()).split('\n').filter(l=>/dialog|textbox|combobox|إلغاء|إغلاق|تحديث|حفظ|تمكين|المعطلة|الغرفة|تسمية/.test(l)).map(l=>l.trim()).slice(-20),kitText:(await bDialog.ariaSnapshot()).split('\n').map(l=>l.trim()).slice(0,30),
      pixels:await caps(stock,kit,caseKey,'editor',stockBounds)};
     if(process.env.CHIP_LABEL==='1')editor.chipLabel={native:await chipLabel(stock,'ha-labels-picker'),installed:await chipLabel(kit,'vyp-ha-select.reference-registry-labels')};
     await Promise.all([stock.getByRole('button',{name:cancelLabel,exact:true}).click(),bDialog.getByRole('button',{name:cancelLabel,exact:true}).click()]);
     await Promise.all([aDialog.waitFor({state:'hidden'}),bDialog.waitFor({state:'hidden'})]);
     assert.equal(await kitEdit.evaluate(e=>e.matches(':focus-within')),true);
     results.push({engine:type.name(),browser:browser.version(),width,theme,list,detail,editor,problems});
     console.log(JSON.stringify({caseKey,matchingBounds,stockNameFocused,kitNameFocused,list:list.pixels.changedPixels,detail:detail.pixels.changedPixels,editor:editor.pixels.whole.changedPixels,problems}));
    } catch(err){
     console.error(caseKey,problems);
     console.error((await stock.locator('body').ariaSnapshot().catch(()=>'' )).split('\n').filter(l=>/dialog|textbox|combobox|إلغاء|إغلاق|تحديث|حفظ/.test(l)).slice(0,24).join('\n'));
     console.error((await kit.locator('body').ariaSnapshot().catch(()=>'' )).split('\n').filter(l=>/dialog|textbox|combobox|إلغاء|إغلاق|تحديث|حفظ/.test(l)).slice(0,24).join('\n'));
     throw err;
    } finally {await stock.close();await kit.close();}
   }
  } finally {await browser.close();await isolated?.dispose();}
 }
} finally {await writeFile(join(output,'results.json'),JSON.stringify({core:config.version,locale:language,cases:results},null,2)+'\n');closeLab();await new Promise(r=>server.httpServer.close(r));}
