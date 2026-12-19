import {exerciseInstalledAppearance} from './appearance.ts';
import {exerciseReferencePages} from './reference-pages.ts';
import {qualifyPackedProgress} from './progress-visual.ts';
import {qualifyPackedSlider} from './slider-visual.ts';
import {qualifyPackedToast} from './toast-visual.ts';
import {qualifyPackedSettings} from './settings-visual.ts';
import {qualifyPackedChip,qualifyPackedBadge} from './chips-badges.ts';
import {qualifyPackedTooltip} from './tooltips.ts';
import {qualifyPackedMenu} from './menus.ts';
import {qualifyPackedExpansion} from './expansions.ts';
import {qualifyPackedInteractiveList} from './interactive-lists.ts';
import {qualifyPackedRadio} from './radios.ts';
import {qualifyPackedIconButton} from './icon-buttons.ts';
import {qualifyPackedSwitch} from './switches.ts';
import {exerciseInstalledLitTextArea,exerciseInstalledTextArea} from './textareas.ts';
import {exerciseInstalledCoexistence} from './coexistence.ts';
import {exerciseInstalledFoundation} from './foundation.ts';
import {inspectToolchain} from '../../tooling/compatibility.mjs';
import {canonicalPackageArchive,captureCandidate,verifyCandidate} from '../../tooling/packaging.mjs';
import {exerciseInstalledFeedback} from './feedback.ts';
import {exerciseInstalledLayout} from './layouts.ts';
import {exerciseInstalledCard} from './cards.ts';
import {exerciseInstalledNavigationOverflow} from './navigation-overflow.ts';
import {exerciseInstalledNavigationIcons} from './navigation-icons.ts';
import {fixtureFonts} from './fonts.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {mkdtemp, mkdir, readFile, writeFile, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {parse, stringify} from 'yaml';
import type {HaTextField} from '../../packages/core/src/components/field.js';
import {exerciseInstalledCheckbox} from './checkboxes.ts';
import {exerciseInstalledLongSelect,exerciseInstalledSelect} from './selects.ts';
import {exerciseReadonlyField} from './fields.ts';
import {exerciseCoreButton} from './buttons.ts';
import {exerciseInstalledImplicitSubmit} from './implicit-submit.ts';
import {exerciseInstalledDialog} from './dialogs.ts';
import {exerciseFrameworks} from './frameworks.ts';

let installedCohortQualified=false;
const execute = promisify(execFile);
const root = fileURLToPath(new URL('../../', import.meta.url));
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

async function pristineRevision() {
  const expectedRevision = process.env.HA_UI_PACKED_EXPECTED_REVISION;
  try {
    const {stdout: status} = await execute(
      'git', ['status', '--porcelain=v1', '--untracked-files=all'], {cwd: root},
    );
    if (status !== '') {
      if (expectedRevision) throw new Error('The CI package checkout has local changes');
      return null;
    }
    const {stdout} = await execute('git', ['rev-parse', '--verify', 'HEAD'], {cwd: root});
    const revision = stdout.trim();
    if (expectedRevision) {
      assert.equal(revision, expectedRevision, 'The CI package checkout has a different revision');
    }
    return revision;
  } catch (error) {
    if (expectedRevision) throw error;
    return null;
  }
}

