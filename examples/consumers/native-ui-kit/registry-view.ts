import {buttonState} from '@vypdev/ha-ui/button-contracts';
import {cardState} from '@vypdev/ha-ui/card-contracts';
import {formatStateDisplay, stateDisplayState} from '@vypdev/ha-ui/dashboard-contracts';
import {dialogState} from '@vypdev/ha-ui/dialog-contracts';
import {interactiveRowState, listState} from '@vypdev/ha-ui/interactive-row-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {switchState} from '@vypdev/ha-ui/switch-contracts';
import {localImage, registryAdditionalEntityCategories, registryEntityLocation, type Copy, type DeviceRegistration, type RegistryActivityEntry, type RegistryActivityStep,
  type RegistryArtwork, type RegistryDestination, type RegistryDetail, type RegistryEntity, type RegistryIntegration,
  type RegistryRelation} from './model.js';

const nextPath = 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z';
const externalPath = 'M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3m-2 16H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2z';
const settingsPath = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m9.4 4c0 .41-.03.82-.1 1.22l2.08 1.63-2 3.46-2.45-.98c-.63.48-1.3.88-2.04 1.18L16.52 21h-4l-.37-2.49c-.74-.3-1.41-.7-2.04-1.18l-2.45.98-2-3.46 2.08-1.63a7.84 7.84 0 0 1 0-2.44L5.66 9.15l2-3.46 2.45.98c.63-.48 1.3-.88 2.04-1.18L12.52 3h4l.37 2.49c.74.3 1.41.7 2.04 1.18l2.45-.98 2 3.46-2.08 1.63c.07.4.1.81.1 1.22z';
const packagePath = 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2 0v1h14V5zm1 10v3h6v-3z';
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
  const entries = new Map<string, {row: HTMLElementTagNameMap['vyp-ha-interactive-row']; text: HTMLSpanElement; control: HTMLElementTagNameMap['vyp-ha-switch']}>();
  card.className = 'reference-registry-entity-group';
  rows.className = 'reference-registry-active-entities';
  empty.className = 'reference-registry-empty-entities';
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
          const row = document.createElement('vyp-ha-interactive-row');
          const text = document.createElement('span');
          const control = document.createElement('vyp-ha-switch');
          text.slot = 'trailing';
          control.slot = 'secondary';
          row.append(text);
          row.addEventListener('ha-row-request', event => {
            if (!event.defaultPrevented && event.detail.kind === 'action') open(event.detail.id);
          });
          control.addEventListener('ha-switch-request', event => {
            if (!event.defaultPrevented && !control.disabled) toggle(entity.id, event.detail.checked);
          });
          entry = {row, text, control};
          entries.set(entity.id, entry);
        }
        const {row, text, control} = entry;
        const state = entityState(entity, locale);
        const hasSwitch = entity.checked !== undefined;
        row.state = interactiveRowState({id: entity.id, label: entity.label, href: entity.href, iconPath: entity.iconPath,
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
  row.className = 'reference-activity-step';
  const glyph = document.createElement('span');
  glyph.className = 'reference-activity-step-glyph';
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
        stateIcon.className = 'reference-activity-step-state-icon';
        stateIcon.append(picture);
        glyph.append(stateIcon);
      } else glyph.append(picture);
    }
  }

  const content = document.createElement('div');
  content.className = 'reference-activity-step-content';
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
  label.className = 'reference-activity-step-name';
  label.textContent = step.label;
  if (href || entity) label.classList.add('reference-activity-step-destination');
  content.append(label);
  if (step.description) {
    const description = document.createElement('span');
    description.textContent = step.description;
    content.append(description);
  }
  const traceHref = step.traceHref;
  const trace = traceHref ? document.createElement('a') : undefined;
  if (trace) {
    trace.className = 'reference-activity-step-trace';
    content.append(trace);
  }
  row.append(glyph, content);

  const when = step.when === undefined ? undefined : new Date(step.when);
  const time = when && Number.isFinite(when.getTime()) ? document.createElement('time') : undefined;
  if (step.value || time) {
    const trailing = document.createElement('div');
    trailing.className = 'reference-activity-step-trailing';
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
  card.className = 'reference-registry-activity';
  more.className = 'reference-registry-more-activity';
  more.append(icon(document, nextPath));
  feed.className = 'reference-registry-activity-feed';
  empty.className = 'reference-registry-activity-empty';
  dialog.className = 'reference-registry-activity-dialog';
  summary.className = 'reference-activity-summary';
  entityAction.className = 'reference-activity-entity-action';
  entityAction.append(icon(document, nextPath, 'trailing'));
  caption.className = 'reference-activity-entity-caption';
  captionIcon.className = 'reference-activity-entity-icon';
  captionText.append(captionLabel, captionArea);
  caption.append(captionIcon, captionText);
  fields.className = 'reference-activity-fields';
  stateValues.className = 'reference-activity-transition';
  transition.textContent = '→';
  stateValues.append(previous, transition, current);
  stateRow.append(stateLabel, stateValues);
  relativeTime.className = 'reference-activity-relative-time';
  timeValues.append(timestamp, relativeTime);
  timeRow.append(timeLabel, timeValues);
  fields.append(stateRow, timeRow);
  summary.append(entityAction, caption, fields);
  causeHeading.className = 'reference-activity-cause-heading';
  cause.className = 'reference-activity-cause';
  chain.className = 'reference-activity-chain';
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
    if (!event.defaultPrevented && event.detail.kind === 'action' && selected?.entity?.id === event.detail.id) {
      openEntity(event.detail.id);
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
      entityAction.state = interactiveRowState({id: entry.entity.id, label: subject,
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
      row.className = 'reference-activity-row';
      if (entry.category) row.dataset.category = entry.category;
      if (entry.status) row.dataset.status = entry.status;
      rail.className = 'reference-activity-rail';
      body.className = 'reference-activity-body';
      text.className = 'reference-activity-text';
      headline.className = 'reference-activity-headline';
      supporting.className = 'reference-activity-supporting';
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
        badge.className = 'reference-activity-actor';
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

/** Device and service registry composition over the shipped cards, rows, menu and modal. */
export function createRegistryView(document: Document, identity: HTMLElement, toggle: (id: string, checked: boolean) => void) {
  const element = document.createElement('div');
  element.className = 'reference-registry-columns';
  element.hidden = true;
  const columns = Array.from({length: 3}, () => document.createElement('div'));
  element.append(...columns);

  const links = document.createElement('div');
  const integrations = new Map<string, {row: HTMLElementTagNameMap['vyp-ha-interactive-row']; paint: ReturnType<typeof createRegistryArtwork>}>();
  const commands = document.createElement('div');
  const visit = document.createElement('a');
  const visitLabel = document.createElement('span');
  const menu = document.createElement('vyp-ha-menu');
  links.slot = 'actions';
  links.className = 'reference-registry-links';
  commands.className = 'reference-registry-commands';
  visit.append(icon(document, settingsPath), visitLabel, icon(document, externalPath));
  commands.append(visit, menu);
  links.append(commands);
  menu.addEventListener('ha-menu-request', event => {
    if (!event.defaultPrevented && menu.state) menu.state = menuState({...menu.state, open: event.detail.open});
  });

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
  update.className = 'reference-registry-update';
  updateStatus.slot = 'trailing';
  update.append(updateStatus);
  const extraTitles = {notify: 'registryNotifyEntities', event: 'registryEventEntities', assist: 'registryAssistEntities',
    config: 'registryConfiguration', diagnostic: 'registryDiagnosticEntities'} as const satisfies Record<typeof registryAdditionalEntityCategories[number], keyof Copy>;
  const extraGroups = registryAdditionalEntityCategories.map(category => {
    const group = createEntityGroup(document, showEntity, toggle, category === 'config' ? update : undefined);
    if (category === 'config') group.card.classList.add('reference-registry-configuration');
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
    section.className = 'reference-registry-related-group';
    section.append(heading, items);
    return {kind, title, section, heading, items};
  });
  const addDialog = document.createElement('vyp-ha-dialog');
  const destinations = document.createElement('vyp-ha-list');
  related.className = 'reference-registry-related';
  add.className = 'reference-registry-add';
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
    const entities = [controls.card, sensors.card, ...extraGroups.map(group => group.card)];
    const groups = next === 3 ? [[identity, related], entities, [activity.card]]
      : next === 2 ? [[identity, related, activity.card], entities]
        : [[identity, ...entities, related, activity.card]];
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
      entries: readonly RegistryIntegration[], dark: boolean) {
      if (accepted?.id !== id) reset();
      accepted = {id, data, copy, locale};
      element.hidden = false;
      if (!count) place(1);
      if (links.parentElement !== identity) identity.append(links);
      refreshIntegrations(entries, dark);
      visit.hidden = !data.visitHref;
      if (data.visitHref) setLink(visit, copy.registryVisit, data.visitHref);
      visitLabel.textContent = copy.registryVisit;
      menu.hidden = !data.menu.length;
      commands.hidden = visit.hidden && menu.hidden;
      if (data.menu.length) menu.state = menuState({label: copy.registryMenu, items: listItems(data.menu),
        open: menu.state?.open ?? false, placement: 'bottom-end'});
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
          href: data.update.href, iconPath: packagePath});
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
      noRelated.textContent = !registration.enabled ? copy.registryRelatedDisabled
        : registration.kind === 'service' ? copy.registryRelatedService : copy.registryRelatedDevice;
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
