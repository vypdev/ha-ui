import {chromium} from 'playwright';
import {createServer} from 'vite';
import {join} from 'node:path';
import {closeLab,initPage,origin} from './lab.mjs';
import {dashboard,initializeNative,nativeLocale,resetBoard} from './native-fixture.mjs';

const server=await createServer({root:join(import.meta.dirname,'app'),configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0}});
await server.listen();
const app=server.resolvedUrls.local[0];
let browser;
try {
  await initializeNative();
  await nativeLocale('es');
  browser=await chromium.launch({channel:'chrome'});
  const options={viewport:{width:412,height:514},locale:'es',colorScheme:'light',reducedMotion:'reduce'};
  const native=await browser.newPage(options),kit=await browser.newPage(options);
  await native.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await initPage(native,'light');
  await native.goto(`${origin}/${dashboard}/board?edit=1`,{waitUntil:'domcontentloaded'});
  await native.locator('hui-card-edit-mode').first().getByRole('button',{name:'Editar tarjeta',exact:true}).press('Enter');
  await kit.goto(`${app}?locale=es&theme=light`,{waitUntil:'domcontentloaded'});
  await kit.getByRole('button',{name:'Editar mosaico',exact:true}).click();
  const n=native.locator('hui-dialog-edit-card'),k=kit.locator('vyp-ha-section-card-editor');
  const snap=async (page,host,name)=>{
    const data=await host.getByRole('button',{name:'Funcionalidades',exact:true}).evaluate(button=>{
      const box=node=>{const r=node.getBoundingClientRect(),c=getComputedStyle(node);return {tag:node.tagName,class:String(node.className?.baseVal??node.className),rect:[r.x,r.y,r.width,r.height].map(x=>Math.round(x*100)/100),scroll:[node.scrollTop,node.scrollHeight,node.clientHeight],overflow:c.overflowY,maxHeight:c.maxHeight,height:c.height,position:c.position};};
      const chain=[];let node=button;
      while(node&&chain.length<20){chain.push(box(node));node=node.parentElement??node.getRootNode()?.host;}
      const scrollers=[];const visit=root=>{for(const element of root.querySelectorAll('*')){if(element.scrollHeight>element.clientHeight+10&&element.clientHeight>40){const item=box(element);if(item.rect[2]>100)scrollers.push(item);}if(element.shadowRoot)visit(element.shadowRoot);}};visit(document);
      const focus=document.activeElement;
      return {chain,scrollers,focus:focus?.tagName};
    });
    console.log(JSON.stringify({name,...data}));
  };
  await n.getByRole('button',{name:'Funcionalidades',exact:true}).click();
  await k.getByRole('button',{name:'Funcionalidades',exact:true}).click();
  await Promise.all([native.waitForTimeout(500),kit.waitForTimeout(500)]);
  await snap(native,n,'native-expanded');await snap(kit,k,'kit-expanded');
  await n.getByRole('button',{name:'Añadir función',exact:true}).click();
  await k.getByRole('button',{name:'Añadir función',exact:true}).click();
  await Promise.all([native.waitForTimeout(500),kit.waitForTimeout(500)]);
  await snap(native,n,'native-menu');await snap(kit,k,'kit-menu');
  await n.getByRole('menuitem',{name:'Brillo de la luz',exact:true}).click();
  await k.getByRole('menuitem',{name:'Brillo de la luz',exact:true}).click();
  await Promise.all([native.waitForTimeout(500),kit.waitForTimeout(500)]);
  await snap(native,n,'native-brightness');await snap(kit,k,'kit-brightness');
} finally {await browser?.close();await server.close();await resetBoard();closeLab();}
