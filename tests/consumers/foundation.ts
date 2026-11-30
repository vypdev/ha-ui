import {exerciseInstalledDisclosure} from './disclosure.ts';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {build} from 'vite';
import {firefox,webkit,type Browser,type Page} from 'playwright';
import type {HaButton} from '@vypdev/ha-ui/button';
import type {HaSelect} from '@vypdev/ha-ui/select';
import {isolatedMacFirefoxHome} from './browser-environment.ts';

function rgb(value:string){const channels=value.match(/[\d.]+/gu)!.map(Number);return channels.slice(0,3).map(value=>{const s=value/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);}
function contrast(a:string,b:string){const first=rgb(a),second=rgb(b);return (Math.max(first,second)+.05)/(Math.min(first,second)+.05);}
async function paint(page:Page,variant:string){
 return page.locator('vyp-ha-button[data-variant='+variant+']').evaluate(host=>{
  const surface=host.shadowRoot!.querySelector<HTMLElement>('[part=surface]')!,button=host.shadowRoot!.querySelector('button')!,css=getComputedStyle(surface),root=getComputedStyle(host.closest('main')!);
  return {text:css.color,background:css.backgroundColor==='rgba(0, 0, 0, 0)'?root.backgroundColor:css.backgroundColor,outline:css.outlineColor,outlineStyle:css.outlineStyle,focusVisible:button.matches(':focus-visible'),target:{width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height},fontFamily:css.fontFamily,opacity:css.opacity};
 });
}

/** Production Vite output from actual installed CSS/font/JS exports, no catalog styles. */
export async function exerciseInstalledFoundation(root:string,consumer:string,chromium:Browser,origin:string){
 const fixture=join(consumer,'foundation');await mkdir(fixture);
 for(const file of ['client.ts','index.html'])await writeFile(join(fixture,file),await readFile(resolve(root,'tests/consumers/fixtures/foundation',file)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,lib:['ES2024','DOM'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});
 await build({configFile:false,root:fixture,base:'./',logLevel:'error',build:{outDir:join(fixture,'dist'),emptyOutDir:true}});
 const owned:Browser[]=[];const isolated=process.platform==='darwin'?await isolatedMacFirefoxHome():null;
 const engines=[{name:'chromium',browser:chromium}],receipts=[],fallbackReceipts=[];
 try{
  for(const [name,type] of [['firefox',firefox],['webkit',webkit]] as const){const browser=await type.launch(name==='firefox'&&isolated!==null?{env:isolated.env}:{});owned.push(browser);engines.push({name,browser});}
  for(const engine of engines){
   const page=await engine.browser.newPage({viewport:{width:360,height:900},reducedMotion:'reduce'}),errors:string[]=[],external:string[]=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',async route=>{if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());await route.abort();}else await route.continue();});
   try{
    for(const theme of ['light','dark'])for(const profile of ['ha','accessible']){
     await page.goto(origin+'/foundation/dist/index.html?theme='+theme+'&profile='+profile);
     await page.waitForFunction(()=>document.querySelector<HTMLElement>('main')?.dataset.ready==='true');
     const loaded=await page.evaluate(()=>Array.from(document.fonts).filter(face=>face.status==='loaded').map(face=>({family:face.family,weight:face.weight})));
     for(const weight of ['300','400','500','700'])assert.ok(loaded.some(font=>font.family==='Roboto'&&font.weight===weight));
     assert.ok(loaded.some(font=>font.family==='Noto'&&font.weight==='400'));
     const states=[];
     for(const variant of ['primary','neutral','danger','success','warning','plain','outlined','filled']){
      const host=page.locator('vyp-ha-button[data-variant='+variant+']'),control=host.getByRole('button',{name:variant,exact:true});
      await page.mouse.move(0,0);const rest=await paint(page,variant);
      assert.ok(rest.target.height>=44&&rest.target.width>=44);
      await control.hover();const hover=await paint(page,variant);
      await page.mouse.down();const active=await paint(page,variant);await page.mouse.up();
      await page.mouse.move(0,0);await control.focus();await page.keyboard.press(engine.name==='webkit'&&process.platform==='darwin'?'Alt+Tab':'Tab');await page.keyboard.press(engine.name==='webkit'&&process.platform==='darwin'?'Alt+Shift+Tab':'Shift+Tab');const focus=await paint(page,variant);
      assert.equal(focus.focusVisible,true,engine.name+' '+theme+' '+profile+' '+variant+' keyboard focus');assert.equal(focus.outlineStyle,'solid');
      const measures=[rest,hover,active,focus].map(value=>contrast(value.text,value.background));
      if(profile==='accessible')for(const value of measures)assert.ok(value>=4.5,engine.name+' '+theme+' '+variant+' contrast '+value);
      if(profile==='accessible')assert.ok(contrast(focus.outline,await page.locator('main').evaluate(element=>getComputedStyle(element).backgroundColor))>=3);
      await host.evaluate(async element=>{const button=element as HaButton;button.disabled=true;await button.updateComplete;});const disabled=await paint(page,variant);assert.equal(await control.isDisabled(),true);await host.evaluate(async element=>{const button=element as HaButton;button.disabled=false;await button.updateComplete;});
      states.push({variant,rest,hover,active,focus,disabled,textContrast:measures});
     }
     const bounds=[];
     for(const width of [320,360,768,1280]){
      await page.setViewportSize({width,height:900});
      const size=await page.evaluate(()=>{
       const host=document.querySelector<HaSelect>('#inline-period')!,box=host.getBoundingClientRect();
       return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,inline:{width:box.width,textWidth:host.shadowRoot!.querySelector('.text')!.getBoundingClientRect().width,contained:['.trigger','.text','.arrow','.clear'].every(selector=>{const rect=host.shadowRoot!.querySelector(selector)!.getBoundingClientRect();return rect.left>=box.left-.5&&rect.right<=box.right+.5;})}};
      });
      assert.ok(size.scroll<=size.viewport);assert.equal(size.inline.contained,true);assert.ok(size.inline.textWidth>=24);bounds.push(size);
     }
     await page.setViewportSize({width:360,height:900});
     assert.equal(await page.locator('#inline-form').evaluate(form=>new FormData(form as HTMLFormElement).get('interval')),'10');
     await page.locator('#inline-period').getByRole('button',{name:'Clear selection',exact:true}).click();
     await page.waitForFunction(()=>document.querySelector<HaSelect>('#inline-period')!.value===null);
     assert.equal(await page.locator('#inline-form').getAttribute('data-changes'),'1');
     assert.equal(await page.locator('#inline-form').evaluate(form=>new FormData(form as HTMLFormElement).get('interval')),null);
     await page.locator('#inline-period').evaluate(async element=>{const host=element as HaSelect;host.value='10';await host.updateComplete;});
     await page.screenshot({path:resolve(root,'test-results/packed-foundation-'+engine.name+'-'+theme+'-'+profile+'.png'),fullPage:true});
     receipts.push({engine:engine.name,version:engine.browser.version(),theme,profile,reducedMotion:'reduce',keyboardTraversal:engine.name==='webkit'&&process.platform==='darwin'?'Option-Tab':'Tab',loadedFonts:loaded,bounds,states});
    }
    await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await page.goto(origin+'/foundation/dist/index.html?theme=system&dir=rtl&lang=es');
    await page.waitForFunction(()=>document.querySelector<HTMLElement>('main')?.dataset.ready==='true');
    assert.equal(await page.locator('main').evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(17, 17, 17)');
    assert.equal(await page.locator('main').evaluate(element=>getComputedStyle(element).direction),'rtl');
    assert.equal(await page.locator('main').evaluate(element=>getComputedStyle(element).getPropertyValue('--vyp-ha-animation-play-state').trim()),'paused');
    const disclosure=await exerciseInstalledDisclosure(page);
    for(const receipt of receipts.filter(row=>row.engine===engine.name))Object.assign(receipt,{disclosure});
    await page.route(/\.(?:woff2|ttf)(?:\?.*)?$/u,route=>route.abort());
    await page.goto(origin+'/foundation/dist/index.html?theme=light&lang=es&fallback=1');
    await page.waitForFunction(()=>document.querySelector<HTMLElement>('main')?.dataset.ready==='true');
    const fallback=await page.evaluate(()=>{
     const host=document.querySelector<HaSelect>('#inline-period')!,text=host.shadowRoot!.querySelector('.text')!,button=document.querySelector('vyp-ha-button[data-variant=primary]')!.shadowRoot!.querySelector('button')!,target=button.getBoundingClientRect();
     return{fontErrors:Number(document.querySelector<HTMLElement>('main')!.dataset.fontLoadErrors),loadedFonts:Array.from(document.fonts).filter(face=>face.status==='loaded').map(face=>face.family),fontStatuses:Array.from(document.fonts).map(face=>({family:face.family,weight:face.weight,status:face.status})),robotoCheck:document.fonts.check('400 14px Roboto'),notoCheck:document.fonts.check('400 14px Noto','إعدادات'),viewport:innerWidth,scroll:document.documentElement.scrollWidth,textWidth:text.getBoundingClientRect().width,target:{width:target.width,height:target.height},formName:new FormData(document.querySelector('vyp-ha-card form') as HTMLFormElement).get('name')};
    });
    assert.equal(fallback.fontErrors,5);assert.deepEqual(fallback.loadedFonts,[]);assert.equal(fallback.fontStatuses.length,5);assert.ok(fallback.fontStatuses.every(face=>face.status==='error'));assert.ok(fallback.scroll<=fallback.viewport);assert.ok(fallback.textWidth>=24);assert.ok(fallback.target.width>=44&&fallback.target.height>=44);assert.equal(fallback.formName,'Kitchen');
    await page.getByRole('heading',{name:'Configuración de ejemplo',exact:true}).waitFor();
    await page.locator('#inline-period').getByRole('button',{name:'Clear selection',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector<HaSelect>('#inline-period')!.value===null);
    assert.equal(await page.locator('#inline-form').getAttribute('data-changes'),'1');
    await page.screenshot({path:resolve(root,'test-results/packed-font-fallback-'+engine.name+'.png'),fullPage:true});
    fallbackReceipts.push({engine:engine.name,version:engine.browser.version(),...fallback,clearOnce:true,claim:'Usable system fallback; no Roboto visual-parity claim'});
    assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   }finally{await page.close();}
  }
 }finally{for(const browser of owned)await browser.close();await isolated?.dispose();}
 return {source:'Clean installed package production build; no catalog CSS or external network; contrast numbers are specific measured states, not a blanket conformance claim',receipts,fallbackReceipts};
}
