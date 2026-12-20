import {chromium} from 'playwright';
import {createServer} from 'vite';
import {join} from 'node:path';
import {closeLab,initPage,origin} from './lab.mjs';
import {dashboard,initializeNative,nativeLocale,resetBoard} from './native-fixture.mjs';

const server=await createServer({root:join(import.meta.dirname,'app'),configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0}});
await server.listen();
let browser;
try {
  const diagnosticSpanish=process.env.RTL_DIAGNOSTIC_SPANISH==='1';
  await initializeNative();await nativeLocale(diagnosticSpanish?'es':'ar');
  browser=await chromium.launch({channel:'chrome'});
  const [width,height]=(process.env.RTL_SIZE??'390x723').split('x').map(Number);
  const theme=process.env.RTL_THEME??'light';
  const options={viewport:{width,height},locale:diagnosticSpanish?'es':'ar',colorScheme:theme,reducedMotion:'reduce'};
  const native=await browser.newPage(options),kit=await browser.newPage(options);
  await native.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await initPage(native,theme);
  await native.goto(`${origin}/${dashboard}/board?edit=1`,{waitUntil:'domcontentloaded'});
  if(diagnosticSpanish)await native.evaluate(()=>{document.documentElement.dir='rtl';});
  await kit.goto(`${server.resolvedUrls.local[0]}?locale=es&theme=${theme}&rtl=1`,{waitUntil:'domcontentloaded'});
  await native.locator('hui-card-edit-mode').first().getByRole('button',{name:diagnosticSpanish?'Editar tarjeta':'Edit card',exact:true}).press('Enter');
  await kit.getByRole('button',{name:'Editar mosaico',exact:true}).click();
  const n=native.locator('hui-dialog-edit-card'),k=kit.locator('vyp-ha-section-card-editor');
  const descriptor=(element,side)=>{
    const bounds=element.getBoundingClientRect();
    const local=node=>{if(!node)return null;const box=node.getBoundingClientRect();return [box.x-bounds.x,box.y-bounds.y,box.width,box.height];};
    const direct=(root,selector)=>{if(!root)return null;const node=root.querySelector(selector);if(node)return node;for(const child of root.querySelectorAll('*')){const found=direct(child.shadowRoot,selector);if(found)return found;}return null;};
    let node=element;while(node&&node.tagName!==(side==='native'?'HUI-DIALOG-EDIT-CARD':'VYP-HA-SECTION-CARD-EDITOR'))node=node.parentElement??node.getRootNode()?.host;
    const root=node?.shadowRoot;
    return {bounds:[bounds.x,bounds.y,bounds.width,bounds.height],direction:getComputedStyle(element).direction,
      editor:local(direct(root,side==='native'?'.element-editor':'.editor')),
      preview:local(direct(root,side==='native'?'.element-preview':'[part=preview]'))};
  };
  await Promise.all([native.evaluate(()=>document.fonts.ready),kit.evaluate(()=>document.fonts.ready)]);
  console.log(JSON.stringify({viewport:[width,height],theme,native:await n.getByRole('dialog').evaluate(descriptor,'native'),
    kit:await k.getByRole('dialog').evaluate(descriptor,'kit')}));
} finally {await browser?.close();await server.close();await resetBoard();closeLab();}
