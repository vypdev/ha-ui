import {test,expect} from 'vitest';
import {mkdtemp,cp,mkdir,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {writeThemeFonts} from '../tooling/theme-assets.mjs';

test('generates identical licensed font bytes from reviewed inputs and rejects corruption before writing outputs',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ha-ui-font-generator-'));
 try{
  const source='node_modules/roboto-fontface/fonts/roboto';
  await mkdir(join(root,source),{recursive:true});await cp(source,join(root,source),{recursive:true});
  const noto='stories/assets/NotoSansArabic-Regular.ttf';await mkdir(dirname(join(root,noto)),{recursive:true});await cp(noto,join(root,noto));
  const receipts=await writeThemeFonts(root);expect(receipts).toHaveLength(5);
  for(const font of receipts){const bytes=await readFile(join(root,'packages/core/styles/fonts',font.name));expect(bytes.length).toBe(font.bytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(font.sha256);}
  expect(await writeThemeFonts(root)).toEqual(receipts);
  await rm(join(root,'packages'),{recursive:true});await writeFile(join(root,noto),'corrupt');
  await expect(writeThemeFonts(root)).rejects.toThrow('theme_font_integrity_mismatch');
  expect(await readdir(root)).not.toContain('packages');
 }finally{await rm(root,{recursive:true,force:true});}
});
