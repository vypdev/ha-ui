import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {formatStateDisplay, stateDisplayState} from '@vypdev/ha-ui/dashboard-contracts';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {interactiveRowState, listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {effectiveDeviceArea, localImage, orderedDeviceIntegrations, parseRoute, registryAdditionalEntityCategories, registryEntityLocation, routeHref, type Copy, type Device, type DeviceRegistration, type RegistryAction, type RegistryActivityEntry, type RegistryActivityStep,
  type RegistryArtwork, type RegistryDestination, type RegistryDetail, type RegistryEntity, type RegistryIntegration,
  type RegistryArea, type RegistryRelation, type Route} from './model.js';

const nextPath = 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z';
// Material Design Icons 7.4.47 from Pictogrammers, Apache 2.0.
const externalPath = 'M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z';
const settingsPath = 'M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z';
const packagePath = 'M5.12,5H18.87L17.93,4H5.93L5.12,5M20.54,5.23C20.83,5.57 21,6 21,6.5V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V6.5C3,6 3.17,5.57 3.46,5.23L4.84,3.55C5.12,3.21 5.53,3 6,3H18C18.47,3 18.88,3.21 19.15,3.55L20.54,5.23M6,18H12V15H6V18Z';
const packageUpdatePath = 'M20.54,5.23C20.83,5.57 21,6 21,6.5V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V6.5C3,6 3.17,5.57 3.46,5.23L4.84,3.55C5.12,3.21 5.53,3 6,3H18C18.47,3 18.88,3.21 19.15,3.55L20.54,5.23M5.12,5H18.87L17.93,4H5.93L5.12,5M12,9.5L6.5,15H10V17H14V15H17.5L12,9.5Z';
const plusPath = 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z';
let disclosureId = 0;

export function icon(document: Document, path: string, slot?: string) {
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

export function createRegistryArtwork(document: Document, parent: HTMLElement, slot?: string) {
  const image = document.createElement('img');
  image.referrerPolicy = 'no-referrer';
  if (slot) image.slot = slot;
  let selected: string | null = null;
  let light: string | null = null;
  image.addEventListener('error', () => {
    if (light && image.src !== light) image.src = light;
    else image.remove();
  });
  return (artwork: RegistryArtwork | undefined, dark: boolean, alt = '') => {
    image.alt = alt;
    const fallback = localImage(document, artwork?.light);
    const source = dark ? localImage(document, artwork?.dark) ?? fallback : fallback;
    if (selected === source && light === fallback) return;
    selected = source;
    light = fallback;
    if (source) {
      image.src = source;
      if (image.parentElement !== parent) parent.append(image);
    } else image.remove();
  };
}

function listItems(destinations: readonly RegistryDestination[]) {
  return destinations.map((destination, index) => ({...destination, id: `destination-${index}`}));
}

function setLink(link: HTMLAnchorElement, label: string, href: string) {
  link.href = interactiveRowState({id: 'registry-link', label, href}).href!;
  link.setAttribute('aria-label', label);
}

function entityState(entity: RegistryEntity, locale: string) {
  const state = entity.checked === undefined ? entity.state ?? {kind: 'unknown'} : {kind: 'binary', value: entity.checked};
  return formatStateDisplay(stateDisplayState({locale, state}));
}

function createEntityGroup(document: Document, open: (id: string) => void, toggle: (id: string, checked: boolean) => void,
  fixedRow?: HTMLElement) {
  const card = document.createElement('vyp-ha-card');
  const rows = document.createElement('div');
  const divider = document.createElement('hr');
  const empty = document.createElement('div');
  const disclosure = document.createElement('button');
  const list = document.createElement('vyp-ha-list');
  const entries = new Map<string, {rowId: string; row: HTMLElementTagNameMap['vyp-ha-interactive-row']; text: HTMLSpanElement; control: HTMLElementTagNameMap['vyp-ha-switch']}>();
  let nextRowId = 0;
  card.className = 'vyp-ha-registry-entity-group';
  rows.className = 'vyp-ha-registry-active-entities';
  empty.className = 'vyp-ha-registry-empty-entities';
  disclosure.type = 'button';
  disclosure.id = `reference-entities-${++disclosureId}`;
  list.id = `${disclosure.id}-list`;
  disclosure.setAttribute('aria-controls', list.id);
  if (fixedRow) card.append(fixedRow);
  card.append(rows, empty, list, disclosure);
  let collapsedLabel = '';
  let expandedLabel = '';
  let wasEnabled: boolean | undefined;
  function setExpanded(expanded: boolean) {
    disclosure.setAttribute('aria-expanded', String(expanded));
    disclosure.textContent = expanded ? expandedLabel : collapsedLabel;
    list.hidden = !expanded;
  }
  disclosure.addEventListener('click', () => setExpanded(list.hidden === true));
  return {
    card,
    reset() {
      wasEnabled = undefined;
      setExpanded(false);
    },
    refresh(title: string, active: readonly RegistryEntity[], destinations: readonly RegistryDestination[],
      copy: Copy, locale: string, enabled: boolean, showEmpty: boolean) {
      card.state = cardState({title});
      const hasEntries = active.length > 0 || destinations.length > 0 || !!(fixedRow && !fixedRow.hidden);
      card.hidden = !hasEntries && !showEmpty;
      rows.hidden = !active.length;
      const hasEmptyState = !hasEntries && showEmpty;
      empty.hidden = !hasEmptyState;
      empty.textContent = hasEmptyState ? copy.registryNoEntities : '';
      list.state = listState({label: title, items: listItems(destinations)});
      disclosure.hidden = !destinations.length;
      const activeIds = new Set(active.map(entity => entity.id));
      for (const [id, entry] of entries) {
        if (activeIds.has(id)) continue;
        entry.row.remove();
        entries.delete(id);
      }
      const main: HTMLElement[] = [], additional: HTMLElement[] = [];
      for (const entity of active) {
        let entry = entries.get(entity.id);
        if (!entry) {
          const rowId = `entity-${++nextRowId}`;
          const row = document.createElement('vyp-ha-interactive-row');
          const text = document.createElement('span');
          const control = document.createElement('vyp-ha-switch');
          text.slot = 'trailing';
          control.slot = 'secondary';
          row.append(text);
          row.addEventListener('ha-row-request', event => {
            if (!event.defaultPrevented && event.detail.kind === 'action' && event.detail.id === rowId) open(entity.id);
          });
          control.addEventListener('ha-switch-request', event => {
            if (!event.defaultPrevented && !control.disabled) toggle(entity.id, event.detail.checked);
          });
          entry = {rowId, row, text, control};
          entries.set(entity.id, entry);
        }
        const {rowId, row, text, control} = entry;
        const state = entityState(entity, locale);
        const hasSwitch = entity.checked !== undefined;
        // The row key belongs to the UI. Callbacks retain the registry's original entity ID.
        row.state = interactiveRowState({id: rowId, label: entity.label, href: entity.href, iconPath: entity.iconPath,
          description: hasSwitch ? '' : state});
        if (hasSwitch) {
          text.remove();
          control.state = switchState({label: entity.label, labelHidden: true});
          control.checked = entity.checked!;
          control.disabled = !enabled || !!entity.disabled;
          if (control.parentElement !== row) row.append(control);
        } else {
          control.remove();
          text.textContent = state;
          if (text.parentElement !== row) row.append(text);
        }
        (entity.main ? main : additional).push(row);
      }
      const ordered = [...main, ...(main.length && additional.length ? [divider] : []), ...additional];
      if (!ordered.includes(divider)) divider.remove();
      ordered.forEach((row, index) => {
        if (rows.children[index] !== row) rows.insertBefore(row, rows.children[index] ?? null);
      });
      collapsedLabel = destinations.length === 1 ? copy.registryOneDisabled
        : `+${new Intl.NumberFormat(locale).format(destinations.length)} ${copy.registryDisabled}`;
      expandedLabel = copy.registryShowLess;
      const expanded = wasEnabled === enabled ? disclosure.getAttribute('aria-expanded') === 'true' : !enabled;
      wasEnabled = enabled;
      setExpanded(destinations.length > 0 && expanded);
    },
  };
}

function relativeActivityTime(when: number, locale: string) {
  const seconds = (when - Date.now()) / 1000;
  const units = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400],
    ['hour', 3600], ['minute', 60], ['second', 1]] as const;
  const [unit, interval] = units.find(([, duration]) => Math.abs(seconds) >= duration) ?? units.at(-1)!;
  const text = new Intl.RelativeTimeFormat(locale, {numeric: 'auto'}).format(Math.trunc(seconds / interval), unit);
  return text[0].toLocaleUpperCase(locale) + text.slice(1);
}

