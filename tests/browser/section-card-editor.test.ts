import {afterEach, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerSections, registerSectionCardEditor, type SectionCardEditorEvent} from '../../packages/core/src/components/sections.js';
import {registerField} from '../../packages/core/src/components/field.js';
import {registerTile} from '../../packages/core/src/components/dashboard.js';
import {sectionCardEditorState} from '../../packages/core/src/sections-contracts.js';
import {renderCardEditor} from '../../stories/section-card-editor.example.js';
import {initialArgs} from '../../stories/sections.example.js';

registerSectionCardEditor();
registerField();
registerTile();
registerSections();
afterEach(() => document.body.replaceChildren());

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

it('uses the editor from a consumer and keeps unsaved projected fields out of the committed preview', async () => {
  document.body.append(renderCardEditor(initialArgs, {globals: {}}));
  const launch = page.getByRole('button', {name: 'Edit tile'});
  await launch.click();
  const dialog = page.getByRole('dialog', {name: 'Tile card configuration'});
  const name = page.getByRole('textbox', {name: 'Name'});
  await expect.element(name).toHaveValue('Reading light');
  await name.fill('');
  await expect.element(page.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-disabled', 'true');
  await name.fill('Porch');
  await expect.element(page.getByText('Porch', {exact: true})).toBeVisible();
  await page.getByRole('tab', {name: 'Visibility'}).click();
  await page.getByRole('button', {name: 'Add condition'}).click();
  await expect.element(page.getByText('Show while the reading light is on')).toBeVisible();
  await page.getByRole('button', {name: 'Remove condition'}).click();
  await page.getByRole('button', {name: 'Show code editor'}).click();
  const code = page.getByRole('textbox', {name: 'Card configuration code'});
  await code.fill('{"name":""}');
  await expect.element(page.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-disabled', 'true');
  await code.fill('{');
  await expect.element(page.getByRole('alert')).toHaveTextContent('Enter valid JSON with a nonempty name.');
  await expect.element(page.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-disabled', 'true');
  await code.fill('{"name":"From code"}');
  await expect.element(page.getByText('From code', {exact: true})).toBeVisible();
  await page.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await launch.click();
  await expect.element(name).toHaveValue('Reading light');
  await name.fill('Porch');
  await page.getByRole('button', {name: 'Save'}).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(page.getByText('Porch', {exact: true}).first()).toBeVisible();
});

it('keeps the catalog layout example and live preview localized', async () => {
  document.body.append(renderCardEditor({...initialArgs, double: true, rtl: true, editorPanel: 'layout'},
    {globals: {locale: 'es', theme: 'dark'}}));
  await page.getByRole('button', {name: 'Editar mosaico'}).click();
  const dialog = page.getByRole('dialog', {name: 'Configuración de tarjeta Mosaico'});
  const width = page.getByRole('slider', {name: 'Ancho'});
  await expect.element(width).toHaveAttribute('aria-valuemax', '48');
  (width.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(width).toHaveAttribute('aria-valuenow', '9');
  await page.getByRole('switch', {name: 'Ancho completo'}).click();
  await page.getByRole('switch', {name: 'Ajustar altura al contenido'}).click();
  await expect.element(width).toHaveAttribute('aria-valuetext', 'Ancho completo');
  await expect.element(page.getByRole('slider', {name: 'Altura'})).toHaveAttribute('aria-valuetext', 'Ajustar altura al contenido');
});
