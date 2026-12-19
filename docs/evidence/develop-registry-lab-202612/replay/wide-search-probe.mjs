import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const nativeSelector = 'ha-config-devices-dashboard ha-input-search';
const kitSelector = 'vyp-ha-search-filters .search > svg';

function details(svg) {
 const rectangle = value => [value.x, value.y, value.width, value.height];
 const matrix = value => value && [value.a,value.b,value.c,value.d,value.e,value.f];
 const describe = element => ({
  element: element.localName,
  attributes: Array.from(element.attributes, ({ name,value }) => [name,value]),
  bounds: rectangle(element.getBoundingClientRect()),
  css: Object.fromEntries(['display','position','overflow','color','fill','fill-opacity','stroke','stroke-width','shape-rendering','opacity','transform','vertical-align','contain','isolation','width','height','flex','line-height','direction','will-change'].map(property => [property,getComputedStyle(element).getPropertyValue(property)])),
 });
 const ancestors = [];
 let node = svg;
 while (node && ancestors.length < 6) {
  ancestors.push(describe(node));
  node = node.parentElement ?? node.getRootNode()?.host;
 }
 return {
  ancestors, shapes: Array.from(svg.querySelectorAll('g,path'),describe), svg: svg.outerHTML, path: svg.querySelector('path').getAttribute('d'),
  screen: matrix(svg.getScreenCTM()), pathScreen: matrix(svg.querySelector('path').getScreenCTM()),
  pathBounds: rectangle(svg.querySelector('path').getBoundingClientRect()),
 };
}

export async function probeWideSearch(stock, kit, key, output, raster, settle, compare) {
 const nativeIcons = stock.locator(`${nativeSelector} ha-svg-icon`);
 const native = nativeIcons.locator('svg:visible').first();
 const installed = kit.locator(kitSelector).first();
 const [actual, local] = await Promise.all([native.evaluate(details),installed.evaluate(details)]);
 const originalImage = raster(await stock.screenshot({path:join(output,`${key}-wide-native.png`),animations:'disabled',caret:'hide'}));
 const reference = await installed.evaluateHandle(svg => ({
  svg, parent:svg.parentElement, next:svg.nextSibling, style:svg.getAttribute('style'), x:svg.getBoundingClientRect().x,
  y:svg.getBoundingClientRect().y, toolbar:svg.closest('.toolbar'),
 }));
 const candidates = [
  ['original', {}],
  ['block', {display:'block'}],
  ['overflow-visible', {overflow:'visible'}],
  ['vertical-middle', {verticalAlign:'middle'}],
  ['fractional-layer', {transform:'translateZ(0)'}],
  ['paint-containment', {contain:'paint'}],
  ['relative-layer', {position:'relative',zIndex:'0'}],
  ['toolbar-visible', {toolbarOverflow:'visible'}],
  ['toolbar-clip', {toolbarOverflow:'clip'}],
  ['toolbar-layer', {toolbarTransform:'translateZ(0)'}],
  ['search-position', {searchPosition:'relative'}],
  ['search-line-height', {lineHeight:'16.8px',flexShrink:'1'}],
  ['native-markup', {markup:actual.svg}],
  ['native-wrapper', {markup:actual.svg,wrapper:true}],
 ];
 const variants = {};
 for (const [id, rules] of candidates) {
  const geometry = await kit.evaluate(({record,rules}) => {
   const {svg,parent,next,style,toolbar} = record;
   const {toolbarOverflow,toolbarTransform,searchPosition,markup,wrapper:wrap,...iconStyles}=rules;
   toolbar.style.overflow=toolbarOverflow??'';
   toolbar.style.transform=toolbarTransform??'';
   parent.style.position=searchPosition??'';
   if (record.replacement) {
    record.replacement.remove();
    parent.insertBefore(svg,next);
    record.replacement = null;
   }
   if (style === null) svg.removeAttribute('style');
   else svg.setAttribute('style',style);
   let icon = svg;
   if (markup) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    icon = template.content.firstElementChild;
    icon.style.cssText = style ?? '';
    if (wrap) {
     const wrapper = document.createElement('span');
     Object.assign(wrapper.style,{display:'inline-flex',width:'18px',height:'18px',alignItems:'center',verticalAlign:'middle',flexShrink:'0'});
     wrapper.append(icon);
     record.replacement = wrapper;
    } else record.replacement = icon;
    svg.replaceWith(record.replacement);
   } else Object.assign(svg.style,iconStyles);
   const rect = icon.getBoundingClientRect();
   const matrix = icon.getScreenCTM();
   return {bounds:[rect.x,rect.y,rect.width,rect.height],matrix:[matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f]};
  },{record:reference,rules});
  await settle(kit);
  const image = raster(await kit.screenshot({path:id==='original'?join(output,`${key}-wide-installed.png`):undefined,animations:'disabled',caret:'hide'}));
  const crop = (img, [x, y, width, height]) => {
   const left=Math.round(x),top=Math.floor(y),rows=Math.ceil(height)+1,cols=Math.ceil(width);
   const pixels=new Uint8Array(rows*cols*4);
   for(let row=0;row<rows;row++){
    const offset=((top+row)*img.width+left)*4;
    pixels.set(img.pixels.subarray(offset,offset+cols*4),row*cols*4);
   }
   return {width:cols,height:rows,pixels};
  };
  variants[id] = {geometry,whole:compare(originalImage,image),icon:compare(crop(originalImage,actual.ancestors[0].bounds),crop(image,actual.ancestors[0].bounds))};
 }
 await reference.dispose();
 await writeFile(join(output,`${key}-icon.json`),JSON.stringify({actual,local,variants},null,2)+'\n');
}
