import {test, expect} from 'vitest';
import {readFileSync, globSync} from 'node:fs';
import {resolve, relative, dirname} from 'node:path';
import ts from 'typescript';
import {parse} from 'yaml';

function imports(code) {
  const source = ts.createSourceFile('source.ts', code, ts.ScriptTarget.Latest, true);
  const results = [];
  const dependency = expression => results.push(expression && ts.isStringLiteral(expression) ? expression.text : '<dynamic>');
  const commonJS = expression => ts.isIdentifier(expression) && expression.text === 'require'
    || ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression)
      && expression.expression.text === 'module' && expression.name.text === 'require'
    || ts.isElementAccessExpression(expression) && ts.isIdentifier(expression.expression)
      && expression.expression.text === 'module' && ts.isStringLiteral(expression.argumentExpression)
      && expression.argumentExpression.text === 'require';
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier)
      results.push(node.moduleSpecifier.text);
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || commonJS(node.expression)))
      dependency(node.arguments[0]);
    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference))
      dependency(node.moduleReference.expression);
    ts.forEachChild(node, visit);
  }
  visit(source); return results;
}
function allowed(specifier, file) {
  if (specifier === 'fuse.js') return file === 'packages/core/src/picker-search.ts';
  return (specifier.startsWith('.')||specifier==='lit'||specifier.startsWith('lit/'))
    && !specifier.includes('domus') && !specifier.includes('gateway');
}
test('the pure contract does not acquire framework or application imports', () => {
  const code = readFileSync('packages/core/src/contracts.ts', 'utf8');
  expect(imports(code)).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/settings-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/progress-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/sections-contracts.ts','utf8'))).toEqual(['./presentation-text.js','./dialog-contracts.js']);
  expect(imports(readFileSync('packages/core/src/appearance-contracts.ts','utf8'))).toEqual([]);
  expect(imports(readFileSync('packages/core/src/shell-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/icon-button-contracts.ts','utf8'))).toEqual(['./button-contracts.js']);
  expect(imports(readFileSync('packages/core/src/switch-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/radio-contracts.ts','utf8'))).toEqual(['./switch-contracts.js','./select-contracts.js','./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/chip-badge-contracts.ts','utf8'))).toEqual(['./interactive-row-contracts.js','./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/menu-contracts.ts','utf8'))).toEqual(['./interactive-row-contracts.js','./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/expansion-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/tooltip-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/interactive-row-contracts.ts','utf8'))).toEqual(['./contracts.js','./layout-contracts.js','./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/checkbox-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/select-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/field-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/number-field-contracts.ts','utf8'))).toEqual(['./presentation-text.js','./decimal-steps.js']);
  expect(imports(readFileSync('packages/core/src/slider-contracts.ts','utf8'))).toEqual(['./presentation-text.js','./decimal-steps.js']);
  expect(imports(readFileSync('packages/core/src/toast-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/decimal-steps.ts','utf8'))).toEqual([]);
  expect(imports(readFileSync('packages/core/src/button-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/dialog-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/card-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/feedback-contracts.ts','utf8'))).toEqual(['./presentation-text.js']);
  expect(imports(readFileSync('packages/core/src/presentation-text.ts','utf8'))).toEqual([]);
  expect(imports(readFileSync('packages/core/src/select-navigation.ts','utf8'))).toEqual(['./select-contracts.js']);
  expect(imports(readFileSync('packages/core/src/select-multiple.ts','utf8'))).toEqual(['./select-contracts.js']);
});
test('architecture policy rejects direct, re-exported, dynamic and CommonJS dependencies', () => {
  for (const code of ['import x from "react";', 'export * from "@angular/core";', 'await import("vue");', 'await import(target);',
    'require("react");', 'require("node:fs");', 'require("fs");', 'require("fs/promises");', 'require("http");', 'require("express");', 'require(target);', 'require();',
    'module.require("vue");', 'module["require"]("svelte");', 'module.require(target);',
    'import framework = require("@angular/core");'])
    expect(imports(code).some(specifier => !allowed(specifier))).toBe(true);
  expect(imports('require("./local.js"); module.require("lit"); import local = require("./local.js");')).toEqual(['./local.js','lit','./local.js']);
  expect(allowed('fuse.js', 'packages/core/src/index.ts')).toBe(false);
  expect(imports('// require("react")\nconst text = "require(react)"; unrelated.require("react");')).toEqual([]);
});
// The Linux CI worker scans all source files through a host-mounted checkout.
test('every actual core module respects the dependency boundary', {timeout: 20_000}, () => {
  for (const file of globSync('packages/core/src/**/*.ts')) for (const dependency of imports(readFileSync(file, 'utf8'))) {
    expect(allowed(dependency, file), `${file}: ${dependency}`).toBe(true);
    if (dependency.startsWith('.')) expect(relative(resolve('packages/core/src'), resolve(dirname(file), dependency)).startsWith('..')).toBe(false);
  }
});
test('packed framework and SSR fixtures install the exact Core runtime dependencies', () => {
  const sourceLock = parse(readFileSync('pnpm-lock.yaml', 'utf8'));
  const runtime = Object.fromEntries(Object.entries(sourceLock.importers['packages/core'].dependencies)
    .map(([name, pin]) => [name, pin.version]));
  const fixtures = globSync(['tests/consumers/fixtures/*/pnpm-lock.yaml', 'tests/consumers/ssr/fixtures/*/pnpm-lock.yaml']);
  expect(fixtures).toHaveLength(7);
  for (const fixture of fixtures) {
    const lock = parse(readFileSync(fixture, 'utf8'));
    const core = Object.keys(lock.snapshots).filter(key => key.startsWith('@vypdev/ha-ui@file:'));
    expect(core, fixture).toHaveLength(1);
    expect(lock.snapshots[core[0]].dependencies, fixture).toEqual(runtime);
    for (const [name, version] of Object.entries(runtime)) {
      const key = name + '@' + version;
      expect(lock.packages[key], fixture + ': ' + key).toEqual(sourceLock.packages[key]);
      expect(lock.snapshots[key], fixture + ': ' + key).toEqual(sourceLock.snapshots[key]);
    }
  }
});

