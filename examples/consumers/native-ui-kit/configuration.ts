import '@vypdev/ha-ui/theme.css';
import {mountAppearance, type AppearanceContext} from '@vypdev/ha-ui/appearance';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerTile} from '@vypdev/ha-ui/dashboard';
import {registerDataTable} from '@vypdev/ha-ui/data-table';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {registerField} from '@vypdev/ha-ui/field';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import {registerGrid} from '@vypdev/ha-ui/layout';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {registerSearchFilters} from '@vypdev/ha-ui/search-filters';
import {pageActionsState} from '@vypdev/ha-ui/settings-contracts';
import {registerFormRow, registerPageActions, registerSettingsSection} from '@vypdev/ha-ui/settings';
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import {registerAppShell} from '@vypdev/ha-ui/shell';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {toastState} from '@vypdev/ha-ui/toast-contracts';
import {registerToast} from '@vypdev/ha-ui/toast';
import {createDeviceList} from './device-list.js';
import {createDeviceDetail, createDeviceEditor} from './device-view.js';
import {copyFor, initialDevices, routeHref, type Device, type Route} from './model.js';

interface ConfigurationOptions {
  context: AppearanceContext;
  appearance: unknown;
  route?: Route;
  onNavigate?: (route: Route, replace: boolean) => void;
  save: (next: Device, signal: AbortSignal) => Promise<void>;
}

export function mountConfiguration(root: HTMLElement, options: ConfigurationOptions) {
  const document = root.ownerDocument;
  const registry = document.defaultView!.customElements;
  registerAppShell(registry);
  registerList(registry);
  registerButton(registry);
  registerSearchFilters(registry);
  registerDataTable(registry);
  registerGrid(registry);
  registerTile(registry);
  registerSettingsSection(registry);
  registerFormRow(registry);
  registerPageActions(registry);
  registerField(registry);
  registerTextArea(registry);
  registerPicker(registry);
  registerDialog(registry);
  registerFeedback(registry);
  registerToast(registry);

  const appearance = mountAppearance(root, options.context, options.appearance);
  const shell = document.createElement('vyp-ha-app-shell');
  const sidebar = document.createElement('vyp-ha-list');
  const back = document.createElement('vyp-ha-button');
  const edit = document.createElement('vyp-ha-button');
  const actions = document.createElement('vyp-ha-page-actions');
  const content = document.createElement('div');
  const toast = document.createElement('vyp-ha-toast');
  const backIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const backPath = document.createElementNS(backIcon.namespaceURI, 'path');
  backIcon.setAttribute('slot', 'leading');
  backIcon.setAttribute('viewBox', '0 0 24 24');
  backIcon.setAttribute('aria-hidden', 'true');
  backIcon.setAttribute('fill', 'currentColor');
  backIcon.style.transform = 'scaleX(var(--scale-direction, 1))';
  backPath.setAttribute('d', 'M20 11H7.83L13.42 5.41 12 4 4 12l8 8 1.42-1.41L7.83 13H20v-2Z');
  backIcon.append(backPath);
  content.tabIndex = -1;
  if (options.context === 'ingress') content.setAttribute('role', 'main');
  sidebar.slot = 'sidebar';
  back.slot = 'leading';
  back.append(backIcon);
  actions.slot = 'actions';
  actions.append(edit);
  shell.append(sidebar, back, actions, content, toast);

  let devices = [...initialDevices];
  let route: Route = {kind: 'list'};
  let drawerOpen = false;
  let showSaved = false;
  let disposed = false;
  let editor: ReturnType<typeof createDeviceEditor> | undefined;
  let editorId: string | undefined;
  const list = createDeviceList(document, navigate);
  const detail = createDeviceDetail(document);

  back.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented) navigate({kind: 'list'});
  });
  edit.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented && route.kind === 'detail') navigate({kind: 'edit', id: route.id});
  });
  sidebar.addEventListener('ha-list-request', event => {
    if (event.defaultPrevented || event.detail.id !== 'devices') return;
    event.preventDefault();
    navigate({kind: 'list'});
  });
  shell.addEventListener('ha-shell-request', event => {
    if (event.defaultPrevented) return;
    drawerOpen = event.detail.open;
    refresh();
  });
  toast.addEventListener('ha-toast-request', event => {
    if (event.defaultPrevented) return;
    showSaved = false;
    refreshToast();
  });

  function navigate(next: Route, replace = false) {
    options.onNavigate?.(next, replace);
    show(next, true);
  }

  function show(next: Route, focusPage = false) {
    if (disposed) return;
    const previous = route;
    const device = next.kind === 'list' ? undefined : devices.find(device => device.id === next.id);
    route = device ? next : {kind: 'list'};
    drawerOpen = false;
    const closeEditor = editor && (route.kind !== 'edit' || route.id !== editorId);
    if (closeEditor) {
      editor?.dispose();
      editor = undefined;
      editorId = undefined;
    }
    refresh();
    const view = device ? detail.element : list.element;
    const changedPage = content.firstElementChild !== view || (previous.kind !== 'list' && device && previous.id !== device.id);
    if (content.firstElementChild !== view) content.replaceChildren(view);
    if (device && route.kind === 'edit' && !editor) {
      const returnToDetail = () => navigate({kind: 'detail', id: device.id}, true);
      const activeEditor = createDeviceEditor(document, device, options.save, nextDevice => {
        devices = devices.map(item => item.id === nextDevice.id ? nextDevice : item);
        showSaved = true;
        returnToDetail();
      }, returnToDetail);
      editor = activeEditor;
      editorId = device.id;
      const {locale} = appearance.current;
      activeEditor.refresh(copyFor(locale), locale);
      content.append(activeEditor.element);
      void edit.updateComplete.then(() => {
        if (editor !== activeEditor || disposed) return;
        edit.focus({preventScroll: true});
        return activeEditor.open();
      });
    } else if (focusPage && changedPage) {
      content.focus({preventScroll: true});
      content.scrollIntoView({block: 'nearest'});
    }
  }

  function refreshToast() {
    const copy = copyFor(appearance.current.locale);
    toast.state = toastState({open: showSaved, message: copy.saved, dismissLabel: copy.close, timeoutMs: 6000});
  }

  function refresh() {
    const {locale} = appearance.current;
    const copy = copyFor(locale);
    const activeId = route.kind === 'list' ? null : route.id;
    const device = devices.find(item => item.id === activeId);
    shell.state = shellState({title: device?.name ?? copy.devices,
      context: options.context === 'standalone' ? 'standalone' : 'embedded', drawerOpen,
      navigationLabel: copy.navigation, openLabel: copy.openNavigation, closeLabel: copy.closeNavigation});
    sidebar.state = listState({label: copy.navigation, items: [{id: 'devices', label: copy.devices, href: routeHref({kind: 'list'}), current: route.kind === 'list'}]});
    back.hidden = !device;
    actions.hidden = !device;
    back.state = buttonState({label: copy.back, iconOnly: true, variant: 'plain'});
    edit.state = buttonState({label: copy.edit, variant: 'primary'});
    actions.state = pageActionsState({label: copy.actions});
    if (device) detail.refresh(device, copy, locale);
    else list.refresh(devices, copy, locale);
    editor?.refresh(copy, locale);
    refreshToast();
  }

  show(options.route ?? {kind: 'list'});
  root.append(shell);
  return {
    show,
    updateAppearance(input: unknown) {
      const accepted = appearance.update(input);
      refresh();
      return accepted;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      editor?.dispose();
      shell.remove();
      appearance.dispose();
    },
  };
}
