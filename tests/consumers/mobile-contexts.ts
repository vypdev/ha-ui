import assert from 'node:assert/strict';
import type {FrameLocator, Page} from 'playwright';

const widths = [[390, 723], [412, 828], [412, 514]] as const;
const contexts = ['standalone', 'embedded', 'ingress'] as const;
const device = 'Workshop temperature sensor';

export async function exerciseMobileReferenceContexts(page: Page, url: string, parent: string) {
  const cases: {context: typeof contexts[number]; viewport: readonly [number, number]; pages: string[]; appearance: string; draftAndFocusPreserved: boolean; horizontalOverflow: boolean}[] = [];
  const childOrigin = new URL(url).origin;
  for (const [width, height] of widths) {
    for (const context of contexts) {
      await page.setViewportSize({width, height});
      const address = new URL('mobile-context.html', url);
      address.searchParams.set('context', context);
      let scope: Page | FrameLocator = page;
      if (context === 'ingress') {
        address.searchParams.set('parentOrigin', parent);
        await page.goto(parent + '/reference-pages-host.html');
        await page.evaluate(source => {
          const frame = document.createElement('iframe');
          frame.id = 'mobile-reference';
          frame.title = 'Integration example';
          frame.src = source;
          frame.style.cssText = 'display:block;width:100%;height:100dvh;border:0';
          document.body.append(frame);
        }, address.href);
        scope = page.frameLocator('#mobile-reference');
      } else {
        await page.goto(address.href);
      }
      const root = scope.locator('#configuration');
      const row = root.getByRole('button', {name: device, exact: true});
      await row.waitFor();
      const noOverflow = () => root.evaluate(element => {
        const view = element.ownerDocument.defaultView!;
        return element.ownerDocument.documentElement.scrollWidth <= view.innerWidth;
      });
      assert.equal(await noOverflow(), true, context + ' list overflows at ' + width + 'x' + height);
      await row.click();
      await root.getByRole('heading', {name: device, level: 1, exact: true}).waitFor();
      assert.equal(await noOverflow(), true, context + ' detail overflows at ' + width + 'x' + height);
      await root.getByRole('button', {name: 'Edit device', exact: true}).click();
      const dialog = scope.locator('vyp-ha-dialog').filter({has: scope.locator('form.vyp-ha-registry-editor-fields')});
      const input = dialog.getByRole('textbox', {name: 'Name', exact: true});
      await input.fill('Mobile context draft');
      assert.equal(await input.evaluate(element => element.matches(':focus')), true);
      assert.equal(await noOverflow(), true, context + ' editor overflows at ' + width + 'x' + height);
      const snapshot = {version: 1, revision: 1, theme: 'dark', locale: 'es', direction: 'rtl'};
      if (context === 'ingress') {
        await page.locator('#mobile-reference').evaluate((element, payload) => {
          (element as HTMLIFrameElement).contentWindow!.postMessage({type: 'ha-ui:appearance', snapshot: payload.snapshot}, payload.origin);
        }, {origin: childOrigin, snapshot});
      } else {
        await page.locator('#appearance').evaluate(element => (element as HTMLButtonElement).click());
      }
      await scope.locator('#configuration[data-appearance-revision="1"][lang="es"][dir="rtl"][data-vyp-ha-theme="dark"]').waitFor();
      const translated = dialog.getByRole('textbox', {name: 'Nombre', exact: true});
      assert.equal(await translated.inputValue(), 'Mobile context draft');
      assert.equal(await translated.evaluate(element => element.matches(':focus')), true);
      assert.equal(await noOverflow(), true, context + ' localized editor overflows at ' + width + 'x' + height);
      if (context === 'embedded') {
        const sibling = scope.locator('#neighbor');
        assert.equal(await sibling.getAttribute('lang'), 'en');
        assert.equal(await sibling.getAttribute('dir'), 'ltr');
      }
      await dialog.getByRole('button', {name: 'Cancelar', exact: true}).click();
      await root.getByRole('heading', {name: device, level: 1, exact: true}).waitFor();
      const edit = root.getByRole('button', {name: 'Editar dispositivo', exact: true});
      assert.equal(await edit.evaluate(element => element.matches(':focus')), true);
      await root.getByRole('button', {name: 'Volver a los dispositivos', exact: true}).click();
      await root.getByRole('button', {name: device, exact: true}).waitFor();
      assert.equal(await noOverflow(), true, context + ' returned list overflows at ' + width + 'x' + height);
      cases.push({context, viewport: [width, height], pages: ['list', 'detail', 'editor'],
        appearance: 'light/en/ltr → dark/es/rtl', draftAndFocusPreserved: true, horizontalOverflow: false});
    }
  }
  assert.equal(cases.length, widths.length * contexts.length);
  return {engine: page.context().browser()!.browserType().name(), channel: process.env.HA_UI_BROWSER_CHANNEL === 'chrome' ? 'chrome' : 'bundled', cases};
}
