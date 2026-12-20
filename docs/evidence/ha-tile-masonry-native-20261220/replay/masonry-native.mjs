import {chromium} from 'playwright';
import {call,closeLab,initPage,origin} from './lab.mjs';
import {dashboard,initializeNative,nativeLocale,resetBoard} from './native-fixture.mjs';

const config={views:[{type:'masonry',max_columns:3,title:'Board',path:'board',cards:[
  {type:'tile',entity:'light.reading',name:'First light'},
  {type:'tile',entity:'sensor.power',name:'First power'},
  {type:'tile',entity:'light.reading',name:'Brightness',features:[{type:'light-brightness'}]},
  {type:'tile',entity:'sensor.power',name:'Second power'},
  {type:'tile',entity:'light.reading',name:'Second light'},
]}]};
let browser;
try {
  await initializeNative();await nativeLocale('es');
  await call('lovelace/config/save',{url_path:dashboard,config});
  browser=await chromium.launch({channel:'chrome'});
  for(const size of ['390x723','412x828','412x514','1280x840']){
    const [width,height]=size.split('x').map(Number);
    const page=await browser.newPage({viewport:{width,height},locale:'es',colorScheme:'light',reducedMotion:'reduce'});
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await initPage(page,'light');
    await page.goto(`${origin}/${dashboard}/board`,{waitUntil:'domcontentloaded'});
    const tiles=page.locator('hui-tile-card');await tiles.first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const boxes=await tiles.evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));
    console.log(JSON.stringify({size,tiles:boxes}));
    await page.close();
  }
}finally{await browser?.close();await resetBoard();closeLab();}