test('CI Check runs on branch pushes with frozen tools and all implemented quality gates', () => {
  const workflow = parse(readFileSync('.github/workflows/ci_check.yml', 'utf8'));
  expect(workflow.name).toBe('CI Check');
  expect(workflow.on).toEqual({push: {branches: ['**']}});
  const job = workflow.jobs.quality;
  expect(job.name).toBe('CI Check');
  expect(job['runs-on']).toEqual({group: 'vypdev', labels: ['self-hosted', 'macOS', 'ARM64']});
  expect(job['continue-on-error']).toBeUndefined();
  expect(job.steps.every(step => step['continue-on-error'] === undefined)).toBe(true);
  const commands = job.steps.flatMap(step => step.run?.split('\n') ?? []);
  const packed = job.steps.find(step => step.run === 'bash .github/scripts/verify-catalog.sh');
  expect(packed.env.HA_UI_PACKED_EXPECTED_REVISION).toBe('${{ github.sha }}');
  const verify = readFileSync('.github/scripts/verify-catalog.sh', 'utf8');
  expect(verify).toContain('--env "HA_UI_PACKED_EXPECTED_REVISION=${HA_UI_PACKED_EXPECTED_REVISION:-}"');
  expect(verify).toContain('if [ -n "$HA_UI_PACKED_EXPECTED_REVISION" ]; then');
  expect(verify).toContain('GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0=/workspace pnpm test:package');
  expect(verify).toContain('pnpm build');
  expect(verify.indexOf('pnpm test:engines')).toBeLessThan(verify.indexOf('pnpm test:storybook'));
  const sdk = job.steps.find(step => step.with?.repository === 'vypdev/copilot');
  expect(sdk.with.ref).toBe('3e7ceea08e6131360e026937d1c0cc1b120472e0');
  expect(sdk.with['persist-credentials']).toBe(false);
  expect(commands.some(command => command.includes('specification_catalog_validator.cjs') && command.includes('main([], process.cwd())'))).toBe(true);
  const artifact = job.steps.find(step => step.uses?.startsWith('actions/upload-artifact@'));
  expect(artifact.if).toBe('${{ always() }}');
});
test('test configuration covers every package and authored tool per file without hiding runtime modules', () => {
  const source = readFileSync('vitest.config.ts', 'utf8');
  expect(source).toContain("completeCoverage(['packages/*/src', 'tooling', 'stories', '.storybook'], 'coverage')");
  expect(source).toContain("exclude:['stories/**/*.stories.ts']");
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(manifest.scripts.test).toBe('pnpm reference:prepare && pnpm reference:check && vitest run --coverage && node --test tests/coverage-evidence.test.mjs');
  expect(manifest.scripts['reference:prepare']).toBe('pnpm --dir tests/original-controls install --frozen-lockfile --ignore-scripts');
  expect(manifest.scripts['reference:check']).toBe('node --input-type=module -e "import {checkOriginalControls} from \'./tooling/original-controls.mjs\'; await checkOriginalControls(process.cwd());"');
  const original=JSON.parse(readFileSync('tests/original-controls/tsconfig.json','utf8'));
  expect(original.compilerOptions.strict).toBe(true);expect(original.compilerOptions.skipLibCheck).toBe(false);
});

