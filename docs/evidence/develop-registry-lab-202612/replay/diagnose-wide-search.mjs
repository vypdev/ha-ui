import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const nativeSearch = 'ha-config-devices-dashboard ha-input-search ha-svg-icon svg:visible';
const installedSearch = 'vyp-ha-search-filters .search > svg';

function describe(svg) {
  const path = svg.querySelector('path');
  const nativeStyle = getComputedStyle(path);
  const {x,y,width,height} = svg.getBoundingClientRect();
  const {a,b,c,d,e,f} = path.getScreenCTM();
  return {
    bounds:[x,y,width,height], matrix:[a,b,c,d,e,f], path:path.getAttribute('d'),
    fill:nativeStyle.fill, fillRule:nativeStyle.fillRule, stroke:nativeStyle.stroke,
    shapeRendering:nativeStyle.shapeRendering, opacity:nativeStyle.opacity,
  };
}

function changes(left,right,box,threshold=0) {
  assert.deepEqual([left.width,left.height],[right.width,right.height]);
  const [x,y,w,h]=box;
  const points=[];
  for(let dy=0;dy<h;dy++) for(let dx=0;dx<w;dx++) {
    const offset=((y+dy)*left.width+x+dx)*4;
    const before=[...left.pixels.subarray(offset,offset+4)];
    const after=[...right.pixels.subarray(offset,offset+4)];
    const peak=Math.max(...before.map((value,i)=>Math.abs(value-after[i])));
    if(peak>threshold) points.push({x:dx,y:dy,before,after,peak});
  }
  return {count:points.length,peak:Math.max(0,...points.map(point=>point.peak)),points};
}

async function setLocalStyle(locator,property,value) {
  return locator.evaluate((node,{property,value})=>{
    const prior=node.style.getPropertyValue(property);
    const priority=node.style.getPropertyPriority(property);
    node.style.setProperty(property,value);
    return {prior,priority};
  },{property,value});
}

async function restoreLocalStyle(locator,property,{prior,priority}) {
  await locator.evaluate((node,{property,prior,priority})=>node.style.setProperty(property,prior,priority),{property,prior,priority});
}

async function pathCommands(page,icon,settle){
  const cdp=await page.context().newCDPSession(page);
  let layers;
  let wake;
  const ready=new Promise(resolve=>{wake=resolve;});
  cdp.on('LayerTree.layerTreeDidChange',event=>{
    if(event.layers?.some(layer=>layer.drawsContent)){
      layers=event.layers;
      wake();
    }
  });
  await cdp.send('LayerTree.enable');
  try{
    await page.evaluate(()=>{
      const marker=document.createElement('span');
      marker.id='ha-ui-paint-marker';
      marker.style.cssText='position:fixed;left:1px;bottom:1px;background:#414345;inline-size:1px;block-size:1px;will-change:transform;pointer-events:none';
      document.body.append(marker);
    });
    await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('No layer tree observed')),5000).unref())]);
    await page.evaluate(()=>document.getElementById('ha-ui-paint-marker').remove());
    await settle(page);

    async function read(){
      const paths=new Map();
      for(const layer of layers.filter(layer=>layer.drawsContent&&layer.width>=18&&layer.height>=18)){
        const snapshot=await cdp.send('LayerTree.makeSnapshot',{layerId:layer.layerId}).catch(error=>{
          if(!error.message.includes('Layer does not draw content')) throw error;
          return null;
        });
        if(!snapshot) continue;
        try{
          const {commandLog}=await cdp.send('LayerTree.snapshotCommandLog',snapshot);
          for(const command of commandLog.filter(command=>command.method==='drawPath')){
            const json=JSON.stringify(command.params);
            paths.set(json,(paths.get(json)??0)+1);
          }
        } finally {await cdp.send('LayerTree.releaseSnapshot',snapshot);}
      }
      return paths;
    }

    const visible=await read();
    const original=await setLocalStyle(icon,'visibility','hidden');
    try{
      await settle(page);
      const hidden=await read();
      return Array.from(visible,([json,count])=>[JSON.parse(json),count-(hidden.get(json)??0)])
        .filter(([,count])=>count>0);
    } finally {await restoreLocalStyle(icon,'visibility',original);}
  } finally {await cdp.detach();}
}

