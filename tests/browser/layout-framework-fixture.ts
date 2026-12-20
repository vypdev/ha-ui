import {afterEach,expect,test,vi} from 'vitest';
import {page} from 'vitest/browser';
import {gridState,rowState,type GridState,type RowState} from '../../packages/core/src/layout-contracts.js';
import {registerGrid,registerRow} from '../../packages/core/src/components/layout.js';

import {registerSections,registerSectionsView,registerSectionSizePicker,registerSectionCardEditor,
 type SectionSizeEvent,type SectionCardEditorEvent,type SectionCardTransferEvent,type SectionCreateEvent,type SectionCardsReorderEvent,type SectionsReorderEvent,type SectionsViewPanelChangeEvent} from '../../packages/core/src/components/sections.js';
import {sectionsState, sectionsViewState, sectionSizePickerState, type SectionsState, type SectionsViewState,
  type SectionSizePickerState, sectionCardEditorState, type SectionCardEditorState} from '../../packages/core/src/sections-contracts.js';
import {masonryViewState, type MasonryViewState} from '../../packages/core/src/masonry-contracts.js';
import {registerMasonryView, type HaMasonryView} from '../../packages/core/src/components/masonry-view.js';

export const dashboard = sectionsState({label: 'Dashboard', items: [{id: 'main', columns: 12}]});
export const dashboardView = sectionsViewState({label: 'Household dashboard', items: [{id: 'group', columns: 2}]});

export interface LayoutOptions{dashboard?: SectionsState;view?: SectionsViewState;grid:GridState;row:RowState;project:boolean;onReview:()=>void;
 masonry?: MasonryViewState;
 onCardsReorder?: (event: SectionCardsReorderEvent) => void; onSectionsReorder?: (event: SectionsReorderEvent) => void;
 otherSection?: SectionsState; onTransfer?: (event: SectionCardTransferEvent) => void; onCreate?: (event: SectionCreateEvent) => void;
 sizePicker?: SectionSizePickerState; onSizeRequest?: (event: SectionSizeEvent) => void;
 sidebar?: string; onPanelChange?: (event: SectionsViewPanelChangeEvent) => void;
 editor?: SectionCardEditorState; editorOpen?: boolean; onEditorRequest?: (event: SectionCardEditorEvent) => void;}
type Mount={update(patch:Partial<LayoutOptions>):Promise<void>;unmount():Promise<void>;};

