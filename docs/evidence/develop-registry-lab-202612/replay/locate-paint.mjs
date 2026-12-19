import {writeFile} from 'node:fs/promises';

function splitAtGap(items, axis, gap) {
 const groups = [];
 let last = Number.NEGATIVE_INFINITY;
 for (const point of [...items].sort((a,b) => a[axis] - b[axis])) {
  if (point[axis] - last > gap) groups.push([]);
  groups.at(-1).push(point);
  last = point[axis];
 }
 return groups;
}

function hitTest(points) {
 const properties = ['display', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'line-height', 'color', 'background-color', 'opacity', 'fill', 'stroke', 'transform', 'overflow', 'isolation', 'contain', 'text-rendering', '-webkit-font-smoothing'];
 const rect = r => [r.x, r.y, r.width, r.height];
 return points.map(({x,y}) => {
  const layers = [];
  for (let root = document; root; ) {
   const node = root.elementFromPoint(x + .5, y + .5);
   if (!node || layers.includes(node)) break;
   layers.push(node);
   root = node.shadowRoot;
  }
  const describe = node => {
   const style = getComputedStyle(node);
   const text = [...node.childNodes].flatMap(child => {
    if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) return [];
    const range = document.createRange();
    range.selectNodeContents(child);
    return [{text: child.textContent.trim().slice(0,100), bounds: [...range.getClientRects()].map(rect)}];
   });
   return {
    tag: node.localName, id: node.getAttribute('id'), part: node.getAttribute('part'),
    cls: node.getAttribute('class'), name: node.getAttribute('aria-label'), title: node.getAttribute('title'),
    bounds: rect(node.getBoundingClientRect()), text, style: Object.fromEntries(properties.map(p => [p,style.getPropertyValue(p)])),
   };
  };
  const described = [];
  for (const node of layers) if (!described.includes(node)) described.push(node);
  for (let node = layers.at(-1)?.parentElement; node && described.length < 14; node = node.parentElement) {
   if (!described.includes(node)) described.push(node);
  }
  return described.map(describe);
 });
}

export async function locatePaint(stock, kit, a, b, path) {
 const points = [];
 for (let i=0; i<a.width*a.height; i++) {
  const offset = i * 4;
  const before = [...a.pixels.subarray(offset,offset+4)];
  const after = [...b.pixels.subarray(offset,offset+4)];
  const peak = Math.max(...before.map((c,j) => Math.abs(c-after[j])));
  if (peak) points.push({x:i%a.width,y:Math.floor(i/a.width),before,after,peak});
 }
 const groups = splitAtGap(points,'y',3).flatMap(band => splitAtGap(band,'x',9));
 const summaries = groups.map(group => {
  const bounds = [Math.min(...group.map(p=>p.x)), Math.min(...group.map(p=>p.y)), Math.max(...group.map(p=>p.x)), Math.max(...group.map(p=>p.y))];
  const sample = [...group].sort((a,b)=>b.peak-a.peak)[0];
  return {bounds, count:group.length, over6:group.filter(p=>p.peak>6).length,sample};
 });
 const picks = summaries.map(s=>s.sample);
 const [native,installed] = await Promise.all([stock.evaluate(hitTest,picks),kit.evaluate(hitTest,picks)]);
 const localized = summaries.map((value,i)=>({...value,native:native[i],installed:installed[i]}));
 await writeFile(path, JSON.stringify(localized,null,2)+'\n');
}
