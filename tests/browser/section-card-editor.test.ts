import {parse as parseYaml} from 'yaml';
import {afterEach, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerSections, registerSectionCardEditor, type SectionCardEditorEvent} from '../../packages/core/src/components/sections.js';
import {registerField} from '../../packages/core/src/components/field.js';
import {registerButtonToggleGroup} from '../../packages/core/src/components/button-toggle-group.js';
import {registerTile, registerTileFeatures, type HaTile} from '../../packages/core/src/components/dashboard.js';
import {registerFavoriteColors} from '../../packages/core/src/components/favorite-colors.js';
import {registerCoverControls} from '../../packages/core/src/components/cover-controls.js';
import {registerExpansion} from '../../packages/core/src/components/expansion.js';
import {registerPicker} from '../../packages/core/src/components/picker.js';
import {registerSelect} from '../../packages/core/src/components/select.js';
import {registerMenu} from '../../packages/core/src/components/menu.js';
import {registerSlider} from '../../packages/core/src/components/slider.js';
import {registerNumberField} from '../../packages/core/src/components/number-field.js';
import {registerCheckbox} from '../../packages/core/src/components/checkbox.js';
import {registerRadioGroup, type HaRadioGroup} from '../../packages/core/src/components/radio-group.js';
import {registerTimeField} from '../../packages/core/src/components/time-field.js';
import {registerTextArea} from '../../packages/core/src/components/textarea.js';
import {screenQueries} from '../../stories/tile-visibility-context.js';
import {registerVisibilityEditor,type HaVisibilityEditor} from '../../packages/core/src/components/visibility.js';
import {renderTileVisibility} from '../../stories/tile-visibility.js';
import {html, nothing, render} from 'lit';
import {sectionCardEditorState} from '../../packages/core/src/sections-contracts.js';
import {tileState} from '../../packages/core/src/dashboard-contracts.js';
import {renderCardEditor} from '../../stories/section-card-editor.example.js';
import {initialArgs} from '../../stories/sections.example.js';
import {initialConfiguration, renderConfiguredTile, type TilePreview} from '../../stories/tile-configuration.js';

registerSectionCardEditor();
registerField();
registerButtonToggleGroup();
registerTile();
registerTileFeatures();
registerFavoriteColors();
registerCoverControls();
registerExpansion();
registerPicker();
registerSelect();
registerMenu();
registerSlider();
registerNumberField();
registerCheckbox();
registerRadioGroup();
registerTimeField();
registerTextArea();
registerVisibilityEditor();
registerSections();
afterEach(() => document.body.replaceChildren());

