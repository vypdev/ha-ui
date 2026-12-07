/// <reference types="vite/client" />
import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/registry.css';
import {mountAppearance, type AppearanceContext} from '@vypdev/ha-ui/appearance';
import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {registerButton} from '@vypdev/ha-ui/button';
import {registerCard} from '@vypdev/ha-ui/card';
import {registerChip} from '@vypdev/ha-ui/chip';
import {navigationState} from '@vypdev/ha-ui/contracts';
import {registerTile} from '@vypdev/ha-ui/dashboard';
import {dataTableState} from '@vypdev/ha-ui/data-table-contracts';
import {registerDataTable} from '@vypdev/ha-ui/data-table';
import {registerDialog} from '@vypdev/ha-ui/dialog';
import {feedbackState} from '@vypdev/ha-ui/feedback-contracts';
import {registerFeedback} from '@vypdev/ha-ui/feedback';
import {registerField} from '@vypdev/ha-ui/field';
import {listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {registerList} from '@vypdev/ha-ui/list';
import {registerGrid} from '@vypdev/ha-ui/layout';
import {iconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
import {registerMenu} from '@vypdev/ha-ui/menu';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {registerPicker} from '@vypdev/ha-ui/picker';
import {registerSelect} from '@vypdev/ha-ui/select';
import {shellState} from '@vypdev/ha-ui/shell-contracts';
import {registerAppShell} from '@vypdev/ha-ui/shell';
import {registerSearchFilters} from '@vypdev/ha-ui/search-filters';
import {registerSwitch} from '@vypdev/ha-ui/switch';
import {registerTabs} from '@vypdev/ha-ui/tabs';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {toastState} from '@vypdev/ha-ui/toast-contracts';
import {registerToast} from '@vypdev/ha-ui/toast';
import {createDeviceBrandSelector, createDeviceList} from './device-list.js';
import {createDeviceDetail, createDeviceEditor} from './device-view.js';
import {
  copyFor, createLabelRegistry, displayedDeviceIntegrations, initialDeviceBrands, initialDevices, registryEntityLocation, registrySectionIcons, registrySections, routeHref, sectionRoute,
  type Copy, type Device, type DeviceBrand, type RegistryFilterCatalog, type RegistryLabel, type Route,
} from './model.js';

interface ConfigurationOptions {
  context: AppearanceContext;
  appearance: unknown;
  route?: Route;
  devices?: readonly Device[];
  deviceList?: 'registry';
  deviceBrands?: readonly DeviceBrand[];
  registryCatalog?: RegistryFilterCatalog;
  registryLabels?: readonly RegistryLabel[];
  onNavigate?: (route: Route, replace: boolean) => boolean | void;
  onEntityToggle?: (deviceId: string, entityId: string, checked: boolean) => boolean;
  onDeviceAction?: (deviceId: string, actionId: string) => boolean | void;
  onDeviceToolbarAction?: (deviceId: string, actionId: string) => boolean | void;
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
  registerSearchFilters(registry);
  registerList(registry);
  registerButton(registry);
  registerCard(registry);
  if (options.deviceList === 'registry') registerChip(registry);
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
  registerTabs(registry);
  registerToast(registry);

  const appearance = mountAppearance(root, options.context, options.appearance);
  const hadRegistryStyles = root.hasAttribute('data-vyp-ha-registry');
  root.toggleAttribute('data-vyp-ha-registry', true);
  const systemTheme = document.defaultView!.matchMedia('(prefers-color-scheme: dark)');
  const shell = document.createElement('vyp-ha-app-shell');
  const sidebar = document.createElement('vyp-ha-list');
  const sidebarControl = document.createElement('vyp-ha-icon-button');
  const sidebarFooter = document.createElement('vyp-ha-list');
  const sections = document.createElement('vyp-ha-tabs');
  const back = document.createElement('vyp-ha-icon-button');
  const registryBack = document.createElement('a');
  const edit = document.createElement('vyp-ha-icon-button');
  const deviceActions = document.createElement('div');
  const deviceMenu = document.createElement('vyp-ha-menu');
  const add = document.createElement('vyp-ha-button');
  const content = document.createElement('div');
  const toast = document.createElement('vyp-ha-toast');
  const backIcon = toolbarIcon(document, 'M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z');
  backIcon.classList.add('vyp-ha-registry-directional-icon');
  const editIcon = toolbarIcon(document, 'M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z');
  const sidebarIcon = toolbarIcon(document, '');
  sidebarIcon.classList.add('vyp-ha-registry-directional-icon');
  content.className = 'vyp-ha-registry-content';
  content.toggleAttribute('data-vyp-ha-registry-standalone', options.context === 'standalone');
  content.tabIndex = -1;
  if (options.context === 'ingress') content.setAttribute('role', 'main');
  sidebar.slot = 'sidebar';
  sidebarControl.slot = 'sidebar-control';
  sidebarControl.className = 'vyp-ha-registry-sidebar-control';
  sidebarControl.append(sidebarIcon);
  sidebarFooter.slot = 'sidebar-footer';
  sections.slot = 'section-navigation';
  sections.setAttribute('appearance', 'settings');
  back.slot = 'leading';
  registryBack.slot = 'leading';
  registryBack.className = 'vyp-ha-registry-back';
  registryBack.href = routeHref(sectionRoute('integrations'));
  registryBack.append(backIcon.cloneNode(true));
  back.className = 'reference-device-back';
  deviceActions.slot = 'actions';
  deviceActions.className = 'vyp-ha-registry-device-actions';
  deviceActions.append(edit, deviceMenu);
  add.slot = 'floating-actions';
  add.className = 'reference-add-device';
  add.hidden = true;
  back.append(backIcon);
  edit.append(editIcon);
  add.append(toolbarIcon(document, 'M19 13H13V19H11V13H5V11H11V5H13V11H19V13Z'));
  shell.append(sidebar, sidebarControl, sidebarFooter, back, registryBack, deviceActions, sections, content, toast, add);

  let devices = [...(options.devices ?? initialDevices)];
  const labelRegistry = createLabelRegistry(options.registryLabels);
  let route: Route = {kind: 'list'};
  let drawerOpen = false;
  let sidebarCollapsed = false;
  let showSaved = false;
  let disposed = false;
  let editor: ReturnType<typeof createDeviceEditor> | undefined;
  let brandSelector: ReturnType<typeof createDeviceBrandSelector> | undefined;
  let addEditor: ReturnType<typeof createDeviceEditor> | undefined;
  let addedDeviceCount = 0;
  let editorId: string | undefined;
  let menuDeviceId: string | undefined;
  let sectionPage = 0;
  const list = createDeviceList(document, navigate, options.deviceList, options.registryCatalog, labelRegistry.get);
  let listScroll: typeof list.element.scrollPosition | undefined;
  shell.append(list.headerActions);
  const detail = createDeviceDetail(document, toggleEntity, navigate, options.registryCatalog, options.onDeviceAction);
  const overview = document.createElement('vyp-ha-data-table');
  const helpers = document.createElement('vyp-ha-feedback');

  back.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented) navigate({kind: 'list'});
  });
  registryBack.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    navigate(sectionRoute('integrations'));
  });
  edit.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented && route.kind === 'detail') navigate({kind: 'edit', id: route.id});
  });
  deviceMenu.addEventListener('ha-menu-request', event => {
    if (event.defaultPrevented || route.kind !== 'detail' || deviceMenu.hidden) return;
    deviceMenu.state = menuState({...deviceMenu.state, open: event.detail.open});
  });
  deviceMenu.addEventListener('ha-menu-select', event => {
    if (event.defaultPrevented || route.kind !== 'detail' || event.detail.kind !== 'action') return;
    if (options.onDeviceToolbarAction?.(route.id, event.detail.id) === false) event.preventDefault();
  });
  add.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented) openBrandSelector();
  });
  sidebar.addEventListener('ha-list-request', event => {
    if (event.defaultPrevented || event.detail.id !== 'devices') return;
    event.preventDefault();
    navigate({kind: 'list'});
  });
  sidebarControl.addEventListener('ha-press-request', event => {
    if (event.defaultPrevented) return;
    sidebarCollapsed = !sidebarCollapsed;
    refresh();
  });
  sections.addEventListener('ha-selection-request', event => {
    const section = registrySections.find(id => id === event.detail.id);
    if (event.defaultPrevented || !section) return;
    event.preventDefault();
    navigate(sectionRoute(section), false, false);
  });
  overview.addEventListener('ha-data-table-request', event => {
    if (event.defaultPrevented || route.kind !== 'section') return;
    if (event.detail.kind === 'open-row' && route.section === 'entities') {
      navigate({kind: 'detail', id: event.detail.rowId});
    } else if (event.detail.kind === 'page') {
      sectionPage = event.detail.page;
      const {locale} = appearance.current;
      refreshSection(route.section, copyFor(locale), locale);
    }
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

  function navigate(next: Route, replace = false, focusPage = true) {
    if (options.onNavigate?.(next, replace) === false) return;
    show(next, focusPage);
  }

  function closeAddDevice() {
    brandSelector?.dispose();
    brandSelector = undefined;
    addEditor?.dispose();
    addEditor = undefined;
  }

  function cancelAddDevice() {
    closeAddDevice();
    add.focus({preventScroll: true});
  }

  function openBrandSelector() {
    if (disposed || route.kind !== 'list' || add.hidden || brandSelector || addEditor) return;
    const selector = createDeviceBrandSelector(document, options.deviceBrands ?? initialDeviceBrands, openAddDevice, cancelAddDevice);
    brandSelector = selector;
    const {locale} = appearance.current;
    content.append(selector.element);
    selector.refresh(copyFor(locale), locale);
    void selector.open();
  }

  function openAddDevice(brand: DeviceBrand) {
    if (!brandSelector) return;
    closeAddDevice();
    let id: string;
    do {id = `added-device-${++addedDeviceCount}`;} while (devices.some(device => device.id === id));
    const draft: Device = {id, entityId: `device.${id.replaceAll('-', '_')}`, name: '', area: null, temperature: null, integration: brand.label};
    const activeEditor = createDeviceEditor(document, draft, options.save, next => {
      devices = [...devices, next];
      showSaved = true;
      navigate({kind: 'detail', id});
    }, cancelAddDevice, labelRegistry, options.registryCatalog, 'add');
    addEditor = activeEditor;
    const {locale} = appearance.current;
    content.append(activeEditor.element);
    activeEditor.refresh(copyFor(locale), locale);
    void activeEditor.open();
  }

  function toggleEntity(id: string, checked: boolean) {
    if (disposed || route.kind !== 'detail') return;
    const activeId = route.id;
    const device = devices.find(item => item.id === activeId);
    const registration = device?.registration;
    const data = registration?.detail;
    if (!device || !registration?.enabled || !data) return;
    const location = registryEntityLocation(data, id);
    if (!location) return;
    const {category, entities, entity} = location;
    if (entity.checked === undefined || entity.disabled || entity.checked === checked) return;
    if (options.onEntityToggle?.(activeId, id, checked) === false) return;
    const updatedEntities = entities.map(item => item === entity ? {...item, checked} : item);
    const updated = category === 'controls' || category === 'sensors'
      ? {...data, [category]: updatedEntities}
      : {...data, entityGroups: {...data.entityGroups, [category]: {...data.entityGroups?.[category], entities: updatedEntities}}};
    devices = devices.map(item => item.id === activeId ? {...device, registration: {...registration, detail: updated}} : item);
    refresh();
  }

  function show(next: Route, focusPage = false) {
    if (disposed) return;
    const previous = route;
    const device = next.kind === 'detail' || next.kind === 'edit' ? devices.find(device => device.id === next.id) : undefined;
    route = device || next.kind === 'section' ? next : {kind: 'list'};
    if (previous.kind === 'list' && route.kind !== 'list' && list.element.isConnected && !listScroll) {
      listScroll = list.element.scrollPosition;
    }
    if (route.kind !== 'list') closeAddDevice();
    const section = route.kind === 'section' ? route.section : undefined;
    const previousSection = previous.kind === 'section' ? previous.section : undefined;
    if (section !== previousSection) sectionPage = 0;
    drawerOpen = false;
    const closeEditor = editor && (route.kind !== 'edit' || route.id !== editorId);
    if (closeEditor) {
      editor?.dispose();
      editor = undefined;
      editorId = undefined;
    }
    refresh();
    const view = device ? detail.element : section === 'helpers' ? helpers : section ? overview : list.element;
    const changedDevice = device && (previous.kind === 'detail' || previous.kind === 'edit') && previous.id !== device.id;
    const changedPage = content.firstElementChild !== view || section !== previousSection || changedDevice;
    if (content.firstElementChild !== view) content.replaceChildren(view);
    if (changedPage && options.context !== 'embedded') {
      if (options.context === 'standalone') content.scrollTop = 0;
      document.defaultView!.scrollTo({top: 0, behavior: 'instant'});
    }
    if (device && route.kind === 'edit' && !editor) {
      const returnToDetail = () => navigate({kind: 'detail', id: device.id}, true);
      const activeEditor = createDeviceEditor(document, device, options.save, nextDevice => {
        devices = devices.map(item => item.id === nextDevice.id ? nextDevice : item);
        showSaved = true;
        returnToDetail();
      }, returnToDetail, labelRegistry, options.registryCatalog);
      editor = activeEditor;
      editorId = device.id;
      const {locale} = appearance.current;
      content.append(activeEditor.element);
      activeEditor.refresh(copyFor(locale), locale);
      void edit.updateComplete.then(() => {
        if (editor !== activeEditor || disposed) return;
        edit.focus({preventScroll: true});
        return activeEditor.open();
      });
    } else if (closeEditor && previous.kind === 'edit' && route.kind === 'detail' && previous.id === route.id) {
      const id = route.id;
      // The reference app owns this route transition, including focus after native dialog disposal.
      void edit.updateComplete.then(() => {
        if (!disposed && !editor && route.kind === 'detail' && route.id === id) edit.focus({preventScroll: true});
      });
    } else if (changedPage) {
      const position = route.kind === 'list' ? listScroll : undefined;
      if (position) {
        void list.element.updateComplete.then(() => {
          if (disposed || !list.element.isConnected || listScroll !== position) return;
          listScroll = undefined;
          list.element.scrollPosition = position;
          if (focusPage) {
            const target = list.element.state?.search?.results.phase === 'ready' ? list.element : content;
            target.focus({preventScroll: true});
          }
        });
      } else if (focusPage) {
        const destination = route;
        // The modal drawer makes the destination inert until the shell finishes rendering.
        void shell.updateComplete.then(() => {
          if (!disposed && route === destination) content.focus({preventScroll: true});
        });
      }
      if (focusPage && options.context === 'embedded') content.scrollIntoView({block: 'nearest'});
    }
  }

  function refreshToast() {
    const copy = copyFor(appearance.current.locale);
    toast.state = toastState({open: showSaved, message: copy.saved, dismissLabel: copy.close, timeoutMs: 6000});
  }

  function refreshSection(section: Extract<Route, {kind: 'section'}>['section'], copy: Copy, locale: string) {
    if (section === 'helpers') {
      helpers.state = feedbackState({kind: 'empty', title: copy.emptyHelpers});
      return;
    }
    if (section === 'entities') {
      overview.state = dataTableState({
        label: copy.entities, locale, labels: copy.tableLabels, page: sectionPage, pageSize: 100, pagination: 'auto',
        columns: [{id: 'entity', label: copy.entityColumn}, {id: 'device', label: copy.deviceColumn, showNarrow: true}],
        rows: devices.map(device => ({id: device.id, openable: true, cells: {entity: device.entityId, device: device.name}})),
      });
      return;
    }
    const integrations = new Map<string, number>();
    for (const device of devices) {
      for (const label of new Set(displayedDeviceIntegrations(device, copy, options.registryCatalog))) {
        integrations.set(label, (integrations.get(label) ?? 0) + 1);
      }
    }
    overview.state = dataTableState({
      label: copy.integrations, locale, labels: copy.tableLabels, page: sectionPage, pageSize: 100, pagination: 'auto',
      columns: [{id: 'integration', label: copy.integrationColumn}, {id: 'devices', label: copy.sectionDevices, numeric: true, showNarrow: true}],
      rows: [...integrations].map(([integration, devices], index) => ({id: `integration-${index}`, cells: {integration, devices}})),
    });
  }

  function refresh() {
    const {direction, locale, theme} = appearance.current;
    const copy = copyFor(locale);
    const activeId = route.kind === 'detail' || route.kind === 'edit' ? route.id : null;
    const device = devices.find(item => item.id === activeId);
    const section = route.kind === 'section' ? route.section : 'devices';
    const title = device?.name ?? (section === 'devices' ? copy.devices : copy[section]);
    const registryList = options.deviceList === 'registry' && route.kind === 'list';
    shell.state = shellState({title,
      context: options.context === 'standalone' ? 'standalone' : 'embedded', drawerOpen,
      ...(options.context === 'standalone' ? {sidebarTitle: copy.navigation, sidebarCollapsed, drawerCloseButton: 'focus-visible'} : {}),
      headerLayout: device ? 'detail' : 'standard',
      compactToolbar: route.kind === 'list', compactToolbarLeading: registryList, subpageNavigation: !device,
      navigationLabel: copy.navigation, openLabel: copy.openNavigation, closeLabel: copy.closeNavigation});
    if (!device) {
      sections.state = navigationState({
        kind: 'navigation', label: copy.registrySections, selected: section,
        scrollStartLabel: copy.scrollSectionsStart, scrollEndLabel: copy.scrollSectionsEnd,
        items: registrySections.map(id => ({
          id, label: id === 'devices' ? copy.sectionDevices : copy[id], href: routeHref(sectionRoute(id)), iconPath: registrySectionIcons[id],
        })),
      });
    }
    sidebar.state = listState({label: copy.navigation, appearance: 'sidebar', items: [{
      id: 'devices', label: copy.devices, href: routeHref({kind: 'list'}), current: section === 'devices', iconPath: registrySectionIcons.devices,
    }]});
    sidebarFooter.state = listState({kind: 'navigation', label: copy.resources, appearance: 'sidebar', items: [{
      id: 'documentation', label: copy.documentation, href: 'https://developers.home-assistant.io/',
      iconPath: 'M18 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V4C20 2.9 19.1 2 18 2M18 20H6V4H18V20M8 6H16V8H8V6M8 10H16V12H8V10M8 14H13V16H8V14Z',
    }]});
    sidebarControl.state = iconButtonState({label: sidebarCollapsed ? copy.expandSidebar : copy.collapseSidebar});
    sidebarIcon.firstElementChild!.setAttribute('d', sidebarCollapsed
      ? 'M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z'
      : 'M21,15.61L19.59,17L14.58,12L19.59,7L21,8.39L17.44,12L21,15.61M3,6H16V8H3V6M3,13V11H13V13H3M3,18V16H16V18H3Z');
    back.hidden = !device;
    registryBack.hidden = !registryList;
    registryBack.setAttribute('aria-label', copy.registryBack);
    deviceActions.hidden = !device;
    const toolbarItems = device?.toolbarActions?.filter(item => item.href != null || options.onDeviceToolbarAction) ?? [];
    deviceMenu.hidden = !toolbarItems.length;
    if (toolbarItems.length) {
      const open = route.kind === 'detail' && menuDeviceId === device?.id && deviceMenu.state?.open;
      deviceMenu.state = menuState({label: copy.registryMenu, placement: 'bottom-end', open: open ?? false, items: toolbarItems});
    } else if (deviceMenu.state?.open) {
      deviceMenu.state = menuState({...deviceMenu.state, open: false, disabled: true});
    }
    menuDeviceId = device?.id;
    add.hidden = !registryList;
    shell.toggleAttribute('data-vyp-ha-registry-device-detail', !!device);
    back.state = iconButtonState({label: copy.back});
    edit.state = iconButtonState({label: copy.edit});
    add.state = buttonState({label: copy.addDevice, variant: 'primary', size: 'large'});
    const dark = theme === 'dark' || (theme === 'system' && systemTheme.matches);
    if (device) {
      list.deactivate();
      detail.refresh(device, copy, locale, dark, new Map(devices.map(item => [item.id, item])));
    } else if (route.kind === 'section') {
      list.deactivate();
      detail.deactivate();
      refreshSection(route.section, copy, locale);
    } else {
      detail.deactivate();
      list.refresh(devices, copy, locale, dark, direction);
    }
    editor?.refresh(copy, locale);
    brandSelector?.refresh(copy, locale);
    addEditor?.refresh(copy, locale);
    refreshToast();
  }

  const followSystemTheme = () => {if (appearance.current.theme === 'system') refresh();};
  systemTheme.addEventListener('change', followSystemTheme);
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
      systemTheme.removeEventListener('change', followSystemTheme);
      editor?.dispose();
      closeAddDevice();
      detail.dispose();
      list.dispose();
      shell.remove();
      if (!hadRegistryStyles) root.removeAttribute('data-vyp-ha-registry');
      appearance.dispose();
    },
  };
}
