import {chromium} from 'playwright';
import {closeLab,initPage,origin} from './lab.mjs';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({locale:'es',viewport:{width:390,height:723}});
  await initPage(page,'dark');
  await page.goto(`${origin}/config/devices/dashboard`);
  const dialog = page.getByRole('dialog',{name:/Confirmar la nueva configuración del servidor HTTP/});
  await dialog.waitFor();
  console.log((await dialog.ariaSnapshot()).slice(0,2000));
  const buttons = await page.getByRole('button').all();
  console.log('Buttons:',await Promise.all(buttons.map(b=>b.innerText().catch(()=>''))));
  await page.getByRole('button',{name:'Confirmar',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  console.log('Local HTTP configuration confirmed');
} finally {
  await browser.close();
  closeLab();
}