function activityInitials(name: string) {
  const words = name.trim().split(/\s+/u);
  const first = Array.from(words[0])[0] ?? '';
  return words.length === 1 ? first : first + (Array.from(words.at(-1)!)[0] ?? '');
}

function createActivityStep(document: Document, step: RegistryActivityStep, entity: RegistryEntity | undefined,
  openEntity: (id: string) => void) {
  const row = document.createElement('li');
  row.className = 'vyp-ha-registry-activity-step';
  const glyph = document.createElement('span');
  glyph.className = 'vyp-ha-registry-activity-step-glyph';
  glyph.dataset.kind = step.kind;
  if (step.status) glyph.dataset.status = step.status;
  glyph.setAttribute('aria-hidden', 'true');
  if (step.kind === 'user') {
    const initials = document.createElement('span');
    initials.textContent = activityInitials(step.label);
    glyph.append(initials);
  } else {
    const path = step.iconPath ?? entity?.iconPath;
    if (path) {
      const picture = icon(document, path);
      if (step.kind === 'effect' && entity) {
        const stateIcon = document.createElement('span');
        stateIcon.className = 'vyp-ha-registry-activity-step-state-icon';
        stateIcon.append(picture);
        glyph.append(stateIcon);
      } else glyph.append(picture);
    }
  }

  const content = document.createElement('div');
  content.className = 'vyp-ha-registry-activity-step-content';
  const href = step.href ?? entity?.href;
  let label: HTMLElement;
  if (href) {
    const link = document.createElement('a');
    setLink(link, step.label, href);
    label = link;
  } else if (entity) {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => openEntity(entity.id));
    label = button;
  } else label = document.createElement('span');
  label.className = 'vyp-ha-registry-activity-step-name';
  label.textContent = step.label;
  if (href || entity) label.classList.add('vyp-ha-registry-activity-step-destination');
  content.append(label);
  if (step.description) {
    const description = document.createElement('span');
    description.textContent = step.description;
    content.append(description);
  }
  const traceHref = step.traceHref;
  const trace = traceHref ? document.createElement('a') : undefined;
  if (trace) {
    trace.className = 'vyp-ha-registry-activity-step-trace';
    content.append(trace);
  }
  row.append(glyph, content);

  const when = step.when === undefined ? undefined : new Date(step.when);
  const time = when && Number.isFinite(when.getTime()) ? document.createElement('time') : undefined;
  if (step.value || time) {
    const trailing = document.createElement('div');
    trailing.className = 'vyp-ha-registry-activity-step-trailing';
    if (step.value) {
      const value = document.createElement('span');
      value.textContent = step.value;
      trailing.append(value);
    }
    if (time) trailing.append(time);
    row.append(trailing);
  }
  if (href || entity) row.append(icon(document, nextPath));
  return {row, refresh(copy: Copy, formatTime: Intl.DateTimeFormat) {
    if (time && when) {
      time.dateTime = when.toISOString();
      time.textContent = formatTime.format(when);
    }
    if (trace && traceHref) {
      trace.textContent = copy.registryActivityTrace;
      setLink(trace, copy.registryActivityTrace, traceHref);
    }
  }};
}