const adapterFrameworks={react:'react',vue:'vue',angular:'@angular/core',svelte:'svelte'};
function adapterImport(framework,specifier) {
  if (specifier==='@vypdev/ha-ui' || specifier.startsWith('@vypdev/ha-ui/')) return true;
  if (specifier.startsWith('.')) return true;
  if (framework==='angular' && specifier==='@angular/forms') return true;
  if (framework==='react' && specifier==='react-dom') return true;
  const own=adapterFrameworks[framework];
  return specifier===own || specifier.startsWith(own+'/');
}
test('each adapter imports only its own framework, local bindings and the shared core',()=>{
  for (const framework of Object.keys(adapterFrameworks)) for (const file of globSync('packages/'+framework+'/src/**/*.{ts,svelte}')) {
    const original=readFileSync(file,'utf8');
    const code=file.endsWith('.svelte')?original.match(/<script[^>]*>([\s\S]*?)<\/script>/u)[1]:original;
    for (const dependency of imports(code)) {
      expect(adapterImport(framework,dependency),file+': '+dependency).toBe(true);
      if (dependency.startsWith('.')) expect(relative(resolve('packages',framework,'src'),resolve(dirname(file),dependency)).startsWith('..')).toBe(false);
    }
    expect(original).not.toMatch(/<style|role=["'](?:tab|tablist|tabpanel)|<nav[ >]|<button[ >]/u);
  }
});
test('adapter direction rejects other frameworks, adapters, application code and server I/O',()=>{
  for (const [framework,dependency] of [['react','vue'],['vue','@vypdev/ha-ui-react'],['angular','lit'],['svelte','@angular/core'],['react','domus'],['vue','node:fs'],['angular','homeassistant-gateway'],['vue','react-dom'],['react','react-dom/server']])
    expect(adapterImport(framework,dependency)).toBe(false);
});
test('framework entrypoints never import the core DOM renderer at runtime or register tags',()=>{
  for (const framework of Object.keys(adapterFrameworks)) for (const file of globSync('packages/'+framework+'/src/**/*.{ts,svelte}')) {
    const original=readFileSync(file,'utf8');
    const code=file.endsWith('.svelte')?original.match(/<script[^>]*>([\s\S]*?)<\/script>/u)[1]:original;
    const parsed=ts.createSourceFile('source.ts',code,ts.ScriptTarget.Latest,true);
    for (const node of parsed.statements) if (ts.isImportDeclaration(node) && node.moduleSpecifier.text.startsWith('@vypdev/ha-ui'))
      expect(node.importClause.isTypeOnly||['@vypdev/ha-ui/favorite-colors-contracts','@vypdev/ha-ui/button-toggle-group-contracts','@vypdev/ha-ui/dashboard-contracts','@vypdev/ha-ui/picker-contracts','@vypdev/ha-ui/search-filters-contracts','@vypdev/ha-ui/data-table-contracts','@vypdev/ha-ui/date-range-field-contracts','@vypdev/ha-ui/time-field-contracts','@vypdev/ha-ui/date-field-contracts','@vypdev/ha-ui/toast-contracts','@vypdev/ha-ui/slider-contracts','@vypdev/ha-ui/number-field-contracts','@vypdev/ha-ui/shell-contracts','@vypdev/ha-ui/chip-badge-contracts','@vypdev/ha-ui/menu-contracts','@vypdev/ha-ui/expansion-contracts','@vypdev/ha-ui/tooltip-contracts','@vypdev/ha-ui/interactive-row-contracts','@vypdev/ha-ui/radio-contracts','@vypdev/ha-ui/icon-button-contracts','@vypdev/ha-ui/switch-contracts','@vypdev/ha-ui/textarea-contracts','@vypdev/ha-ui/field-contracts','@vypdev/ha-ui/button-contracts','@vypdev/ha-ui/select-contracts','@vypdev/ha-ui/checkbox-contracts','@vypdev/ha-ui/dialog-contracts'].includes(node.moduleSpecifier.text),file).toBe(true);
    expect(code).not.toMatch(/customElements|registerTabs/u);
  }
});
test('adapter manifests keep other frameworks out and retain the exact shared cohort',()=>{
  for (const [framework,peer] of Object.entries(adapterFrameworks)) {
    const manifest=JSON.parse(readFileSync('packages/'+framework+'/package.json','utf8'));
    expect(Object.keys(manifest.peerDependencies)).toEqual(framework==='angular'?[peer,'@angular/forms']:framework==='react'?[peer,'react-dom']:[peer]);
    if(framework==='react')expect(manifest.peerDependencies['react-dom']).toBe('19.3.1');
    expect(manifest.dependencies['@vypdev/ha-ui']).toBe(framework==='angular'?'0.1.0':'workspace:*');
    expect(Object.keys(manifest.dependencies).sort()).toEqual(framework==='angular'?['@vypdev/ha-ui','tslib']:['@vypdev/ha-ui']);
    expect(manifest.version).toBe(JSON.parse(readFileSync('packages/core/package.json','utf8')).version);
  }
});

test('strict checks cover the source, Node consumer tooling and every Svelte fixture',()=>{
  const manifest=JSON.parse(readFileSync('package.json','utf8'));
  for (const command of ['tsc --noEmit -p tsconfig.json','tsc --noEmit -p tsconfig.consumers.json','svelte-check --tsconfig tsconfig.svelte-source.json','svelte-check --tsconfig tsconfig.svelte-tests.json'])expect(manifest.scripts.check).toContain(command);
  const source=JSON.parse(readFileSync('tsconfig.json','utf8'));
  expect(source.compilerOptions.strict).toBe(true);expect(source.compilerOptions.skipLibCheck).toBe(false);
  for (const framework of Object.keys(adapterFrameworks)) {
    const fixture=JSON.parse(readFileSync('tests/consumers/fixtures/'+framework+'/tsconfig.json','utf8'));
    expect(fixture.compilerOptions.strict).toBe(true);expect(fixture.compilerOptions.skipLibCheck).toBe(false);
  }
});

test('CSF test definitions delegate all rendering to independently covered examples',()=>{
  for(const file of globSync('stories/**/*.stories.ts')) {
    const code=readFileSync(file,'utf8');
    expect(code).toMatch(/\brender:\s*renderExample\b/u);
    expect(imports(code).some(path=>path.endsWith('.example.js'))).toBe(true);
    expect(code).not.toMatch(/html`|catalogExample\(|customElements\.define|attachShadow|<style/u);
  }
  for(const file of globSync('stories/*.example.ts')) {
    const code=readFileSync(file,'utf8');expect(code).toContain('catalogExample(controls,');
    expect(code).not.toMatch(/customElements\.define|attachShadow|<input[ >]|<nav[ >]|role=["'](?:tab|tablist|tabpanel)/u);
  }
});
test('Pages builds only the trusted default branch and grants write permissions only to deployment',()=>{
  const workflow=parse(readFileSync('.github/workflows/storybook_pages.yml','utf8'));
  expect(workflow.on.push.branches).toEqual(['master']);expect(workflow.on.pull_request).toBeUndefined();
  expect(workflow.permissions).toEqual({contents:'read'});
  const build=workflow.jobs.build,deploy=workflow.jobs.deploy;
  expect(build.if).toBe("github.ref == 'refs/heads/master'");expect(build.permissions).toBeUndefined();
  const quality = parse(readFileSync('.github/workflows/ci_check.yml', 'utf8')).jobs.quality;
  expect(build.container).toBeUndefined();
  expect(build.env.HA_UI_PLAYWRIGHT_IMAGE).toBe('mcr.microsoft.com/playwright@sha256:f609973e8fd93f38a5ddfd706a65805294247dae8d81b2541c0afe2787746197');
  expect(quality.env.HA_UI_PLAYWRIGHT_IMAGE).toBe(build.env.HA_UI_PLAYWRIGHT_IMAGE);
  expect(deploy.container).toBeUndefined();
  expect(build.steps.some(step => step.run === 'bash .github/scripts/verify-catalog.sh')).toBe(true);
  const verify = readFileSync('.github/scripts/verify-catalog.sh', 'utf8');
  expect(verify).toContain('--platform linux/arm64');
  expect(verify).toContain('--env npm_config_store_dir=/tmp/ha-ui-pnpm-store');
  expect(verify).not.toContain('playwright install');
  expect(verify.indexOf('tar --dereference --hard-dereference')).toBeGreaterThan(verify.indexOf('pnpm test:storybook'));
  expect(verify).toContain('--directory build/storybook --create --file /workspace/build/artifact.tar');
  const archive = build.steps.find(step => step.uses?.startsWith('actions/upload-artifact@'));
  expect(archive.with).toEqual({
    name: 'github-pages', path: 'build/artifact.tar', 'retention-days': 1, 'if-no-files-found': 'error',
  });
  for (const command of ['pnpm install --frozen-lockfile --ignore-scripts', 'pnpm check', 'pnpm test',
    'pnpm test:package', 'pnpm test:ssr', 'pnpm storybook:build', 'pnpm test:storybook', 'pnpm test:engines']) {
    expect(verify.split('\n').some(line => line.trimEnd().endsWith(' '+command))).toBe(true);
  }
  expect(deploy.needs).toBe('build');expect(deploy.permissions).toEqual({pages:'write','id-token':'write'});
  expect(deploy.environment.name).toBe('github-pages');expect(workflow.concurrency['cancel-in-progress']).toBe(false);
});

test('workflows name exact action releases and use GitHub runners for OIDC publication', () => {
  const ciPath = '.github/workflows/ci_check.yml';
  const pagesPath = '.github/workflows/storybook_pages.yml';
  const npmPath = '.github/workflows/npm_release.yml';
  const ci = parse(readFileSync(ciPath, 'utf8'));
  const pages = parse(readFileSync(pagesPath, 'utf8'));
  const npm = parse(readFileSync(npmPath, 'utf8'));
  const lock = parse(readFileSync('.github/workflows/actions.lock', 'utf8'));
  for (const [path, workflow] of [[ciPath, ci], [pagesPath, pages], [npmPath, npm]]) {
    const refs = Object.values(workflow.jobs).flatMap(job => job.steps.map(step => step.uses).filter(Boolean));
    expect([...new Set(refs)].sort()).toEqual([...lock.workflows[path]].sort());
    for (const ref of refs) {
      expect(ref).toMatch(/^[\w/-]+@v[0-9]+\.[0-9]+\.[0-9]+$/u);
      expect(lock.dependencies[ref].commit).toMatch(/^sha1-[a-f0-9]{40}$/u);
    }
  }
  expect(pages.jobs.build['runs-on']).toEqual({group: 'vypdev', labels: ['self-hosted', 'macOS', 'ARM64']});
  expect(npm.jobs.candidate['runs-on']).toEqual({group: 'vypdev', labels: ['self-hosted', 'codex', 'Linux']});
  for (const job of [pages.jobs.build, npm.jobs.candidate]) {
    expect(job.permissions?.['id-token']).toBeUndefined();
  }
  for (const job of [pages.jobs.deploy, npm.jobs.publish]) {
    expect(job['runs-on']).toBe('ubuntu-latest');
    expect(job.permissions['id-token']).toBe('write');
  }
});

test('every installed workflow names complete external action releases', () => {
  const paths = globSync('.github/workflows/*.{yml,yaml}');
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    const workflow = parse(readFileSync(path, 'utf8'));
    for (const job of Object.values(workflow.jobs)) {
      const references = [job.uses, ...(job.steps ?? []).map(step => step.uses)].filter(Boolean);
      for (const reference of references) {
        if (reference.startsWith('./')) continue;
        expect(reference, path).toMatch(/^[\w/.-]+@v[0-9]+\.[0-9]+\.[0-9]+$/u);
      }
    }
  }
});

test('installed workflow action steps have reviewed lockfile resolutions', () => {
  const lock = parse(readFileSync('.github/workflows/actions.lock', 'utf8'));
  for (const path of globSync('.github/workflows/*.{yml,yaml}')) {
    const workflow = parse(readFileSync(path, 'utf8'));
    const references = Object.values(workflow.jobs)
      .flatMap(job => job.steps ?? [])
      .map(step => step.uses)
      .filter(reference => reference && !reference.startsWith('./'));
    const lockedReferences = [...new Set(references.map(reference => {
      const [action, version] = reference.split('@');
      const repository = action.split('/').slice(0, 2).join('/').toLowerCase();
      return `${repository}@${version}`;
    }))].sort();
    expect(Object.hasOwn(lock.workflows, path), path).toBe(true);
    expect([...lock.workflows[path]].sort(), path).toEqual(lockedReferences);
    for (const reference of lockedReferences) {
      expect(lock.dependencies[reference].commit, reference).toMatch(/^sha1-[a-f0-9]{40}$/u);
    }
  }
});

test('installed workflow jobs use the organization pool with OIDC publishing on GitHub', () => {
  for (const path of globSync('.github/workflows/*.{yml,yaml}')) {
    const workflow = parse(readFileSync(path, 'utf8'));
    for (const job of Object.values(workflow.jobs)) {
      if (job.uses) {
        const runner = JSON.parse(job.with['runs-on']);
        expect(runner.group, path).toBe('vypdev');
        expect(runner.labels, path).toContain('self-hosted');
        continue;
      }
      if (job.permissions?.['id-token'] === 'write') {
        expect(job['runs-on'], path).toBe('ubuntu-latest');
        continue;
      }
      expect(job['runs-on'].group, path).toBe('vypdev');
      expect(job['runs-on'].labels, path).toContain('self-hosted');
    }
  }
});