export async function diagnoseWideSearch(stock,kit,key,output,raster,settle,compare) {
  const native=await stock.locator(nativeSearch).first().elementHandle();
  const installed=await kit.locator(installedSearch).first().elementHandle();
  const geometry=await native.evaluate(describe);
  assert.deepEqual(await installed.evaluate(describe),geometry);
  const [x,y,width,height]=geometry.bounds;
  const box=[Math.floor(x)-1,Math.floor(y)-1,Math.ceil(width)+3,Math.ceil(height)+3];
  const screenshot=async page=>raster(await page.screenshot({animations:'disabled',caret:'hide'}));
  const stable=async page=>{
    let before=await screenshot(page);
    for(let i=0;i<8;i++) {
      await settle(page);
      const after=await screenshot(page);
      if(compare(before,after).exact) return after;
      before=after;
    }
    throw new Error('The complete registry frame kept changing');
  };
  const reference=await stable(stock);
  const candidate=await stable(kit);
  const result={geometry,box,initial:{whole:compare(reference,candidate),icon:changes(reference,candidate,box)}};

  async function transientPaint(page,locator){
    const original=await setLocalStyle(locator,'visibility','hidden');
    const hidden=await stable(page);
    await restoreLocalStyle(locator,'visibility',original);
    return {hidden,repainted:await stable(page)};
  }
  const a=await transientPaint(stock,native);
  const b=await transientPaint(kit,installed);
  result.background=changes(a.hidden,b.hidden,box);
  result.nativeRepaint=changes(reference,a.repainted,box);
  result.installedRepaint=changes(candidate,b.repainted,box);
  result.afterRepaint=changes(a.repainted,b.repainted,box);

  const variants=[
    ['geometric-precision','shape-rendering','geometricPrecision'],
    ['nonzero-fill','fill-rule','nonzero'],
    ['layer-opacity','opacity','.99999'],
    ['layer-isolation','isolation','isolate'],
    ['filter-identity','filter','opacity(1)'],
    ['render-inline-block','display','inline-block'],
  ];
  result.variants={};
  for(const [name,property,value] of variants){
    const saved=await setLocalStyle(installed,property,value);
    const frame=await stable(kit);
    result.variants[name]={geometry:await installed.evaluate(describe),whole:compare(reference,frame),icon:changes(reference,frame,box)};
    await restoreLocalStyle(installed,property,saved);
  }
  const restored=await stable(kit);
  result.restoredGeometry=await installed.evaluate(describe);
  result.restoredFrame=changes(candidate,restored,box);
  assert.deepEqual(result.restoredGeometry,geometry);
  assert.deepEqual(await native.evaluate(describe),geometry);
  const nativePng=await stock.screenshot({animations:'disabled',caret:'hide'});
  const kitPng=await kit.screenshot({animations:'disabled',caret:'hide'});
  assert.deepEqual(changes(raster(nativePng),raster(kitPng),box),result.afterRepaint);
  if(process.env.PAINT_PATH_COMMANDS==='1'){
    result.paint={native:await pathCommands(stock,native,settle),installed:await pathCommands(kit,installed,settle)};
    result.paintAfter=changes(await stable(stock),await stable(kit),box);
  }
  await Promise.all([
    writeFile(join(output,key+'-search-diagnosis.json'),JSON.stringify(result,null,2)+'\n'),
    writeFile(join(output,key+'-search-native.png'),nativePng),
    writeFile(join(output,key+'-search-installed.png'),kitPng),
  ]);
}