function createActivity(document: Document, container: HTMLElement, findEntity: (id: string) => RegistryEntity | undefined,
  openEntity: (id: string) => void) {
  const card = document.createElement('vyp-ha-card');
  const more = document.createElement('a');
  const feed = document.createElement('div');
  const empty = document.createElement('div');
  const dialog = document.createElement('vyp-ha-dialog');
  const summary = document.createElement('div');
  const entityAction = document.createElement('vyp-ha-interactive-row');
  const caption = document.createElement('div');
  const captionIcon = document.createElement('span');
  const captionText = document.createElement('div');
  const captionLabel = document.createElement('span');
  const captionArea = document.createElement('span');
  const fields = document.createElement('dl');
  const stateRow = document.createElement('div');
  const stateLabel = document.createElement('dt');
  const stateValues = document.createElement('dd');
  const previous = document.createElement('span');
  const transition = document.createElement('span');
  const current = document.createElement('strong');
  const timeRow = document.createElement('div');
  const timeLabel = document.createElement('dt');
  const timeValues = document.createElement('dd');
  const timestamp = document.createElement('time');
  const relativeTime = document.createElement('span');
  const causeHeading = document.createElement('h3');
  const cause = document.createElement('div');
  const description = document.createElement('p');
  const chain = document.createElement('ol');
  card.className = 'vyp-ha-registry-activity';
  more.className = 'vyp-ha-registry-more-activity';
  more.append(icon(document, nextPath));
  feed.className = 'vyp-ha-registry-activity-feed';
  empty.className = 'vyp-ha-registry-activity-empty';
  dialog.className = 'reference-registry-activity-dialog';
  summary.className = 'vyp-ha-registry-activity-summary';
  entityAction.className = 'vyp-ha-registry-activity-entity-action';
  entityAction.append(icon(document, nextPath, 'trailing'));
  caption.className = 'vyp-ha-registry-activity-entity-caption';
  captionIcon.className = 'vyp-ha-registry-activity-entity-icon';
  captionText.append(captionLabel, captionArea);
  caption.append(captionIcon, captionText);
  fields.className = 'vyp-ha-registry-activity-fields';
  stateValues.className = 'vyp-ha-registry-activity-transition';
  transition.textContent = '→';
  stateValues.append(previous, transition, current);
  stateRow.append(stateLabel, stateValues);
  relativeTime.className = 'vyp-ha-registry-activity-relative-time';
  timeValues.append(timestamp, relativeTime);
  timeRow.append(timeLabel, timeValues);
  fields.append(stateRow, timeRow);
  summary.append(entityAction, caption, fields);
  causeHeading.className = 'vyp-ha-registry-activity-cause-heading';
  cause.className = 'vyp-ha-registry-activity-cause';
  chain.className = 'vyp-ha-registry-activity-chain';
  chain.setAttribute('role', 'list');
  cause.append(description, chain);
  feed.append(empty);
  dialog.append(summary, causeHeading, cause);
  card.append(more, feed);

  let items: readonly RegistryActivityEntry[] | undefined;
  const days = new Map<string, {date: Date; section: HTMLElement; heading: HTMLHeadingElement; list: HTMLOListElement}>();
  const times: {when: number; element: HTMLTimeElement; anchor: HTMLElement; row: HTMLButtonElement}[] = [];
  const resize = new document.defaultView!.ResizeObserver(() => {
    if (!feed.clientHeight) return;
    const origin = feed.getBoundingClientRect().top + feed.clientTop - feed.scrollTop;
    const positions = times.map(({anchor, row}) => {
      const offset = anchor.getBoundingClientRect().top - origin;
      return {row, fraction: offset - Math.round(offset)};
    });
    for (const {row, fraction} of positions) {
      const transform = fraction ? `translateY(${fraction}px)` : '';
      if (row.style.transform === transform) continue;
      // Paint at a whole CSS pixel origin, then restore the fractional placement.
      row.style.top = fraction ? `${-fraction}px` : '';
      row.style.transform = transform;
    }
  });
  let selected: RegistryActivityEntry | undefined;
  let steps: ReturnType<typeof createActivityStep>[] = [];
  let labels: Copy;
  let locale: string;
  entityAction.addEventListener('ha-row-request', event => {
    const entity = selected?.entity;
    if (!event.defaultPrevented && event.detail.kind === 'action' && event.detail.id === 'activity-entity' && entity && !entityAction.hidden) {
      openEntity(entity.id);
    }
  });
  function close() {
    selected = undefined;
    dialog.open = false;
  }
  dialog.addEventListener('ha-dialog-request', event => {if (!event.defaultPrevented) close();});
  function show(entry: RegistryActivityEntry) {
    if (selected !== entry) {
      steps = (entry.causeChain ?? []).map(step => createActivityStep(document, step,
        step.entityId ? findEntity(step.entityId) : undefined, openEntity));
      chain.replaceChildren(...steps.map(step => step.row));
    }
    selected = entry;
    dialog.state = dialogState({title: labels.registryActivityDetails, presentation: 'adaptive', initialFocus: 'surface',
      closeLabel: labels.close, cancelLabel: ''});
    const entity = entry.entity && findEntity(entry.entity.id);
    const subject = entry.subject.trim() || entity?.label || labels.registryActivityDetails;
    const iconPath = entry.entity?.iconPath ?? entity?.iconPath;
    const href = entry.entity?.href ?? entity?.href;
    const hasAction = !!(href || entity);
    entityAction.hidden = !hasAction;
    caption.hidden = hasAction;
    if (hasAction && entry.entity) {
      entityAction.state = interactiveRowState({id: 'activity-entity', label: subject,
        description: entry.entity.area, iconPath, href});
    } else {
      captionLabel.textContent = subject;
      captionArea.textContent = entry.entity?.area ?? '';
      captionArea.hidden = !entry.entity?.area;
      captionIcon.replaceChildren(...(iconPath ? [icon(document, iconPath)] : []));
      captionIcon.hidden = !iconPath;
    }
    stateRow.hidden = !entry.value;
    stateValues.toggleAttribute('data-event', !!entry.category);
    stateLabel.textContent = entry.category ? labels.registryActivityEvent : labels.registryActivityState;
    current.textContent = entry.value;
    const oldValue = entry.previousValue?.trim() ?? '';
    previous.textContent = !entry.category && oldValue !== entry.value ? oldValue : '';
    previous.hidden = transition.hidden = !previous.textContent;
    timeLabel.textContent = labels.registryActivityTime;
    timestamp.dateTime = new Date(entry.when).toISOString();
    timestamp.textContent = new Intl.DateTimeFormat(locale, {dateStyle: 'long', timeStyle: 'medium'}).format(entry.when);
    relativeTime.textContent = relativeActivityTime(entry.when, locale);
    causeHeading.textContent = labels.registryActivityCause;
    description.hidden = steps.length > 0;
    description.textContent = labels.registryActivityNoCause;
    chain.hidden = !steps.length;
    if (steps.length) {
      const formatTime = new Intl.DateTimeFormat(locale, {hour: 'numeric', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3});
      for (const step of steps) step.refresh(labels, formatTime);
    }
    // Keep the open modal connected while responsive columns move its trigger.
    if (dialog.parentElement !== container) container.append(dialog);
    dialog.open = true;
  }

  function rebuild(entries: readonly RegistryActivityEntry[]) {
    if (selected && !entries.includes(selected)) close();
    resize.disconnect();
    days.clear();
    times.length = 0;
    feed.replaceChildren(empty);
    const ordered = entries.filter(entry => Number.isFinite(new Date(entry.when).getTime()))
      .sort((a, b) => b.when - a.when);
    for (const entry of ordered) {
      const date = new Date(entry.when);
      const day = date.toDateString();
      let group = days.get(day);
      if (!group) {
        const section = document.createElement('section');
        group = {date, section, heading: document.createElement('h3'), list: document.createElement('ol')};
        group.list.setAttribute('role', 'list');
        section.append(group.heading, group.list);
        feed.append(section);
        days.set(day, group);
        resize.observe(section, {box: 'border-box'});
      }

      const item = document.createElement('li');
      const row = document.createElement('button');
      const rail = document.createElement('span');
      const dot = document.createElement('span');
      const body = document.createElement('span');
      const text = document.createElement('span');
      const headline = document.createElement('span');
      const subject = document.createElement('span');
      const value = document.createElement('span');
      const supporting = document.createElement('span');
      const context = document.createElement('span');
      const time = document.createElement('time');
      row.type = 'button';
      row.className = 'vyp-ha-registry-activity-row';
      if (entry.category) row.dataset.category = entry.category;
      if (entry.status) row.dataset.status = entry.status;
      rail.className = 'vyp-ha-registry-activity-rail';
      body.className = 'vyp-ha-registry-activity-body';
      text.className = 'vyp-ha-registry-activity-text';
      headline.className = 'vyp-ha-registry-activity-headline';
      supporting.className = 'vyp-ha-registry-activity-supporting';
      rail.setAttribute('aria-hidden', 'true');
      subject.textContent = entry.subject;
      value.textContent = entry.value;
      context.textContent = entry.context ?? '';
      time.dateTime = date.toISOString();
      rail.append(dot);
      headline.append(subject, value);
      supporting.append(context);
      if (entry.actor?.trim()) {
        const badge = document.createElement('span');
        badge.className = 'vyp-ha-registry-activity-actor';
        badge.setAttribute('role', 'img');
        badge.setAttribute('aria-label', entry.actor);
        badge.title = entry.actor;
        badge.textContent = activityInitials(entry.actor);
        supporting.append(badge);
      }
      supporting.append(time);
      text.append(headline, supporting);
      body.append(text, icon(document, nextPath));
      row.append(rail, body);
      row.addEventListener('click', () => show(entry));
      item.append(row);
      // Home Assistant positions the first row together with its date heading.
      const anchor = group.list.childElementCount ? item : group.section;
      group.list.append(item);
      times.push({when: entry.when, element: time, anchor, row});
      resize.observe(item, {box: 'border-box'});
    }
    empty.hidden = times.length > 0;
    if (times.length) resize.observe(feed);
  }

  return {
    card,
    reset() {
      close();
      dialog.remove();
      feed.scrollTop = 0;
    },
    dispose() {
      resize.disconnect();
    },
    refresh(data: RegistryDetail, copy: Copy, language: string) {
      labels = copy;
      locale = language;
      card.state = cardState({title: copy.registryActivity});
      more.hidden = !data.activityHref;
      if (data.activityHref) setLink(more, copy.registryMoreActivity, data.activityHref);
      empty.textContent = copy.registryEmptyActivity;
      if (data.activity !== items) {
        items = data.activity;
        rebuild(items ?? []);
      }
      card.hidden = more.hidden && !times.length;
      if (!times.length) return;

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const dayFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'long'});
      const timeFormat = new Intl.DateTimeFormat(locale, {timeStyle: 'medium'});
      const relative = new Intl.RelativeTimeFormat(locale, {numeric: 'auto'});
      feed.toggleAttribute('data-day-period', timeFormat.formatToParts(0).some(part => part.type === 'dayPeriod'));
      for (const [day, {date, heading}] of days) {
        const label = day === today.toDateString() ? relative.format(0, 'day')
          : day === yesterday.toDateString() ? relative.format(-1, 'day') : '';
        const formatted = dayFormat.format(date);
        heading.textContent = label ? label[0].toLocaleUpperCase(locale) + label.slice(1) + ' · ' + formatted : formatted;
      }
      for (const {when, element} of times) element.textContent = timeFormat.format(when);
      if (selected) show(selected);
    },
  };
}

