import {writeThemeFonts} from '../tooling/theme-assets.mjs';
import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

test('the shipped theme assets and licensed fonts have exact public package identities',async()=>{
 await writeThemeFonts(process.cwd());
 const manifest=JSON.parse(readFileSync('packages/core/package.json','utf8'));
 expect(manifest.exports['./theme.css']).toEqual({types:'./styles/theme.d.ts',default:'./styles/theme.css'});
 expect(manifest.exports['./fonts.css']).toEqual({types:'./styles/fonts.d.ts',default:'./styles/fonts.css'});
 expect(manifest.exports['./fonts-roboto.css']).toEqual({types:'./styles/fonts.d.ts',default:'./styles/fonts-roboto.css'});
 const robotoCss=readFileSync('packages/core/styles/fonts-roboto.css','utf8');
 expect([...robotoCss.matchAll(/font-family: (\w+);/gu)].map(match=>match[1])).toEqual(['Roboto','Roboto','Roboto','Roboto']);
 const combinedFonts=readFileSync('packages/core/styles/fonts.css','utf8');
 expect(combinedFonts).toContain('@import "./fonts-roboto.css";');
 expect(combinedFonts).toContain('font-family: Noto;');
 expect(manifest.files).toContain('styles');expect(manifest.sideEffects).toContain('**/*.css');
 const evidence=JSON.parse(readFileSync('docs/evidence/theme-reference.json','utf8'));
 expect(evidence.reference.frontend).toBe('20261028.8');expect(evidence.fonts).toHaveLength(5);
 for(const font of evidence.fonts)expect(createHash('sha256').update(readFileSync('packages/core/'+font.asset)).digest('hex')).toBe(font.sha256);
 for(const name of ['Roboto-Apache-2.0.txt','Noto-Sans-Arabic-OFL-1.1.txt'])expect(readFileSync('packages/core/LICENSES/'+name,'utf8')).toBe(readFileSync('LICENSES/'+name,'utf8'));
 const css=readFileSync('packages/core/styles/theme.css','utf8');
 expect(css).not.toContain('${');expect(css).not.toMatch(/\bhtml\s*\{/u);expect(css).not.toContain('wa-scroll-lock');
 expect(css).toContain('--ha-color-primary-40: #009ac7');expect(css).toContain('--ha-space-4: 16px');
});
