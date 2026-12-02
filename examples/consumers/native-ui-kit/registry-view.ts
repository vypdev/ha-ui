import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {interactiveRowState, listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import type {Copy, DeviceRegistration, RegistryDestination, RegistryDetail} from './model.js';

const nextPath = 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z';
const externalPath = 'M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3m-2 16H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2z';
const settingsPath = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m9.4 4c0 .41-.03.82-.1 1.22l2.08 1.63-2 3.46-2.45-.98c-.63.48-1.3.88-2.04 1.18L16.52 21h-4l-.37-2.49c-.74-.3-1.41-.7-2.04-1.18l-2.45.98-2-3.46 2.08-1.63a7.84 7.84 0 0 1 0-2.44L5.66 9.15l2-3.46 2.45.98c.63-.48 1.3-.88 2.04-1.18L12.52 3h4l.37 2.49c.74.3 1.41.7 2.04 1.18l2.45-.98 2 3.46-2.08 1.63c.07.4.1.81.1 1.22z';
const packagePath = 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2 0v1h14V5zm1 10v3h6v-3z';
const plusPath = 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z';
let disclosureId = 0;

function icon(document: Document, path: string, slot?: string) {
  const namespace = 'http://www.w3.org/2000/svg';
  const element = document.createElementNS(namespace, 'svg');
  const shape = document.createElementNS(namespace, 'path');
  element.setAttribute('viewBox', '0 0 24 24');
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute('focusable', 'false');
  element.setAttribute('fill', 'currentColor');
  if (slot) element.setAttribute('slot', slot);
  shape.setAttribute('d', path);
  element.append(shape);
  return element;
}

function listItems(destinations: readonly RegistryDestination[]) {
  return destinations.map((destination, index) => ({...destination, id: `destination-${index}`}));
}

function setLink(link: HTMLAnchorElement, label: string, href: string) {
  link.href = interactiveRowState({id: 'registry-link', label, href}).href!;
  link.setAttribute('aria-label', label);
}

function createEntityGroup(document: Document) {
  const card = document.createElement('vyp-ha-card');
  const disclosure = document.createElement('button');
  const list = document.createElement('vyp-ha-list');
  card.className = 'reference-registry-entity-group';
  disclosure.type = 'button';
  disclosure.id = `reference-entities-${++disclosureId}`;
  list.id = `${disclosure.id}-list`;
  disclosure.setAttribute('aria-controls', list.id);
  card.append(list, disclosure);
  let collapsedLabel = '';
  let expandedLabel = '';
  function setExpanded(expanded: boolean) {
    disclosure.setAttribute('aria-expanded', String(expanded));
    disclosure.textContent = expanded ? expandedLabel : collapsedLabel;
    list.hidden = !expanded;
  }
  disclosure.addEventListener('click', () => setExpanded(list.hidden === true));
  return {
    card,
    reset() {setExpanded(false);},
    refresh(title: string, destinations: readonly RegistryDestination[], copy: Copy, locale: string) {
      card.state = cardState({title});
      card.hidden = !destinations.length;
      list.state = listState({label: title, items: listItems(destinations)});
      collapsedLabel = destinations.length === 1 ? copy.registryOneDisabled
        : `+${new Intl.NumberFormat(locale).format(destinations.length)} ${copy.registryDisabled}`;
      expandedLabel = copy.registryShowLess;
      setExpanded(disclosure.getAttribute('aria-expanded') === 'true');
    },
  };
}

/** Service registry composition over the shipped cards, rows, menu and modal. */
export function createRegistryView(document: Document, identity: HTMLElement) {
  const element = document.createElement('div');
  element.className = 'reference-registry-columns';
  element.hidden = true;
  const columns = Array.from({length: 3}, () => document.createElement('div'));
  element.append(...columns);

  const links = document.createElement('div');
  const integration = document.createElement('vyp-ha-interactive-row');
  const commands = document.createElement('div');
  const visit = document.createElement('a');
  const visitLabel = document.createElement('span');
  const menu = document.createElement('vyp-ha-menu');
  links.slot = 'actions';
  links.className = 'reference-registry-links';
  commands.className = 'reference-registry-commands';
  visit.append(icon(document, settingsPath), visitLabel, icon(document, externalPath));
  integration.append(icon(document, nextPath, 'trailing'));
  commands.append(visit, menu);
  links.append(integration, commands);
  menu.addEventListener('ha-menu-request', event => {
    if (!event.defaultPrevented && menu.state) menu.state = menuState({...menu.state, open: event.detail.open});
  });

  const controls = createEntityGroup(document);
  const sensors = createEntityGroup(document);
  const configuration = document.createElement('vyp-ha-card');
  const update = document.createElement('vyp-ha-interactive-row');
  const updateStatus = document.createElement('span');
  configuration.className = 'reference-registry-configuration';
  updateStatus.slot = 'trailing';
  update.append(updateStatus);
  configuration.append(update);

  const related = document.createElement('vyp-ha-card');
  const add = document.createElement('vyp-ha-button');
  const noRelated = document.createElement('div');
  const addDialog = document.createElement('vyp-ha-dialog');
  const destinations = document.createElement('vyp-ha-list');
  related.className = 'reference-registry-related';
  add.className = 'reference-registry-add';
  add.append(icon(document, plusPath, 'leading'));
  addDialog.className = 'reference-registry-add-dialog';
  addDialog.append(destinations);
  related.append(add, noRelated, addDialog);
  add.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented) addDialog.open = true;
  });
  addDialog.addEventListener('ha-dialog-request', event => {
    if (!event.defaultPrevented) addDialog.open = false;
  });

  const activity = document.createElement('vyp-ha-card');
  const moreActivity = document.createElement('a');
  const feed = document.createElement('div');
  activity.className = 'reference-registry-activity';
  moreActivity.className = 'reference-registry-more-activity';
  moreActivity.append(icon(document, nextPath));
  feed.className = 'reference-registry-activity-feed';
  activity.append(moreActivity, feed);

  let count = 0;
  let accepted: RegistryDetail | undefined;
  function place(next: number) {
    if (count === next) return;
    count = next;
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    const activeHost = document.activeElement;
    const focus = active instanceof HTMLElement && activeHost && element.contains(activeHost) ? active : null;
    const entities = [controls.card, sensors.card, configuration];
    const groups = next === 3 ? [[identity, related], entities, [activity]]
      : next === 2 ? [[identity, related, activity], entities]
        : [[identity, ...entities, related, activity]];
    columns.forEach((column, index) => {
      const cards = groups[index];
      column.hidden = !cards;
      if (cards) column.append(...cards);
    });
    focus?.focus({preventScroll: true});
  }
  const view = document.defaultView!;
  let resizeFrame: number | null = null;
  let desiredCount = 1;
  const observer = new view.ResizeObserver(([entry]) => {
    if (!entry.contentRect.width || !accepted) return;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap);
    desiredCount = Math.max(1, Math.min(3, Math.floor((entry.contentRect.width + gap) / (320 + gap))));
    if (resizeFrame !== null || desiredCount === count) return;
    // Moving cards can change the observed height, so write outside the observer delivery.
    resizeFrame = view.requestAnimationFrame(() => {
      resizeFrame = null;
      if (accepted && element.isConnected) place(desiredCount);
    });
  });
  observer.observe(element);

  function reset() {
    if (menu.state?.open) menu.state = menuState({...menu.state, open: false});
    addDialog.open = false;
    controls.reset();
    sensors.reset();
  }

  return {
    element,
    refresh(data: RegistryDetail, registration: DeviceRegistration, copy: Copy, locale: string) {
      if (accepted !== data) reset();
      accepted = data;
      element.hidden = false;
      if (!count) place(1);
      if (links.parentElement !== identity) identity.append(links);
      integration.state = interactiveRowState({id: 'integration', ...data.integration, iconPath: data.integration.iconPath ?? packagePath});
      setLink(visit, copy.registryVisit, data.visitHref);
      visitLabel.textContent = copy.registryVisit;
      menu.hidden = !data.menu.length;
      if (data.menu.length) menu.state = menuState({label: copy.registryMenu, items: listItems(data.menu),
        open: menu.state?.open ?? false, placement: 'bottom-end'});
      controls.refresh(copy.registryControls, data.disabledControls, copy, locale);
      sensors.refresh(copy.registrySensors, data.disabledSensors, copy, locale);
      configuration.state = cardState({title: copy.registryConfiguration});
      const updateState = data.update.available ? copy.registryUpdateAvailable : copy.registryUpToDate;
      update.state = interactiveRowState({id: 'update', label: copy.registryUpdate, description: updateState,
        href: data.update.href, iconPath: packagePath});
      update.toggleAttribute('data-update-available', data.update.available);
      updateStatus.textContent = updateState;
      related.state = cardState({title: copy.registryRelated});
      noRelated.textContent = !registration.enabled ? copy.registryRelatedDisabled
        : registration.kind === 'service' ? copy.registryRelatedService : copy.registryRelatedDevice;
      add.state = buttonState({label: copy.registryAddTo, variant: 'filled'});
      add.disabled = !registration.enabled || !data.related.length;
      addDialog.state = dialogState({title: copy.registryAddTo, closeLabel: copy.close, width: 'small'});
      destinations.state = listState({label: copy.registryAddTo, items: listItems(data.related)});
      activity.state = cardState({title: copy.registryActivity});
      setLink(moreActivity, copy.registryMoreActivity, data.activityHref);
      feed.textContent = copy.registryEmptyActivity;
    },
    deactivate() {
      if (!accepted) return;
      reset();
      accepted = undefined;
      count = 0;
      links.remove();
      element.hidden = true;
    },
    dispose() {
      observer.disconnect();
      if (resizeFrame !== null) view.cancelAnimationFrame(resizeFrame);
      reset();
    },
  };
}
