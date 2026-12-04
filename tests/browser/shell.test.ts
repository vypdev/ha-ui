import {afterEach, describe, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerAppShell} from '../../packages/core/src/components/shell.js';
import {registerTabs} from '../../packages/core/src/components/tabs.js';
import {registerList} from '../../packages/core/src/components/list.js';
import {listState} from '../../packages/core/src/interactive-row-contracts.js';
import {navigationState} from '../../packages/core/src/contracts.js';
import {shellState, type ShellIntent} from '../../packages/core/src/shell-contracts.js';

registerAppShell();
registerTabs();
afterEach(() => document.body.replaceChildren());

async function shell(context: 'standalone' | 'embedded', width: number) {
  const host = document.createElement('vyp-ha-app-shell');
  host.style.width = width + 'px';
  const base = shellState({title: 'Integration settings', context});
  host.state = base;
  const sidebar = document.createElement('a');
  sidebar.href = '#devices';
  sidebar.textContent = 'Devices';
  sidebar.slot = 'sidebar';
  const content = document.createElement('button');
  content.textContent = 'Edit schedule';
  const action = document.createElement('button');
  action.slot = 'actions';
  action.textContent = 'Save settings';
  host.append(sidebar, content, action);
  document.body.append(host);
  await host.updateComplete;
  return {host, base, sidebar, content};
}

