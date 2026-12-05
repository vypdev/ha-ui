import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

// Full pinned bytes, not file metadata, bind generated outputs to reviewed inputs.
const fonts=[
  [
    "Roboto-Light.woff2",
    "node_modules/roboto-fontface/fonts/roboto/Roboto-Light.woff2",
    "1d8f5280afb7f4fa0db5cdfcb751e180788b0f0da1488309c4243ebff11a9591"
  ],
  [
    "Roboto-Regular.woff2",
    "node_modules/roboto-fontface/fonts/roboto/Roboto-Regular.woff2",
    "47107401d0adb375ab9aa167f9d62489a849d510e740a307b5a4db60e5db3562"
  ],
  [
    "Roboto-Medium.woff2",
    "node_modules/roboto-fontface/fonts/roboto/Roboto-Medium.woff2",
    "96025fe9db6578d8bc7f4b8be739750b1490e07221c2b1f16acde2ea7669cedf"
  ],
  [
    "Roboto-Bold.woff2",
    "node_modules/roboto-fontface/fonts/roboto/Roboto-Bold.woff2",
    "8e44376b735dcc9027acbcc8a0df64c3f886a23529eff27b022f344d719e90f2"
  ],
  [
    "NotoSansArabic-Regular.ttf",
    "stories/assets/NotoSansArabic-Regular.ttf",
    "bdff3e5659d67e67def05b33f749683b9376ae819d65d3dd62ac4640b3aaef48"
  ]
];
/** Validate every input before writing any package font; no download or decoding.
 * @param {string} root repository root with its frozen dependencies installed
 */
export async function writeThemeFonts(root){
 const inputs=await Promise.all(fonts.map(async([name,path,sha256])=>{
  const bytes=await readFile(resolve(root,path));
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw new Error('theme_font_integrity_mismatch');
  return{name,sha256,bytes};
 }));
 const output=resolve(root,'packages/core/styles/fonts');await mkdir(output,{recursive:true});
 for(const font of inputs)await writeFile(resolve(output,font.name),font.bytes);
 return inputs.map(({name,sha256,bytes})=>({name,sha256,bytes:bytes.length}));
}