it('lays out inline Tile features in the same one, two, and wide rows as Home Assistant', async () => {
  const viewport = [window.innerWidth, window.innerHeight] as const;
  try {
    for (const [width, height] of [[390, 723], [412, 828], [412, 514]] as const) {
      await page.viewport(width, height);
      const holder = document.createElement('div');
      holder.style.cssText = 'inline-size:calc(100% - 32px);margin-inline:16px';
      document.body.append(holder);
      const feature = (id: number) => html`<div data-feature=${id} style="block-size:42px;background:#ddd"></div>`;
      const show = (position: 'bottom' | 'inline', count: number, dir = 'ltr') => render(html`
        <vyp-ha-tile dir=${dir} .state=${tileState({id: 'light.example', label: 'Light'})}>
          ${position === 'inline' ? html`<div slot="inline-features" data-feature="0" style="block-size:42px;background:#ddd"></div>` : nothing}
          <vyp-ha-tile-features position=${position}>
            ${Array.from({length: count}, (_, index) => feature(index + 1))}
          </vyp-ha-tile-features>
        </vyp-ha-tile>`, holder);
      show('inline', 3);
      const wrapper = holder.querySelector('vyp-ha-tile-features')!;
      await vi.waitFor(() => expect(wrapper.shadowRoot!.querySelector('slot')?.hasAttribute('data-two')).toBe(true));
      const boxes = () => [...wrapper.children].map(element => element.getBoundingClientRect());
      const inline = holder.querySelector('[slot=inline-features]')!.getBoundingClientRect();
      const [first, second, last] = boxes();
      expect(inline.x).toBe(width === 412 ? 222 : 211);
      expect(inline.width).toBe(width === 412 ? 173 : 162);
      expect(Math.abs(first.y - second.y)).toBeLessThan(1);
      expect(first.x).toBe(28);
      expect(first.width).toBe((width - 88) / 2);
      expect(second.x).toBeGreaterThan(first.right);
      expect(Math.abs(first.width - second.width)).toBeLessThan(20);
      expect(last.y).toBeGreaterThan(first.bottom);
      expect(last.width).toBe(width - 56);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      show('inline', 1);
      await vi.waitFor(() => expect(wrapper.shadowRoot!.querySelector('slot')?.hasAttribute('data-two')).toBe(false));
      expect(boxes()[0].width).toBeGreaterThan(first.width * 2);
      show('bottom', 3);
      await wrapper.updateComplete;
      expect(boxes().every(box => Math.abs(box.width - boxes()[0].width) < 1)).toBe(true);
      expect(boxes()[1].y).toBeGreaterThan(boxes()[0].bottom);
      show('inline', 3, 'rtl');
      await vi.waitFor(() => expect(wrapper.shadowRoot!.querySelector('slot')?.hasAttribute('data-two')).toBe(true));
      expect(boxes()[0].x).toBeGreaterThan(boxes()[1].x);
      holder.remove();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('projects only the first inline feature when there is no below row', () => {
  const holder = document.createElement('div');
  document.body.append(holder);
  const preview: TilePreview = {level: 55, showInfo: false, lastChanged: 0, lastUpdated: 0,
    cover: 'closed', coverPosition: null};
  const first = {type: 'light-brightness' as const};
  const second = {type: 'light-color' as const};
  const show = (features: readonly (typeof first | typeof second)[], featurePosition: 'bottom' | 'inline') =>
    render(renderConfiguredTile({...initialConfiguration, features, featurePosition}, 'en', preview, () => {}), holder);
  show([first], 'inline');
  expect(holder.querySelector('vyp-ha-slider')?.slot).toBe('inline-features');
  expect(holder.querySelector('vyp-ha-tile-features')).toBeNull();
  show([first, second], 'inline');
  expect(holder.querySelector('vyp-ha-tile-features')?.position).toBe('inline');
  expect(holder.querySelector('vyp-ha-tile-features')?.children).toHaveLength(1);
  show([first, second], 'bottom');
  expect(holder.querySelector('vyp-ha-tile-features')?.position).toBe('bottom');
  expect(holder.querySelector('vyp-ha-tile-features')?.children).toHaveLength(2);
  show([], 'bottom');
  expect(holder.querySelector('vyp-ha-tile-features')).toBeNull();
});

async function mount(state: object = {}) {
  const opener = document.createElement('button');
  opener.textContent = 'Open editor';
  document.body.append(opener);
  opener.focus();
  const editor = document.createElement('vyp-ha-section-card-editor');
  for (const slot of ['configuration', 'visibility', 'preview', 'code', 'help']) {
    const field = document.createElement('input');
    field.slot = slot;
    field.setAttribute('aria-label', slot);
    field.value = slot;
    editor.append(field);
  }
  editor.open = true;
  editor.state = sectionCardEditorState({title: 'Tile configuration', ...state});
  document.body.append(editor);
  await editor.updateComplete;
  return {editor, opener};
}

it('places all projected views in one named native modal and preserves their controls across navigation', async () => {
  const {editor, opener} = await mount({codeEnabled: true});
  const dialog = page.getByRole('dialog', {name: 'Tile configuration'});
  const markup = editor.shadowRoot!.querySelector('vyp-ha-dialog')!;
  await expect.element(dialog).toBeVisible();
  expect(markup.shadowRoot!.querySelector('dialog')!.matches(':modal')).toBe(true);
  const config = page.getByRole('tab', {name: 'Configuration'});
  const visibility = page.getByRole('tab', {name: 'Visibility'});
  const layout = page.getByRole('tab', {name: 'Layout'});
  const input = page.getByRole('textbox', {name: 'configuration'});
  const title = page.getByRole('button', {name: 'Tile configuration', exact: true});
  await expect.element(page.getByRole('textbox', {name: 'help'})).toBeVisible();
  await title.click();
  await expect.element(title).toHaveAttribute('aria-pressed', 'true');
  expect(markup.state.width).toBe('full');
  await title.click();
  expect(markup.state.width).toBe('large');
  await input.fill('Unsaved text');
  (config.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(config).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{Enter}');
  await expect.element(visibility).toHaveAttribute('aria-selected', 'true');
  await expect.element(page.getByRole('textbox', {name: 'visibility'})).toBeVisible();
  markup.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyY', shiftKey: true, ctrlKey: true}));
  await expect.element(page.getByRole('textbox', {name: 'code'})).toBeVisible();
  markup.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyY', shiftKey: true, metaKey: true}));
  await expect.element(visibility).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', {name: 'Show code editor'}).click();
  await expect.element(page.getByRole('textbox', {name: 'code'})).toBeVisible();
  await expect.element(page.getByRole('textbox', {name: 'preview'})).toBeVisible();
  await page.getByRole('button', {name: 'Show visual editor'}).click();
  await expect.element(visibility).toHaveAttribute('aria-selected', 'true');
  await config.click();
  await expect.element(input).toHaveValue('Unsaved text');
  await layout.click();
  await expect.element(page.getByRole('switch', {name: 'Use recommended size'})).toBeVisible();
  editor.state = sectionCardEditorState({...editor.state, codeEnabled: false});
  await expect.element(page.getByRole('button', {name: 'Show code editor'})).not.toBeInTheDocument();
  const requests = vi.fn<(event: SectionCardEditorEvent) => void>();
  editor.addEventListener('ha-section-card-editor-request', requests);
  await userEvent.keyboard('{Escape}');
  expect(requests.mock.lastCall?.[0].detail).toEqual({type: 'dialog', action: 'escape'});
  await expect.element(dialog).toBeVisible();
  editor.open = false;
  await expect.element(dialog).not.toBeInTheDocument();
  expect(document.activeElement).toBe(opener);
  editor.open = true;
  await expect.element(config).toHaveAttribute('aria-selected', 'true');
});

it('offers native recommended dimensions and resets auto and full dimensions to their defaults', async () => {
  const {editor} = await mount({initialPanel: 'layout', picker: {columnCount: 48, minRows: 2, autoRows: 3,
    labels: {columns: 'Width', rows: 'Height'}}});
  const request = vi.fn((event: SectionCardEditorEvent) => {
    if (event.detail.type === 'layout') editor.state = sectionCardEditorState({...editor.state, size: event.detail.size, dirty: true});
  });
  editor.addEventListener('ha-section-card-editor-request', request);
  const recommended = page.getByRole('switch', {name: 'Use recommended size'});
  await expect.element(recommended).toHaveAttribute('aria-checked', 'true');
  await expect.element(page.getByRole('slider', {name: 'Width'})).not.toBeInTheDocument();
  // The text portion is also a pointer target, as in the native switch row.
  await page.getByText('Use recommended size', {exact: true}).first().click();
  await expect.element(recommended).toHaveAttribute('aria-checked', 'false');
  expect(request).not.toHaveBeenCalled();
  const width = page.getByRole('slider', {name: 'Width'});
  const height = page.getByRole('slider', {name: 'Height'});
  await page.getByRole('button', {name: 'Precise sizing'}).click();
  (width.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(editor.state.size).toEqual({columns: 7, rows: 2});
  await page.getByRole('button', {name: 'Precise sizing'}).click();
  expect(editor.state.size).toEqual({columns: 9, rows: 2});
  const full = page.getByRole('switch', {name: 'Full width'});
  await full.click();
  await expect.element(width).toHaveAttribute('aria-valuetext', 'Full width');
  await full.click();
  await expect.element(width).toHaveAttribute('aria-valuenow', '6');
  (height.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}');
  const automatic = page.getByRole('switch', {name: 'Fit to content'});
  await automatic.click();
  await expect.element(height).toHaveAttribute('aria-valuetext', 'Fit to content');
  await automatic.click();
  await expect.element(height).toHaveAttribute('aria-valuenow', '2');
  await recommended.click();
  await expect.element(width).not.toBeInTheDocument();
  expect(editor.state.size).toBeNull();
  await recommended.click();
  await expect.element(width).toHaveAttribute('aria-valuenow', '6');
  await recommended.click();
  await expect.element(width).not.toBeInTheDocument();
});

it('filters prevented component requests and ignores switches and code commands that are unavailable', async () => {
  const {editor} = await mount({initialPanel: 'layout', codeEnabled: true, dirty: true, saveDisabled: true,
    size: {columns: 6, rows: 2}});
  const root = editor.shadowRoot!;
  const dialog = root.querySelector('vyp-ha-dialog')!;
  const picker = root.querySelector('vyp-ha-section-size-picker')!;
  const tabs = root.querySelector('vyp-ha-tabs')!;
  const toggle = root.querySelector('vyp-ha-switch')!;
  const requests = vi.fn();
  editor.addEventListener('ha-section-card-editor-request', requests);
  const blocked = (target: EventTarget, name: string, detail?: unknown) => {
    const event = new CustomEvent(name, {bubbles: true, composed: true, cancelable: true, detail});
    event.preventDefault();
    target.dispatchEvent(event);
  };
  blocked(picker, 'ha-section-size-request');
  blocked(toggle, 'ha-switch-request');
  blocked(tabs, 'ha-selection-request', {id: 'visibility'});
  tabs.dispatchEvent(new CustomEvent('ha-selection-request', {detail: {id: 'unknown'}}));
  for (const button of root.querySelectorAll('vyp-ha-button')) blocked(button, 'ha-press-request');
  for (const action of ['scrim', 'confirm']) {
    dialog.dispatchEvent(new CustomEvent('ha-dialog-request', {detail: {action}}));
  }
  for (const keys of [
    {isComposing: true}, {altKey: true}, {shiftKey: false}, {ctrlKey: false}, {code: 'KeyX'},
  ]) dialog.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyY', ctrlKey: true, shiftKey: true, ...keys}));
  const prevented = new KeyboardEvent('keydown', {code: 'KeyY', ctrlKey: true, shiftKey: true, cancelable: true});
  prevented.preventDefault();
  dialog.dispatchEvent(prevented);
  await expect.element(page.getByRole('button', {name: 'Show code editor'})).toBeVisible();
  editor.state = sectionCardEditorState({...editor.state, codeEnabled: false});
  dialog.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyY', ctrlKey: true, shiftKey: true}));
  await expect.element(page.getByRole('tab', {name: 'Layout'})).toHaveAttribute('aria-selected', 'true');
  expect(editor.state.size).toEqual({columns: 6, rows: 2});
  expect(requests).not.toHaveBeenCalled();
});

it('keeps acceptance with the integration and distinguishes pending, disabled and controlled dismissal', async () => {
  const {editor} = await mount({initialPanel: 'layout', size: {columns: 'full', rows: 'auto'},
    picker: {size: {columns: 'full', rows: 'auto'}, autoRows: 4, maxColumns: 9}, guardDismiss: true});
  const dialog = page.getByRole('dialog', {name: 'Tile configuration'});
  const requests = vi.fn((event: SectionCardEditorEvent) => event.preventDefault());
  editor.addEventListener('ha-section-card-editor-request', requests);
  const save = page.getByRole('button', {name: 'Save'});
  await expect.element(save).toHaveAttribute('aria-disabled', 'true');
  const mainDialog = editor.shadowRoot!.querySelector('vyp-ha-dialog')!;
  const nativeConfirm = () => mainDialog.dispatchEvent(new CustomEvent('ha-dialog-request', {detail: {action: 'confirm'}}));
  nativeConfirm();
  await userEvent.keyboard('{Escape}');
  expect(requests).not.toHaveBeenCalled();
  await page.getByRole('switch', {name: 'Full width'}).click();
  expect(requests.mock.lastCall?.[0].detail).toEqual({type: 'layout', size: {columns: 9, rows: 'auto'}});
  await page.getByRole('switch', {name: 'Fit to content'}).click();
  expect(requests.mock.lastCall?.[0].detail).toEqual({type: 'layout', size: {columns: 'full', rows: 4}});
  expect(Object.isFrozen(requests.mock.lastCall?.[0].detail)).toBe(true);
  expect(editor.state.size).toEqual({columns: 'full', rows: 'auto'});
  editor.state = sectionCardEditorState({...editor.state, dirty: true, pending: true});
  await expect.element(save).toHaveAttribute('aria-busy', 'true');
  nativeConfirm();
  expect(requests).toHaveBeenCalledTimes(2);
  editor.state = sectionCardEditorState({...editor.state, pending: false});
  await save.click();
  await expect.element(dialog).toBeVisible();
  expect(requests.mock.lastCall?.[0].detail).toEqual({type: 'dialog', action: 'confirm'});
  expect(requests.mock.lastCall?.[0].defaultPrevented).toBe(true);
  await page.getByRole('button', {name: 'Cancel', exact: true}).click();
  expect(requests.mock.lastCall?.[0].detail).toEqual({type: 'dialog', action: 'cancel'});
  const projected = editor.querySelector('[slot=preview]')!;
  const nestedRequest = new CustomEvent('ha-dialog-request', {detail: {action: 'close'}, bubbles: true, composed: true});
  const untouched = vi.fn();
  editor.addEventListener('ha-dialog-request', untouched);
  projected.dispatchEvent(nestedRequest);
  expect(untouched).toHaveBeenCalledWith(nestedRequest);
  expect(requests).toHaveBeenCalledTimes(4);
  editor.open = false;
  nativeConfirm();
  expect(requests).toHaveBeenCalledTimes(4);
  expect(registerSectionCardEditor()).toBe(customElements.get('vyp-ha-section-card-editor'));
  expect(() => registerSectionCardEditor({get: () => class extends HTMLElement {}} as unknown as CustomElementRegistry)).toThrow();
});

it('keeps the light catalog accessible while allowing exact HA paint in paired references', () => {
  const accessible = renderCardEditor(initialArgs, {globals: {theme: 'light'}});
  const exact = renderCardEditor(initialArgs, {globals: {theme: 'light', haProfile: 'exact'}});
  expect(accessible.querySelector('section')?.getAttribute('data-vyp-ha-profile')).toBe('accessible');
  expect(exact.querySelector('section')?.getAttribute('data-vyp-ha-profile')).toBe('exact');
});

it('uses the editor from a consumer and keeps unsaved projected fields out of the committed preview', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {}}));
  const launch = page.getByRole('button', {name: 'Edit tile'});
  await launch.click();
  const dialog = page.getByRole('dialog', {name: 'Tile card configuration'});
  const content = page.getByRole('button', {name: 'Content', exact: true});
  const custom = page.getByRole('button', {name: 'Custom', exact: true});
  const name = page.getByRole('textbox', {name: 'Name'});
  const clearEntity = page.getByRole('button', {name: 'Clear selection', exact: true});
  await clearEntity.click();
  await expect.element(page.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', {name: 'Entity Select an entity'}).click();
  await page.getByRole('option', {name: /Reading light/u}).click();
  await content.click();
  await custom.click();
  await expect.element(name).toHaveValue('');
  expect(name.element().getAttribute('placeholder')).toBe('Reading light');
  const restoreName = page.getByRole('button', {name: 'Restore default name', exact: true});
  await expect.element(restoreName).not.toBeInTheDocument();
  await name.fill('Porch');
  await expect.element(page.getByText('Porch', {exact: true})).toBeVisible();
  await expect.element(restoreName).toBeVisible();
  await restoreName.click();
  await expect.element(page.getByRole('button', {name: 'Composed', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await expect.element(name).not.toBeInTheDocument();
  await expect.element(restoreName).not.toBeInTheDocument();
  await custom.click();
  await name.fill('Porch');
  await custom.click();
  await expect.element(name).toHaveValue('Porch');
  const composed = page.getByRole('button', {name: 'Composed', exact: true});
  await composed.click();
  await composed.click();
  await custom.click();
  await name.fill('Porch');
  await page.getByRole('tab', {name: 'Visibility'}).click();
  await page.getByRole('button', {name: 'Add condition'}).click();
  await page.getByRole('menuitem', {name: 'Entity state', exact:true}).click();
  await expect.element(page.getByText('Invalid configuration',{exact:true})).toBeVisible();
  await page.getByRole('button', {name: 'Condition actions · Entity state',exact:true}).click();
  await page.getByRole('menuitem', {name: 'Delete',exact:true}).click();
  await page.getByRole('button', {name: 'Show code editor'}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  const draft = parseYaml((code.element() as HTMLTextAreaElement).value);
  await code.fill('{"name":"Porch"}');
  await expect.element(page.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-disabled', 'true');
  await code.fill('{');
  await expect.element(page.getByRole('alert')).toHaveTextContent('Enter a valid configuration for this tile.');
  await expect.element(page.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-disabled', 'true');
  await code.fill(JSON.stringify({...draft, name: 'From code'}));
  await expect.element(page.getByText('From code', {exact: true})).toBeVisible();
  await page.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await launch.click();
  await content.click();
  await custom.click();
  await expect.element(name).toHaveValue('');
  await name.fill('Porch');
  await page.getByRole('button', {name: 'Save'}).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(page.getByText('Porch', {exact: true}).first()).toBeVisible();
});

it('keeps custom name editing available while the entity selection is empty', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {}}));
  await page.getByRole('button', {name: 'Edit tile'}).click();
  await page.getByRole('button', {name: 'Clear selection', exact: true}).click();
  await page.getByRole('button', {name: 'Content', exact: true}).click();
  await page.getByRole('button', {name: 'Custom', exact: true}).click();
  const name = page.getByRole('textbox', {name: 'Name'});
  expect(name.element().getAttribute('placeholder')).toBe('');
  await name.fill('Manual');
  await expect.element(page.getByRole('button', {name: 'Restore default name', exact: true})).toBeVisible();
  await page.getByRole('button', {name: 'Cancel', exact: true}).click();
});

it('previews the draft section width before saving it to the dashboard', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  const dashboard = () => document.querySelector('vyp-ha-sections')!;
  await page.getByRole('button', {name: 'Edit tile'}).click();
  const preview = () => document.querySelector<HaTile>('vyp-ha-section-card-editor [slot=preview] vyp-ha-tile')!;
  const pane = () => document.querySelector('vyp-ha-section-card-editor')!.shadowRoot!.querySelector<HTMLElement>('.preview')!;
  const widthRatio = () => preview().getBoundingClientRect().width / pane().getBoundingClientRect().width;
  await expect.element(page.elementLocator(preview())).toBeVisible();
  expect(widthRatio()).toBeGreaterThan(0.4);
  expect(widthRatio()).toBeLessThan(0.6);
  expect(dashboard().state.items[0].columns).toBe(6);

  await page.getByRole('tab', {name: 'Layout'}).click();
  await page.getByRole('switch', {name: 'Use recommended size'}).click();
  const width = page.getByRole('slider', {name: 'Width'});
  (width.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  await expect.element(width).toHaveAttribute('aria-valuenow', '12');
  expect(widthRatio()).toBeGreaterThan(0.9);
  expect(dashboard().state.items[0].columns).toBe(6);

  await page.getByRole('button', {name: 'Save'}).click();
  expect(dashboard().state.items[0].columns).toBe(12);
  await page.getByRole('button', {name: 'Edit tile'}).click();
  expect(widthRatio()).toBeGreaterThan(0.9);
  await page.getByRole('tab', {name: 'Layout'}).click();
  await page.getByRole('switch', {name: 'Use recommended size'}).click();
  expect(widthRatio()).toBeLessThan(0.6);
  await page.getByRole('button', {name: 'Cancel'}).click();
  expect(dashboard().state.items[0].columns).toBe(12);
});

it('evaluates a nested condition draft and applies visibility only to the saved dashboard', async () => {
  document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{motion:'reduced'}}));
  const launcher=page.getByRole('button',{name:'Edit tile',exact:true});
  const save=page.getByRole('button',{name:'Save',exact:true});
  const dialog=page.getByRole('dialog',{name:'Tile card configuration',exact:true});
  const tileOutside=()=>Array.from(document.querySelectorAll('vyp-ha-tile')).find(tile=>!tile.closest('vyp-ha-section-card-editor'));
  const root=()=>document.querySelector<HaVisibilityEditor>('.tile-visibility > vyp-ha-visibility-editor')!;
  const add=async (label:string,nested=false)=>{
    const panel=nested?root().querySelector('vyp-ha-visibility-editor')!:root();
    const menu=panel.shadowRoot!.querySelector('vyp-ha-menu.add')!;
    await page.elementLocator(menu).getByRole('button',{name:'Add condition',exact:true}).click();
    await page.getByRole('menuitem',{name:label,exact:true}).click();
  };
  await launcher.click();
  await expect.element(page.getByText('No visibility conditions are set')).toBeVisible();
  await add('Numeric entity state');
  const numeric=page.getByRole('button',{name:'Numeric state',exact:true});
  await expect.element(numeric).toHaveAttribute('aria-expanded','true');
  await expect.element(save).toHaveAttribute('aria-disabled','true');
  await expect.element(page.getByRole('combobox',{name:'Attribute',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Entity Select an entity'}).click();
  await page.getByRole('option',{name:/Power meter/u}).click();
  await page.getByRole('combobox',{name:'Attribute',exact:true}).click();
  await page.getByRole('option',{name:'Voltage',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Above',exact:true}).fill('220');
  const below=page.getByRole('spinbutton',{name:'Below',exact:true});
  await below.fill('240');
  await expect.element(page.getByText('Current visibility: Visible',{exact:true})).toBeVisible();
  await page.getByRole('combobox',{name:'Attribute',exact:true}).click();
  await page.getByRole('option',{name:'Entity state',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Above',exact:true}).fill('10');
  await below.fill('30');

  await add('And');
  await add('Entity state',true);
  await page.getByRole('button',{name:'Entity Select an entity'}).click();
  await page.getByRole('option',{name:/Reading light/u}).click();
  await page.getByRole('textbox',{name:'State',exact:true}).fill('on');
  await expect.element(page.getByText('Current visibility: Visible',{exact:true})).toBeVisible();
  await page.getByRole('combobox',{name:'Match',exact:true}).click();
  await page.getByRole('option',{name:'Is not equal to',exact:true}).click();
  await expect.element(page.getByText('Current visibility: Hidden',{exact:true})).toBeVisible();
  expect(tileOutside()).toBeDefined();
  await page.getByRole('button',{name:'Condition actions · And',exact:true}).click();
  await page.getByRole('menuitem',{name:'Move up',exact:true}).click();
  expect(root().state?.rows[0].label).toBe('And');
  await expect.element(below).toHaveValue(30);
  await save.click();
  await expect.element(dialog).not.toBeInTheDocument();
  expect(tileOutside()).toBeUndefined();

  await launcher.click();
  await expect.element(page.getByText('Current visibility: Hidden',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Show code editor',exact:true}).click();
  const input=page.getByRole('textbox',{name:'Card configuration code',exact:true});
  const code=parseYaml((input.element() as HTMLTextAreaElement).value);
  expect(code.visibility[0]).toMatchObject({condition:'and',conditions:[{condition:'state',state_not:'on'}]});
  await input.fill(JSON.stringify({...code,visibility:[]}));
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect.element(dialog).not.toBeInTheDocument();
  expect(tileOutside()).toBeUndefined();
  await launcher.click();
  await page.getByRole('button',{name:'Show code editor',exact:true}).click();
  await input.fill(JSON.stringify({...code,visibility:[]}));
  await save.click();
  await expect.element(dialog).not.toBeInTheDocument();
  expect(tileOutside()).toBeDefined();
});

it('edits numeric entity limits and preserves the optional value template through save and reopen', async () => {
  document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{motion:'reduced'}}));
  const launcher=page.getByRole('button',{name:'Edit tile',exact:true});
  const codeButton=page.getByRole('button',{name:'Show code editor',exact:true});
  const codeField=page.getByRole('textbox',{name:'Card configuration code',exact:true});
  const visualButton=page.getByRole('button',{name:'Show visual editor',exact:true});
  const lower=page.getByRole('radiogroup',{name:'Lower limit',exact:true});
  const upper=page.getByRole('radiogroup',{name:'Upper limit',exact:true});
  const chooseLimit=async (group:typeof lower, label:string, option:string) => {
    const radio=group.getByRole('radio',{name:'Value of an entity',exact:true});
    (radio.element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
    await page.getByRole('button',{name:label+' Select an entity',exact:true}).click();
    await page.getByRole('option',{name:option,exact:true}).click();
  };
  await launcher.click();
  await page.getByRole('button',{name:'Add condition',exact:true}).click();
  await page.getByRole('menuitem',{name:'Numeric entity state',exact:true}).click();
  await page.getByRole('button',{name:'Entity Select an entity'}).click();
  await page.getByRole('option',{name:/Power meter/u}).click();
  await chooseLimit(lower,'Above','Reading floor');
  await chooseLimit(upper,'Below','Reading ceiling');
  await lower.getByRole('radio',{name:'Value of an entity',exact:true}).click();
  await expect.element(page.getByRole('button',{name:'Above Reading floor',exact:true})).toBeVisible();
  await expect.element(page.getByText('Current visibility: Visible',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Enable testing',exact:true}).click();
  const result=page.getByRole('status',{name:'Condition result',exact:true});
  await expect.element(result).toHaveTextContent('Condition passes');
  const template=page.getByRole('textbox',{name:'Template value',exact:true});
  await expect.element(template).toHaveAttribute('aria-required','false');
  const value_template='{{ state.state | float + 2.5 }}';
  await template.fill(value_template);
  await expect.element(result).toHaveTextContent('This expression is evaluated in Home Assistant.');
  await page.getByRole('button',{name:'Disable testing',exact:true}).click();
  await expect.element(result).not.toBeInTheDocument();

  await codeButton.click();
  const configuration=parseYaml((codeField.element() as HTMLTextAreaElement).value);
  const condition={condition:'numeric_state',entity_id:'sensor.power',above:'input_number.fixture_floor',
    below:'input_number.fixture_ceiling',value_template};
  expect(configuration.visibility).toEqual([condition]);
  const imported={...condition,above:'sensor.custom_limit'};
  await codeField.fill(JSON.stringify({...configuration,visibility:[imported]}));
  await visualButton.click();
  await page.getByRole('button',{name:'Numeric state',exact:true}).click();
  await expect.element(page.getByRole('button',{name:'Above sensor.custom_limit',exact:true})).toBeVisible();
  const fixed=lower.getByRole('radio',{name:'Fixed number',exact:true});
  (fixed.element() as HTMLElement).focus();
  await userEvent.keyboard(' ');
  await page.getByRole('spinbutton',{name:'Above',exact:true}).fill('20');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await launcher.click();
  await codeButton.click();
  expect(parseYaml((codeField.element() as HTMLTextAreaElement).value).visibility).toEqual([{...condition,above:20}]);
});

it('keeps projected requests local and shows unknown readings or untranslated attribute identifiers',async()=>{
  const target=document.createElement('main');
  document.body.append(target);
  const changed=vi.fn();
  render(renderTileVisibility({locale:'en',freshId:'test-next',update:changed,
    rules:[{id:'one',expanded:true,condition:'numeric_state',entity_id:'sensor.missing',attribute:null,above:0,below:null},
      {id:'two',expanded:true,condition:'numeric_state',entity_id:'sensor.power',attribute:'amperage',above:0,below:null},
      {id:'three',expanded:true,condition:'template',value_template:'{{ true }}',testing:true}],
    readings:{'sensor.power':{state:'21.5',attributes:{amperage:4.2}}},
  }),target);
  await expect.element(page.getByText('Current visibility: Unknown',{exact:true})).toBeVisible();
  await expect.element(page.getByRole('status',{name:'Template result',exact:true}))
    .toHaveTextContent('Home Assistant is needed to evaluate this expression.');
  const second=target.querySelector('[slot=condition-two]')!;
  expect(second.querySelector('vyp-ha-select')!.shadowRoot!.querySelector('[part=value]')!.textContent).toBe('amperage');
  second.dispatchEvent(new CustomEvent('ha-visibility-request',{
    detail:{type:'remove',id:'two'}, bubbles:true, composed:true,
  }));
  expect(changed).not.toHaveBeenCalled();
});

it('edits screen, viewer, location and time through the same visibility draft', async () => {
  document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{motion:'reduced'}}));
  await page.getByRole('button',{name:'Edit tile',exact:true}).click();
  const add=async (label:string)=>{
    await page.getByRole('button',{name:'Add condition',exact:true}).click();
    await page.getByRole('menuitem',{name:label,exact:true}).click();
  };
  const visibility = (value:string) => page.getByText('Current visibility: '+value,{exact:true});
  const activate = async (control:ReturnType<typeof page.getByRole>) => {
    await expect.element(control).toBeVisible();
    (control.element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
  };
  const save = page.getByRole('button',{name:'Save',exact:true});
  await add('Screen');
  await expect.element(visibility('Hidden')).toBeVisible();
  const names = ['Mobile','Tablet (min: 768px)','Desktop (min: 1024px)','Wide (min: 1280px)'];
  const screen = page.getByRole('checkbox',{name:names[screenQueries.findIndex(query => matchMedia(query).matches)],exact:true});
  await activate(screen);
  await expect.element(visibility('Visible')).toBeVisible();
  await activate(screen);
  await expect.element(visibility('Hidden')).toBeVisible();
  await activate(screen);

  await add('User');
  const guest=page.getByRole('checkbox',{name:'Guest',exact:true});
  await activate(guest);
  await expect.element(guest).toBeChecked();
  await expect.element(visibility('Hidden')).toBeVisible();
  await activate(guest);
  await expect.element(guest).not.toBeChecked();
  await activate(page.getByRole('checkbox',{name:'Home resident',exact:true}));
  await expect.element(visibility('Visible')).toBeVisible();

  await add('Location');
  await expect.element(save).toHaveAttribute('aria-disabled','false');
  await page.getByRole('button',{name:'Add target',exact:true}).click();
  await page.getByRole('option',{name:'Neighborhood (passive)',exact:true}).click();
  await expect.element(page.getByRole('button',{name:'Add target',exact:true})).toHaveAttribute('aria-expanded','false');
  await expect.element(visibility('Visible')).toBeVisible();
  await activate(page.getByRole('radio',{name:'Zone that is shown as their state',exact:true}));
  await expect.element(visibility('Hidden')).toBeVisible();
  const passiveWarning = page.getByText('Passive zones can only match', {exact:false});
  await expect.element(passiveWarning).toBeVisible();
  await page.getByRole('switch',{name:'Away',exact:true}).click();
  await page.getByRole('button',{name:'Remove Neighborhood (passive)',exact:true}).click();
  await expect.element(passiveWarning).not.toBeInTheDocument();
  await expect.element(visibility('Hidden')).toBeVisible();

  await add('Time');
  const after = page.getByRole('group',{name:'After',exact:true});
  await after.getByRole('spinbutton',{name:'Minutes',exact:true}).fill('15');
  await userEvent.keyboard('{Tab}');
  await activate(page.getByRole('checkbox',{name:'Monday',exact:true}));
  await page.getByRole('button',{name:'Show code editor',exact:true}).click();
  const code = page.getByRole('textbox',{name:'Card configuration code',exact:true});
  const configuration = parseYaml((code.element() as HTMLTextAreaElement).value);
  expect(configuration.visibility).toMatchObject([
    {condition:'screen',media_query:expect.any(String)}, {condition:'user',users:['resident']},
    {condition:'location',away:true}, {condition:'time',after:'08:15',before:'17:00',weekdays:['mon']},
  ]);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'Edit tile',exact:true}).click();
  await expect.element(page.getByText('No visibility conditions are set')).toBeVisible();
});

it('preserves imported media and location fields that are outside the preset lists', async () => {
  document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{motion:'reduced'}}));
  await page.getByRole('button',{name:'Edit tile',exact:true}).click();
  await page.getByRole('button',{name:'Show code editor',exact:true}).click();
  const code = page.getByRole('textbox',{name:'Card configuration code',exact:true});
  const current = parseYaml((code.element() as HTMLTextAreaElement).value);
  await code.fill(JSON.stringify({...current,visibility:[
    {condition:'screen',media_query:'(orientation: portrait)'}, {condition:'user',users:['member42']},
    {condition:'location',locations:['home','not_home','Example unknown zone']},
    {condition:'location',target:{entity_id:['zone.external'],area_id:['unlisted'],exclude:{label_id:['nearby']}}},
    {condition:'time',before:'23:55:10'},
    {condition:'location',away:true},
  ]}));
  await page.getByRole('button',{name:'Show visual editor',exact:true}).click();
  for (const label of ['Screen','User','Location','Time']) await page.getByRole('button',{name:label,exact:true}).first().click();
  await page.getByRole('button',{name:'Location',exact:true}).nth(1).click();
  await expect.element(page.getByRole('checkbox',{name:'member42',exact:true})).toBeChecked();
  const migration = page.getByText('This condition used zone names.', {exact:false});
  const away = page.getByRole('switch',{name:'Away',exact:true});
  await expect.element(migration).toBeVisible();
  await expect.element(away.first()).toBeChecked();
  await expect.element(page.getByRole('radio',{name:'Zone that is shown as their state',exact:true}).first()).toBeChecked();
  await expect.element(page.getByRole('button',{name:'Remove zone.example_unknown_zone · Entity not found',exact:true})).toBeVisible();
  await expect.element(page.getByRole('button',{name:'Remove zone.external · Entity not found',exact:true})).toBeVisible();
  await expect.element(page.getByRole('button',{name:'Remove area_id:unlisted',exact:true})).toBeVisible();
  const query = page.getByRole('textbox',{name:'Media query',exact:true});
  await expect.element(query).toHaveValue('(orientation: portrait)');
  await query.fill('(min-width: 20px)');
  await away.nth(1).click();
  const secondTarget = page.getByRole('button',{name:'Add target',exact:true}).nth(1);
  await secondTarget.click();
  await page.getByRole('option',{name:'Home',exact:true}).click();
  await expect.element(secondTarget).toHaveAttribute('aria-expanded','false');
  await page.getByRole('button',{name:'Show code editor',exact:true}).click();
  const output = parseYaml((code.element() as HTMLTextAreaElement).value);
  expect(output.visibility).toMatchObject([
    {condition:'screen',media_query:'(min-width: 20px)'}, {condition:'user',users:['member42']},
    {condition:'location',locations:['home','not_home','Example unknown zone']},
    {condition:'location',target:{entity_id:['zone.external','zone.home'],area_id:['unlisted'],exclude:{label_id:['nearby']}},away:true},
    {condition:'time',before:'23:55:10'},
    {condition:'location',away:true},
  ]);
  await page.getByRole('button',{name:'Show visual editor',exact:true}).click();
  const legacyRow = page.getByRole('button',{name:'Location',exact:true}).first();
  if (legacyRow.element().getAttribute('aria-expanded') === 'false') await legacyRow.click();
  await expect.element(migration).toBeVisible();
  await away.first().click();
  await expect.element(migration).toBeVisible();
  await page.getByRole('button',{name:'Show code editor',exact:true}).click();
  const edited = parseYaml((code.element() as HTMLTextAreaElement).value);
  expect(edited.visibility[2]).toEqual({
    condition:'location',target:{entity_id:['zone.home','zone.example_unknown_zone']},match_mode:'active_zone',
  });
});

it('refreshes the saved time rule at a clock boundary and releases its timer on detach', async () => {
  vi.useFakeTimers({toFake:['Date','setInterval','clearInterval']});
  vi.setSystemTime(new Date(2026,11,7,7,59,59));
  const example = renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{locale:'es',motion:'reduced'}});
  document.body.append(example);
  try {
    const launcher=page.getByRole('button',{name:'Editar mosaico',exact:true});
    await launcher.click();
    const add=page.getByRole('button',{name:'Añadir condición',exact:true});
    await add.click();
    await page.getByRole('menuitem',{name:'Ubicación',exact:true}).click();
    await expect.element(page.getByRole('button',{name:'Añadir objetivo',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Menú de la condición · Ubicación',exact:true}).click();
    await page.getByRole('menuitem',{name:'Eliminar',exact:true}).click();
    await add.click();
    await page.getByRole('menuitem',{name:'Hora',exact:true}).click();
    await expect.element(page.getByText('Visibilidad actual: Oculta',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Guardar',exact:true}).click();
    const displayed=()=>example.querySelector('section > vyp-ha-sections vyp-ha-tile');
    expect(displayed()).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(displayed()).toBeInstanceOf(HTMLElement);
    example.remove();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    example.remove();
    vi.useRealTimers();
  }
});

it('edits the four Home Assistant server conditions and preserves them in the YAML draft', async () => {
  vi.useFakeTimers({toFake:['Date','setInterval','clearInterval']});
  vi.setSystemTime(new Date(2026,11,7,23));
  try {
    document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{motion:'reduced'}}));
    const launch=page.getByRole('button',{name:'Edit tile',exact:true});
    await launch.click();
    const add=async (label:string)=>{
      await page.getByRole('button',{name:'Add condition',exact:true}).click();
      await page.getByRole('menuitem',{name:label,exact:true}).click();
    };
    const choose=async (label:string,value:string)=>{
      await page.getByRole('combobox',{name:label,exact:true}).click();
      await page.getByRole('option',{name:value,exact:true}).click();
    };
    const pick=async (name:RegExp,label:string)=>{
      await page.getByRole('button',{name}).click();
      await page.getByRole('option',{name:label,exact:true}).click();
    };
    const save=page.getByRole('button',{name:'Save',exact:true});
    await add('Template');
    await expect.element(save).toHaveAttribute('aria-disabled','true');
    const codeField=page.getByRole('textbox',{name:'Template value',exact:true});
    await codeField.fill('{{ false }}');
    await page.getByRole('button',{name:'Enable testing',exact:true}).click();
    const result=page.getByRole('status',{name:'Template result',exact:true});
    await expect.element(result).toHaveTextContent('false');
    await codeField.fill('{{ is_state("light.reading", "on") }}');
    await expect.element(result).toHaveTextContent('Home Assistant is needed to evaluate this expression.');
    await page.getByRole('button',{name:'Disable testing',exact:true}).click();
    await expect.element(result).not.toBeInTheDocument();
    await codeField.fill('{{ true }}');

    await add('Sun');
    await choose('Condition type','After');
    await expect.element(page.getByRole('radiogroup',{name:'Before',exact:true})).not.toBeInTheDocument();
    await choose('Condition type','Between');
    await choose('Time after (optional)','Later');
    const seconds=page.getByRole('group',{name:'Time after (optional)',exact:true}).getByRole('spinbutton',{name:'Seconds',exact:true});
    await seconds.fill('30');
    await userEvent.keyboard('{Tab}');
    await seconds.fill('');
    await userEvent.keyboard('{Tab}');
    await seconds.fill('30');
    await userEvent.keyboard('{Tab}');
    await choose('Time before (optional)','Earlier');
    const minutes=page.getByRole('group',{name:'Time before (optional)',exact:true}).getByRole('spinbutton',{name:'Minutes',exact:true});
    await minutes.fill('15');
    await userEvent.keyboard('{Tab}');
    await choose('Time before (optional)','No offset');
    await expect.element(minutes).not.toBeInTheDocument();
    const before=page.getByRole('radiogroup',{name:'Before',exact:true});
    for (const label of ['Sunset','Sunrise']) {
      const radio=before.getByRole('radio',{name:label,exact:true});
      (radio.element() as HTMLElement).focus();
      await userEvent.keyboard(' ');
      await expect.element(radio).toBeChecked();
    }

    await add('Zone');
    await pick(/^Entity with location /u,'Home resident');
    await pick(/^Zone Select an entity$/u,'Home');
    await page.getByRole('button',{name:'Clear Zone',exact:true}).click();
    await expect.element(save).toHaveAttribute('aria-disabled','true');
    await pick(/^Zone Select an entity$/u,'Home');
    await add('Device');
    const condition=page.getByRole('combobox',{name:'Condition',exact:true});
    await expect.element(condition).toBeDisabled();
    await pick(/^Device Select a device$/u,'Power meter');
    await expect.element(condition).toBeDisabled();
    await page.getByRole('button',{name:'Clear Device',exact:true}).click();
    await pick(/^Device Select a device$/u,'Reading light');
    await condition.click();
    vi.advanceTimersByTime(1000);
    await page.getByRole('option',{name:'Is on',exact:true}).click();
    await expect.element(page.getByText('Current visibility: Visible',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Show code editor',exact:true}).click();
    const code=page.getByRole('textbox',{name:'Card configuration code',exact:true});
    const yaml=(code.element() as HTMLTextAreaElement).value;
    expect(yaml).toContain('visibility:\n');
    const config=parseYaml(yaml);
    expect(config.visibility).toEqual([
      {condition:'template',value_template:'{{ true }}'},
      {condition:'sun',before:'sunrise',after:'sunset',after_offset:30},
      {condition:'zone',entity_id:'person.resident',zone:'zone.home'},
      {condition:'device',device_id:'reading-light',domain:'light',type:'is_on',entity_id:'light.reading'},
    ]);
    await code.fill(yaml.replace('after_offset: 30','after_offset: 60'));
    await save.click();
    await expect.element(page.getByRole('dialog',{name:'Tile card configuration',exact:true})).not.toBeInTheDocument();
  } finally {vi.useRealTimers();}
});

it('searches and replaces the same template draft before, during and after fullscreen editing',async()=>{
  document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{locale:'es',motion:'reduced'}}));
  await page.getByRole('button',{name:'Editar mosaico',exact:true}).click();
  await page.getByRole('button',{name:'Añadir condición',exact:true}).click();
  await page.getByRole('menuitem',{name:'Plantilla',exact:true}).click();
  const editor=page.getByRole('textbox',{name:'Valor de la plantilla',exact:true});
  const undo=page.getByRole('button',{name:'Deshacer',exact:true});
  const redo=page.getByRole('button',{name:'Rehacer',exact:true});
  await expect.element(undo).toHaveAttribute('aria-disabled','true');
  await editor.fill('{{ false or false }}');
  await page.getByRole('button',{name:'Buscar y reemplazar',exact:true}).click();
  await page.getByRole('textbox',{name:'Buscar',exact:true}).fill('false');
  await page.getByRole('textbox',{name:'Reemplazar',exact:true}).fill('true');
  await page.getByRole('button',{name:/^reemplazar todo$/iu}).click();
  await expect.element(editor).toHaveTextContent('{{ true or true }}');
  await undo.click();
  await expect.element(editor).toHaveTextContent('{{ false or false }}');
  await redo.click();
  await expect.element(editor).toHaveTextContent('{{ true or true }}');
  const open=page.getByRole('button',{name:'Entrar en pantalla completa',exact:true});
  const dialog=page.getByRole('dialog',{name:'Valor de la plantilla',exact:true});
  const source=editor.element();
  await open.click();
  await expect.element(dialog).toBeVisible();
  expect(editor.element()).toBe(source);
  await dialog.getByRole('button',{name:'Salir de pantalla completa',exact:true}).click();
  await expect.element(dialog).not.toBeInTheDocument();
  expect(editor.element()).toBe(source);
  const viewport=[window.innerWidth,window.innerHeight] as const;
  await page.viewport(350,740);
  try {
    (editor.element() as HTMLElement).focus();
    await userEvent.keyboard('{F11}');
    await expect.element(dialog).toBeVisible();
    const expanded=dialog.element();
    const {left,right}=expanded.getBoundingClientRect();
    const controls=[...expanded.querySelectorAll('.actions vyp-ha-icon-button, .cm-search button, .cm-search input, .cm-search label')];
    expect(controls.length).toBeGreaterThan(6);
    for (const control of controls) {
      const bounds=control.getBoundingClientRect();
      expect(bounds.left).toBeGreaterThanOrEqual(left);
      expect(bounds.right).toBeLessThanOrEqual(right);
    }
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    expect((open.element().getRootNode() as ShadowRoot).activeElement).toBe(open.element());
  } finally {await page.viewport(...viewport);}

  const clipboard=vi.spyOn(navigator.clipboard,'writeText').mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Denied'));
  try {
    const copy=page.getByRole('button',{name:'Copiar al portapapeles',exact:true});
    await copy.click();
    expect(clipboard).toHaveBeenCalledWith('{{ true or true }}');
    await expect.element(page.getByText('Copiado al portapapeles',{exact:true})).toBeInTheDocument();
    await copy.click();
    await expect.element(page.getByText('No se pudo copiar la plantilla',{exact:true})).toBeInTheDocument();
  } finally {clipboard.mockRestore();}

  const field=document.querySelector<HTMLElement & {value:string; change:(value:string)=>void}>('vyp-catalog-template-editor')!;
  const externalChange=vi.spyOn(field,'change');
  try {
    field.value='{{ imported }}';
    await expect.element(editor).toHaveTextContent('{{ imported }}');
    field.value='{{ true or true }}';
    await expect.element(editor).toHaveTextContent('{{ true or true }}');
    expect(externalChange).not.toHaveBeenCalled();
  } finally {externalChange.mockRestore();}
  await page.getByRole('button',{name:'Mostrar editor de código',exact:true}).click();
  const yaml=page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true});
  expect(parseYaml((yaml.element() as HTMLTextAreaElement).value).visibility).toEqual([
    {condition:'template',value_template:'{{ true or true }}'},
  ]);
});

it('preserves imported device fields and keeps invalid YAML from replacing the last valid configuration', async () => {
  document.body.append(renderCardEditor({...initialArgs,editorPanel:'visibility'}, {globals:{locale:'es',motion:'reduced'}}));
  await page.getByRole('button',{name:'Editar mosaico',exact:true}).click();
  const codeButton=page.getByRole('button',{name:'Mostrar editor de código',exact:true});
  await codeButton.click();
  const code=page.getByRole('textbox',{name:'Código de configuración de la tarjeta',exact:true});
  const original=(code.element() as HTMLTextAreaElement).value;
  await code.fill(original.replace('visibility: []','visibility: !unknown []'));
  await expect.element(code).toHaveAttribute('aria-invalid','true');
  await code.fill(original.replace('visibility: []','visibility:\n  - condition: device\n    device_id: imported\n    domain: custom\n    type: flag\n    parameters:\n      delay: 5\n'));
  await expect.element(code).toHaveAttribute('aria-invalid','false');
  await page.getByRole('button',{name:'Mostrar editor visual',exact:true}).click();
  await page.getByRole('button',{name:'Dispositivo',exact:true}).click();
  const field=page.getByRole('combobox',{name:'Condición',exact:true});
  await expect.element(field).toBeDisabled();
  expect(field.element().querySelector('[part=value]')?.textContent).toBe('flag');
  const projection=(field.element().getRootNode() as ShadowRoot).host;
  projection.dispatchEvent(new CustomEvent('ha-select-request',{detail:{value:'not-present'},bubbles:true,composed:true}));
  await codeButton.click();
  expect(parseYaml((code.element() as HTMLTextAreaElement).value).visibility).toEqual([
    {condition:'device',device_id:'imported',domain:'custom',type:'flag',parameters:{delay:5}},
  ]);
});

it('keeps the catalog layout example and live preview localized', async () => {
  document.body.append(renderCardEditor({...initialArgs, double: true, rtl: true, editorPanel: 'layout'},
    {globals: {locale: 'es', theme: 'dark'}}));
  await page.getByRole('button', {name: 'Editar mosaico'}).click();
  const dialog = page.getByRole('dialog', {name: 'Configuración de tarjeta Mosaico'});
  const width = page.getByRole('slider', {name: 'Ancho'});
  await expect.element(width).toHaveAttribute('aria-valuemax', '12');
  (width.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(width).toHaveAttribute('aria-valuenow', '9');
  await page.getByRole('switch', {name: 'Ancho completo'}).click();
  await page.getByRole('switch', {name: 'Ajustar altura al contenido'}).click();
  await expect.element(width).toHaveAttribute('aria-valuetext', 'Ancho completo');
  await expect.element(page.getByRole('slider', {name: 'Altura'})).toHaveAttribute('aria-valuetext', 'Ajustar altura al contenido');
  await page.getByRole('tab', {name: 'Configuración'}).click();
  await page.getByRole('button', {name: 'Contenido', exact: true}).click();
  await page.getByRole('radio', {name: 'Vertical', exact: true}).click();
  await expect.element(page.getByRole('radio', {name: 'Vertical', exact: true})).toBeChecked();
  await page.getByRole('tab', {name: 'Diseño'}).click();
  await expect.element(page.getByRole('switch', {name: 'Utilizar el tamaño recomendado'}))
    .toHaveAccessibleDescription('6 columnas × 2 filas');
});

it('keeps the narrow native tab geometry without leaking tab text color into the entity field', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  await page.viewport(390, 844);
  try {
    document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
    await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
    const editor = document.querySelector('vyp-ha-section-card-editor')!;
    const tabs = editor.shadowRoot!.querySelector('vyp-ha-tabs')!;
    const items = [...tabs.shadowRoot!.querySelectorAll<HTMLElement>('[part=item]')];
    const widths = items.map(item => item.getBoundingClientRect().width);
    expect(widths[0]).toBeGreaterThan(widths[1] + 10);
    expect(widths[1]).toBeCloseTo(widths[2], 1);
    const picker = editor.querySelector('vyp-ha-picker')!;
    const detail = picker.shadowRoot!.querySelector<HTMLElement>('.detail')!;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d')!;
    context.fillStyle = getComputedStyle(detail).color;
    context.fillRect(0, 0, 1, 1);
    expect([...context.getImageData(0, 0, 1, 1).data].slice(0, 3)).toEqual([165, 165, 165]);
    const help = editor.querySelector<HTMLElement>('.tile-editor-help')!;
    expect(help.getBoundingClientRect().width).toBe(48);
    expect(help.getBoundingClientRect().right).toBe(386);
  } finally {
    await page.viewport(...viewport);
  }
});

it('matches the native desktop editor and preview column widths while retaining the mobile gap', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    for (const rtl of [false, true]) {
      await page.viewport(1280, 840);
      document.body.append(renderCardEditor({...initialArgs, double: true, rtl},
        {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
      await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
      const root = document.querySelector('vyp-ha-section-card-editor')!.shadowRoot!;
      const editor = root.querySelector<HTMLElement>('.editor')!;
      const preview = root.querySelector<HTMLElement>('.preview')!;
      expect(editor.getBoundingClientRect().width).toBe(510);
      expect(preview.getBoundingClientRect().width).toBe(498);
      expect(root.querySelector('vyp-ha-tabs')!.getBoundingClientRect().width).toBe(490);
      if (rtl) expect(editor.getBoundingClientRect().left).toBe(preview.getBoundingClientRect().right);
      else expect(preview.getBoundingClientRect().left).toBe(editor.getBoundingClientRect().right);
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      document.body.replaceChildren();
    }
    for (const [width, height] of [[390, 723], [412, 828], [412, 514]] as const) {
      await page.viewport(width, height);
      document.body.append(renderCardEditor({...initialArgs, double: true},
        {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
      await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
      const root = document.querySelector('vyp-ha-section-card-editor')!.shadowRoot!;
      const editor = root.querySelector<HTMLElement>('.editor')!.getBoundingClientRect();
      const preview = root.querySelector<HTMLElement>('.preview')!.getBoundingClientRect();
      expect(editor.width).toBe(width - 16);
      expect(preview.width).toBe(width - 16);
      expect(preview.top - editor.bottom).toBe(12);
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      document.body.replaceChildren();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('matches native mobile Tile feature row and illustrated choice geometry', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    for (const [width, height, cardHeight] of [[390, 723, 154.8], [412, 828, 146], [412, 514, 146]] as const) {
      await page.viewport(width, height);
      document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
      await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
      await page.getByRole('button', {name: 'Funcionalidades', exact: true}).click();
      await page.getByRole('button', {name: 'Añadir función', exact: true}).click();
      await page.getByRole('menuitem', {name: 'Brillo de la luz', exact: true}).click();
      const editor = document.querySelector('vyp-ha-section-card-editor')!;
      const row = editor.querySelector<HTMLElement>('.tile-feature-row')!.getBoundingClientRect();
      const group = editor.querySelector<HaRadioGroup>('vyp-ha-radio-group.tile-feature-position')!;
      const radio = group.getBoundingClientRect();
      const cards = [...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(host =>
        host.shadowRoot!.querySelector<HTMLElement>('.card')!.getBoundingClientRect());
      expect(row.x).toBe(25);
      expect(row.width).toBe(width - 54);
      expect(row.height).toBe(60);
      const tile = editor.querySelector('vyp-ha-tile')!.getBoundingClientRect();
      const brightness = editor.querySelector('vyp-ha-tile-features vyp-ha-slider')!.getBoundingClientRect();
      expect(brightness.height).toBe(42);
      expect(brightness.y - tile.y).toBe(66);
      expect(radio.x).toBe(25);
      expect(radio.width).toBe(width - 54);
      expect(Math.abs(radio.y - (row.y + 124.5))).toBeLessThan(1);
      expect(cards.map(card => card.width)).toEqual([(width - 66) / 2, (width - 66) / 2]);
      expect(cards.every(card => Math.abs(card.height - cardHeight) < 1)).toBe(true);
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      document.body.replaceChildren();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('matches native Tile content layout choice and illustration geometry', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    for (const [width, height, x, cardWidth] of [[390, 723, 25, 162], [412, 828, 25, 173],
      [412, 514, 25, 173], [1280, 840, 153, 226]] as const) {
      await page.viewport(width, height);
      document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
      await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
      await page.getByRole('button', {name: 'Contenido', exact: true}).click();
      const group = document.querySelector<HaRadioGroup>('.tile-content-layout')!;
      const options = [...group.shadowRoot!.querySelectorAll('vyp-ha-radio')];
      const cards = options.map(option => option.shadowRoot!.querySelector<HTMLElement>('.card')!);
      const images = options.map(option => option.shadowRoot!.querySelector<HTMLImageElement>('img')!);
      expect(cards.map(card => [card.getBoundingClientRect().x, card.getBoundingClientRect().width,
        card.getBoundingClientRect().height])).toEqual([[x, cardWidth, 126], [x + cardWidth + 12, cardWidth, 126]]);
      expect(images.map(image => [image.getBoundingClientRect().width, image.getBoundingClientRect().height]))
        .toEqual([[94, 40], [94, 72]]);
      expect(images.map((image, index) => image.src === group.state.options[index].image?.src_dark))
        .toEqual([true, true]);
      await expect.element(page.getByRole('radio', {name: 'Horizontal', exact: true})).toBeChecked();
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      document.body.replaceChildren();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('matches the native light Tile feature paint and footer geometry', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    await page.viewport(412, 828);
    document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'light', motion: 'reduced'}}));
    await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
    await page.getByRole('button', {name: 'Funcionalidades', exact: true}).click();
    await page.getByRole('button', {name: 'Añadir función', exact: true}).click();
    await page.getByRole('menuitem', {name: 'Brillo de la luz', exact: true}).click();
    const editor = document.querySelector('vyp-ha-section-card-editor')!;
    const row = editor.querySelector<HTMLElement>('.tile-feature-row')!;
    const label = row.querySelector('span')!;
    const grip = row.querySelector<HTMLElement>('.tile-feature-grip')!;
    const remove = row.querySelector<HTMLElement>('vyp-ha-icon-button')!;
    const slider = editor.querySelector<HTMLElement>('vyp-ha-tile-features vyp-ha-slider')!;
    const group = editor.querySelector<HaRadioGroup>('vyp-ha-radio-group.tile-feature-position')!;
    const selected = group.shadowRoot!.querySelector('vyp-ha-radio')!.shadowRoot!.querySelector<HTMLElement>('.card')!;
    const cancel = editor.shadowRoot!.querySelector('vyp-ha-button.cancel')!.shadowRoot!.querySelector('button')!;
    const save = editor.shadowRoot!.querySelector<HTMLElement>('vyp-ha-button.save')!;
    expect(label.getBoundingClientRect().x).toBe(57);
    expect(label.getBoundingClientRect().height).toBe(19);
    expect(getComputedStyle(label).fontSize).toBe('16px');
    expect(getComputedStyle(label).fontWeight).toBe('400');
    expect(getComputedStyle(grip).color).toBe(getComputedStyle(remove).color);
    expect(getComputedStyle(slider.shadowRoot!.querySelector('.indicator')!).backgroundColor)
      .toBe('rgb(255, 193, 7)');
    expect(getComputedStyle(save).getPropertyValue('--vyp-ha-primary').trim())
      .toBe(getComputedStyle(save).getPropertyValue('--ha-color-fill-primary-loud-resting').trim());
    expect(getComputedStyle(row).borderTopWidth).toBe('0px');
    expect(getComputedStyle(selected, '::before').backgroundColor).toBe('rgb(0, 154, 199)');
    expect(selected.getBoundingClientRect().height).toBeCloseTo(145.99, 0);
    expect(cancel.getBoundingClientRect().height).toBe(40);
    expect(group.state.options.map(option => option.label)).toEqual(['Abajo', 'En línea']);
  } finally {
    await page.viewport(...viewport);
  }
});

it('matches the native Tile feature editor footer at mobile sizes and the expanded desktop height', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    for (const [width, height] of [[390, 723], [412, 828], [412, 514], [1280, 840]] as const) {
      await page.viewport(width, height);
      document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
      await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
      await page.getByRole('button', {name: 'Funcionalidades', exact: true}).click();
      await page.getByRole('button', {name: 'Añadir función', exact: true}).click();
      await page.getByRole('menuitem', {name: 'Brillo de la luz', exact: true}).click();
      const root = document.querySelector('vyp-ha-section-card-editor')!.shadowRoot!;
      const surface = root.querySelector('vyp-ha-dialog')!.shadowRoot!;
      const dialog = surface.querySelector('dialog')!.getBoundingClientRect();
      const footer = surface.querySelector('footer')!.getBoundingClientRect();
      const code = root.querySelector('vyp-ha-button.code-toggle')!.shadowRoot!.querySelector('button')!;
      const cancel = root.querySelector('vyp-ha-button.cancel')!.shadowRoot!.querySelector('button')!;
      expect(footer.height).toBe(68);
      expect(cancel.getBoundingClientRect().height).toBe(40);
      if (width < 1000) {
        expect(dialog.height).toBe(height);
        expect(cancel.getBoundingClientRect().bottom).toBe(height - 16);
        expect(code.getBoundingClientRect().right + 12).toBeCloseTo(cancel.getBoundingClientRect().left, 1);
        if (width === 412) expect(code.querySelector('.label')!.getBoundingClientRect().height).toBeGreaterThan(28);
      } else {
        expect([dialog.x, dialog.y, dialog.width, dialog.height]).toEqual([128, 40, 1024, 783]);
        expect(cancel.getBoundingClientRect().y).toBe(767);
      }
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      document.body.replaceChildren();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('composes the native light feature list, duplicate Color rows and nested controls at mobile widths', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    for (const [width, height] of [[390, 723], [412, 828], [412, 514]] as const) {
      await page.viewport(width, height);
      document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'light', motion: 'reduced'}}));
      await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
      await page.getByRole('button', {name: 'Funcionalidades', exact: true}).click();
      const add = page.getByRole('button', {name: 'Añadir función', exact: true});
      for (const name of ['Color de la luz', 'Color de la luz', 'Temperatura de color de la luz',
        'Colores favoritos de la luz', 'Alternar']) {
        await add.click();
        await page.getByRole('menuitem', {name, exact: true}).click();
      }
      await expect.element(add).toBeEnabled();
      const editor = document.querySelector('vyp-ha-section-card-editor')!;
      const rows = [...editor.querySelectorAll<HTMLElement>('.tile-feature-row')].map(row => row.getBoundingClientRect());
      expect(rows).toHaveLength(5);
      expect(rows.every((row, index) => index === 0 || row.y - rows[index - 1].y === 60)).toBe(true);
      const addBox = (add.element() as HTMLElement).getBoundingClientRect();
      expect(addBox.x).toBe(25);
      expect(addBox.y - rows.at(-1)!.bottom).toBe(8);
      expect(addBox.height).toBe(32);
      expect(addBox.width).toBeGreaterThan(137);
      expect(addBox.width).toBeLessThan(143);
      const featureOrder = () => [...editor.querySelectorAll('.tile-feature-row > span')].map(label => label.textContent);
      const grip = page.getByRole('button', {name: 'Mover Temperatura de color de la luz'});
      (grip.element() as HTMLElement).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(featureOrder().slice(0, 3)).toEqual(['Color de la luz', 'Temperatura de color de la luz', 'Color de la luz']);
      (grip.element() as HTMLElement).focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(featureOrder().slice(0, 3)).toEqual(['Color de la luz', 'Color de la luz', 'Temperatura de color de la luz']);
      expect(editor.querySelectorAll('vyp-ha-tile vyp-ha-slider')).toHaveLength(3);
      const favoriteFeature = editor.querySelector('vyp-ha-tile vyp-ha-favorite-colors')!;
      const tileBox = editor.querySelector('vyp-ha-tile')!.getBoundingClientRect();
      const temperatureBox = editor.querySelector('vyp-ha-tile .tile-temperature-feature')!.getBoundingClientRect();
      expect(temperatureBox.x - tileBox.x).toBe(12);
      expect(temperatureBox.width).toBe(tileBox.width - 24);
      const visible = Math.floor((temperatureBox.width + 8) / 40);
      await expect.element(page.getByRole('button', {name: `Establecer color favorito ${visible - 1}`})).toBeVisible();
      const favorites = [...favoriteFeature.shadowRoot!.querySelectorAll('button')];
      expect(favorites).toHaveLength(visible);
      expect(favorites.map(button => button.getBoundingClientRect().height)).toEqual(Array(visible).fill(42));
      expect(favorites[0]!.getBoundingClientRect().width).toBe((temperatureBox.width - (visible - 1) * 8) / visible);
      const toggleBox = editor.querySelector('vyp-ha-tile .tile-toggle-feature')!.getBoundingClientRect();
      expect([toggleBox.width, toggleBox.height]).toEqual([temperatureBox.width, 42]);
      await page.getByRole('button', {name: 'Editar función: Color de la luz'}).first().click();
      await page.getByRole('radio', {name: 'Tono y saturación', exact: true}).click();
      await expect.element(page.getByRole('button', {name: 'Saturación', exact: true})).toBeVisible();
      await page.getByRole('button', {name: 'Volver', exact: true}).click();
      await page.getByRole('button', {name: 'Editar función: Colores favoritos de la luz'}).click();
      await expect.element(page.getByText('Edita los colores favoritos en el diálogo de información de la luz.')).toBeVisible();
      await page.getByRole('button', {name: 'Volver', exact: true}).click();
      await page.getByRole('button', {name: 'Mostrar editor de código'}).click();
      const code = page.getByRole('textbox', {name: 'Código de configuración de la tarjeta'});
      const draft = parseYaml((code.element() as HTMLTextAreaElement).value);
      expect(draft.features).toEqual([{type: 'light-color', controls: 'hue_saturation'}, {type: 'light-color'},
        {type: 'light-color-temp'}, {type: 'light-color-favorites'}, {type: 'toggle'}]);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      expect(document.querySelector('vyp-ha-tile vyp-ha-slider')).toBeNull();
      document.body.replaceChildren();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('uses the dark Tile illustrations and mirrors them in RTL', async () => {
  document.body.append(renderCardEditor({...initialArgs, rtl: true},
    {globals: {locale: 'es', theme: 'dark', motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Editar mosaico', exact: true}).click();
  await page.getByRole('button', {name: 'Funcionalidades', exact: true}).click();
  await page.getByRole('button', {name: 'Añadir función', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Brillo de la luz', exact: true}).click();
  const group = document.querySelector<HaRadioGroup>('vyp-ha-section-card-editor vyp-ha-radio-group.tile-feature-position')!;
  const images = [...group.shadowRoot!.querySelectorAll('vyp-ha-radio')].map(host =>
    host.shadowRoot!.querySelector<HTMLImageElement>('img')!);
  expect(images.map((image, index) => image.src === group.state.options[index].image?.src_dark)).toEqual([true, true]);
  expect(images.map(image => getComputedStyle(image).transform)).toEqual(['matrix(-1, 0, 0, 1, 0, 0)', 'matrix(-1, 0, 0, 1, 0, 0)']);
});

it('reorders repeated Tile features by drag and keeps invalid drops from changing the draft', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile'}).click();
  await page.getByRole('button', {name: 'Features', exact: true}).click();
  for (const name of ['Light brightness', 'Light color', 'Light color temperature']) {
    await page.getByRole('button', {name: 'Add feature', exact: true}).click();
    await page.getByRole('menuitem', {name, exact: true}).click();
  }
  const rows = () => [...document.querySelectorAll<HTMLElement>('.tile-feature-row')];
  const order = () => rows().map(row => row.querySelector('span')?.textContent);
  const move = (source: string, target: number) => {
    const transfer = new DataTransfer();
    transfer.setData('application/x-vyp-ha-tile-feature', source);
    rows()[target].dispatchEvent(new DragEvent('dragover', {bubbles: true, cancelable: true, dataTransfer: transfer}));
    rows()[target].dispatchEvent(new DragEvent('drop', {bubbles: true, cancelable: true, dataTransfer: transfer}));
  };
  const transfer = new DataTransfer();
  rows()[0].querySelector('.tile-feature-grip')!.dispatchEvent(new DragEvent('dragstart',
    {bubbles: true, cancelable: true, dataTransfer: transfer}));
  expect(transfer.getData('application/x-vyp-ha-tile-feature')).toBe('0');
  rows()[0].querySelector('.tile-feature-grip')!.dispatchEvent(new DragEvent('dragstart', {bubbles: true}));
  move('0', 2);
  expect(order()).toEqual(['Light color', 'Light color temperature', 'Light brightness']);
  rows()[0].dispatchEvent(new DragEvent('drop', {bubbles: true, cancelable: true}));
  move('not-an-index', 1);
  move('99', 1);
  move('0', 0);
  expect(order()).toEqual(['Light color', 'Light color temperature', 'Light brightness']);
  (rows()[0].querySelector('.tile-feature-grip') as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}{Home}');
  (rows()[2].querySelector('.tile-feature-grip') as HTMLElement).focus();
  await userEvent.keyboard('{ArrowDown}');
  expect(order()).toEqual(['Light color', 'Light color temperature', 'Light brightness']);
  await page.getByRole('radio', {name: 'Inline', exact: true}).click();
  document.querySelector('vyp-ha-section-card-editor vyp-ha-picker')!.dispatchEvent(new CustomEvent('ha-picker-request',
    {detail: {value: 'light.reading'}}));
  await expect.element(page.getByRole('radio', {name: 'Inline', exact: true})).toBeChecked();
  expect(order()).toEqual(['Light color', 'Light color temperature', 'Light brightness']);
});

it('proposes light color, temperature, favorite and toggle changes without mutating the source preview', async () => {
  const holder = document.createElement('div');
  document.body.append(holder);
  const config = {...initialConfiguration, features: [
    {type: 'light-color' as const, controls: 'hue_saturation' as const},
    {type: 'light-color' as const, controls: 'saturation' as const},
    {type: 'light-color-temp' as const}, {type: 'light-color-favorites' as const}, {type: 'toggle' as const},
  ]};
  const preview: TilePreview = {level: 55, showInfo: false, lastChanged: 0, lastUpdated: 0,
    cover: 'closed', coverPosition: null};
  const update = vi.fn();
  const show = (next: TilePreview) => render(renderConfiguredTile(config, 'en', next, update), holder);
  show(preview);
  const hue = holder.querySelector('vyp-ha-slider')!;
  expect(hue.value).toBe(180);
  expect(hue.state.appearance).toBe('scrubber');
  expect(holder.querySelectorAll('vyp-ha-slider')[1]?.state.appearance).toBe('cursor');
  expect(holder.querySelectorAll('vyp-ha-slider')[2]?.state.appearance).toBe('cursor');
  hue.dispatchEvent(new CustomEvent('ha-slider-request', {detail: {value: 235}}));
  expect(update.mock.lastCall?.[0]).toMatchObject({hue: 235});
  const saturation = page.getByRole('button', {name: 'Saturation', exact: true});
  await saturation.click();
  expect(update.mock.lastCall?.[0]).toMatchObject({activeColorControl: {0: 'saturation'}});
  const next = {...preview, hue: 235, saturation: 99, temperature: 4100,
    activeColorControl: {0: 'saturation' as const}};
  show(next);
  expect(holder.querySelector('vyp-ha-slider')?.value).toBe(99);
  expect(holder.querySelectorAll('vyp-ha-slider')[2]?.value).toBe(4100);
  holder.querySelectorAll('vyp-ha-slider')[1]!.dispatchEvent(new CustomEvent('ha-slider-request', {detail: {value: 8}}));
  expect(update.mock.lastCall?.[0]).toMatchObject({saturation: 8});
  await page.getByRole('button', {name: 'Hue', exact: true}).click();
  expect(update.mock.lastCall?.[0]).toMatchObject({activeColorControl: {0: 'hue'}});
  holder.querySelectorAll('vyp-ha-slider')[2]!.dispatchEvent(new CustomEvent('ha-slider-request', {detail: {value: 4300}}));
  expect(update.mock.lastCall?.[0]).toMatchObject({temperature: 4300});
  await page.getByRole('button', {name: 'Set favorite color 3'}).click();
  expect(update.mock.lastCall?.[0]).toMatchObject({favorite: 3});
  const toggle = holder.querySelector('vyp-ha-switch')!;
  toggle.dispatchEvent(new CustomEvent('ha-switch-request', {detail: {checked: false}}));
  expect(update.mock.lastCall?.[0]).toMatchObject({level: 0});
  toggle.dispatchEvent(new CustomEvent('ha-switch-request', {detail: {checked: true}}));
  expect(update.mock.lastCall?.[0]).toMatchObject({level: 55});
  show({...next, favoriteColors: ['#000000', 'invalid', '#ffffff']});
  expect(holder.querySelector('vyp-ha-favorite-colors')!.state.colors).toHaveLength(2);
  show({...next, favoriteColors: Array.from({length: 8}, (_, index) => `#${index.toString(16).padStart(6, '0')}`)});
  expect(holder.querySelector('vyp-ha-favorite-colors')!.state.colors).toHaveLength(8);
  expect(preview.level).toBe(55);
});

it('uses entity Kelvin bounds and omits the temperature cursor when the value is unknown', async () => {
  const holder = document.createElement('div');
  document.body.append(holder);
  const config = {...initialConfiguration, features: [{type: 'light-color-temp' as const}]};
  const base: TilePreview = {level: 55, showInfo: false, lastChanged: 0, lastUpdated: 0,
    cover: 'closed', coverPosition: null};
  const show = (next: TilePreview) => render(renderConfiguredTile(config, 'en', next, () => {}), holder);
  show({...base, temperature: null, temperatureMinKelvin: 2000, temperatureMaxKelvin: 6535});
  const slider = holder.querySelector('vyp-ha-slider')!;
  await slider.updateComplete;
  expect(slider.state).toMatchObject({min: 2000, max: 6535, valueKnown: false});
  expect(slider.value).toBe(2000);
  expect(slider.shadowRoot?.querySelector('[part=cursor-thumb]')).toBeNull();
  expect(holder.querySelector('.tile-temperature-value')?.textContent).toBe('—');
  expect(slider.style.getPropertyValue('--control-slider-background'))
    .toContain('#ff890e 0%,#ff9d42 10%');
  show({...base, temperature: 9999, temperatureMinKelvin: 2000, temperatureMaxKelvin: 6535});
  await slider.updateComplete;
  expect(slider.value).toBe(6535);
  expect(slider.state.valueKnown).not.toBe(false);
  expect(slider.shadowRoot?.querySelector('[part=cursor-thumb]')).not.toBeNull();
  expect(holder.querySelector('.tile-temperature-value')?.textContent).toBe('6535 K');
  show({...base, temperature: NaN, temperatureMinKelvin: 7000, temperatureMaxKelvin: 6500});
  await slider.updateComplete;
  expect(slider.state).toMatchObject({min: 2700, max: 6500, valueKnown: false});
  expect(slider.value).toBe(2700);
  expect(slider.shadowRoot?.querySelector('[part=cursor-thumb]')).toBeNull();
});

it('recommends native Tile sizes and preserves valid custom values through editing', async () => {
  document.body.append(renderCardEditor(initialArgs,{globals:{motion:'reduced'}}));
  await page.getByRole('button',{name:'Edit tile',exact:true}).click();
  const configuration=page.getByRole('tab',{name:'Configuration',exact:true});
  const layout=page.getByRole('tab',{name:'Layout',exact:true});
  const recommended=page.getByRole('switch',{name:'Use recommended size',exact:true});
  const width=page.getByRole('slider',{name:'Width',exact:true});
  const height=page.getByRole('slider',{name:'Height',exact:true});
  const vertical=page.getByRole('radio',{name:'Vertical',exact:true});
  const horizontal=page.getByRole('radio',{name:'Horizontal',exact:true});
  const chooseFeaturePosition=async (name:string)=>{
    await page.getByRole('radio',{name,exact:true}).click();
  };
  await layout.click();
  await expect.element(recommended).toHaveAccessibleDescription('6 columns × 1 row');
  await configuration.click();
  await page.getByRole('button',{name:'Content',exact:true}).click();
  await vertical.click();
  await layout.click();
  await expect.element(recommended).toHaveAccessibleDescription('6 columns × 2 rows');
  await configuration.click();
  await horizontal.click();
  await layout.click();
  await expect.element(recommended).toHaveAccessibleDescription('6 columns × 1 row');

  await recommended.click();
  (width.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  (height.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}{ArrowUp}');
  await expect.element(width).toHaveAttribute('aria-valuenow','9');
  await expect.element(height).toHaveAttribute('aria-valuenow','3');

  await configuration.click();
  await page.getByRole('button',{name:'Features',exact:true}).click();
  await page.getByRole('button',{name:'Add feature',exact:true}).click();
  await page.getByRole('menuitem',{name:'Light brightness',exact:true}).click();
  await chooseFeaturePosition('Inline');
  await layout.click();
  await expect.element(recommended).toHaveAccessibleDescription('12 columns × 1 row');
  await expect.element(width).toHaveAttribute('aria-valuenow','12');
  await expect.element(height).toHaveAttribute('aria-valuenow','3');
  await configuration.click();
  await chooseFeaturePosition('Bottom');
  await vertical.click();
  await layout.click();
  await expect.element(recommended).toHaveAccessibleDescription('6 columns × 3 rows');
  await expect.element(width).toHaveAttribute('aria-valuenow','9');
  await expect.element(height).toHaveAttribute('aria-valuenow','3');
});

it('keeps the Tile draft saveable after reverting orientation and resets on dismissal', async () => {
  const viewport: [number, number] = [window.innerWidth, window.innerHeight];
  try {
    for (const [width, height] of [[390, 723], [412, 828], [412, 514], [1280, 840]] as const) {
      await page.viewport(width, height);
      document.body.append(renderCardEditor(initialArgs, {globals: {locale: 'es', theme: 'light', motion: 'reduced'}}));
      const launch = page.getByRole('button', {name: 'Editar mosaico', exact: true});
      const save = page.getByRole('button', {name: 'Guardar', exact: true});
      await launch.click();
      await expect.element(save).toHaveAttribute('aria-disabled', 'true');
      await page.getByRole('button', {name: 'Contenido', exact: true}).click();
      await page.getByRole('radio', {name: 'Vertical', exact: true}).click();
      await page.getByRole('radio', {name: 'Horizontal', exact: true}).click();
      await expect.element(save).toHaveAttribute('aria-disabled', 'false');
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      await launch.click();
      await expect.element(save).toHaveAttribute('aria-disabled', 'true');
      await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
      document.body.replaceChildren();
    }
  } finally {
    await page.viewport(...viewport);
  }
});

it('previews cover commands and saves their placement without running a device operation', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile'}).click();
  await page.getByRole('button', {name: /Entity Reading light/u}).click();
  await page.getByRole('option', {name: /Shutter/u}).click();
  await page.getByRole('button', {name: 'Features', exact: true}).click();
  const enableCover = async () => {
    await page.getByRole('button', {name: 'Add feature', exact: true}).click();
    await page.getByRole('menuitem', {name: 'Cover open and close', exact: true}).click();
  };
  await enableCover();
  const cover = page.getByRole('group', {name: 'Shutter controls'});
  const open = cover.getByRole('button', {name: 'Open', exact: true});
  const close = cover.getByRole('button', {name: 'Close', exact: true});
  await expect.element(close).toBeDisabled();
  await cover.getByRole('button', {name: 'Stop', exact: true}).click();
  await expect.element(close).toBeDisabled();
  await page.getByRole('button', {name: 'Remove Cover open and close', exact: true}).click();
  await expect.element(cover).not.toBeInTheDocument();
  await enableCover();
  await open.click();
  await expect.element(open).toBeDisabled();
  await expect.element(close).toBeEnabled();
  await expect.element(page.getByText('Opening · 45%', {exact: true})).toBeVisible();
  await cover.getByRole('button', {name: 'Stop', exact: true}).click();
  await expect.element(open).toBeEnabled();
  await close.click();
  await expect.element(close).toBeDisabled();
  await page.getByRole('radio', {name: 'Inline', exact: true}).click();
  const editor = document.querySelector('vyp-ha-section-card-editor')!;
  expect(editor.querySelector('vyp-ha-cover-controls')?.slot).toBe('inline-features');
  await page.getByRole('button', {name:'Content',exact:true}).click();
  const content = page.getByRole('group', {name:'State content',exact:true}).getByRole('button',{name:'Add',exact:true});
  await content.click();
  await page.getByRole('option', {name:'Current position',exact:true}).click();
  if (content.element().getAttribute('aria-expanded') === 'true') await userEvent.keyboard('{Escape}');
  await expect.element(page.getByText('45%', {exact: true})).toBeVisible();
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  expect(parseYaml((code.element() as HTMLTextAreaElement).value)).toMatchObject({
    entity: 'cover.study', features: [{type: 'cover-open-close'}], featurePosition: 'inline', state_content: 'current_position',
  });
  await page.getByRole('button', {name: 'Save', exact: true}).click();
  await expect.element(close).toBeDisabled();
  await page.getByRole('button', {name: 'Edit tile'}).click();
  await page.getByRole('button', {name: /Entity Shutter/u}).click();
  await page.getByRole('option', {name: /Reading light/u}).click();
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  expect(parseYaml((code.element() as HTMLTextAreaElement).value)).toMatchObject({
    entity: 'light.reading', features: [], featurePosition: 'bottom',
  });
});

it('composes cover position in either order and isolates accepted preview values from the dashboard', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile'}).click();
  await page.getByRole('button', {name: /Entity Reading light/u}).click();
  await page.getByRole('option', {name: /Shutter/u}).click();
  await page.getByRole('button', {name: 'Features', exact: true}).click();
  const addFeature = async (name: string) => {
    await page.getByRole('button', {name: 'Add feature', exact: true}).click();
    await page.getByRole('menuitem', {name, exact: true}).click();
  };
  const position = () => addFeature('Cover position');
  const controls = () => addFeature('Cover open and close');
  const preview = document.querySelector<HaTile>('vyp-ha-section-card-editor [slot=preview] vyp-ha-tile')!;
  const slider = () => preview.querySelector('vyp-ha-slider');
  const choose = async (value: string) => page.getByRole('radio', {name: value, exact: true}).click();
  const expectRecommended = async (description: string) => {
    await page.getByRole('tab', {name: 'Layout', exact: true}).click();
    await expect.element(page.getByRole('switch', {name: 'Use recommended size', exact: true})).toHaveAccessibleDescription(description);
    await page.getByRole('tab', {name: 'Configuration', exact: true}).click();
  };
  await position();
  expect(slider()?.value).toBe(0);
  await expectRecommended('6 columns × 2 rows');
  await choose('Inline');
  expect(preview.querySelector('vyp-ha-slider')!.slot).toBe('inline-features');
  await expectRecommended('12 columns × 1 row');
  await controls();
  expect(preview.querySelector('vyp-ha-slider')!.slot).toBe('inline-features');
  expect(preview.querySelector('vyp-ha-cover-controls')!.slot).toBe('');
  await expectRecommended('12 columns × 2 rows');

  await page.getByRole('button', {name: 'Content', exact: true}).click();
  const vertical = page.getByRole('radio', {name: 'Vertical', exact: true});
  const horizontal = page.getByRole('radio', {name: 'Horizontal', exact: true});
  await vertical.click();
  expect(preview.querySelector('vyp-ha-slider')!.slot).toBe('');
  expect(Array.from(preview.querySelector('vyp-ha-tile-features')!.children, feature => feature.localName))
    .toEqual(['vyp-ha-slider', 'vyp-ha-cover-controls']);
  await expectRecommended('6 columns × 4 rows');
  await horizontal.click();
  await choose('Inline');
  slider()!.focus();
  await userEvent.keyboard('{PageUp}');
  expect(slider()?.value).toBe(10);
  await userEvent.keyboard('{Home}');
  expect(slider()?.value).toBe(0);
  await userEvent.keyboard('{PageUp}');
  expect(slider()?.value).toBe(10);
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  const yaml = (code.element() as HTMLTextAreaElement).value;
  const reordered = parseYaml(yaml) as Record<string, unknown> & {features: Array<{type: string}>};
  expect(reordered).toMatchObject({entity: 'cover.study', features: [{type: 'cover-position'},
    {type: 'cover-open-close'}], featurePosition: 'inline'});
  await code.fill(JSON.stringify({...reordered, features: [...reordered.features].reverse()}));
  expect(preview.querySelector('vyp-ha-cover-controls')!.slot).toBe('inline-features');
  await page.getByRole('button', {name: 'Save', exact: true}).click();
  await page.getByRole('button', {name: 'Edit tile'}).click();
  expect(slider()?.value).toBe(0);
  await page.getByRole('button', {name: 'Features', exact: true}).click();
  await page.getByRole('button', {name: 'Remove Cover open and close', exact: true}).click();
  expect(preview.querySelector('vyp-ha-slider')!.slot).toBe('inline-features');
  await page.getByRole('button', {name: 'Remove Cover position', exact: true}).click();
  expect(slider()).toBeNull();
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  expect(parseYaml((code.element() as HTMLTextAreaElement).value)).toMatchObject({features: [], featurePosition: 'bottom'});
});

it('preserves cover add order and duplicate feature instances', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile'}).click();
  await page.getByRole('button', {name: /Entity Reading light/u}).click();
  await page.getByRole('option', {name: /Shutter/u}).click();
  await page.getByRole('button', {name: 'Features', exact: true}).click();
  for (const label of ['Cover open and close', 'Cover position', 'Cover open and close']) {
    await page.getByRole('button', {name: 'Add feature', exact: true}).click();
    await page.getByRole('menuitem', {name: label, exact: true}).click();
  }
  const editor = document.querySelector('vyp-ha-section-card-editor')!;
  const preview = editor.querySelector('vyp-ha-tile')!;
  const menu = editor.querySelector('.tile-feature-menu')!;
  menu.dispatchEvent(new CustomEvent('ha-menu-select',
    {detail: {id: 'unknown-feature', kind: 'action'}, bubbles: true, composed: true, cancelable: true}));
  expect(preview.querySelector('vyp-ha-cover-controls')).not.toBeNull();
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  const yaml = (code.element() as HTMLTextAreaElement).value;
  expect(parseYaml(yaml)).toMatchObject({features: [{type: 'cover-open-close'},
    {type: 'cover-position'}, {type: 'cover-open-close'}]});
  await code.fill(JSON.stringify({...parseYaml(yaml), features: [{type: 'cover-position'}, {type: 'cover-open-close'}]}));
  expect(preview.querySelector('vyp-ha-slider')?.slot).toBe('');
  expect(preview.querySelector('vyp-ha-cover-controls')).not.toBeNull();
});

it('presents the native fallback readings and only disables unavailable cover position', async () => {
  const holder = document.createElement('div');
  document.body.append(holder);
  const config = {...initialConfiguration, entity: 'cover.study', features: [{type: 'cover-position' as const}]};
  const model: TilePreview = {level: 55, showInfo: false, lastChanged: 0, lastUpdated: 0, cover: 'open', coverPosition: 0};
  const update = vi.fn();
  const slider = page.getByRole('slider', {name: 'Cover position'});
  const cases: ReadonlyArray<readonly [TilePreview['cover'], number | null, string, boolean]> = [
    ['closed', 45, '0', false], ['unknown', 45, '0', false], ['unavailable', 45, '0', true],
    ['open', null, '0', false], ['open', 45.6, '46', false], ['opening', 101, '100', false],
    ['closing', -2, '0', false], ['open', NaN, '0', false],
  ];
  for (const [cover, coverPosition, value, disabled] of cases) {
    render(renderConfiguredTile(config, 'en', {...model, cover, coverPosition}, update), holder);
    await expect.element(slider).toHaveValue(value);
    if (disabled) await expect.element(slider).toBeDisabled();
    else await expect.element(slider).toBeEnabled();
  }
  expect(update).not.toHaveBeenCalled();
});

it('uses the accepted position for automatic cover state and omits unavailable or missing readings', async () => {
  const holder = document.createElement('div');
  document.body.append(holder);
  const config = {...initialConfiguration, entity: 'cover.study', features: [{type: 'cover-position' as const}]};
  const preview: TilePreview = {level: 55, showInfo: false, lastChanged: 0, lastUpdated: 0, cover: 'open', coverPosition: 72};
  const show = (patch: Partial<TilePreview>, overrides = config) =>
    render(renderConfiguredTile(overrides, 'en', {...preview, ...patch}, vi.fn()), holder);
  const state = (text: string) => page.getByText(text, {exact: true});
  const slider = page.getByRole('slider', {name: 'Cover position'});

  show({});
  await expect.element(state('Open · 72%')).toBeVisible();
  await expect.element(slider).toHaveValue('72');
  show({coverPosition: null}, {...config, state_content: 'current_position'});
  await expect.element(state('Open')).toBeVisible();
  show({availability: 'unavailable'});
  await expect.element(state('Unavailable')).toBeVisible();
  await expect.element(slider).toBeDisabled();
});

it('composes the native tile controls around an application-owned draft and an isolated live preview', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile'}).click();
  expect(page.getByRole('link', {name: 'Tile card help'}).element().getAttribute('href'))
    .toBe('https://www.home-assistant.io/dashboards/tile/');
  const editor = document.querySelector('vyp-ha-section-card-editor')!;
  const preview = editor.querySelector('vyp-ha-tile')!;
  const shown = page.elementLocator(preview);
  const content = () => page.elementLocator(editor.querySelector('vyp-ha-expansion')!);
  const expand = (name: string) => page.getByRole('button', {name, exact: true}).click();
  const choose = async (label: string, value: string) => {
    await page.getByRole('combobox', {name: label, exact: true}).click();
    await page.getByRole('option', {name: value, exact: true}).click();
  };
  await shown.getByRole('button', {name: /Reading light/u}).click();
  await expect.element(shown.getByRole('status')).toHaveTextContent('Showing entity information');
  expect(document.querySelector('vyp-ha-tile')!.querySelector('[role=status]')).toBeNull();
  await shown.getByRole('button', {name: /Reading light/u}).click();
  await expect.element(shown.getByRole('status')).not.toBeInTheDocument();

  await expand('Content');
  const restoreName = content().getByRole('button', {name: 'Restore default name', exact: true});
  await expect.element(restoreName).not.toBeInTheDocument();
  await content().getByRole('button', {name: 'Add', exact: true}).first().click();
  await page.getByRole('option', {name: 'Area', exact: true}).click();
  await expect.element(shown.getByText('Reading light Study', {exact: true})).toBeVisible();
  await expect.element(restoreName).toBeVisible();
  const moveDevice = () => content().getByRole('button', {name: 'Move Device', exact: true}).element();
  moveDevice().dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', altKey: true, bubbles: true, cancelable: true}));
  await expect.element(shown.getByText('Study Reading light', {exact: true})).toBeVisible();
  moveDevice().dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}));
  await expect.element(shown.getByText('Reading light Study', {exact: true})).toBeVisible();
  await restoreName.click();
  await expect.element(shown.getByText('Reading light', {exact: true})).toBeVisible();
  await expect.element(restoreName).not.toBeInTheDocument();
  await content().getByRole('button', {name: 'Add', exact: true}).first().click();
  await page.getByRole('option', {name: 'Area', exact: true}).click();
  await content().getByRole('button', {name: 'Remove Area', exact: true}).click();
  await expect.element(shown.getByText('Reading light', {exact: true})).toBeVisible();
  await content().getByRole('button', {name: 'Add', exact: true}).first().click();
  await page.getByRole('option', {name: 'Floor', exact: true}).click();
  await expect.element(shown.getByText('Reading light Upper floor', {exact: true})).toBeVisible();
  await content().getByRole('button', {name: 'Remove Floor', exact: true}).click();
  await content().getByRole('button', {name: 'Remove Device', exact: true}).click();
  expect(preview.state?.label).toBe('Reading light');
  await content().getByRole('button', {name: 'Icon Select an icon'}).click();
  await page.getByRole('option', {name: 'Lightning bolt', exact: true}).click();
  expect(preview.state?.iconPath).toBe('M7 2V13H10V22L17 10H13L17 2H7Z');
  await content().getByRole('button', {name: 'Color State color'}).click();
  await page.getByRole('option', {name: 'Blue', exact: true}).click();
  expect(preview.style.getPropertyValue('--tile-color')).toBe('var(--blue-color)');
  await content().getByRole('switch', {name: 'Show entity picture'}).click();
  const img = preview.querySelector('img')!;
  await img.decode();
  expect(img.getBoundingClientRect().width).toBe(36);
  await content().getByRole('switch', {name: 'Hide state'}).click();
  expect(preview.state?.display).toBeNull();
  await content().getByRole('switch', {name: 'Hide state'}).click();
  await content().getByRole('radio', {name: 'Vertical', exact: true}).click();
  expect(preview.state?.layout).toBe('vertical');
  await content().getByRole('radio', {name: 'Horizontal', exact: true}).click();
  expect(preview.state?.layout).toBe('horizontal');

  await expand('Interactions');
  await choose('Tap behavior', 'Toggle');
  await choose('Icon tap behavior', 'Toggle');
  await shown.getByRole('button', {name: 'Toggle', exact: true}).click();
  await expect.element(shown.getByText('Off', {exact: true})).toBeVisible();
  await shown.getByRole('button', {name: /Reading light Off/u}).click();
  await expect.element(shown.getByText('55%', {exact: true})).toBeVisible();
  await expand('Features');
  const brightness = async () => {
    await page.getByRole('button', {name: 'Add feature', exact: true}).click();
    await page.getByRole('menuitem', {name: 'Light brightness', exact: true}).click();
  };
  await brightness();
  await page.getByRole('radio', {name: 'Inline', exact: true}).click();
  const slider = shown.getByRole('slider', {name: 'Light brightness', exact: true});
  await expect.element(slider).toHaveValue('55');
  (slider.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(slider).toHaveValue('56');
  await page.getByRole('button', {name: 'Remove Light brightness', exact: true}).click();
  await expect.element(slider).not.toBeInTheDocument();
  await brightness();

  await page.getByRole('button', {name: /Entity Reading light/u}).click();
  await page.getByRole('option', {name: /Power meter/u}).click();
  await expect.element(page.getByText('No features available for this entity.')).toBeVisible();
  await expect.element(shown.getByText('21.5\u00a0W', {exact: true})).toBeVisible();
  expect(preview.state?.iconLabel).toBe('');
  expect(preview.querySelector('img')).toBeNull();
  await choose('Tap behavior', 'None');
  expect(preview.state?.actionable).toBe(false);
  preview.dispatchEvent(new CustomEvent('ha-tile-request', {detail: {kind: 'tile', id: 'sensor.power'}}));
  await expect.element(shown.getByRole('status')).not.toBeInTheDocument();
  await page.getByRole('button', {name: 'Show code editor'}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  const draft = parseYaml((code.element() as HTMLTextAreaElement).value);
  await code.fill(JSON.stringify({...draft, color: '#123456'}));
  expect(preview.style.getPropertyValue('--tile-color')).toBe('#123456');
});

it('adds, removes and serializes independent gesture actions in the tile draft', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile', exact: true}).click();
  await page.getByRole('button', {name: 'Interactions', exact: true}).click();
  const choose = async (label: string, value: string) => {
    await page.getByRole('combobox', {name: label, exact: true}).click();
    await page.getByRole('option', {name: value, exact: true}).click();
  };
  const preview = document.querySelector<HaTile>('vyp-ha-section-card-editor vyp-ha-tile')!;
  const add = page.getByRole('button', {name: 'Add interaction', exact: true});
  const menu = document.querySelector('vyp-ha-section-card-editor vyp-ha-menu')!;
  expect(menu.dispatchEvent(new CustomEvent('ha-menu-select', {detail: {id: 'missing'}, cancelable: true}))).toBe(true);
  for (const name of ['Hold behavior', 'Icon hold behavior', 'Double tap behavior', 'Icon double tap behavior']) {
    await add.click();
    await page.getByRole('menuitem', {name, exact: true}).click();
  }
  await expect.element(add).not.toBeInTheDocument();
  await choose('Hold behavior', 'Toggle');
  await choose('Icon double tap behavior', 'More info');
  await choose('Icon tap behavior', 'None');
  expect(preview.state).toMatchObject({gestures: {hold: true}, iconGestures: {doubleTap: true}, iconLabel: 'Icon', iconTap: false});
  preview.dispatchEvent(new CustomEvent('ha-tile-request', {detail: {kind: 'tile', id: 'light.reading', gesture: 'hold'}}));
  await expect.element(page.elementLocator(preview).getByText('Off', {exact: true})).toBeVisible();
  await page.elementLocator(preview).getByRole('button', {name: 'Icon', exact: true}).dblClick();
  await expect.element(page.elementLocator(preview).getByText('Showing entity information')).toBeVisible();
  await page.getByRole('button', {name: 'Remove Icon hold behavior', exact: true}).click();
  await expect.element(add).toBeVisible();
  await page.getByRole('button', {name: /Entity Reading light/u}).click();
  await page.getByRole('option', {name: /Power meter/u}).click();
  expect(preview.state?.gestures).toBeUndefined();
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code', exact: true});
  const draft = parseYaml((code.element() as HTMLTextAreaElement).value);
  expect(draft).toMatchObject({entity: 'sensor.power', hold: 'default', doubleTap: 'default', iconDoubleTap: 'more'});
  expect(draft).not.toHaveProperty('iconHold');
});

it('edits ordered state content, reveals timestamp options and preserves the draft in YAML', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {motion: 'reduced'}}));
  await page.getByRole('button', {name: 'Edit tile', exact: true}).click();
  await page.getByRole('button', {name: 'Content', exact: true}).click();
  const content = page.getByRole('group', {name: 'State content', exact: true}).getByRole('button', {name: 'Add', exact: true});
  const format = page.getByRole('combobox', {name: 'Time format', exact: true});
  const style = page.getByRole('combobox', {name: 'Time format style', exact: true});
  const choose = async (control: typeof content, option: string) => {
    if (control.element().getAttribute('aria-expanded') !== 'true') await control.click();
    await page.getByRole('option', {name: option, exact: true}).click();
  };
  const card = document.querySelector<HaTile>('vyp-ha-section-card-editor vyp-ha-tile')!;
  await expect.element(format).not.toBeInTheDocument();
  await choose(content, 'State');
  await choose(content, 'Last changed');
  await choose(content, 'Last updated');
  await choose(content, 'Light brightness');
  if (content.element().getAttribute('aria-expanded') === 'true') await userEvent.keyboard('{Escape}');
  await expect.element(format).toBeVisible();
  await expect.element(style).not.toBeInTheDocument();
  await choose(format, 'Time');
  await choose(style, 'Long');
  expect(card.state?.display?.content?.map(value => value.kind)).toEqual(['binary', 'timestamp', 'timestamp', 'number']);
  expect(card.shadowRoot?.querySelector('[part=state]')?.textContent).toBe('On · 10:15:24 AM · 10:18:30 AM · 55%');
  const viewport = [window.innerWidth, window.innerHeight] as const;
  try {
    await page.viewport(360, 800);
    const row = document.querySelector<HTMLElement>('.tile-time-format')!;
    expect(row.scrollWidth).toBe(row.clientWidth);
    expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(360);
  } finally {await page.viewport(...viewport);}
  await choose(format, 'Date and time');
  expect(card.state?.display?.content?.[1]).toMatchObject({format: {type: 'datetime', style: 'long'}});
  await choose(style, 'Auto');
  expect(card.state?.display?.content?.[1]).toMatchObject({format: 'datetime'});
  await choose(format, 'Auto');
  await expect.element(style).not.toBeInTheDocument();
  await choose(format, 'Date');
  await choose(style, 'Short');
  await page.getByRole('button', {name: 'Show code editor', exact: true}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  const draft = parseYaml((code.element() as HTMLTextAreaElement).value);
  expect(draft).toMatchObject({state_content: ['state', 'last_changed', 'last_updated', 'brightness'], time_format: {type: 'date', style: 'short'}});
  await code.fill(JSON.stringify({...draft, entity: 'sensor.power', state_content: ['last_updated', 'brightness']}));
  expect(card.state?.display?.content?.map(value => value.kind)).toEqual(['timestamp']);
  await code.fill(JSON.stringify({...draft, state_content: 'last_updated'}));
  await expect.element(code).toHaveAttribute('aria-invalid', 'false');
  expect(card.shadowRoot?.querySelector('[part=state]')?.textContent).toBe('12/7/2026');
  await page.getByRole('button', {name: 'Show visual editor', exact: true}).click();
  await page.getByRole('button', {name: 'Remove Last updated', exact: true}).click();
  await expect.element(format).not.toBeInTheDocument();
  expect(card.shadowRoot?.querySelector('[part=state]')?.textContent).toBe('55%');
  await page.getByRole('switch', {name: 'Hide state', exact: true}).click();
  await expect.element(content).not.toBeInTheDocument();
  await expect.element(format).not.toBeInTheDocument();
  expect(card.state?.display).toBeNull();
});

it('uses automatic light brightness until an explicit State choice is saved', async()=>{
  const example=renderCardEditor({...initialArgs,editorAvailability:'available'}, {globals:{motion:'reduced'}});
  document.body.append(example);
  const saved=example.querySelector<HaTile>('vyp-ha-tile')!;
  await expect.element(page.elementLocator(saved).getByText('55%',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Edit tile',exact:true}).click();
  const editor=example.querySelector('vyp-ha-section-card-editor')!;
  const preview=page.elementLocator(editor.querySelector('vyp-ha-tile')!);
  await expect.element(preview.getByText('55%',{exact:true})).toBeVisible();
  const toggle=preview.getByRole('button',{name:'Toggle',exact:true});
  await toggle.click();
  await expect.element(preview.getByText('Off',{exact:true})).toBeVisible();
  await toggle.click();
  await expect.element(preview.getByText('55%',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Content',exact:true}).click();
  const content=page.getByRole('group',{name:'State content',exact:true}).getByRole('button',{name:'Add',exact:true});
  await content.click();
  await page.getByRole('option',{name:'State',exact:true}).click();
  if (content.element().getAttribute('aria-expanded') === 'true') await userEvent.keyboard('{Escape}');
  await expect.element(preview.getByText('On',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect.element(page.getByRole('dialog',{name:'Tile card configuration',exact:true})).not.toBeInTheDocument();
  expect(saved.shadowRoot?.querySelector('[part=state]')?.textContent).toBe('On');
});

it.each([
  ['unavailable','No disponible',true],
  ['unknown','Desconocido',false],
] as const)('shows localized %s states in the saved tile and the editor preview',async(availability,message,badge)=>{
  const example=renderCardEditor({...initialArgs,editorAvailability:availability}, {globals:{locale:'es',motion:'reduced'}});
  document.body.append(example);
  const saved=example.querySelector<HaTile>('vyp-ha-tile')!;
  await expect.element(page.elementLocator(saved).getByText(message,{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Editar mosaico',exact:true}).click();
  const preview=example.querySelector<HaTile>('vyp-ha-section-card-editor vyp-ha-tile')!;
  await expect.element(page.elementLocator(preview).getByText(message,{exact:true})).toBeVisible();
  expect(Boolean(preview.shadowRoot?.querySelector('[part=availability-badge]'))).toBe(badge);
});