function createDeviceCommands(document: Document, onAction?: (deviceId: string, actionId: string) => boolean | void) {
  const element = document.createElement('div');
  element.className = 'vyp-ha-registry-commands';
  const link = document.createElement('a');
  const button = document.createElement('button');
  button.type = 'button';
  link.className = button.className = 'vyp-ha-registry-primary';
  const menu = document.createElement('vyp-ha-menu');
  element.append(link, button, menu);
  let deviceId: string;
  let primaryCommand: RegistryAction | undefined;

  button.addEventListener('click', event => {
    if (!event.defaultPrevented && primaryCommand) onAction?.(deviceId, primaryCommand.id.slice('action-'.length));
  });
  menu.addEventListener('ha-menu-request', event => {
    if (!event.defaultPrevented && menu.state) menu.state = menuState({...menu.state, open: event.detail.open});
  });
  menu.addEventListener('ha-menu-select', event => {
    if (event.defaultPrevented || event.detail.kind !== 'action') return;
    if (onAction?.(deviceId, event.detail.id.slice('action-'.length)) === false) event.preventDefault();
  });

  function reset() {
    if (menu.state?.open) menu.state = menuState({...menu.state, open: false});
    primaryCommand = undefined;
  }

  return {
    element, reset,
    refresh(id: string, data: RegistryDetail, copy: Copy) {
      deviceId = id;
      const actions = (data.actions ?? []).filter(action => action.href != null || onAction)
        .map(action => ({...action, id: `action-${action.id}`}));
      const ordered: RegistryAction[] = [...actions, ...listItems(data.menu)];
      ordered.sort((left, right) => Number(!!left.danger) - Number(!!right.danger));
      const visit: RegistryAction | undefined = data.visitHref
        ? {id: 'visit', label: copy.registryVisit, href: data.visitHref, iconPath: settingsPath} : undefined;
      const primary = visit ?? ordered.find(action => action.id.startsWith('action-'));
      const items = ordered.filter(action => action !== primary);
      const href = primary?.href;
      primaryCommand = primary && href == null ? primary : undefined;
      button.hidden = !primaryCommand;
      button.disabled = !!primary?.disabled;
      link.hidden = href == null;
      if (primary && href != null && !primary.disabled) setLink(link, primary.label, href);
      else link.removeAttribute('href');
      if (href != null && primary?.disabled) {
        link.setAttribute('role', 'link');
        link.setAttribute('aria-disabled', 'true');
        link.setAttribute('aria-label', primary.label);
      } else {
        link.removeAttribute('role');
        link.removeAttribute('aria-disabled');
      }
      if (visit && link.href && new URL(link.href).origin !== document.defaultView!.location.origin) {
        link.target = '_blank';
        link.rel = 'noreferrer';
      } else {
        link.removeAttribute('target');
        link.removeAttribute('rel');
      }
      if (primary) {
        const control = href == null ? button : link;
        const label = document.createElement('span');
        label.textContent = primary.label;
        const leading = primary.iconPath ? [icon(document, primary.iconPath)] : [];
        const trailing = visit ? [icon(document, externalPath)] : [];
        control.replaceChildren(...leading, label, ...trailing);
        control.toggleAttribute('data-danger', !!primary.danger);
      }
      menu.hidden = !items.length;
      element.hidden = !primary && !items.length;
      if (items.length) menu.state = menuState({label: copy.registryMenu, items,
        open: menu.state?.open ?? false, placement: 'bottom-end'});
      else if (menu.state?.open) menu.state = menuState({...menu.state, open: false});
    },
  };
}

