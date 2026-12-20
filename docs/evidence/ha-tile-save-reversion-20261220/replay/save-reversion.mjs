import {chromium} from 'playwright';
import {closeLab,initPage,origin} from './lab.mjs';
import {dashboard,initializeNative,nativeLocale,resetBoard} from './native-fixture.mjs';

let browser;
try {
  await initializeNative();
  await nativeLocale('es');
  browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage({viewport:{width:412,height:514},locale:'es',colorScheme:'light',reducedMotion:'reduce'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await initPage(page,'light');
  await page.goto(`${origin}/${dashboard}/board?edit=1`,{waitUntil:'domcontentloaded'});
  await page.locator('hui-card-edit-mode').first().getByRole('button',{name:'Editar tarjeta',exact:true}).press('Enter');
  const host=page.locator('hui-dialog-edit-card');
  const value=()=>host.locator('hui-card-element-editor').evaluate(element=>element.value);
  const save=()=>host.getByRole('button',{name:'Guardar',exact:true}).isEnabled();
  const snap=async stage=>console.log(JSON.stringify({stage,value:await value(),saveEnabled:await save()}));
  await snap('initial');
  await host.getByRole('button',{name:'Contenido',exact:true}).click();
  await host.getByRole('radio',{name:'Vertical',exact:true}).click();
  await page.waitForTimeout(500);
  await snap('vertical');
  await host.getByRole('radio',{name:'Horizontal',exact:true}).click();
  await page.waitForTimeout(500);
  await snap('returned-horizontal');
  await host.getByRole('button',{name:'Cancelar',exact:true}).click();
  await page.locator('hui-card-edit-mode').first().getByRole('button',{name:'Editar tarjeta',exact:true}).press('Enter');
  await snap('reopened-after-cancel');
} finally {await browser?.close();await resetBoard();closeLab();}
