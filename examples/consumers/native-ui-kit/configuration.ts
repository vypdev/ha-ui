/// <reference types="vite/client" />
import '@vypdev/ha-ui/theme.css';
import './configuration.css';
import {mountAppearance, type AppearanceContext} from '@vypdev/ha-ui/appearance';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerTile} from '@vypdev/ha-ui/dashboard';
import {registerDataTable} from '@vypdev/ha-ui/data-table';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {registerField} from '@vypdev/ha-ui/field';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import {registerGrid} from '@vypdev/ha-ui/layout';
import {registerMenu} from '@vypdev/ha-ui/menu';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {registerSelect} from '@vypdev/ha-ui/select';
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import {registerAppShell} from '@vypdev/ha-ui/shell';
import {registerSwitch} from '@vypdev/ha-ui/switch';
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
  devices?: readonly Device[];
  onNavigate?: (route: Route, replace: boolean) => void;
  save: (next: Device, signal: AbortSignal) => Promise<void>;
}

function toolbarIcon(document: Document, pathData: string) {
  const namespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');
  icon.setAttribute('slot', 'leading');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('fill', 'currentColor');
  path.setAttribute('d', pathData);
  icon.append(path);
  return icon;
}

export function mountConfiguration(root: HTMLElement, options: ConfigurationOptions) {
  const document = root.ownerDocument;
  const registry = document.defaultView!.customElements;
  registerAppShell(registry);
  registerList(registry);
  registerButton(registry);
  registerCard(registry);
  registerDataTable(registry);
  registerGrid(registry);
  registerMenu(registry);
  registerTile(registry);
  registerField(registry);
  registerTextArea(registry);
  registerPicker(registry);
  registerSelect(registry);
  registerSwitch(registry);
  registerDialog(registry);
  registerFeedback(registry);
  registerToast(registry);

  const appearance = mountAppearance(root, options.context, options.appearance);
  const shell = document.createElement('vyp-ha-app-shell');
  const sidebar = document.createElement('vyp-ha-list');
  const back = document.createElement('vyp-ha-button');
  const edit = document.createElement('vyp-ha-button');
  const content = document.createElement('div');
  const toast = document.createElement('vyp-ha-toast');
  const backIcon = toolbarIcon(document, 'M20 11H7.83L13.42 5.41 12 4 4 12l8 8 1.42-1.41L7.83 13H20v-2Z');
  backIcon.style.transform = 'scaleX(var(--scale-direction, 1))';
  const editIcon = toolbarIcon(document, 'M3 17.25V21h3.75l11.06-11.06-3.75-3.75L3 17.25Zm17.71-10.1a1 1 0 0 0 0-1.42l-2.34-2.34a1 1 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82Z');
  content.tabIndex = -1;
  if (options.context === 'ingress') content.setAttribute('role', 'main');
  sidebar.slot = 'sidebar';
  back.slot = 'leading';
  edit.slot = 'actions';
  back.className = 'reference-device-toolbar-button';
  edit.className = 'reference-device-toolbar-button';
  back.append(backIcon);
  edit.append(editIcon);
  shell.append(sidebar, back, edit, content, toast);

  let devices = [...(options.devices ?? initialDevices)];
  let route: Route = {kind: 'list'};
  let drawerOpen = false;
  let showSaved = false;
  let disposed = false;
  let editor: ReturnType<typeof createDeviceEditor> | undefined;
  let editorId: string | undefined;
  const list = createDeviceList(document, navigate);
  shell.append(list.headerActions);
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
      context: options.context === 'standalone' ? 'standalone' : 'embedded', drawerOpen, compactToolbar: !device,
      navigationLabel: copy.navigation, openLabel: copy.openNavigation, closeLabel: copy.closeNavigation});
    sidebar.state = listState({label: copy.navigation, items: [{id: 'devices', label: copy.devices, href: routeHref({kind: 'list'}), current: route.kind === 'list'}]});
    back.hidden = !device;
    edit.hidden = !device;
    shell.toggleAttribute('data-reference-device-detail', !!device);
    back.state = buttonState({label: copy.back, iconOnly: true, variant: 'plain'});
    edit.state = buttonState({label: copy.edit, iconOnly: true, variant: 'plain'});
    if (device) {
      list.deactivate();
      detail.refresh(device, copy, locale);
    } else {
      detail.deactivate();
      list.refresh(devices, copy, locale);
    }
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
      detail.dispose();
      shell.remove();
      appearance.dispose();
    },
  };
}