export function layoutAdapterCases(mount:(target:HTMLElement,initial:LayoutOptions)=>Promise<Mount>):void{
 afterEach(()=>document.body.replaceChildren());
 test('binds a separate Masonry view and updates cards without remounting', async () => {
  registerMasonryView();
  const target = document.createElement('main'); document.body.append(target);
  const first = masonryViewState({label: 'Masonry dashboard', items: [{id: 'one', size: 1}, {id: 'two', size: 1}]});
  const app = await mount(target, {grid: gridState({}), row: rowState({label: 'Tasks'}), project: false, onReview: vi.fn(), masonry: first});
  try {
   const host = target.querySelector('vyp-ha-masonry-view') as HaMasonryView;
   await host.updateComplete;
   expect(host.state).toEqual(first);
   expect(host.hasAttribute('state')).toBe(false);
   expect(host.querySelectorAll('[slot]').length).toBe(2);
   await expect.element(page.getByRole('group', {name: 'Masonry dashboard'})).toBeVisible();
   const next = masonryViewState({label: 'Updated Masonry', items: [{id: 'one', size: 1, hidden: true}, {id: 'two', size: 2}]});
   await app.update({masonry: next}); await host.updateComplete;
   expect(target.querySelector('vyp-ha-masonry-view')).toBe(host);
   expect(host.state).toEqual(next);
   expect(host.shadowRoot!.querySelectorAll('.card').length).toBe(1);
  } finally {await app.unmount();}
  expect(target.querySelector('vyp-ha-masonry-view')).toBeNull();
 });
 test('projects native row controls into a responsive grid and updates typed state without remounting',async()=>{
  registerGrid();registerRow();registerSections();registerSectionsView();const target=document.createElement('main'),onReview=vi.fn();target.dataset.testid='layout-app';document.body.append(target);
  const app=await mount(target,{grid:gridState({label:'Tasks'}),row:rowState({label:'Household supplies'}),project:false,onReview});
  try{
   const scope=page.getByTestId('layout-app');
   await expect.element(scope.getByRole('region',{name:'Household dashboard',exact:true})).toBeVisible();
   const view=target.querySelector('vyp-ha-sections-view')!;
   await expect.element(scope.getByRole('region',{name:'Dashboard',exact:true})).toBeVisible();
   await app.update({dashboard: sectionsState({...dashboard, label:'Updated dashboard', layout:'masonry'}),
    view: sectionsViewState({...dashboardView,label:'Updated household dashboard',layout:'dense'})});
   await expect.element(scope.getByRole('region',{name:'Updated household dashboard',exact:true})).toBeVisible();
   expect(target.querySelector('vyp-ha-sections-view')).toBe(view);
   expect(view.hasAttribute('state')).toBe(false);
   await expect.element(scope.getByRole('region',{name:'Updated dashboard',exact:true})).toBeVisible();
   await expect.element(scope.getByRole('region',{name:'Tasks'})).toBeVisible();
   await expect.element(scope.getByRole('listitem').getByText('Household supplies')).toBeVisible();
   const grid=target.querySelector('vyp-ha-grid')!,row=target.querySelector('vyp-ha-row')!;
   expect(grid.hasAttribute('state')||row.hasAttribute('state')).toBe(false);
   await app.update({grid:gridState({label:'Today',columns:2,minColumnWidth:150}),row:rowState({label:'Kitchen',description:'Review the list.'}),project:true});
   await expect.element(scope.getByRole('region',{name:'Today'})).toBeVisible();await expect.element(scope.getByText('Review the list.')).toBeVisible();
   await expect.element(scope.getByText('Prep')).toBeVisible();const action=scope.getByRole('button',{name:'Review row'});await action.click();expect(onReview).toHaveBeenCalledTimes(1);
   expect(target.querySelector('vyp-ha-grid')).toBe(grid);expect(target.querySelector('vyp-ha-row')).toBe(row);
   await app.update({project:false});await expect.element(action).not.toBeInTheDocument();
  }finally{await app.unmount();}
  expect(target.querySelector('vyp-ha-grid')).toBeNull();
  expect(target.querySelector('vyp-ha-sections-view')).toBeNull();
 });
 test('forwards the exact sizing request and updates the same controlled picker', async () => {
  registerGrid(); registerRow(); registerSections(); registerSectionsView(); registerSectionSizePicker();
  const target = document.createElement('main');
  document.body.append(target);
  const sizePicker = sectionSizePickerState({});
  const onSizeRequest = vi.fn((event: SectionSizeEvent) => event.preventDefault());
  const app = await mount(target, {grid: gridState({}), row: rowState({label: 'Tasks'}), project: false,
   onReview: vi.fn(), sizePicker, onSizeRequest});
  const picker = target.querySelector('vyp-ha-section-size-picker')!;
  try {
   expect(picker.hasAttribute('state')).toBe(false);
   const precision = page.getByRole('button', {name: 'Precise sizing'});
   await precision.click();
   expect(onSizeRequest).toHaveBeenCalledTimes(1);
   expect(onSizeRequest.mock.calls[0][0].defaultPrevented).toBe(true);
   expect(picker.state.precise).toBe(false);
   const child = document.createElement('div');
   picker.append(child);
   child.dispatchEvent(new CustomEvent('ha-section-size-request', {bubbles: true, composed: true}));
   expect(onSizeRequest).toHaveBeenCalledTimes(1);
   const nextRequest = vi.fn<(event: SectionSizeEvent) => void>();
   await app.update({sizePicker: sectionSizePickerState({...sizePicker, precise: true}), onSizeRequest: nextRequest});
   expect(target.querySelector('vyp-ha-section-size-picker')).toBe(picker);
   await expect.element(precision).toHaveAttribute('aria-pressed', 'true');
   await precision.click();
   expect(nextRequest).toHaveBeenCalledTimes(1);
   expect(nextRequest.mock.calls[0][0].detail.precise).toBe(false);
   await app.update({onSizeRequest: undefined});
   await precision.click();
   expect(nextRequest).toHaveBeenCalledTimes(1);
  } finally {await app.unmount();}
  expect(target.querySelector('vyp-ha-section-size-picker')).toBeNull();
 });
 test('forwards card and section reorder requests once and follows a replacement handler', async () => {
  registerGrid(); registerRow(); registerSections(); registerSectionsView();
  const target = document.createElement('main');
  document.body.append(target);
  const dashboard = sectionsState({items: [{id:'main', reorderLabel:'Move main'}, {id:'more', reorderLabel:'Move more'}]});
  const view = sectionsViewState({items: [{id:'group', reorderLabel:'Move group'}, {id:'other', reorderLabel:'Move other'}]});
  const onCardsReorder = vi.fn<(event: SectionCardsReorderEvent) => void>();
  const onSectionsReorder = vi.fn<(event: SectionsReorderEvent) => void>();
  const nextHandler = vi.fn<(event: SectionCardsReorderEvent) => void>();
  const app = await mount(target, {grid:gridState({}), row:rowState({label:'Tasks'}), project:false, onReview:vi.fn(),
   dashboard, view, onCardsReorder, onSectionsReorder});
  const cardHost = target.querySelector('vyp-ha-sections')!;
  const viewHost = target.querySelector('vyp-ha-sections-view')!;
  const activate = async (first: string, last: string) => {
   await page.getByRole('button', {name:first, exact:true}).click();
   await page.getByRole('button', {name:last, exact:true}).click();
  };
  try {
   await activate('Move main', 'Move more');
   await activate('Move group', 'Move other');
   expect(onCardsReorder.mock.calls.map(([event]) => event.detail.items.map(item => item.id))).toEqual([['more','main']]);
   expect(onSectionsReorder.mock.calls.map(([event]) => event.detail.items.map(item => item.id))).toEqual([['other','group']]);
   const nested = cardHost.querySelector('vyp-ha-grid')!;
   nested.dispatchEvent(new CustomEvent('ha-section-cards-reorder-request', {bubbles:true, composed:true}));
   nested.dispatchEvent(new CustomEvent('ha-sections-reorder-request', {bubbles:true, composed:true}));
   expect(onCardsReorder).toHaveBeenCalledTimes(1);
   expect(onSectionsReorder).toHaveBeenCalledTimes(1);
   await app.update({onCardsReorder: nextHandler, onSectionsReorder: undefined,
    dashboard: sectionsState({...dashboard, items:onCardsReorder.mock.lastCall![0].detail.items})});
   await activate('Move more', 'Move main');
   await activate('Move other', 'Move group');
   expect(cardHost.state.items.map(item => item.id)).toEqual(['more','main']);
   expect(viewHost.state.items.map(item => item.id)).toEqual(['group','other']);
   expect(nextHandler.mock.calls.map(([event]) => event.detail.items.map(item => item.id))).toEqual([['main','more']]);
   expect(onCardsReorder).toHaveBeenCalledTimes(1);
   expect(onSectionsReorder).toHaveBeenCalledTimes(1);
  } finally {await app.unmount();}
 });
 test('forwards a card transfer once through the view and accepts fresh state from the app', async () => {
  registerSections(); registerSectionsView(); registerGrid(); registerRow();
  const target = document.createElement('main');
  document.body.append(target);
  const view = sectionsViewState({items:[{id:'group',transferLabel:'Add to group'},{id:'other',transferLabel:'Add to other'}]});
  const moving = {id:'main',reorderLabel:'Move main'};
  const dashboard = sectionsState({items:[moving]});
  const otherSection = sectionsState({});
  const onTransfer = vi.fn((event: SectionCardTransferEvent) => event.preventDefault());
  const app = await mount(target, {grid:gridState({}), row:rowState({label:'Tasks'}), project:false, onReview:vi.fn(),
   view, dashboard, otherSection, onTransfer});
  const viewHost = target.querySelector('vyp-ha-sections-view')!;
  const [a, b] = viewHost.querySelectorAll('vyp-ha-sections');
  const activate = async (target: string) => {
   await page.getByRole('button',{name:'Move main',exact:true}).click();
   await page.getByRole('button',{name:target,exact:true}).click();
  };
  try {
   await activate('Add to other');
   expect(onTransfer).toHaveBeenCalledTimes(1);
   expect(onTransfer.mock.lastCall![0].defaultPrevented).toBe(true);
   expect(onTransfer.mock.lastCall![0].detail).toEqual({cardId:'main',fromSectionId:'group',toSectionId:'other',beforeCardId:null});
   b.dispatchEvent(new CustomEvent('ha-section-card-transfer-request',{bubbles:true,composed:true}));
   expect(onTransfer).toHaveBeenCalledTimes(1);
   const next = vi.fn<(event:SectionCardTransferEvent) => void>();
   await app.update({onTransfer: next});
   await activate('Add to other');
   expect(next).toHaveBeenCalledTimes(1);
   expect(next.mock.lastCall![0].target).toBe(viewHost);
   await app.update({dashboard: sectionsState({}), otherSection: sectionsState({items:[moving]}), onTransfer: undefined});
   await activate('Add to group');
   expect(next).toHaveBeenCalledTimes(1);
   expect(a.state.items).toHaveLength(0);
   expect(b.state.items[0].id).toBe('main');
  } finally {await app.unmount();}
 });
 test('forwards only its own compact panel changes and retains the projected draft', async () => {
  registerGrid(); registerRow(); registerSections(); registerSectionsView();
  const target = document.createElement('main');
  target.style.width = '390px';
  document.body.append(target);
  const view = sectionsViewState({...dashboardView, sidebar: {slot: 'side', contentLabel: 'Content', sidebarLabel: 'Sidebar'}});
  const first = vi.fn<(event: SectionsViewPanelChangeEvent) => void>();
  const app = await mount(target, {grid:gridState({}), row:rowState({label:'Tasks'}), project:false, onReview:vi.fn(), view, sidebar:'side', onPanelChange:first});
  const host = target.querySelector('vyp-ha-sections-view')!;
  try {
   const content = page.getByRole('radio', {name:'Content', exact:true});
   const side = page.getByRole('radio', {name:'Sidebar', exact:true});
   const projected = target.querySelector<HTMLInputElement>('[aria-label="Sidebar test draft"]')!;
   expect(projected).not.toBeNull();
   projected.value = 'Draft';
   projected.dispatchEvent(new CustomEvent('ha-sections-view-panel-change',{bubbles:true,composed:true,detail:{panel:'sidebar'}}));
   expect(first).not.toHaveBeenCalled();
   await side.click();
   expect(first.mock.calls.map(([event]) => [event.target,event.detail.panel])).toEqual([[host,'sidebar']]);
   await expect.element(content).toHaveAttribute('aria-checked','true');
   const next = vi.fn<(event: SectionsViewPanelChangeEvent) => void>();
   await app.update({onPanelChange:next,view:{...view,sidebar:{...view.sidebar!,activePanel:'sidebar'}}});
   await expect.element(side).toHaveAttribute('aria-checked','true');
   await content.click();
   expect(next.mock.calls.map(([event])=>event.detail.panel)).toEqual(['content']);
   await app.update({onPanelChange:undefined});
   await content.click();
   expect(next).toHaveBeenCalledTimes(1);
   expect(target.querySelector('[aria-label="Sidebar test draft"]')).toBe(projected);
   expect(projected.value).toBe('Draft');
  } finally {await app.unmount();}
 });
 test('forwards only its own creation requests and preserves their cancelability', async () => {
  registerGrid(); registerRow(); registerSections(); registerSectionsView();
  const target = document.createElement('main');
  document.body.append(target);
  const view = sectionsViewState({items: [{id:'group',transferLabel:'Add to group'}],
   createSection: {label:'Create section',dropLabel:'Move to a new section'}});
  const dashboard = sectionsState({items: [{id:'main',reorderLabel:'Move main'}]});
  const request = vi.fn((event: SectionCreateEvent) => event.preventDefault());
  const app = await mount(target, {grid:gridState({}), row:rowState({label:'Tasks'}), project:false, onReview:vi.fn(),
   dashboard, view, onCreate:request});
  const host = target.querySelector('vyp-ha-sections-view')!;
  try {
   await page.getByRole('button',{name:'Create section',exact:true}).click();
   expect(request.mock.lastCall?.[0].detail).toEqual({type:'empty'});
   const next = vi.fn<(event: SectionCreateEvent) => void>();
   await app.update({onCreate:next});
   await page.getByRole('button',{name:'Move main',exact:true}).click();
   await page.getByRole('button',{name:'Move to a new section',exact:true}).click();
   expect(next.mock.calls.map(([event]) => [event.target, event.detail])).toEqual([[host,
    {type:'card',cardId:'main',fromSectionId:'group'}]]);
   host.querySelector('vyp-ha-sections')!.dispatchEvent(new CustomEvent('ha-section-create-request',{bubbles:true,composed:true}));
   expect(next).toHaveBeenCalledTimes(1);
   expect(request.mock.lastCall?.[0].defaultPrevented).toBe(true);
   await app.update({onCreate:undefined});
   await page.getByRole('button',{name:'Create section',exact:true}).click();
   expect(request).toHaveBeenCalledTimes(1);
   expect(next).toHaveBeenCalledTimes(1);
  } finally {await app.unmount();}
 });
 test('projects and updates the editor while keeping close requests controlled', async () => {
  registerGrid(); registerRow(); registerSections(); registerSectionsView(); registerSectionCardEditor();
  const target = document.createElement('main');
  document.body.append(target);
  const editor = sectionCardEditorState({title: 'Configure tile'});
  const request = vi.fn((event: SectionCardEditorEvent) => event.preventDefault());
  const app = await mount(target, {grid: gridState({}), row: rowState({label: 'Tasks'}), project: false,
   onReview: vi.fn(), editor, editorOpen: true, onEditorRequest: request});
  const host = target.querySelector('vyp-ha-section-card-editor')!;
  try {
   const dialog = page.getByRole('dialog', {name: 'Configure tile'});
   await expect.element(page.getByText('Configure card fields')).toBeVisible();
   await expect.element(page.getByText('Tile preview')).toBeVisible();
   await page.getByRole('button', {name: 'Cancel', exact: true}).click();
   expect(request.mock.lastCall?.[0].defaultPrevented).toBe(true);
   expect(host.open).toBe(true);
   const nested = host.querySelector('[slot=configuration]')!;
   nested.dispatchEvent(new CustomEvent('ha-section-card-editor-request', {bubbles: true, composed: true}));
   expect(request).toHaveBeenCalledTimes(1);
   await app.update({editorOpen: false, onEditorRequest: undefined});
   await expect.element(dialog).not.toBeInTheDocument();
   expect(target.querySelector('vyp-ha-section-card-editor')).toBe(host);
   await app.update({editorOpen: true});
   await page.getByRole('button', {name: 'Cancel', exact: true}).click();
   expect(request).toHaveBeenCalledTimes(1);
  } finally {await app.unmount();}
  expect(target.querySelector('vyp-ha-section-card-editor')).toBeNull();
 });
}