const deviceRelationTitle = {
  child: 'registryChildDevices',
  linked: 'registryLinkedDevices',
  connected: 'registryConnectedDevices',
} as const;
const initialRelatedDeviceCount = 10;
// Keep each shipped list within its row limit when a concentrator has many devices.
const listCapacity = 256;

interface DeviceRelationEntry {
  id: string;
  name: string;
  description?: string;
  artwork?: RegistryArtwork;
}

function createDeviceRelationList(document: Document, navigate: (route: Route) => void) {
  const list = document.createElement('vyp-ha-list');
  const projections = new Map<string, {id: string; arrow: SVGSVGElement; paint: ReturnType<typeof createRegistryArtwork>}>();
  let nextId = 0;
  list.addEventListener('ha-list-request', event => {
    if (event.defaultPrevented || event.detail.kind !== 'navigation') return;
    const item = list.state?.items.find(entry => entry.id === event.detail.id);
    if (!item?.href) return;
    event.preventDefault();
    navigate(parseRoute(item.href));
  });
  return {
    list,
    refresh(title: string, entries: readonly DeviceRelationEntry[], dark: boolean) {
      const active = new Set(entries.map(entry => entry.id));
      for (const [deviceId, projection] of projections) {
        if (active.has(deviceId)) continue;
        projection.arrow.remove();
        projection.paint(undefined, dark);
        projections.delete(deviceId);
      }
      list.state = listState({label: title, items: entries.map(entry => {
        let projection = projections.get(entry.id);
        if (!projection) {
          const rowId = `related-device-${++nextId}`;
          const arrow = icon(document, nextPath, `trailing-${rowId}`);
          list.append(arrow);
          projection = {id: rowId, arrow, paint: createRegistryArtwork(document, list, `leading-${rowId}`)};
          projections.set(entry.id, projection);
        }
        projection.paint(entry.artwork, dark);
        return {id: projection.id, label: entry.name, description: entry.description,
          href: routeHref({kind: 'detail', id: entry.id})};
      })});
    },
  };
}