test('the actual packed package is reproducible and passes clean DOM-free and real-browser consumers', async t => {
  const scratch = await mkdtemp(join(tmpdir(), 'ha-ui-packed-contract-'));
  let passed = false;
  let server: Awaited<ReturnType<typeof createServer>> | undefined;
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  const qualifyCore=async(signal:AbortSignal)=>{
    const sourceRevision=await pristineRevision();
    const sourceLockBytes=await readFile(resolve(root,'pnpm-lock.yaml'));
    const sourceLock=parse(sourceLockBytes.toString('utf8'));
    const workspace=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'));
    const {stdout:pnpmVersion}=await execute('pnpm',['--version'],{cwd:root});
    const toolchain=inspectToolchain({node:process.versions.node,pnpm:pnpmVersion.trim(),manifest:workspace,lock:sourceLock});
    const archives = [];
    for (const index of [1, 2]) {
      const destination = join(scratch, 'pack-' + index); await mkdir(destination);
      await execute('pnpm', ['build'], {cwd: root});
      const packResults=await Promise.allSettled(['core','react','vue','angular','svelte'].map(framework=>{
        const directory=framework==='angular'?'packages/angular/dist':'packages/'+framework;
        return execute('pnpm',['--dir',directory,'pack','--pack-destination',destination],{cwd:root});
      }));
      const failedPack=packResults.find(result=>result.status==='rejected');
      if(failedPack?.status==='rejected')throw failedPack.reason;
      const names = (await readdir(destination)).filter(name => name.endsWith('.tgz'));
      assert.equal(names.length, 5);
      for(const name of names){
        const path=join(destination,name);
        await writeFile(path,canonicalPackageArchive(await readFile(path)));
      }
      archives.push(join(destination, 'vypdev-ha-ui-0.1.0.tgz'));
      if(index===2)for(const file of names)assert.deepEqual(await readFile(join(scratch,'pack-1',file)),await readFile(join(destination,file)),'Every cohort coordinate must reproduce: '+file);
    }
    const cohort=[];
    const artifacts:{coordinate:string;version:string;bytes:Buffer}[]=[];
    for (const file of (await readdir(join(scratch,'pack-1'))).filter(name=>name.endsWith('.tgz')).sort()) {
      const bytes=await readFile(join(scratch,'pack-1',file));
      const packedMetadata=await execute('tar',['-xOf',join(scratch,'pack-1',file),'package/package.json']);
      const manifest=JSON.parse(packedMetadata.stdout);
      assert.equal(manifest.version,'0.1.0');assert.doesNotMatch(packedMetadata.stdout,/workspace:|file:/u);
      cohort.push({coordinate:manifest.name,version:manifest.version,sha256:digest(bytes),bytes:bytes.byteLength});
      artifacts.push({coordinate:manifest.name,version:manifest.version,bytes});
    }
    const first = await readFile(archives[0]), second = await readFile(archives[1]);
    assert.deepEqual(first, second, 'Repeated independent builds must produce the same packed bytes');
    const consumer = join(scratch, 'consumer'); await mkdir(consumer);
    await writeFile(join(consumer, 'package.json'), JSON.stringify({name:'packed-contract-fixture', private:true, type:'module', packageManager:'pnpm@10.34.0', dependencies:{'@vypdev/ha-ui':'file:'+archives[0],lit:sourceLock.importers['packages/core'].dependencies.lit.specifier}}));
    const cache=join(scratch,'empty-metadata-cache');
    const configuration=stringify({packages:[],autoInstallPeers:false,cacheDir:cache});
    await writeFile(join(consumer,'pnpm-workspace.yaml'),configuration);
    // A separate negative fixture reproduces the exact hosted failure with no ambient metadata.
    const negative=join(scratch,'without-lock'); await mkdir(negative);
    await writeFile(join(negative,'package.json'),await readFile(join(consumer,'package.json')));
    await writeFile(join(negative,'pnpm-workspace.yaml'),configuration);
    await assert.rejects(execute('pnpm',['install','--offline','--ignore-scripts'],{cwd:negative}),error=>{
      assert.ok(error instanceof Error && 'stdout' in error);
      assert.match(String(error.stdout),/ERR_PNPM_NO_OFFLINE_META/u); return true;
    });
    const manifest=JSON.parse(await readFile(resolve(root,'packages/core/package.json'),'utf8'));
    const direct=sourceLock.importers['packages/core'].dependencies as Record<string,{specifier:string;version:string}>;
    const runtime: Record<string,string>={};
    for (const [name,pin] of Object.entries(direct)) {
      assert.equal(pin.specifier,manifest.dependencies[name]); runtime[name]=pin.version;
    }
    const packages: Record<string,unknown>={}, snapshots: Record<string,unknown>={};
    const pending=Object.entries(runtime).map(([name,version])=>name+'@'+version);
    for (const key of pending) {
      if (Object.hasOwn(snapshots,key)) continue;
      assert.ok(Object.hasOwn(sourceLock.packages,key) && Object.hasOwn(sourceLock.snapshots,key),'Every runtime node must have a reviewed exact source lock entry: '+key);
      packages[key]=sourceLock.packages[key]; snapshots[key]=sourceLock.snapshots[key];
      for (const [name,version] of Object.entries(sourceLock.snapshots[key].dependencies ?? {})) pending.push(name+'@'+String(version));
    }
    const fileVersion='file:'+relative(consumer,archives[0]).replaceAll('\\','/');
    const archiveKey=manifest.name+'@'+fileVersion;
    packages[archiveKey]={resolution:{integrity:'sha512-'+createHash('sha512').update(first).digest('base64'),tarball:fileVersion},version:manifest.version};
    snapshots[archiveKey]={dependencies:runtime};
    const frozenLock=stringify({lockfileVersion:sourceLock.lockfileVersion,settings:sourceLock.settings,importers:{'.':{dependencies:{[manifest.name]:{specifier:'file:'+archives[0],version:fileVersion},lit:{specifier:manifest.dependencies.lit,version:runtime.lit}}}},packages,snapshots});
    await writeFile(join(consumer,'pnpm-lock.yaml'),frozenLock);
    const cacheConfiguration=await execute('pnpm',['config','get','cache-dir'],{cwd:consumer}); assert.equal(cacheConfiguration.stdout.trim(),cache);
    await execute('pnpm', ['install', '--frozen-lockfile', '--offline', '--ignore-scripts'], {cwd: consumer});
    assert.equal(await readFile(join(consumer,'pnpm-lock.yaml'),'utf8'),frozenLock);
    await assert.rejects(readFile(join(cache,'metadata-v1.3/registry.npmjs.org/lit.json')),{code:'ENOENT'});
    await writeFile(join(consumer, 'contract.ts'), `import {navigationState, type NavigationKind} from '@vypdev/ha-ui/contracts';
import {componentCohort,iconButtonState,switchState,switchChecked} from '@vypdev/ha-ui';
import {colorTemperatureGradient,DEFAULT_MIN_KELVIN,DEFAULT_MAX_KELVIN} from '@vypdev/ha-ui/light-color';
if(colorTemperatureGradient(DEFAULT_MIN_KELVIN,DEFAULT_MAX_KELVIN).match(/%/g)?.length!==11)throw Error('Expected packed Kelvin gradient helper');
import {favoriteColorsState,visibleFavoriteColorCount} from '@vypdev/ha-ui/favorite-colors-contracts';
if(visibleFavoriteColorCount(151,8)!==3||favoriteColorsState({colors:['#ffffff'],label:'Favorites',actionLabel:'Set favorite'}).colors.length!==1)throw Error('Expected packed Tile favorites contract');
import {interactiveRowState,listState,moveListFocus,rowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
const nativeList=listState({label:'Configuration',items:[{id:'general',label:'General'}]});
if(!Object.isFrozen(nativeList.items)||moveListFocus(nativeList,null,'first')!=='general'||interactiveRowState({id:'open',label:'Open'}).href!==null||rowPressDetail({id:'open',kind:'action'}).kind!=='action')throw Error('Expected immutable DOM-free row and list contracts');

if(!iconButtonState({label:'Pin'}).iconOnly)throw Error('Expected pure named icon command policy');
if(!Object.isFrozen(switchState({label:'Alerts'}))||switchChecked(false)!==false)throw Error('Expected pure binary switch policy');
if(componentCohort.protocol!==1||!/^sha256:[a-f0-9]{64}$/.test(componentCohort.fingerprint))throw Error('Expected pure component cohort metadata');
import {textFieldState,textFieldValidity,fieldValueDetail} from '@vypdev/ha-ui/field-contracts';
import {textAreaState,textAreaValidity,textAreaValueDetail} from '@vypdev/ha-ui/textarea-contracts';
if(textAreaValidity('😀'.repeat(1000),textAreaState({label:'Notes',maxLength:1000})).flags.tooLong||textAreaValueDetail({value:'Line one\\n😀',reason:'input'}).reason!=='input')throw Error('Expected pure multiline contract');
import {buttonState,buttonPressDetail,type ButtonType} from '@vypdev/ha-ui/button-contracts';
import {buttonToggleGroupState, type ButtonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';
const calendarGroup = buttonToggleGroupState({label:'Calendar',options:[{label:'Day',value:'day'}]});
const calendarSelection: ButtonToggleGroupValue = calendarGroup.options[0].value;
if (calendarSelection !== 'day') throw Error('Expected typed calendar selection');
import {dialogState,dialogRequestDetail,type DialogAction} from '@vypdev/ha-ui/dialog-contracts';
import {cardState,type CardHeadingLevel} from '@vypdev/ha-ui/card-contracts';
import {gridState,rowState,type GridState} from '@vypdev/ha-ui/layout-contracts';
import {feedbackState,type FeedbackState} from '@vypdev/ha-ui/feedback-contracts';
import {migrateLegacyLocationCondition,subscribeHomeAssistantCondition,type ConditionAbortSignal,type MigratedLocationCondition} from '@vypdev/ha-ui';
import {migrateLegacyLocationCondition as migrateFromSubpath} from '@vypdev/ha-ui/visibility-contracts';
import {compileHomeAssistantVisibility,watchHomeAssistantVisibility,type HomeAssistantVisibilitySnapshot} from '@vypdev/ha-ui/visibility-live';
const lifecycle:ConditionAbortSignal={aborted:false,addEventListener(){},removeEventListener(){}};
await (await subscribeHomeAssistantCondition({subscribeMessage:async()=>()=>{}},{condition:'template'},()=>{},lifecycle))();
const location: MigratedLocationCondition=migrateLegacyLocationCondition({locations:['not_home','Workshop']},{'zone.work':'Workshop'});
if(migrateFromSubpath!==migrateLegacyLocationCondition||location.match_mode!=='active_zone'||
  !location.away||location.target.entity_id?.[0]!=='zone.work')throw Error('Expected pure location migration from both exports');
const live=watchHomeAssistantVisibility({plan:compileHomeAssistantVisibility([{condition:'screen'}]),
  evaluateClient:()=>true,onResult:(snapshot:HomeAssistantVisibilitySnapshot)=>{if(snapshot.visibility!=='visible')throw Error('Expected local visibility');}});
await live.dispose();
const feedback:FeedbackState=feedbackState({kind:'empty',title:'No tasks'});if(feedback.kind!=='empty')throw Error('Expected pure feedback contract');
const layout:GridState=gridState({columns:3,minColumnWidth:150});if(layout.columns!==3||rowState({label:'Inspect'}).description!=='')throw Error('Expected pure layout contract');
const heading:CardHeadingLevel=3;if(cardState({title:'Household tasks',headingLevel:heading}).headingLevel!==heading)throw Error('Expected pure card contract');
const dialogAction:DialogAction='cancel';if(dialogState({title:'Review'}).kind!=='standard'||dialogRequestDetail({action:dialogAction}).action!=='cancel')throw Error('Expected pure dialog contract');
import {checkboxState,checkboxChecked,checkboxValidity,checkboxRestoreState,checkboxRestoreValue} from '@vypdev/ha-ui/checkbox-contracts';
if(checkboxChecked(false)||!checkboxValidity(false,checkboxState({label:'Notify',required:true})).flags.valueMissing||checkboxRestoreValue(checkboxRestoreState(true))!==true)throw Error('Expected pure boolean checkbox policy');
import {selectState,selectSelection,selectEntries,selectRestoreState,selectRestoreValue,type SelectSelection} from '@vypdev/ha-ui/select-contracts';
const choice:SelectSelection=selectSelection([1,'1',false]);const choices=selectState({label:'Category',multiple:true,options:[{value:1,label:'Number'},{value:'1',label:'Text'},{value:false,label:'Other'}]});if(selectEntries(choice,choices).length!==3||!Array.isArray(selectRestoreValue(selectRestoreState(choice))))throw Error('Expected typed pure select policy');
const action:ButtonType='submit';if(buttonState({label:'Save'}).loading||buttonPressDetail({type:action}).type!=='submit')throw Error('Expected pure button policy');
const field=textFieldState({label:'Name',required:true,inputMode:'numeric'});
if(field.inputMode!=='numeric')throw Error('Expected numeric keyboard hint');
if(!textFieldValidity('',field).flags.valueMissing)throw Error('Expected pure field validation');
const request=fieldValueDetail({value:'Kitchen',reason:'input'});if(request.reason!=='input')throw Error('Expected typed request');
const kind: NavigationKind = 'panels';
const selected: string | null = navigationState({kind, label:'Sections', selected:null, items:[]}).selected;
void selected;`);
    await writeFile(join(consumer, 'tsconfig.json'), JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,lib:['ES2024'],types:[]},include:['contract.ts']}));
    await execute(process.execPath, [resolve(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'], {cwd: consumer});
    const probe = await execute(process.execPath, ['--input-type=module', '-e', `import {navigationState} from '@vypdev/ha-ui/contracts';
import {componentCohort,iconButtonState,switchState,switchChecked} from '@vypdev/ha-ui';
import {colorTemperatureGradient,DEFAULT_MIN_KELVIN,DEFAULT_MAX_KELVIN} from '@vypdev/ha-ui/light-color';
if(colorTemperatureGradient(DEFAULT_MIN_KELVIN,DEFAULT_MAX_KELVIN).match(/%/g)?.length!==11)throw Error('Expected packed Kelvin gradient helper');
import {favoriteColorsState,visibleFavoriteColorCount} from '@vypdev/ha-ui/favorite-colors-contracts';
if(visibleFavoriteColorCount(334,8)!==8||favoriteColorsState({colors:['#ffffff'],label:'Favorites',actionLabel:'Set favorite'}).colors.length!==1)throw Error('Expected packed Tile favorites contract');
import {interactiveRowState,listState,moveListFocus,rowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
const nativeList=listState({label:'Configuration',items:[{id:'general',label:'General'}]});
if(!Object.isFrozen(nativeList.items)||moveListFocus(nativeList,null,'first')!=='general'||interactiveRowState({id:'open',label:'Open'}).href!==null||rowPressDetail({id:'open',kind:'action'}).kind!=='action')throw Error('Expected immutable DOM-free row and list contracts');

if(!iconButtonState({label:'Pin'}).iconOnly)throw Error('Expected pure named icon command policy');
if(!Object.isFrozen(switchState({label:'Alerts'}))||switchChecked(false)!==false)throw Error('Expected pure binary switch policy');
if(!Object.isFrozen(componentCohort)||componentCohort.protocol!==1)throw Error('Expected DOM-free component cohort metadata');
import {fieldValueDetail} from '@vypdev/ha-ui/field-contracts';
import {timeFieldState,timeFieldIntent} from '@vypdev/ha-ui/time-field-contracts';
import {dateRangeFieldState,dateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import {stateDisplayState,formatStateDisplay,headingState,tileState} from '@vypdev/ha-ui/dashboard-contracts';
const temperature = stateDisplayState({locale:'es',state:{kind:'number',value:21.5,unit:'°C'}});
if (formatStateDisplay(temperature) !== '21,5 °C' || headingState({id:'devices',label:'Devices'}).level !== 2 ||
    tileState({id:'t',label:'Temperature',display:temperature}).display.state.value !== 21.5) throw Error('Expected DOM-free dashboard presentation');
import {areaPickerState,entityPickerState,iconPickerState,pickerIntent} from '@vypdev/ha-ui/picker-contracts';
if (areaPickerState({label:'Area'}).kind !== 'area' || entityPickerState({label:'Entity'}).kind !== 'entity' ||
    iconPickerState({label:'Icon',value:'mdi:lamp'}).value !== 'mdi:lamp' ||
    pickerIntent({kind:'area',reason:'clear',value:null}).value !== null) throw Error('Expected DOM-free registry picker contracts');
import {searchFiltersState,searchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
if (!Object.isFrozen(searchFiltersState({label:'Devices',searchLabel:'Find devices'})) || searchFilterIntent({kind:'filter-pane',open:true}).open !== true) throw Error('Expected DOM-free search and filter contracts');
import {dataTableState,dataTableIntent} from '@vypdev/ha-ui/data-table-contracts';
if (!Object.isFrozen(dataTableState({label:'Table',columns:[{id:'name',label:'Name'}]})) || dataTableIntent({kind:'page',page:1}).page !== 1) throw Error('Expected DOM-free table validation');
if (!Object.isFrozen(dateRangeFieldState({label:'Range'})) || dateRangeValue({start:{date:'2024-02-29'},end:{date:'2024-02-29'}}).start.date !== '2024-02-29') throw Error('Expected DOM-free range validation');
if (!Object.isFrozen(timeFieldState({label:'Time'})) || timeFieldIntent({value:'08:05:07.04',reason:'input'}).value !== '08:05:07.04') throw Error('Expected DOM-free civil times');
import {dateFieldState, dateFieldIntent, formatDateFieldValue} from '@vypdev/ha-ui/date-field-contracts';
if (!Object.isFrozen(dateFieldState({label:'Date'})) || formatDateFieldValue(dateFieldIntent({value:'2024-02-29',reason:'select'}).value,'en-US') !== '2/29/2024') throw Error('Expected DOM-free civil dates');
import {textAreaState,textAreaValueDetail} from '@vypdev/ha-ui/textarea-contracts';
if(!Object.isFrozen(textAreaState({label:'Notes'}))||textAreaValueDetail({value:'Line one\\n😀',reason:'input'}).value!=='Line one\\n😀')throw Error('Expected DOM-free multiline contract');
import {checkboxState,checkboxChecked} from '@vypdev/ha-ui/checkbox-contracts';
if(!Object.isFrozen(checkboxState({label:'Notify'}))||checkboxChecked(true)!==true)throw Error('Expected DOM-free checkbox policy');
import {selectSelection,selectRestoreValue,selectRestoreState} from '@vypdev/ha-ui/select-contracts';
if(!Object.isFrozen(selectSelection([1,'1',false]))||selectRestoreValue(selectRestoreState(false))!==false)throw Error('Expected DOM-free select policy');
import {buttonState,buttonPressDetail} from '@vypdev/ha-ui/button-contracts';
import {buttonToggleGroupState as toggleGroupFromRoot} from '@vypdev/ha-ui';
import {buttonToggleGroupState,buttonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';
const calendarGroup = buttonToggleGroupState({label:'Calendar',options:[{label:'Day',value:'day'}]});
if (toggleGroupFromRoot !== buttonToggleGroupState || !Object.isFrozen(calendarGroup.options) ||
    buttonToggleGroupValue(calendarGroup.options[0].value) !== 'day') throw Error('Expected DOM-free button toggle group contracts');
if(!Object.isFrozen(buttonState({label:'Save'}))||buttonPressDetail({type:'button'}).type!=='button')throw Error('Expected DOM-free button policy');
import {dialogState,dialogRequestDetail} from '@vypdev/ha-ui/dialog-contracts';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {gridState,rowState} from '@vypdev/ha-ui/layout-contracts';
import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
import {compileHomeAssistantVisibility as publicVisibilityPlan,testHomeAssistantCondition as publicConditionTest,visibilityEditorState as publicVisibility} from '@vypdev/ha-ui';
import {subscribeHomeAssistantCondition,testHomeAssistantCondition,visibilityEditorState} from '@vypdev/ha-ui/visibility-contracts';
import {compileHomeAssistantVisibility,watchHomeAssistantVisibility} from '@vypdev/ha-ui/visibility-live';
if (publicVisibility !== visibilityEditorState || publicConditionTest !== testHomeAssistantCondition ||
    typeof subscribeHomeAssistantCondition !== 'function' ||
    !Object.isFrozen(visibilityEditorState({options:[{id:'state',label:'State'}]}))) throw Error('Expected the DOM-free visibility contract');
const conditionResult=await testHomeAssistantCondition(async request=>({result:request.type==='test_condition'}),{condition:'template',value_template:'{{ true }}'});
if (conditionResult.visibility!=='visible') throw Error('Expected installed visibility transport to remain DOM-free');
const mixedPlan=compileHomeAssistantVisibility([{condition:'screen'},{condition:'template',value_template:'{{ true }}'}]);
if(publicVisibilityPlan!==compileHomeAssistantVisibility||mixedPlan.serverConditions.length!==1)throw Error('Expected the installed mixed visibility planner');
const statuses=[];
const mixed=watchHomeAssistantVisibility({plan:mixedPlan,evaluateClient:()=>true,onResult:result=>statuses.push(result.visibility),
  connection:{subscribeMessage:async (receive,request)=>{receive({result:request.type==='subscribe_condition'});return ()=>{};}}});
await mixed.dispose();
if(statuses.join(',')!=='unknown,visible')throw Error('Expected the installed live condition to combine both sources');
if(!Object.isFrozen(feedbackState({kind:'loading',message:'Loading'})))throw Error('Expected DOM-free feedback contract');
if(!Object.isFrozen(gridState({}))||!Object.isFrozen(rowState({label:'Inspect'})))throw Error('Expected DOM-free layout contract');
if(!Object.isFrozen(cardState({title:'Household tasks'}))||cardState({}).headingLevel!==2)throw Error('Expected DOM-free card contract');
if(!Object.isFrozen(dialogState({title:'Review'}))||dialogRequestDetail({action:'close'}).action!=='close')throw Error('Expected pure dialog policy');
if(!Object.isFrozen(fieldValueDetail({value:'Kitchen',reason:'input'})))throw Error('Expected immutable DOM-free request contract');
if(typeof document!=='undefined'||typeof customElements!=='undefined') throw Error('Expected a server-only consumer');
const value=navigationState({kind:'navigation',label:'Sections',selected:'tasks',items:[{id:'tasks',label:'Tareas 🧹',href:'#tasks'}]});
if(value.selected!=='tasks'||!Object.isFrozen(value.items))throw Error('Packed contract did not preserve controlled state');
console.log('Packed contract imported without DOM globals');`], {cwd: consumer});
    assert.match(probe.stdout, /Packed contract imported without DOM globals/u);
    const installed = join(consumer, 'node_modules/@vypdev/ha-ui');
    const packageFiles=['styles/theme.d.ts','styles/fonts.d.ts','styles/registry.d.ts','styles/settings.d.ts','styles/theme.css','styles/registry.css','styles/settings.css','styles/fonts.css','styles/fonts-roboto.css','styles/fonts/Roboto-Light.woff2','styles/fonts/Roboto-Regular.woff2','styles/fonts/Roboto-Medium.woff2','styles/fonts/Roboto-Bold.woff2','styles/fonts/NotoSansArabic-Regular.ttf','LICENSES/Roboto-Apache-2.0.txt','LICENSES/Noto-Sans-Arabic-OFL-1.1.txt','LICENSE','NOTICE','LICENSES/Home-Assistant-Apache-2.0.txt','LICENSES/Font-Awesome-Free-7.0.0.txt','LICENSES/Web-Awesome-3.14.0-ha.2-MIT.txt'];
    for (const module of ['dashboard-contracts','components/dashboard','picker-contracts','picker-view','components/picker','search-filters-contracts','components/search-filters','data-table-contracts','data-table-view','components/data-table','date-range-field-contracts','components/date-range-field','components/calendar-month','time-field-contracts','components/time-field','date-field-contracts','calendar-date','components/date-field','components/date-picker-styles','toast-contracts','components/toast','number-field-contracts','components/number-field','slider-contracts','components/slider','decimal-steps','shell-contracts','components/shell','appearance-contracts','appearance','sections-contracts','components/sections','components/section-size-picker','components/section-card-editor','visibility-contracts','visibility-live','components/visibility','progress-contracts','components/progress','menu-contracts','components/menu','expansion-contracts','components/expansion','tooltip-contracts','components/tooltip','components/transient-position','interactive-row-contracts','components/interactive-row','components/list','components/ripple','radio-contracts','components/radio','components/radio-group','icon-button-contracts','components/icon-button','switch-contracts','components/switch','contracts','index','cohort','components/registration','presentation-text','field-contracts','textarea-contracts','components/textarea','components/tabs','components/field','button-contracts','components/button','button-toggle-group-contracts','components/button-toggle-group','select-contracts','components/select','components/select-list','checkbox-contracts','checkbox-mark','components/checkbox','components/implicit-submit','dialog-contracts','components/dialog','card-contracts','components/card','layout-contracts','components/layout','feedback-contracts','components/feedback']) {
      packageFiles.push('src/'+module+'.ts');
      for (const suffix of ['.js','.js.map','.d.ts','.d.ts.map']) packageFiles.push('dist/'+module+suffix);
    }
    for (const file of packageFiles)
      assert.deepEqual(await readFile(join(installed,file)),await readFile(resolve(root,'packages/core',file)));
    await writeFile(join(consumer,'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Packed navigation consumer</title></head><body><main></main><script type="module" src="/client.ts"></script></body></html>');
    await fixtureFonts(root,consumer);
    await writeFile(join(consumer,'client.ts'), `import {registerTabs} from '@vypdev/ha-ui/tabs';
import {registerField} from '@vypdev/ha-ui/field';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerSelect} from '@vypdev/ha-ui/select';
import {registerCheckbox} from '@vypdev/ha-ui/checkbox';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerGrid,registerRow} from '@vypdev/ha-ui/layout';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
import {navigationState} from '@vypdev/ha-ui/contracts';
registerTabs();
const element=document.createElement('vyp-ha-tabs');
element.state=navigationState({kind:'navigation',label:'Household sections',selected:'overview',items:[{id:'overview',label:'Overview',href:'#overview'},{id:'tasks',label:'Tasks',href:'#tasks'}]});
element.addEventListener('ha-selection-request',event=>{event.preventDefault();element.state=navigationState({...element.state,selected:event.detail.id});});
document.querySelector('main')!.append(element);
registerField();registerTextArea();registerButton();registerSelect();registerCheckbox();registerDialog();registerCard();registerGrid();registerRow();registerFeedback();
const form=document.createElement('form'),field=document.createElement('vyp-ha-field');
field.state=textFieldState({label:'Task name',description:'A name for this task.',required:true,inputMode:'numeric'});field.name='task';field.defaultValue='Kitchen';
field.addEventListener('ha-value-request',event=>{if(!event.defaultPrevented)field.value=event.detail.value;});
const save=document.createElement('vyp-ha-button');save.type='submit';save.name='action';save.value='save';save.state=buttonState({label:'Save task'});
const reset=document.createElement('vyp-ha-button');reset.type='reset';reset.state=buttonState({label:'Reset task'});form.append(field,save,reset);
form.addEventListener('submit',event=>{event.preventDefault();form.dataset.submitted=JSON.stringify([...new FormData(form,(event as SubmitEvent).submitter as HTMLButtonElement)]);});
document.querySelector('main')!.append(form);`);
    await writeFile(join(consumer,'lit-textarea-client.ts'),await readFile(resolve(root,'tests/consumers/lit-textarea-client.ts')));
    await writeFile(join(consumer,'lit-textarea.html'),'<html lang="en"><head><meta charset="utf-8"><title>Installed Lit textarea</title></head><body><main></main><script type="module" src="/lit-textarea-client.ts"></script></body></html>');
    await writeFile(join(consumer,'client.tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,lib:['ES2024','DOM'],types:[]},include:['client.ts','lit-textarea-client.ts']}));
    await execute(process.execPath,[resolve(root,'node_modules/typescript/bin/tsc'),'-p','client.tsconfig.json'],{cwd:consumer});
    signal.throwIfAborted();
    await writeFile(join(consumer,'visibility.html'), '<!doctype html><html lang="en"><title>Installed visibility</title><main></main><script type="module" src="/visibility.ts"></script>');
    await writeFile(join(consumer,'visibility.ts'), `import {registerVisibilityEditor} from '@vypdev/ha-ui/visibility';
import {visibilityEditorState} from '@vypdev/ha-ui/visibility-contracts';
registerVisibilityEditor();
const editor=document.createElement('vyp-ha-visibility-editor');
const options=[{id:'state',label:'Entity state'}];
const rule={id:'rule-1', label:'Entity state', status:'Condition passes', expanded:true};
const group={id:'group',label:'And',status:'Condition passes',expanded:false};
const nested=document.createElement('vyp-ha-visibility-editor');
nested.slot='condition-group';
nested.state=visibilityEditorState({options});
const field=document.createElement('input');
field.slot='condition-rule-1';
field.setAttribute('aria-label','Desired state');
field.value='on';
editor.state=visibilityEditorState({options});
editor.addEventListener('ha-visibility-request', ({detail})=>{
  if(detail.type==='add') {
    editor.append(field,nested);
    editor.state=visibilityEditorState({options, rows:[rule,group]});
  }
  if(detail.type==='expand'&&detail.id===group.id) {
    editor.state=visibilityEditorState({options,rows:[rule,{...group,expanded:detail.expanded}]});
  }
  if(detail.type==='reorder'&&detail.source.join('/')===rule.id&&detail.destination.join('/')===group.id&&detail.index===0) {
    nested.append(field);
    nested.state=visibilityEditorState({options,rows:[rule]});
    editor.state=visibilityEditorState({options,rows:[{...group,expanded:true}]});
  }
});
document.querySelector('main')!.append(editor);
`);
    server=await createServer({configFile:false,root:consumer,logLevel:'error',server:{host:'127.0.0.1',port:0}});
    await server.listen(); const address=server.httpServer!.address(); assert.ok(address && typeof address==='object');
    browser=await chromium.launch(process.env.HA_UI_BROWSER_CHANNEL==='chrome'?{channel:'chrome'}:{}); const browserPage=await browser.newPage({viewport:{width:360,height:640},reducedMotion:'reduce'});
    const errors: string[]=[]; browserPage.on('pageerror',error=>errors.push(error.message));
    await browserPage.goto('http://127.0.0.1:'+address.port);
    assert.equal(await browserPage.getByRole('navigation',{name:'Household sections'}).isVisible(),true);
    await browserPage.getByRole('link',{name:'Tasks',exact:true}).click();
    await browserPage.waitForFunction(()=>document.querySelector('vyp-ha-tabs')!.state.selected==='tasks');
    assert.equal(await browserPage.getByRole('link',{name:'Tasks',exact:true}).getAttribute('aria-current'),'page');
    assert.equal(new URL(browserPage.url()).hash,'','Canceled native link must not change location');
    await mkdir(resolve(root,'test-results'),{recursive:true});
    await browserPage.locator('vyp-ha-tabs').screenshot({path:resolve(root,'test-results/packed-navigation-light.png')});
    await browserPage.evaluate(async()=>{
      const element=document.querySelector('vyp-ha-tabs')!;
      element.state={kind:'panels',label:'Secciones del hogar',selected:'overview',items:[{id:'overview',label:'Resumen',disabled:false,href:null},{id:'tasks',label:'Tareas',disabled:false,href:null}]};
      const content=document.createElement('button'); content.slot='tasks'; content.textContent='Nueva tarea'; element.append(content);
      document.documentElement.lang='es';
      element.style.cssText='--primary-text-color:rgb(235,235,235);--secondary-text-color:rgb(189,189,189);--card-background-color:rgb(20,20,20);--divider-color:rgb(66,66,66);--primary-color:rgb(3,169,244);--error-color:#f28b82';
      await element.updateComplete;
    });
    await browserPage.getByRole('tab',{name:'Resumen',exact:true}).focus();
    await browserPage.keyboard.press('End');
    assert.equal(await browserPage.getByRole('tab',{name:'Tareas',exact:true}).evaluate(element=>element.matches(':focus-visible')),true);
    await browserPage.keyboard.press('Enter');
    assert.equal(await browserPage.getByRole('tabpanel',{name:'Tareas',exact:true}).isVisible(),true);
    assert.equal(await browserPage.getByRole('button',{name:'Nueva tarea',exact:true}).isVisible(),true);
    await browserPage.locator('vyp-ha-tabs').screenshot({path:resolve(root,'test-results/packed-panels-dark-es.png')});
    const textbox=browserPage.getByRole('textbox',{name:'Task name',exact:true});
    assert.equal(await textbox.getAttribute('inputmode'),'numeric');
    assert.equal(await textbox.inputValue(),'Kitchen');await textbox.fill('');await browserPage.getByRole('button',{name:'Save task',exact:true}).click();
    assert.equal(await textbox.getAttribute('aria-invalid'),'true');assert.equal(await browserPage.getByText('Enter a value.',{exact:true}).isVisible(),true);
    assert.equal(await browserPage.locator('form').getAttribute('data-submitted'),null);
    await textbox.fill('00036000291452');await textbox.press('Enter');
    await browserPage.waitForFunction(()=>document.querySelector('form')!.dataset.submitted!==undefined);
    assert.deepEqual(JSON.parse((await browserPage.locator('form').getAttribute('data-submitted'))!),[['task','00036000291452'],['action','save']]);
    await browserPage.getByRole('button',{name:'Reset task',exact:true}).click();await browserPage.waitForFunction(()=>document.querySelector('vyp-ha-field')!.value==='Kitchen');assert.equal(await textbox.inputValue(),'Kitchen');
    await browserPage.evaluate(async()=>{
      const field=document.querySelector<HaTextField>('vyp-ha-field')!;
      document.body.style.backgroundColor='rgb(20,20,20)';
      field.state={...field.state,label:'Nombre de la tarea',description:'Un nombre para esta tarea.',requiredMessage:'Introduce un valor.'};
      field.style.cssText='--primary-text-color:rgb(235,235,235);--secondary-text-color:rgb(189,189,189);--card-background-color:rgb(20,20,20);--divider-color:rgb(66,66,66);--primary-color:rgb(3,169,244);--error-color:#f28b82';
      await field.updateComplete;field.disabled=true;
      if([...new FormData(field.form!)].length!==0)throw Error('Disabled field must be absent from submission');field.disabled=false;
    });
    assert.equal(await browserPage.getByRole('textbox',{name:'Nombre de la tarea',exact:true}).inputValue(),'Kitchen');
    await browserPage.locator('vyp-ha-field').screenshot({path:resolve(root,'test-results/packed-field-dark-es.png')});
    assert.deepEqual(errors,[]);
    const packedBrowser={engine:'chromium',version:browser.version(),compiledClient:true,navigation:true,panels:true,textField:{controlledInput:true,nativeSubmitter:true,requiredValidation:true,reset:true,disabledSubmission:true},runtimeSpanishAndTheme:true,reducedMotion:true,consoleErrors:errors};
    await mkdir(resolve(root, 'test-results'), {recursive:true});
    await writeFile(resolve(root, 'test-results/packed-contract.json'), JSON.stringify({scope:'Core data and real browser controls, including the separate multiline textarea; four framework bindings, Lit and SSR are recorded separately; application adoption remains required',sha256:digest(first),bytes:first.byteLength,reproducible:true,cleanOfflineInstall:true,frozenRuntimeLock:true,isolatedMetadataCache:true,negativeWithoutLockRejected:true,compiledWithoutDomTypes:true,serverImport:true,packedBrowser},null,2)+'\n');
    const navigationIcons=await exerciseInstalledNavigationIcons(browserPage);
    const navigationOverflow=await exerciseInstalledNavigationOverflow(browserPage);
    await writeFile(resolve(root,'test-results/packed-navigation-overflow.json'),JSON.stringify(navigationOverflow,null,2)+'\n');
    await writeFile(resolve(root,'test-results/packed-navigation-icons.json'),JSON.stringify(navigationIcons,null,2)+'\n');
    const checkbox=await exerciseInstalledCheckbox(browserPage);
    await writeFile(resolve(root,'test-results/packed-checkbox.json'),JSON.stringify(checkbox,null,2)+'\n');
    const select=await exerciseInstalledSelect(browserPage);
    const touchPage=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    let touchSelect;
    try{
      await touchPage.goto(browserPage.url());await touchPage.waitForFunction(()=>Boolean(customElements.get('vyp-ha-select')));
      touchSelect=await exerciseInstalledLongSelect(touchPage,true);
    }finally{await touchPage.close();}
    await writeFile(resolve(root,'test-results/packed-select.json'),JSON.stringify({...select,touchSelect},null,2)+'\n');
    const dialog=await exerciseInstalledDialog(browserPage);
    await writeFile(resolve(root,'test-results/packed-dialog.json'),JSON.stringify(dialog,null,2)+'\n');
    const card=await exerciseInstalledCard(browserPage);
    await writeFile(resolve(root,'test-results/packed-card.json'),JSON.stringify(card,null,2)+'\n');
    const layout=await exerciseInstalledLayout(browserPage);
    await writeFile(resolve(root,'test-results/packed-layout.json'),JSON.stringify(layout,null,2)+'\n');
    const feedback=await exerciseInstalledFeedback(browserPage);
    await writeFile(resolve(root,'test-results/packed-feedback.json'),JSON.stringify(feedback,null,2)+'\n');
    const textArea=await exerciseInstalledTextArea(browserPage);
    await writeFile(resolve(root,'test-results/packed-textarea.json'),JSON.stringify(textArea,null,2)+'\n');
    const readonlyField=await exerciseReadonlyField(browserPage);
    await writeFile(resolve(root,'test-results/packed-readonly-field.json'),JSON.stringify(readonlyField,null,2)+'\n');
    const implicitSubmit=await exerciseInstalledImplicitSubmit(browserPage);
    await writeFile(resolve(root,'test-results/packed-implicit-submit.json'),JSON.stringify(implicitSubmit,null,2)+'\n');
    const coreButton=await exerciseCoreButton(browserPage,root);
    await writeFile(resolve(root,'test-results/packed-button.json'),JSON.stringify(coreButton,null,2)+'\n');
    await browserPage.goto('http://127.0.0.1:'+address.port+'/lit-textarea.html');
    const litTextArea=await exerciseInstalledLitTextArea(browserPage);
    assert.deepEqual(errors,[]);
    await writeFile(resolve(root,'test-results/packed-lit-textarea.json'),JSON.stringify(litTextArea,null,2)+'\n');
    const origin='http://127.0.0.1:'+address.port;
    const foundation=await exerciseInstalledFoundation(root,consumer,browser,origin);
    await writeFile(resolve(root,'test-results/packed-foundation.json'),JSON.stringify(foundation,null,2)+'\n');
    await exerciseInstalledAppearance(root,consumer,browser);
    await browserPage.goto(origin+'/visibility.html');
    await browserPage.getByRole('button',{name:'Add condition',exact:true}).press('Enter');
    await browserPage.getByRole('menuitem',{name:'Entity state',exact:true}).click();
    const condition=browserPage.getByRole('button',{name:'Entity state',exact:true});
    await condition.waitFor();
    assert.equal(await condition.getAttribute('aria-expanded'),'true');
    assert.equal(await browserPage.getByRole('textbox',{name:'Desired state'}).inputValue(),'on');
    await browserPage.getByRole('textbox',{name:'Desired state'}).fill('pending');
    const group=browserPage.getByRole('button',{name:'And',exact:true});
    await group.click();
    const disclosureMotion=await group.evaluate(button=>{
      const content=(button.getRootNode() as ShadowRoot).querySelector<HTMLElement>('[part=content]')!;
      return {duration:getComputedStyle(content).transitionDuration,height:content.style.height};
    });
    assert.deepEqual(disclosureMotion,{duration:'0s',height:'auto'});
    const source=await browserPage.getByRole('button',{name:'Move · Entity state',exact:true}).boundingBox();
    const receivingEditor=browserPage.locator('vyp-ha-visibility-editor > vyp-ha-visibility-editor');
    const destination=await receivingEditor.getByRole('button',{name:'Add condition',exact:true}).boundingBox();
    assert.ok(source&&destination);
    await browserPage.mouse.move(source.x+source.width/2,source.y+source.height/2);
    await browserPage.mouse.down();
    await browserPage.mouse.move(destination.x+destination.width/2,destination.y+destination.height/2,{steps:10});
    await receivingEditor.locator('[data-visibility-drop]').waitFor();
    assert.ok((await receivingEditor.locator('.drop-slot:not([hidden])').boundingBox())!.height>0);
    await browserPage.mouse.up();
    assert.equal(await receivingEditor.getByRole('textbox',{name:'Desired state'}).inputValue(),'pending');
    await writeFile(resolve(root,'test-results/packed-visibility.json'),JSON.stringify({
      publicRegistration:true, domFreeContract:true, domFreeLiveConditions:true, keyboardAdd:true, controlledRow:true, projection:true, controlledTreeDrop:true,
      rowSizedPreview:true, reducedMotionDisclosure:disclosureMotion,
    },null,2)+'\n');
    assert.deepEqual(errors,[]);
    await browserPage.close();
    return {sourceRevision,sourceLockSha256:digest(sourceLockBytes),cohort,artifacts,toolchain,browser,consumer,origin};
  };
  try {
    let verifiedCore:Awaited<ReturnType<typeof qualifyCore>>|undefined;
    await t.test('reproducible archives and installed core consumers',{timeout:180_000},async phase=>{
      const core=await qualifyCore(phase.signal);
      phase.signal.throwIfAborted();
      verifiedCore=core;
    });
    if(!verifiedCore)return;
    const {sourceRevision,sourceLockSha256,cohort,artifacts,toolchain,browser:coreBrowser,consumer,origin}=verifiedCore;
    let referenceConsumersQualified=false;
    await t.test('installed reference pages and independent component registrations',{timeout:240_000},async phase=>{
      const coreArchiveSha256=cohort.find(item=>item.coordinate==='@vypdev/ha-ui')!.sha256;
      await exerciseReferencePages(root,consumer,coreBrowser,origin,{sourceRevision,coreArchiveSha256});
      phase.signal.throwIfAborted();
      const coexistence=await exerciseInstalledCoexistence(root,consumer,coreBrowser,origin);
      phase.signal.throwIfAborted();
      await writeFile(resolve(root,'test-results/packed-coexistence.json'),JSON.stringify(coexistence,null,2)+'\n');
      phase.signal.throwIfAborted();
      referenceConsumersQualified=true;
    });
    if(!referenceConsumersQualified)return;
    await server?.close();server=undefined;
    await t.test('installed framework consumers and final archive identity',{timeout:180_000},async phase=>{
      const frameworks=await exerciseFrameworks(root,scratch,coreBrowser);
      phase.signal.throwIfAborted();
      await writeFile(resolve(root,'test-results/packed-frameworks.json'),JSON.stringify({scope:'Navigation, single-line fields, multiline textarea, buttons, checkboxes, typed selects, native dialogs, cards, layout and feedback with four framework bindings; SSR is recorded separately and application adoption remains required',frameworks},null,2)+'\n');
      const candidate=sourceRevision!==null&&sourceRevision===await pristineRevision()?captureCandidate({sourceRevision,lockSha256:sourceLockSha256,artifacts}):null;
      if(candidate)verifyCandidate(candidate,{sourceRevision:candidate.sourceRevision,lockSha256:sourceLockSha256},coordinate=>artifacts.find(artifact=>artifact.coordinate===coordinate)?.bytes);
      await writeFile(resolve(root,'test-results/packed-cohort.json'),JSON.stringify({scope:'Unpublished navigation, fields, multiline textarea, buttons, checkboxes, binary Switch, typed selects, dialogs, cards, layout and feedback with four framework bindings; no registry publication or full capability acceptance',cohort,reproducible:true,toolchain,sourceLockSha256,candidate},null,2)+'\n');
      await mkdir(resolve(root,'test-results/packages'),{recursive:true});
      for(const file of (await readdir(join(scratch,'pack-1'))).filter(name=>name.endsWith('.tgz')))await writeFile(resolve(root,'test-results/packages',file),await readFile(join(scratch,'pack-1',file)));
      phase.signal.throwIfAborted();
      passed=true;installedCohortQualified=true;
    });
  } finally {
    await browser?.close(); await server?.close();
    if (passed) await rm(scratch, {recursive:true});
    else console.error('Failed packed-consumer fixture retained at '+scratch);
  }
});

// Every family consumes the same verified archives. A visual failure in one
// family must still leave the other families' results available for review.
function installedFamily(name:string, qualify:()=>Promise<unknown>, timeout=180_000){
  test(name,{timeout},async()=>{
    assert.equal(installedCohortQualified,true,'The base phase must verify the installed archives first');
    await qualify();
  });
}

installedFamily('the installed binary switch matches independent original HA states in three engines',()=>qualifyPackedSwitch(root));
installedFamily('the installed native icon button matches independent original HA states in three engines',()=>qualifyPackedIconButton(root));
installedFamily('installed independent radios match original HA in three engines',()=>qualifyPackedRadio(root,'radio'));
installedFamily('installed radio groups match original HA in three engines',()=>qualifyPackedRadio(root,'radio-group'));
installedFamily('installed interactive rows match independent original HA in three engines',()=>qualifyPackedInteractiveList(root,'interactive-row'));
installedFamily('installed interactive lists match independent original HA in three engines',()=>qualifyPackedInteractiveList(root,'list'));
installedFamily('installed tooltip matches independent original HA and native descriptions in three engines',()=>qualifyPackedTooltip(root));
// Run 47326818126 produced the full menu receipt after the shared three-minute deadline.
installedFamily('installed menu matches independent HA command/link surfaces and native focus in three engines',()=>qualifyPackedMenu(root),360_000);
installedFamily('installed expansion matches independent HA surfaces with a real controlled native disclosure',()=>qualifyPackedExpansion(root));
// Hosted run 47711833626 hit the four-minute limit while running the Chip visual matrix.
installedFamily('installed public chips match independent original HA and controlled native intents',()=>qualifyPackedChip(root),360_000);
installedFamily('installed public badges match independent original HA and native command/status semantics',()=>qualifyPackedBadge(root));
installedFamily('installed settings rows match independent original HA without replacing projected controls',()=>qualifyPackedSettings(root));
installedFamily('installed progress matches independent original HA and exposes controlled accessible values',()=>qualifyPackedProgress(root));
installedFamily('installed sliders match independent original HA and preserve keyboard, pointer and form state',()=>qualifyPackedSlider(root));
installedFamily('installed toasts match independent original HA and preserve live recovery and dismissal',()=>qualifyPackedToast(root),240_000);