describe('application shell', () => {
  it('updates the compact layout on window resize without a host resize observation', async () => {
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => {});
    try {
      const {host, base} = await shell('standalone', 1536);
      host.state = {...base, compactToolbar: true, compactToolbarLeading: true, subpageNavigation: true};
      await host.updateComplete;
      const root = host.shadowRoot!;
      expect(root.querySelector('[data-docked]')).not.toBeNull();

      host.style.width = '768px';
      window.dispatchEvent(new Event('resize'));
      await expect.poll(() => root.querySelector('[data-docked]')).toBeNull();
      expect(root.querySelector('[data-compact-leading]')).not.toBeNull();
      expect(root.querySelector('.bottom-navigation')).not.toBeNull();

      // The breakpoint measures the content box, including fractional widths.
      host.style.cssText = 'box-sizing: border-box; width: 910.25px; padding-inline: 20px;';
      window.dispatchEvent(new Event('resize'));
      await expect.poll(() => root.querySelector('[data-docked]')).not.toBeNull();
      expect(root.querySelector('.bottom-navigation')).toBeNull();

      host.style.cssText = 'display: none';
      window.dispatchEvent(new Event('resize'));
      await expect.poll(() => root.querySelector('[data-docked]')).toBeNull();
      expect(root.querySelector('.bottom-navigation')).not.toBeNull();
    } finally {
      observe.mockRestore();
    }
  });

  it('projects an embedded page and toolbar without rendering a second sidebar', async () => {
    const empty = document.createElement('vyp-ha-app-shell');
    document.body.append(empty);
    await empty.updateComplete;
    expect(empty.shadowRoot!.querySelector('header')).toBeNull();
    const {host, base} = await shell('embedded', 320);
    await expect.element(page.getByRole('heading', {name: 'Integration settings'})).toBeVisible();
    await expect.element(page.getByRole('button', {name: 'Save settings'})).toBeVisible();
    await expect.element(page.getByRole('button', {name: 'Edit schedule'})).toBeVisible();
    expect(host.shadowRoot!.querySelector('dialog, nav')).toBeNull();
    expect(() => {host.state = {...base, drawerOpen: true};}).toThrow('invalid_shell');
    expect(host.state).toEqual(base);
    expect(registerAppShell()).toBe(customElements.get('vyp-ha-app-shell'));
    expect(() => registerAppShell({get: () => class extends HTMLElement {}} as unknown as CustomElementRegistry)).toThrow();
  });

  it('reserves the physical left safe area in the docked sidebar and preserves the compact drawer width', async () => {
    const {host, base} = await shell('standalone', 871);
    const footer = document.createElement('a');
    footer.slot = 'sidebar-footer';
    footer.href = '#documentation';
    footer.textContent = 'Documentation';
    host.append(footer);
    host.state = {...base, sidebarTitle: 'Workspace'};
    await host.updateComplete;
    const root = host.shadowRoot!;
    const dock = root.querySelector('aside')!;
    const heading = dock.querySelector<HTMLElement>('[part=sidebar-heading]')!;
    const main = root.querySelector<HTMLElement>('[part=main]')!;
    const navigation = dock.querySelector('nav')!;
    const dockFooter = dock.querySelector<HTMLElement>('[part=sidebar-footer]')!;
    const geometry = () => {
      const {left, right, width} = dock.getBoundingClientRect();
      const {left: mainLeft, right: mainRight} = main.getBoundingClientRect();
      return {
        width,
        mainBoundary: host.dir === 'rtl' ? mainRight - left : mainLeft - right,
        navigationInset: navigation.getBoundingClientRect().left - left,
        footerInset: dockFooter.getBoundingClientRect().left - left,
        titlePadding: getComputedStyle(heading).paddingInlineStart,
      };
    };
    expect(geometry()).toEqual({width: 256, mainBoundary: 0, navigationInset: 0, footerInset: 0, titlePadding: '4px'});
    host.style.setProperty('--safe-area-inset-left', '32px');
    host.style.setProperty('--safe-area-inset-right', '9px');
    expect(geometry()).toEqual({width: 288, mainBoundary: 0, navigationInset: 32, footerInset: 32, titlePadding: '36px'});

    host.dir = 'rtl';
    expect(geometry()).toEqual({width: 288, mainBoundary: 0, navigationInset: 33, footerInset: 33, titlePadding: '36px'});
    host.state = {...host.state!, sidebarCollapsed: true};
    await host.updateComplete;
    expect(geometry().width).toBe(88);
    host.style.setProperty('--ha-sidebar-collapsed-width', '60px');
    expect(geometry().width).toBe(92);
    host.style.setProperty('--ha-sidebar-width', '310px');
    expect(geometry().width).toBe(92);

    host.state = {...host.state!, sidebarCollapsed: false};
    await host.updateComplete;
    expect(geometry().width).toBe(310);
    host.style.removeProperty('--ha-sidebar-width');
    host.style.setProperty('--ha-sidebar-expanded-width', '264px');
    expect(geometry().width).toBe(296);

    host.style.width = '870px';
    host.state = {...host.state!, drawerOpen: true};
    await expect.poll(() => root.querySelector('dialog')?.matches(':modal')).toBe(true);
    const drawer = root.querySelector('dialog')!;
    expect(drawer.getBoundingClientRect().width).toBe(264);
    expect(getComputedStyle(drawer.querySelector<HTMLElement>('.sidebar-layout')!).paddingInlineStart).toBe('9px');
  });

  it('keeps named sidebar links, a fixed footer and the caller-owned control in the rail and drawer', async () => {
    registerList();
    const {host, base, sidebar} = await shell('standalone', 1080);
    sidebar.remove();
    const list = document.createElement('vyp-ha-list');
    list.slot = 'sidebar';
    list.state = listState({appearance: 'sidebar', kind: 'navigation', label: 'Destinations', items: Array.from({length: 30}, (_, i) => ({
      id: `page-${i}`, label: `Page ${i}`, href: `#page-${i}`, current: i === 0, iconPath: 'M2 2H22V22H2Z',
      ...(i === 0 && {sidebarCount:{text:'7',description:'7 new devices'}}),
    }))});
    const control = document.createElement('button');
    control.textContent = 'Change sidebar density';
    control.slot = 'sidebar-control';
    const footer = document.createElement('a');
    footer.href = '#documentation';
    footer.slot = 'sidebar-footer';
    footer.textContent = 'Documentation';
    const footerList = document.createElement('vyp-ha-list');
    footerList.slot = 'sidebar-footer';
    footerList.state = listState({appearance: 'sidebar', label: 'Account', items: [{id: 'profile', label: 'My profile', href: '#profile'}]});
    const contentList = document.createElement('vyp-ha-list');
    contentList.state = listState({appearance: 'sidebar', label: 'Related pages', items: [{id: 'archive', label: 'Archive', href: '#archive'}]});
    host.append(list, control, footerList, footer, contentList);
    host.state = {...base, sidebarTitle: 'Workspace'};
    host.style.setProperty('--divider-color', '#345678');
    host.style.setProperty('--ha-box-shadow-l', '0 8px 16px rgb(0 0 0 / .4)');
    host.style.setProperty('--wa-shadow-l', '0 2px 4px #000');
    control.onclick = () => {host.state = {...host.state!, sidebarCollapsed: !host.state!.sidebarCollapsed};};
    await expect.element(page.getByRole('link', {name: 'Page 0', exact: true})).toBeVisible();
    const root = host.shadowRoot!;
    const aside = root.querySelector('aside')!;
    const scroll = root.querySelector<HTMLElement>('[part=sidebar-navigation]')!;
    const footerY = footer.getBoundingClientRect().top;
    expect(aside.getBoundingClientRect().width).toBe(256);
    expect(getComputedStyle(aside).backgroundClip).toBe('padding-box');
    expect(getComputedStyle(aside).borderInlineEndColor).toBe('rgb(52, 86, 120)');
    expect(getComputedStyle(aside).boxShadow).toBe('none');
    expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
    scroll.scrollTop = 100;
    expect(footer.getBoundingClientRect().top).toBe(footerY);
    scroll.scrollTop = 0;
    const row = list.shadowRoot!.querySelector('vyp-ha-interactive-row')!;
    const paint = row.shadowRoot!.querySelector('[part=surface]')!;
    const headline = row.shadowRoot!.querySelector('[part=headline]')!;
    const inlineCount = row.shadowRoot!.querySelector('[part=sidebar-count]')!;
    const railCount = row.shadowRoot!.querySelector('[part=sidebar-count-rail]')!;
    expect(paint.getBoundingClientRect().height).toBe(40);
    expect(row.focusTarget!.getBoundingClientRect().height).toBe(44);
    expect(getComputedStyle(headline).clipPath).toBe('none');
    expect(getComputedStyle(inlineCount).display).toBe('flex');
    expect(getComputedStyle(railCount).display).toBe('none');
    await expect.element(page.getByRole('link', {name:'Page 0',exact:true})).toHaveAccessibleDescription('7 new devices');
    await page.getByRole('button', {name: 'Change sidebar density'}).click();
    await expect.poll(() => aside.getBoundingClientRect().width).toBe(56);
    expect(getComputedStyle(headline).clipPath).toBe('inset(50%)');
    expect(getComputedStyle(inlineCount).display).toBe('none');
    expect(getComputedStyle(railCount).display).toBe('flex');
    expect(railCount.getBoundingClientRect().left-paint.getBoundingClientRect().left).toBe(26);
    const {items,...listOptions}=list.state!;
    list.state=listState({...listOptions,items:[{...items[0],sidebarCount:{text:'8',description:'8 new devices'}},...items.slice(1)]});
    await expect.element(page.getByRole('link', {name:'Page 0',exact:true})).toHaveAccessibleDescription('8 new devices');
    expect(railCount.textContent).toBe('8');
    const contentRow = contentList.shadowRoot!.querySelector('vyp-ha-interactive-row')!;
    expect(getComputedStyle(contentRow.shadowRoot!.querySelector('[part=headline]')!).clipPath).toBe('none');
    await expect.element(page.getByRole('link', {name: 'Page 0', exact: true})).toHaveAttribute('aria-current', 'page');
    expect(document.activeElement).toBe(control);
    host.dir = 'rtl';
    expect(aside.getBoundingClientRect().right).toBe(host.getBoundingClientRect().right);
    expect(railCount.getBoundingClientRect().left-paint.getBoundingClientRect().left).toBe(26);

    host.addEventListener('ha-shell-request', event => {host.state = {...host.state!, drawerOpen: event.detail.open};});
    host.style.width = '320px';
    await page.getByRole('button', {name: 'Open navigation'}).click();
    const drawer = root.querySelector('dialog')!;
    await expect.poll(() => drawer.matches(':modal')).toBe(true);
    const rect = drawer.getBoundingClientRect();
    const drawerTitle = drawer.querySelector('[part=sidebar-title]')!;
    const footerPaint = footerList.shadowRoot!.querySelector('vyp-ha-interactive-row')!.shadowRoot!.querySelector('[part=surface]')!;
    expect(rect.width).toBe(256);
    expect(rect.right).toBe(window.innerWidth);
    expect(getComputedStyle(drawer).borderInlineEndColor).toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(drawer).boxShadow).toBe('rgba(0, 0, 0, 0.4) 0px 8px 16px 0px');
    expect(rect.right-drawerTitle.getBoundingClientRect().right).toBe(20);
    expect(rect.right-paint.getBoundingClientRect().right).toBe(4);
    expect(paint.getBoundingClientRect().width).toBe(240);
    expect(footerPaint.getBoundingClientRect().width).toBe(240);
    expect(getComputedStyle(headline).clipPath).toBe('none');
    expect(getComputedStyle(inlineCount).display).toBe('flex');
    expect(getComputedStyle(railCount).display).toBe('none');
    expect(inlineCount.getBoundingClientRect().left-rect.left).toBe(24);
    host.style.setProperty('--safe-area-inset-left', '5px');
    host.style.setProperty('--safe-area-inset-right', '9px');
    expect(rect.right-drawerTitle.getBoundingClientRect().right).toBe(29);
    expect(rect.right-paint.getBoundingClientRect().right).toBe(13);
    expect(paint.getBoundingClientRect().width).toBe(231);
    host.dir = 'ltr';
    expect(drawerTitle.getBoundingClientRect().left).toBe(25);
    expect(paint.getBoundingClientRect().left).toBe(9);
    expect(footerPaint.getBoundingClientRect().width).toBe(235);
    await expect.element(page.getByRole('link', {name: 'Documentation'})).toBeVisible();
    row.focus();
    expect(drawer.matches(':focus-within')).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => drawer.open).toBe(false);
    expect(root.activeElement?.getAttribute('aria-label')).toBe('Open navigation');
    await page.getByRole('button', {name: 'Open navigation'}).click();
    await page.getByRole('button', {name: 'Close navigation'}).click();
    await expect.poll(() => drawer.open).toBe(false);
  });

  it('reveals the Home Assistant drawer close control when it receives keyboard focus', async () => {
    const {host, base, sidebar} = await shell('standalone', 320);
    host.state = {...base, sidebarTitle: 'Workspace', drawerCloseButton: 'focus-visible'};
    sidebar.style.display = 'block';
    sidebar.style.minBlockSize = '200dvh';
    const intents: ShellIntent[] = [];
    host.addEventListener('ha-shell-request', event => {
      intents.push(event.detail);
      host.state = {...host.state!, drawerOpen: event.detail.open};
    });
    const root = host.shadowRoot!;
    const open = page.getByRole('button', {name: 'Open navigation'});
    await open.click();
    const dialog = root.querySelector('dialog')!;
    const title = dialog.querySelector('[part=sidebar-title]')!;
    const close = dialog.querySelector('[part=sidebar-dismiss]')!;
    const navigation = dialog.querySelector<HTMLElement>('[part=sidebar-navigation]')!;
    await expect.poll(() => root.activeElement).toBe(title);
    expect(getComputedStyle(dialog).overflow).toBe('visible');
    const titleTop = title.getBoundingClientRect().top;
    navigation.scrollTop = 42;
    expect(navigation.scrollTop).toBe(42);
    expect(title.getBoundingClientRect().top).toBe(titleTop);
    expect(getComputedStyle(close).opacity).toBe('0');
    expect(getComputedStyle(close).pointerEvents).toBe('none');
    await userEvent.keyboard('{Tab}');
    expect(root.activeElement).toBe(close);
    expect(getComputedStyle(close).opacity).toBe('1');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => dialog.open).toBe(false);
    expect(intents.at(-1)).toEqual({open: false, reason: 'dismiss'});
    expect(root.activeElement?.getAttribute('part')).toBe('drawer-trigger');

    host.state = {...base, drawerCloseButton: 'focus-visible'};
    await open.click();
    await expect.poll(() => dialog.open).toBe(true);
    expect(getComputedStyle(dialog).overflow).toBe('auto');
    expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
    await userEvent.keyboard('{Escape}');
  });

  it('accepts a directed drawer swipe through the same controlled dismissal request as the close button', async () => {
    const {host, base, sidebar} = await shell('standalone', 320);
    const intents: ShellIntent[] = [];
    let accept = false;
    host.addEventListener('ha-shell-request', event => {
      intents.push(event.detail);
      if (accept) host.state = {...host.state!, drawerOpen: event.detail.open};
    });
    const drawer = host.shadowRoot!.querySelector('dialog')!;
    const send = (type: string, time: number, x: number, y: number, count = 1) => {
      const touches = Array.from({length: count}, (_, identifier) => new Touch({target: sidebar, identifier, clientX: x, clientY: y}));
      const event = new TouchEvent(type, {touches, bubbles: true, composed: true});
      Object.defineProperty(event, 'timeStamp', {value: time});
      sidebar.dispatchEvent(event);
    };
    const swipe = (x: number, y: number, time: number, release = time + 10) => {
      send('touchstart', 100, 160, 140);
      send('touchmove', time, x, y);
      send('touchend', release, x, y, 0);
    };
    swipe(20, 140, 400);
    expect(intents).toEqual([]);
    host.state = {...base, drawerOpen: true};
    await host.updateComplete;
    expect(drawer.matches(':modal')).toBe(true);

    swipe(80, 230, 180);
    swipe(222, 140, 180);
    swipe(110, 140, 310);
    swipe(90, 140, 140, 280);
    swipe(108, 140, 100);
    send('touchstart', 100, 150, 140, 2);
    send('touchmove', 150, 70, 140);
    send('touchend', 200, 70, 140, 0);
    send('touchstart', 100, 300, 140);
    send('touchmove', 140, 100, 140);
    send('touchend', 150, 100, 140, 0);
    send('touchstart', 100, 160, 140);
    send('touchmove', 130, 120, 140, 2);
    send('touchend', 150, 120, 140, 0);
    send('touchstart', 100, 160, 140);
    send('touchmove', 140, 90, 140);
    send('touchcancel', 150, 90, 140, 0);
    send('touchend', 200, 90, 140, 0);
    expect(intents).toEqual([]);

    swipe(90, 140, 150);
    expect(intents).toEqual([{open: false, reason: 'dismiss'}]);
    expect(drawer.open).toBe(true);
    accept = true;
    swipe(20, 140, 600, 800);
    await host.updateComplete;
    expect(intents.at(-1)).toEqual({open: false, reason: 'dismiss'});
    expect(drawer.open).toBe(false);

    host.dir = 'rtl';
    host.state = {...base, drawerOpen: true};
    await host.updateComplete;
    const {left} = drawer.getBoundingClientRect();
    send('touchstart', 100, left + 66, 140);
    send('touchmove', 150, left + 151, 140);
    send('touchend', 175, left + 151, 140, 0);
    await host.updateComplete;
    expect(intents).toHaveLength(3);
    expect(drawer.open).toBe(false);
  });

  it('projects the compact leading action in both contexts and keeps its focus through resize', async () => {
    const {host, base} = await shell('standalone', 320);
    const link = document.createElement('a');
    link.slot = 'leading';
    link.href = '#integrations';
    link.textContent = 'Back to integrations';
    host.append(link);
    host.state = {...base, compactToolbar: true, compactToolbarLeading: true};
    await expect.element(page.getByRole('link', {name: 'Back to integrations'})).toBeVisible();
    expect(host.shadowRoot!.querySelector('dialog')).toBeNull();
    expect(host.shadowRoot!.querySelector('[part=drawer-trigger]')).toBeNull();
    const content = host.shadowRoot!.querySelector('[part=content]')!;
    expect(getComputedStyle(content).getPropertyValue('--ha-compact-toolbar-leading-space').trim()).toBe('52px');
    link.focus();
    host.style.width = '871px';
    await expect.poll(() => host.shadowRoot!.querySelector('[data-compact-leading]')).toBeNull();
    expect(document.activeElement).toBe(link);
    host.state = {...host.state!, context: 'embedded'};
    host.style.width = '320px';
    await expect.poll(() => getComputedStyle(content).getPropertyValue('--ha-compact-toolbar-leading-space').trim()).toBe('52px');
    expect(document.activeElement).toBe(link);
  });

  it('keeps the native detail title and projected actions in a narrow container', async () => {
    const {host, base, sidebar} = await shell('standalone', 360);
    const root = host.shadowRoot!;
    const leading = document.createElement('a');
    leading.href = '#devices';
    leading.slot = 'leading';
    leading.textContent = 'Back';
    leading.style.cssText = 'display:grid;place-items:center;inline-size:48px;block-size:48px;color:inherit';
    const actions = [host.querySelector<HTMLButtonElement>('[slot=actions]')!, document.createElement('button')];
    actions[1].slot = 'actions';
    actions[1].textContent = 'Menu';
    for (const action of actions) action.style.cssText = 'inline-size:48px;block-size:48px;color:inherit';
    host.append(leading, actions[1]);
    host.style.setProperty('--vyp-ha-font-family', 'monospace');
    host.style.setProperty('--sidebar-icon-color', 'rgb(180, 190, 200)');
    host.state = {...base, drawerOpen: true};
    await host.updateComplete;
    const drawer = root.querySelector('dialog')!;
    expect(drawer.matches(':modal')).toBe(true);
    const trigger = root.querySelector<HTMLButtonElement>('[part=drawer-trigger]')!;
    const intents: ShellIntent[] = [];
    host.addEventListener('ha-shell-request', event => {intents.push(event.detail);});

    const title = 'HA UI Registry Filters Lab';
    host.state = {...base, headerLayout: 'detail', title};
    await expect.element(page.getByRole('heading', {name: title, exact: true})).toBeVisible();
    await expect.element(page.getByRole('button', {name: 'Save settings'})).toBeVisible();
    expect(root.querySelector('dialog, [part=drawer-trigger]')).toBeNull();
    trigger.click();
    expect(intents).toEqual([]);
    const heading = root.querySelector('h1')!;
    const header = root.querySelector('header')!;
    const layout = () => {
      const {x, y, width, height} = heading.getBoundingClientRect();
      const outer = header.getBoundingClientRect();
      return [outer.height, x - outer.x, y - outer.y, width, height];
    };
    expect(layout()).toEqual([56, 68, -4.5, 184, 64]);
    expect(getComputedStyle(leading).color).toBe('rgb(180, 190, 200)');
    expect(getComputedStyle(actions[0]).color).toBe('rgb(180, 190, 200)');
    leading.focus();
    host.dir = 'rtl';
    expect(layout()).toEqual([56, 108, -4.5, 184, 64]);
    host.style.width = '871px';
    await expect.poll(() => root.querySelector<HTMLSlotElement>('aside slot[name=sidebar]')?.assignedElements()).toEqual([sidebar]);
    expect(getComputedStyle(heading).marginInlineStart).toBe('24px');
    expect(heading.getBoundingClientRect().height).toBe(32);
    expect(document.activeElement).toBe(leading);

    host.state = {...host.state!, context: 'embedded'};
    host.style.width = '360px';
    await expect.poll(() => layout()).toEqual([56, 108, -4.5, 184, 64]);
    expect(root.querySelector('[role=main], dialog, aside')).toBeNull();
    expect(document.activeElement).toBe(leading);
  });

  it('keeps projected floating actions above the bottom navigation and mirrors safe insets', async () => {
    const {host, base} = await shell('standalone', 320);
    host.style.setProperty('--ha-shell-min-block-size', '350px');
    host.style.setProperty('--safe-area-inset-bottom', '20px');
    host.style.setProperty('--safe-area-inset-left', '5px');
    host.style.setProperty('--safe-area-inset-right', '9px');
    host.state = {...base, subpageNavigation: true};
    const add = document.createElement('button');
    add.type = 'button';
    add.slot = 'floating-actions';
    add.textContent = 'Add device';
    host.append(add);
    await host.updateComplete;
    const offset = () => {
      const shell = host.getBoundingClientRect();
      const button = add.getBoundingClientRect();
      return [shell.bottom - button.bottom, host.dir === 'rtl' ? button.left - shell.left : shell.right - button.right];
    };
    await expect.element(page.getByRole('button', {name: 'Add device'})).toBeVisible();
    const floating = host.shadowRoot!.querySelector('[part=floating-actions]')!;
    expect(floating.getBoundingClientRect().width).toBe(add.getBoundingClientRect().width);
    expect(offset()).toEqual([104, 25]);
    add.focus();
    host.dir = 'rtl';
    expect(offset()).toEqual([104, 21]);
    host.style.width = '871px';
    await expect.poll(() => offset()).toEqual([36, 21]);
    expect(document.activeElement).toBe(add);

    add.style.width = '180px';
    const second = add.cloneNode() as HTMLButtonElement;
    second.textContent = 'Import devices';
    host.append(second);
    host.style.width = '320px';
    await expect.poll(() => host.getBoundingClientRect().bottom - second.getBoundingClientRect().bottom).toBe(104);
    expect(floating.getBoundingClientRect().width).toBe(274);
    expect(second.getBoundingClientRect().top - add.getBoundingClientRect().bottom).toBe(8);
    expect(second.getBoundingClientRect().left - host.getBoundingClientRect().left).toBe(21);
    expect(getComputedStyle(floating).zIndex).toBe('3');

    host.state = {...host.state!, compactToolbar: true};
    await host.updateComplete;
    expect(getComputedStyle(floating).zIndex).toBe('2');
    expect(offset()[1]).toBe(21);
  });

  it('switches to a drawer when the shell is no wider than 870 pixels', async () => {
    const {host, sidebar} = await shell('standalone', 870);
    const root = host.shadowRoot!;
    expect(root.querySelector<HTMLSlotElement>('dialog slot')?.assignedElements()[0]).toBe(sidebar);
    expect(root.querySelector('aside')).toBeNull();

    host.style.width = '871px';
    await expect.poll(() => root.querySelector<HTMLSlotElement>('aside slot')?.assignedElements()[0]).toBe(sidebar);
    expect(root.querySelector('dialog')).toBeNull();

    host.style.width = '800px';
    await expect.element(page.getByRole('button', {name: 'Open navigation'})).toBeVisible();
    expect(root.querySelector<HTMLSlotElement>('dialog slot')?.assignedElements()[0]).toBe(sidebar);
    host.state = {...host.state!, compactToolbar: true};
    await host.updateComplete;
    expect(root.querySelector('header')!.getBoundingClientRect().top).toBe(root.querySelector('.content')!.getBoundingClientRect().top);
    await expect.element(page.getByRole('heading', {name: 'Integration settings'})).toBeInTheDocument();
    await expect.element(page.getByRole('button', {name: 'Save settings'})).not.toBeInTheDocument();
    host.style.width = '1000px';
    await expect.element(page.getByRole('button', {name: 'Save settings'})).toBeVisible();
    host.style.setProperty('--sidebar-background-color', 'rgb(25, 30, 35)');
    host.style.setProperty('--sidebar-text-color', 'rgb(240, 242, 244)');
    host.style.setProperty('--sidebar-icon-color', 'rgb(180, 190, 200)');
    const header = root.querySelector('header')!;
    const title = header.querySelector('h1')!;
    expect(getComputedStyle(header).backgroundColor).toBe('rgb(25, 30, 35)');
    expect(getComputedStyle(header).paddingInlineEnd).toBe('12px');
    expect(getComputedStyle(title).color).toBe('rgb(240, 242, 244)');
    expect(getComputedStyle(title).fontWeight).toBe('400');
    expect(getComputedStyle(header.querySelector('.actions')!).color).toBe('rgb(180, 190, 200)');
    expect(getComputedStyle(root.querySelector('.content')!).getPropertyValue('--ha-integrated-table-layout')).toBe('wide');
  });

  it('moves the same settings links into the bottom bar and keeps the focused link', async () => {
    const {host, base, content} = await shell('standalone', 1280);
    const nav = document.createElement('vyp-ha-tabs');
    nav.slot = 'section-navigation';
    nav.setAttribute('appearance', 'settings');
    nav.state = navigationState({kind: 'navigation', label: 'Registry', selected: 'entities', items: [
      {id: 'integrations', label: 'Integrations', href: '#integrations', iconPath: 'M1 1L4 4Z'},
      {id: 'devices', label: 'Devices', href: '#devices', iconPath: 'M1 1L4 4Z'},
      {id: 'entities', label: 'Entities', href: '#entities', iconPath: 'M1 1L4 4Z'},
      {id: 'helpers', label: 'Helpers', href: '#helpers', iconPath: 'M1 1L4 4Z'},
    ]});
    host.append(nav);
    host.state = {...base, subpageNavigation: true};
    await host.updateComplete;
    await nav.updateComplete;
    const root = host.shadowRoot!;
    const link = nav.shadowRoot!.querySelector<HTMLAnchorElement>('[aria-current=page]')!;
    const icon = link.querySelector('svg')!;
    const label = link.querySelector('.label')!;
    expect(root.querySelector<HTMLSlotElement>('header .wide-navigation slot')?.assignedElements()).toEqual([nav]);
    expect(root.querySelector('.bottom-navigation')).toBeNull();
    expect(icon.getBoundingClientRect().right).toBeLessThan(label.getBoundingClientRect().left);
    expect(getComputedStyle(link).borderBlockEndWidth).toBe('2px');
    link.focus();
    expect(link.matches(':focus')).toBe(true);

    host.style.width = '870px';
    await expect.poll(() => root.querySelector<HTMLSlotElement>('.bottom-navigation slot')?.assignedElements()).toEqual([nav]);
    const bottom = root.querySelector('.bottom-navigation')!;
    expect(root.querySelector('header .wide-navigation')).toBeNull();
    expect(getComputedStyle(bottom).position).toBe('sticky');
    expect(bottom.getBoundingClientRect().height).toBe(57);
    expect(icon.getBoundingClientRect().bottom).toBeLessThan(label.getBoundingClientRect().top);
    expect(getComputedStyle(link).borderBlockEndWidth).toBe('0px');
    expect(link.matches(':focus')).toBe(true);
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(root.querySelectorAll('slot[name=section-navigation]')).toHaveLength(1);

    content.focus();
    host.style.width = '871px';
    await expect.poll(() => root.querySelector<HTMLSlotElement>('header .wide-navigation slot')?.assignedElements()).toEqual([nav]);
    expect(content.matches(':focus')).toBe(true);
    expect(nav.shadowRoot!.querySelector('[aria-current=page]')).toBe(link);
  });

  it('controls modal requests, restores focus, and preserves projection across desktop and phone layouts', async () => {
    const {host, base, sidebar, content} = await shell('standalone', 1000);
    const dock = host.shadowRoot!.querySelector('aside')!;
    const intents: ShellIntent[] = [];
    let accept = false;
    host.addEventListener('ha-shell-request', event => {
      intents.push(event.detail);
      if (accept && !event.defaultPrevented) host.state = {...host.state!, drawerOpen: event.detail.open};
    });
    expect(host.shadowRoot!.querySelector('dialog')).toBeNull();
    expect(dock.getBoundingClientRect().width).toBe(256);
    await expect.element(page.getByRole('link', {name: 'Devices'})).toBeVisible();
    expect(host.shadowRoot!.querySelector('.toggle')).toBeNull();

    host.style.width = '320px';
    const trigger = page.getByRole('button', {name: 'Open navigation'});
    await expect.element(trigger).toBeVisible();
    let drawer = host.shadowRoot!.querySelector('dialog')!;
    drawer.dispatchEvent(new Event('cancel', {cancelable: true}));
    expect(intents).toHaveLength(0);
    await trigger.click();
    expect(intents.at(-1)).toEqual({open: true, reason: 'toggle'});
    expect(drawer.open).toBe(false);
    accept = true;
    await trigger.click();
    await expect.poll(() => drawer.matches(':modal')).toBe(true);
    host.state = {...host.state!, title: 'Updated settings'};
    await host.updateComplete;
    expect(drawer.matches(':modal')).toBe(true);
    expect(drawer.querySelector('slot')!.assignedElements()[0]).toBe(sidebar);
    expect(drawer.getBoundingClientRect().height).toBe(window.innerHeight);
    expect(host.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe('Close navigation');
    content.focus();
    expect(document.activeElement).not.toBe(content);

    accept = false;
    await userEvent.keyboard('{Escape}');
    expect(intents.at(-1)).toEqual({open: false, reason: 'escape'});
    expect(drawer.matches(':modal')).toBe(true);
    accept = true;
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => drawer.open).toBe(false);
    expect(host.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe('Open navigation');

    await trigger.click();
    await page.getByRole('button', {name: 'Close navigation'}).click();
    expect(intents.at(-1)).toEqual({open: false, reason: 'dismiss'});
    expect(drawer.open).toBe(false);
    await trigger.click();
    const {left, right} = drawer.getBoundingClientRect();
    const pointer = (target: Element, options: PointerEventInit) => target.dispatchEvent(new PointerEvent('pointerdown', {
      isPrimary: true, button: 0, pointerType: 'mouse', clientX: right + 10, clientY: 10, bubbles: true, composed: true, ...options,
    }));
    const click = (target: Element, x = right + 10) => target.dispatchEvent(new MouseEvent('click', {
      clientX: x, clientY: 10, bubbles: true, composed: true,
    }));
    const priorIntents = intents.length;
    pointer(drawer, {clientX: left + 10});
    // A cross-boundary drag can target the dialog with a click after starting inside it.
    click(drawer);
    pointer(sidebar, {clientX: left + 10});
    click(drawer);
    pointer(drawer, {isPrimary: false});
    click(drawer);
    pointer(drawer, {button: 2});
    click(drawer);
    pointer(drawer, {});
    click(drawer, left + 10);
    pointer(drawer, {});
    click(drawer.querySelector('#drawer-heading')!, left + 10);
    pointer(drawer, {});
    drawer.dispatchEvent(new PointerEvent('pointercancel', {isPrimary: true}));
    click(drawer);
    expect(drawer.matches(':modal')).toBe(true);
    expect(intents).toHaveLength(priorIntents);
    pointer(drawer, {});
    expect(intents).toHaveLength(priorIntents);
    click(drawer);
    expect(intents.at(-1)).toEqual({open: false, reason: 'backdrop'});
    await host.updateComplete;
    expect(drawer.open).toBe(false);
    pointer(drawer, {});
    click(drawer);
    expect(intents).toHaveLength(priorIntents + 1);

    host.state = {...base, drawerOpen: true};
    await host.updateComplete;
    pointer(drawer, {});
    drawer.close();
    click(drawer);
    expect(intents).toHaveLength(priorIntents + 1);

    host.state = {...base, drawerOpen: true};
    await host.updateComplete;
    host.style.width = '1000px';
    await expect.poll(() => host.shadowRoot!.querySelector('aside')?.querySelector('slot')?.assignedElements()[0]).toBe(sidebar);
    expect(drawer.matches(':modal')).toBe(false);
    drawer.dispatchEvent(new Event('cancel', {cancelable: true}));
    expect(intents.at(-1)).toEqual({open: false, reason: 'backdrop'});
    host.style.width = '320px';
    await expect.poll(() => host.shadowRoot!.querySelector('dialog')?.matches(':modal')).toBe(true);
    drawer = host.shadowRoot!.querySelector('dialog')!;
    host.hidden = true;
    await host.updateComplete;
    expect(drawer.open).toBe(false);
    host.hidden = false;
    await host.updateComplete;
    expect(drawer.matches(':modal')).toBe(true);
    host.remove();
    expect(drawer.open).toBe(false);
  });

  it('uses the native drawer backdrop with scoped overrides resolved on the open modal', async () => {
    const {host, base} = await shell('standalone', 320);
    host.state = {...base, drawerOpen: true};
    await host.updateComplete;
    const drawer = host.shadowRoot!.querySelector('dialog')!;
    const backdrop = () => getComputedStyle(drawer, '::backdrop').backgroundColor;
    expect(backdrop()).toBe('rgba(0, 0, 0, 0.25)');
    expect(getComputedStyle(drawer, '::backdrop').backdropFilter).toBe('none');
    host.style.setProperty('--wa-color-overlay-modal', 'rgba(24, 50, 80, 0.4)');
    expect(backdrop()).toBe('rgba(24, 50, 80, 0.4)');
    host.style.setProperty('--ha-dialog-scrim-color', 'rgba(90, 40, 100, 0.6)');
    expect(backdrop()).toBe('rgba(90, 40, 100, 0.6)');
    expect(drawer.matches(':modal')).toBe(true);
  });
});