function createDeviceRelationCard(document: Document, navigate: (route: Route) => void, kind: keyof typeof deviceRelationTitle) {
  const card = document.createElement('vyp-ha-card');
  const description = document.createElement('div');
  const navigation = document.createElement('nav');
  const more = document.createElement('button');
  const lists: ReturnType<typeof createDeviceRelationList>[] = [];
  let expanded = false;
  let current: {id: string; entries: readonly DeviceRelationEntry[]; title: string; moreLabel: string; dark: boolean} | undefined;
  card.className = `vyp-ha-registry-device-relation vyp-ha-registry-${kind}-devices`;
  card.hidden = true;
  description.className = 'vyp-ha-registry-linked-description';
  more.className = 'vyp-ha-registry-more-devices';
  more.type = 'button';
  navigation.id = `reference-device-relation-${++disclosureId}`;
  more.setAttribute('aria-controls', navigation.id);
  if (kind === 'linked') card.append(description);
  card.append(navigation);
  if (kind !== 'linked') card.append(more);

  function render() {
    if (!current) return;
    const {entries, title, moreLabel, dark} = current;
    const shown = expanded || kind === 'linked' ? entries : entries.slice(0, initialRelatedDeviceCount);
    const listCount = Math.ceil(shown.length / listCapacity);
    for (const {list} of lists.splice(listCount)) list.remove();
    for (let index = 0; index < listCount; index++) {
      let group = lists[index];
      if (!group) {
        group = createDeviceRelationList(document, navigate);
        lists.push(group);
        navigation.append(group.list);
      }
      group.refresh(title, shown.slice(index * listCapacity, (index + 1) * listCapacity), dark);
    }
    card.hidden = !shown.length;
    card.state = cardState({title});
    navigation.setAttribute('aria-label', title);
    more.hidden = shown.length === entries.length;
    more.textContent = moreLabel;
  }

  more.addEventListener('click', () => {
    if (!current || more.hidden) return;
    const source = current.id;
    const hadFocus = more.matches(':focus');
    expanded = true;
    render();
    const list = lists[0].list;
    if (hadFocus) void list.updateComplete.then(async () => {
      const row = list.shadowRoot?.querySelectorAll('vyp-ha-interactive-row')[initialRelatedDeviceCount];
      if (row) await row.updateComplete;
      if (current?.id === source && row?.isConnected && (more.matches(':focus') || document.activeElement === document.body)) row.focus();
    });
  });

  return {
    card,
    reset() {current = undefined; expanded = false;},
    refresh(id: string, entries: DeviceRelationEntry[], copy: Copy, locale: string, dark: boolean) {
      const collator = new Intl.Collator(locale, {sensitivity: 'accent'});
      entries.sort((left, right) => collator.compare(left.name, right.name));
      if (current?.id !== id) expanded = false;
      current = {id, entries, title: copy[deviceRelationTitle[kind]], dark,
        moreLabel: copy.registryMoreDevices.replace('{count}', new Intl.NumberFormat(locale).format(entries.length - initialRelatedDeviceCount))};
      description.textContent = copy.registryLinkedDevicesDescription;
      render();
    },
  };
}

