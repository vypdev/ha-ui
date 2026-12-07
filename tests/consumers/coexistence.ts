import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {build} from 'vite';
import {firefox,webkit,type Browser} from 'playwright';
import type {HaTextField} from '@vypdev/ha-ui/field';
import type {HaRadio} from '@vypdev/ha-ui/radio';
import type {HaRadioGroup} from '@vypdev/ha-ui/radio-group';
import {isolatedMacFirefoxHome} from './browser-environment.ts';

interface Receipt {
 ready:boolean;order:string[];independentConstructors:boolean;canonicalAgreement:boolean;
 canonicalConstruction:boolean;registeredTags:string[];fingerprint:string;definitionsPreserved:boolean;
 firstFocusPreserved:boolean;incompatible:{rejected:boolean;code:string;message:string};
}

/** Separate builds from the clean installed tarball, never source aliases/shared output chunks. */
export async function exerciseInstalledCoexistence(root:string,consumer:string,chromium:Browser,origin:string){
 const fixture=join(consumer,'coexistence');await mkdir(fixture);
 for(const file of ['client.ts','index.html'])await writeFile(join(fixture,file),await readFile(resolve(root,'tests/consumers/fixtures/coexistence',file)));
 await writeFile(join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,lib:['ES2024','DOM'],types:[]},include:['client.ts']}));
 await promisify(execFile)(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p',join(fixture,'tsconfig.json')],{cwd:consumer});
 for(const name of ['a','b','c']){
  await build({configFile:false,root:consumer,logLevel:'error',plugins:name==='c'?[{
   name:'intentional-incompatible-cohort-fixture',
   transform(code,id){if(id.replaceAll('\\','/').endsWith('/dist/cohort.js'))return code.replace(/sha256:[a-f0-9]{64}/u,'sha256:'+'0'.repeat(64));},
  }]:[],build:{outDir:join(fixture,name),emptyOutDir:true,minify:false,lib:{entry:join(fixture,'client.ts'),formats:['es'],fileName:()=> 'app.js'}}});
 }
 const owned:Browser[]=[];
 const isolated=process.platform==='darwin'?await isolatedMacFirefoxHome():null;
 const engines=[{name:'chromium',browser:chromium}];
 const receipts=[];
 try{
  for(const [name,type] of [['firefox',firefox],['webkit',webkit]] as const){const browser=await type.launch(name==='firefox'&&isolated!==null?isolated.options:{});owned.push(browser);engines.push({name,browser});}
  for(const engine of engines)for(const order of ['ab','ba']){
   const page=await engine.browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
   const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
   try{
    await page.goto(origin+'/coexistence/index.html?order='+order);
    await page.waitForFunction(()=>document.getElementById('receipt')!.dataset.ready==='true');
    const receipt:Receipt=JSON.parse((await page.locator('#receipt').textContent())!);
    assert.equal(receipt.independentConstructors,true);assert.equal(receipt.canonicalAgreement,true);assert.equal(receipt.canonicalConstruction,true);
    assert.equal(receipt.registeredTags.length,41);assert.ok(['vyp-ha-heading','vyp-ha-state-display','vyp-ha-tile','vyp-ha-picker','vyp-ha-search-filters','vyp-ha-data-table','vyp-ha-date-range-field','vyp-ha-time-field','vyp-ha-date-field','vyp-ha-toast','vyp-ha-number-field','vyp-ha-slider','vyp-ha-radio','vyp-ha-radio-group','vyp-ha-interactive-row','vyp-ha-list','vyp-ha-tooltip','vyp-ha-menu','vyp-ha-expansion','vyp-ha-chip','vyp-ha-badge','vyp-ha-settings-section','vyp-ha-form-row','vyp-ha-page-actions','vyp-ha-sections','vyp-ha-sections-view','vyp-ha-progress','vyp-ha-app-shell'].every(tag=>receipt.registeredTags.includes(tag)));assert.match(receipt.fingerprint,/^sha256:[a-f0-9]{64}$/u);
    assert.deepEqual(receipt.incompatible,{rejected:true,code:'incompatible_component_cohort',message:'vyp-ha-button registration conflict; load one compatible ha-ui component cohort'});
    assert.equal(receipt.definitionsPreserved,true);assert.equal(receipt.firstFocusPreserved,true);
    for(const name of ['A','B']){
     const shell=page.locator('form[data-app='+name+'] vyp-ha-app-shell');
     assert.equal(await shell.getByRole('heading',{name:'Workspace '+name,exact:true}).count(),1);
     assert.equal(await shell.getByRole('navigation').count(),0);
     assert.equal(await shell.getByRole('region',{name:'Dashboard view '+name,exact:true}).count(),1);
     const dashboard=page.locator('form[data-app='+name+'] vyp-ha-sections');
     assert.equal(await dashboard.getByRole('region',{name:'Dashboard '+name,exact:true}).count(),1);
     assert.equal(await dashboard.evaluate(host=>host.shadowRoot!.querySelector('slot')!.assignedElements()[0].localName),'vyp-ha-progress');
     const progress=dashboard.getByRole('progressbar',{name:'Progress '+name,exact:true});
     assert.equal(await progress.getAttribute('aria-valuenow'),'4');
     assert.equal(await progress.getAttribute('aria-valuemax'),'8');
     assert.equal(await page.getByRole('combobox',{name:'Start date '+name,exact:true}).inputValue(),'2/29/2024');
     const filters=page.getByRole('searchbox',{name:'Find devices '+name,exact:true});
     await filters.fill('Device '+name);
     assert.equal(await filters.inputValue(),'Device '+name);
     const picker=page.locator('form[data-app='+name+'] vyp-ha-picker');
     await picker.getByRole('button',{name:'Clear selection',exact:true}).click();
     await picker.getByRole('button',{name:'Room '+name+' Choose an option',exact:true}).waitFor();
     const tile=page.locator('form[data-app='+name+'] vyp-ha-tile').getByRole('button',{name:'Device '+name,exact:true});
     await tile.press('Enter');
     assert.equal(await tile.getAttribute('aria-pressed'),'true');
     assert.equal(await page.locator('form[data-app='+name+'] vyp-ha-state-display bdi').textContent(),'42 W');
     const setpoint=page.getByRole('spinbutton',{name:'Setpoint '+name,exact:true});
     assert.equal(await setpoint.inputValue(),'2.5');
     const slider=page.getByRole('slider',{name:'Brightness '+name,exact:true});
     assert.equal(await slider.inputValue(),'35');
     await slider.press('End');
     assert.equal(await slider.inputValue(),'100');
     await page.getByRole('button',{name:'Activate '+name,exact:true}).click();
     assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-requests'),'1');
     await page.getByRole('button',{name:'Pin '+name,exact:true}).click();
     assert.equal(await page.getByRole('button',{name:'Pin '+name,exact:true}).getAttribute('aria-pressed'),'true');
     await page.getByRole('radio',{name:'Radio '+name,exact:true}).click();await page.getByRole('radio',{name:'Second '+name,exact:true}).click();
     assert.deepEqual(await page.locator('form[data-app='+name+']').evaluate(form=>[...new FormData(form as HTMLFormElement)].filter(([key])=>key==='radio'||key==='radio-group')),[['radio','on'],['radio-group','second']]);
     await page.locator('form[data-app='+name+']').evaluate(form=>{form.querySelector<HaRadio>('vyp-ha-radio')!.checked=false;form.querySelector<HaRadioGroup>('vyp-ha-radio-group')!.value=null;});
     await page.getByRole('button',{name:'Row command '+name,exact:true}).click();assert.equal(await page.getByRole('button',{name:'Row command '+name,exact:true}).getAttribute('aria-pressed'),'true');
     await page.getByRole('button',{name:'List command '+name,exact:true}).click();assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-list-requests'),'1');
     await page.getByRole('button',{name:'Tooltip help '+name,exact:true}).focus();await page.waitForFunction(name=>document.querySelector('form[data-app='+name+'] vyp-ha-tooltip')!.querySelector('[role=tooltip]')!.matches(':popover-open'),name);await page.keyboard.press('Escape');assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-tooltip-requests'),'2');
     await page.getByRole('button',{name:'Menu '+name,exact:true}).click();await page.getByRole('menuitem',{name:'Menu command '+name,exact:true}).click();assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-menu-requests'),'2');assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-menu-selections'),'1');
     await page.getByRole('button',{name:'Expansion '+name,exact:true}).click();await page.getByRole('button',{name:'Expansion content '+name,exact:true}).waitFor();await page.getByRole('button',{name:'Expansion '+name,exact:true}).click();assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-expansion-requests'),'2');
     await page.getByRole('button',{name:'Chip '+name,exact:true}).click();assert.equal(await page.getByRole('button',{name:'Chip '+name,exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-chip-requests'),'1');
     await page.getByRole('button',{name:'Review settings '+name,exact:true}).click();assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-settings-requests'),'1');
     const toast=page.locator('form[data-app='+name+'] vyp-ha-toast');
     await toast.getByRole('status').getByText('Settings ready '+name,{exact:true}).waitFor();
     await toast.getByRole('button',{name:'Close notice '+name,exact:true}).press('Enter');
     await toast.locator('[part=toast]').waitFor({state:'hidden'});
     await page.getByRole('button',{name:'Badge '+name+' Ready',exact:true}).click();assert.equal(await page.locator('form[data-app='+name+']').getAttribute('data-badge-requests'),'1');
     await page.getByRole('textbox',{name:'Task '+name,exact:true}).fill('Edited '+name);
     await page.getByRole('button',{name:'Submit '+name,exact:true}).click();
     await page.waitForFunction(name=>document.querySelector<HTMLFormElement>('form[data-app='+name+']')!.dataset.submitted!==undefined,name);
     const values=JSON.parse((await page.locator('form[data-app='+name+']').getAttribute('data-submitted'))!);
     assert.deepEqual(values,[['task','Edited '+name],['note','Note '+name+'\n😀'],['period','10'],['enabled','on'],['switch-enabled','on'],['action',name]]);
     await page.getByRole('button',{name:'Reset '+name,exact:true}).click();
     await page.waitForFunction(name=>document.querySelector<HaTextField>('#'+name.toLowerCase()+' vyp-ha-field')!.value==='Kitchen '+name,name);
     assert.equal(await page.getByRole('textbox',{name:'Task '+name,exact:true}).inputValue(),'Kitchen '+name);
    }
    await page.getByRole('button',{name:'Remount applications',exact:true}).click();
    await page.waitForFunction(()=>document.getElementById('receipt')!.dataset.ready==='true');
    assert.equal(await page.locator('form[data-app=A]').getAttribute('data-requests'),'0');
    assert.equal(await page.locator('form[data-app=B]').getAttribute('data-requests'),'0');
    await page.getByRole('button',{name:'Activate A',exact:true}).click();
    assert.equal(await page.locator('form[data-app=A]').getAttribute('data-requests'),'1');
    assert.equal(await page.locator('form[data-app=B]').getAttribute('data-requests'),'0');
    assert.deepEqual(errors,[]);
    await page.screenshot({path:resolve(root,'test-results/packed-coexistence-'+engine.name+'-'+order+'.png'),fullPage:true});
    receipts.push({engine:engine.name,browserVersion:engine.browser.version(),...receipt,nativeForms:true,singularEvents:true,tooltipNativeDescriptionAndEscape:true,menuAndExpansionCanonicalEvents:true,chipAndBadgeCanonicalEvents:true,settingsCanonicalProjectionAndCommand:true,reset:true,remountIsolation:true,consoleErrors:errors});
   }finally{await page.close();}
  }
 }finally{for(const browser of owned)await browser.close();await isolated?.dispose();}
 return {source:'Two independent builds of the installed package; third build intentionally changes the cohort fingerprint',receipts};
}