/** Device and service registry composition over the shipped cards, rows, menu and modal. */
export function createRegistryView(document: Document, identity: HTMLElement, toggle: (id: string, checked: boolean) => void,
  navigate: (route: Route) => void, onDeviceAction?: (deviceId: string, actionId: string) => boolean | void) {
  const element = document.createElement('div');
  element.className = 'vyp-ha-registry-columns';
  element.hidden = true;
  const columns = Array.from({length: 3}, () => document.createElement('div'));
  element.append(...columns);

  const links = document.createElement('div');
  const integrations = new Map<string, {row: HTMLElementTagNameMap['vyp-ha-interactive-row']; paint: ReturnType<typeof createRegistryArtwork>}>();
  const commands = createDeviceCommands(document, onDeviceAction);
  const childDevices = createDeviceRelationCard(document, navigate, 'child');
  const linkedDevices = createDeviceRelationCard(document, navigate, 'linked');
  const connectedDevices = createDeviceRelationCard(document, navigate, 'connected');
  links.slot = 'actions';
  links.className = 'vyp-ha-registry-links';
  links.append(commands.element);

  function refreshIntegrations(entries: readonly RegistryIntegration[], dark: boolean) {
    const active = new Set(entries.map(entry => entry.id));
    for (const [id, {row}] of integrations) if (!active.has(id)) {
      row.remove();
      integrations.delete(id);
    }
    let position = links.firstElementChild;
    for (const {id, label, href, iconPath, icon: artwork} of entries) {
      let entry = integrations.get(id);
      if (!entry) {
        const row = document.createElement('vyp-ha-interactive-row');
        row.append(icon(document, nextPath, 'trailing'));
        entry = {row, paint: createRegistryArtwork(document, row, 'leading')};
        integrations.set(id, entry);
      }
      const {row, paint} = entry;
      row.state = interactiveRowState({id, label, href, iconPath: iconPath ?? packagePath});
      paint(artwork, dark);
      if (row !== position) links.insertBefore(row, position);
      position = row.nextElementSibling;
    }
  }

  const entityDialog = document.createElement('vyp-ha-dialog');
  const entitySummary = document.createElement('div');
  entityDialog.className = 'reference-registry-entity-dialog';
  entityDialog.append(entitySummary);
  let selectedEntity: string | undefined;
  entityDialog.addEventListener('ha-dialog-request', event => {
    if (event.defaultPrevented) return;
    selectedEntity = undefined;
    entityDialog.open = false;
  });
  const controls = createEntityGroup(document, showEntity, toggle);
  const sensors = createEntityGroup(document, showEntity, toggle);
  const update = document.createElement('vyp-ha-interactive-row');
  const updateStatus = document.createElement('span');
  update.className = 'vyp-ha-registry-update';
  updateStatus.slot = 'trailing';
  update.append(updateStatus);
  const extraTitles = {notify: 'registryNotifyEntities', event: 'registryEventEntities', assist: 'registryAssistEntities',
    config: 'registryConfiguration', diagnostic: 'registryDiagnosticEntities'} as const satisfies Record<typeof registryAdditionalEntityCategories[number], keyof Copy>;
  const extraGroups = registryAdditionalEntityCategories.map(category => {
    const group = createEntityGroup(document, showEntity, toggle, category === 'config' ? update : undefined);
    if (category === 'config') group.card.classList.add('vyp-ha-registry-configuration');
    return {category, ...group};
  });

  const related = document.createElement('vyp-ha-card');
  const add = document.createElement('vyp-ha-button');
  const noRelated = document.createElement('div');
  const relatedGroups = ([
    ['automation', 'registryAutomations'], ['script', 'registryScripts'], ['scene', 'registryScenes'],
  ] as const satisfies readonly [RegistryRelation, keyof Copy][]).map(([kind, title]) => {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const items = document.createElement('vyp-ha-list');
    section.className = 'vyp-ha-registry-related-group';
    section.append(heading, items);
    return {kind, title, section, heading, items};
  });
  const addDialog = document.createElement('vyp-ha-dialog');
  const destinations = document.createElement('vyp-ha-list');
  related.className = 'vyp-ha-registry-related';
  related.setAttribute('data-vyp-ha-heading-label', '');
  add.className = 'vyp-ha-registry-add';
  add.append(icon(document, plusPath, 'leading'));
  addDialog.className = 'reference-registry-add-dialog';
  addDialog.append(destinations);
  related.append(add, noRelated, ...relatedGroups.map(group => group.section), addDialog);
  add.addEventListener('ha-press-request', event => {
    if (!event.defaultPrevented) addDialog.open = true;
  });
  addDialog.addEventListener('ha-dialog-request', event => {
    if (!event.defaultPrevented) addDialog.open = false;
  });

  const activity = createActivity(document, element, findEntity, showEntity);

  let count = 0;
  let accepted: {id: string; data: RegistryDetail; copy: Copy; locale: string} | undefined;
  function findEntity(id: string) {
    return accepted && registryEntityLocation(accepted.data, id)?.entity;
  }
  function showEntity(id: string) {
    if (!accepted) return;
    const {copy, locale} = accepted;
    const entity = findEntity(id);
    if (!entity) {
      selectedEntity = undefined;
      entityDialog.open = false;
      return;
    }
    selectedEntity = id;
    entityDialog.state = dialogState({title: entity.label, closeLabel: copy.close, width: 'small'});
    entitySummary.textContent = entityState(entity, locale);
    if (entityDialog.parentElement !== element) element.append(entityDialog);
    entityDialog.open = true;
  }
  function place(next: number) {
    if (count === next) return;
    count = next;
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    const activeHost = document.activeElement;
    const focus = active instanceof HTMLElement && activeHost && element.contains(activeHost) ? active : null;
    const entities = [controls.card, sensors.card, ...extraGroups.map(group => group.card), connectedDevices.card];
    const info = [identity, childDevices.card, linkedDevices.card];
    const groups = next === 3 ? [[...info, related], entities, [activity.card]]
      : next === 2 ? [[...info, related, activity.card], entities]
        : [[...info, ...entities, related, activity.card]];
    columns.forEach((column, index) => {
      const cards = groups[index];
      column.hidden = !cards;
      if (cards) column.append(...cards);
    });
    focus?.focus({preventScroll: true});
  }
  const view = document.defaultView!;
  function columnsForWidth(width: number) {
    const measuredGap = Number.parseFloat(view.getComputedStyle(element).columnGap);
    const gap = Number.isFinite(measuredGap) ? measuredGap : 0;
    return Math.max(1, Math.min(3, Math.floor((width + gap) / (320 + gap))));
  }
  let resizeFrame: number | null = null;
  let desiredCount = 1;
  const observer = new view.ResizeObserver(([entry]) => {
    if (!entry.contentRect.width || !accepted) return;
    desiredCount = columnsForWidth(entry.contentRect.width);
    if (resizeFrame !== null || desiredCount === count) return;
    // Moving cards can change the observed height, so write outside the observer delivery.
    resizeFrame = view.requestAnimationFrame(() => {
      resizeFrame = null;
      if (accepted && element.isConnected) place(desiredCount);
    });
  });
  observer.observe(element);

  function reset() {
    commands.reset();
    childDevices.reset();
    linkedDevices.reset();
    connectedDevices.reset();
    addDialog.open = false;
    entityDialog.open = false;
    selectedEntity = undefined;
    controls.reset();
    sensors.reset();
    for (const group of extraGroups) group.reset();
    activity.reset();
  }

  return {
    element,
    refresh(id: string, data: RegistryDetail, registration: DeviceRegistration, copy: Copy, locale: string,
      entries: readonly RegistryIntegration[], dark: boolean, devices: ReadonlyMap<string, Device>, areas: readonly RegistryArea[]) {
      if (accepted?.id !== id) reset();
      accepted = {id, data, copy, locale};
      element.hidden = false;
      if (!count) {
        const width = element.getBoundingClientRect().width;
        place(width ? columnsForWidth(width) : 1);
      }
      if (links.parentElement !== identity) identity.append(links);
      refreshIntegrations(entries, dark);
      commands.refresh(id, data, copy);
      const linked: DeviceRelationEntry[] = [];
      for (const linkedId of new Set(data.linkedDeviceIds)) {
        const device = devices.get(linkedId);
        if (!device || device.id === id) continue;
        const integration = orderedDeviceIntegrations(device)[0];
        linked.push({id: device.id, name: device.name, description: integration?.label ?? device.integration,
          artwork: integration?.icon ?? device.integrationIcon});
      }
      const child: DeviceRelationEntry[] = [];
      const connected: DeviceRelationEntry[] = [];
      const areaLabels = new Map(areas.map(area => [area.id, area.label]));
      const number = new Intl.NumberFormat(locale);
      for (const device of devices.values()) {
        if (device.id === id || (device.parentDeviceId !== id && device.viaDeviceId !== id)) continue;
        const area = areaLabels.get(effectiveDeviceArea(device, devices) ?? '');
        const count = device.entityCount;
        const entities = count !== undefined && count > 0 && Number.isSafeInteger(count)
          ? (count === 1 ? copy.registryEntityCountOne : copy.registryEntityCountMany).replace('{count}', number.format(count))
          : undefined;
        const entry = {id: device.id, name: device.name, description: [area, entities].filter(Boolean).join(' • ') || undefined};
        if (device.parentDeviceId === id) child.push(entry);
        if (device.viaDeviceId === id) connected.push(entry);
      }
      childDevices.refresh(id, child, copy, locale, dark);
      linkedDevices.refresh(id, linked, copy, locale, dark);
      connectedDevices.refresh(id, connected, copy, locale, dark);
      const hasCategorizedEntities = extraGroups.some(({category}) => {
        const group = data.entityGroups?.[category];
        return group?.entities?.length || group?.disabledEntities?.length;
      });
      const showEmptyControls = !data.sensors?.length && !data.disabledSensors.length && !data.update && !hasCategorizedEntities;
      controls.refresh(copy.registryControls, data.controls ?? [], data.disabledControls, copy, locale, registration.enabled, showEmptyControls);
      sensors.refresh(copy.registrySensors, data.sensors ?? [], data.disabledSensors, copy, locale, registration.enabled, false);
      update.hidden = !data.update;
      if (data.update) {
        const updateState = data.update.available ? copy.registryUpdateAvailable : copy.registryUpToDate;
        update.state = interactiveRowState({id: 'update', label: copy.registryUpdate, description: updateState,
          href: data.update.href, iconPath: data.update.iconPath ?? (data.update.available ? packageUpdatePath : packagePath)});
        update.toggleAttribute('data-update-available', data.update.available);
        updateStatus.textContent = updateState;
      }
      for (const group of extraGroups) {
        const entries = data.entityGroups?.[group.category];
        if (group.category === 'config') {
          group.card.toggleAttribute('data-update-only', !!data.update && !entries?.entities?.length && !entries?.disabledEntities?.length);
        }
        group.refresh(copy[extraTitles[group.category]], entries?.entities ?? [], entries?.disabledEntities ?? [], copy, locale, registration.enabled, false);
      }
      if (selectedEntity) showEntity(selectedEntity);
      related.state = cardState({title: copy.registryRelated});
      const emptyRelated = registration.kind === 'service' ? copy.registryRelatedService : copy.registryRelatedDevice;
      const relatedHint = registration.enabled ? copy.registryRelatedEnabled : copy.registryRelatedDisabled;
      noRelated.replaceChildren(emptyRelated, ' ', relatedHint);
      add.state = buttonState({label: copy.registryAddTo, variant: 'filled'});
      add.disabled = !registration.enabled || !data.related.length;
      addDialog.state = dialogState({title: copy.registryAddTo, closeLabel: copy.close, width: 'small'});
      destinations.state = listState({label: copy.registryAddTo, items: listItems(data.related)});
      for (const {kind, title, section, heading, items} of relatedGroups) {
        const links = data.relatedItems?.[kind] ?? [];
        const rows = listItems(links);
        section.hidden = !links.length;
        heading.textContent = copy[title];
        items.state = listState({kind: 'navigation', label: copy[title], items: rows});
        if (items.childElementCount !== rows.length) {
          items.replaceChildren(...rows.map(item => icon(document, nextPath, `trailing-${item.id}`)));
        }
      }
      noRelated.hidden = relatedGroups.some(({section}) => !section.hidden);
      activity.refresh(data, copy, locale);
    },
    deactivate() {
      if (!accepted) return;
      reset();
      accepted = undefined;
      count = 0;
      links.remove();
      entityDialog.remove();
      element.hidden = true;
    },
    dispose() {
      observer.disconnect();
      if (resizeFrame !== null) view.cancelAnimationFrame(resizeFrame);
      reset();
      activity.dispose();
    },
  };
}
