import {chipState} from '@vypdev/ha-ui/chip-badge-contracts';
import {pickerColorCss} from '@vypdev/ha-ui/picker-contracts';
import {registryLabelIcons, type Device, type RegistryLabel} from './model.js';

export function createRegistryLabelRows(document: Document, table: HTMLElement) {
  const rows = new Map<string, {element: HTMLElement; measure: HTMLElement; popup: HTMLElement; signature: string}>();
  const updates = new WeakMap<Element, () => void>();
  const observer = new document.defaultView!.ResizeObserver(changes => {
    for (const {target} of changes) updates.get(target)?.();
  });

  function makeChip(label: RegistryLabel, index: number) {
    const chip = document.createElement('vyp-ha-chip');
    const color = label.color && pickerColorCss(label.color);
    if (color) {
      chip.style.setProperty('--registry-label-color', color);
      chip.setAttribute('data-colored', '');
    }
    const iconPath = registryLabelIcons.find(icon => icon.id === label.icon)?.iconPath;
    if (label.description) chip.title = label.description;
    chip.state = chipState({id: `label-${index}`, label: label.name, iconPath});
    return chip;
  }

  function create(id: string, labels: readonly RegistryLabel[], title: string, locale: string, signature: string) {
    const element = document.createElement('div');
    element.className = 'vyp-ha-registry-row-labels';
    element.slot = `row-extra-${id}`;

    const format = new Intl.NumberFormat(locale);
    const button = document.createElement('button');
    button.className = 'vyp-ha-registry-label-more';
    button.type = 'button';
    button.hidden = true;

    const popup = document.createElement('ul');
    popup.className = 'vyp-ha-registry-label-popover';
    popup.popover = 'auto';
    popup.setAttribute('aria-label', title);
    button.popoverTargetElement = popup;

    const measure = document.createElement('div');
    measure.className = 'vyp-ha-registry-label-measure';
    measure.inert = true;
    const readings = labels.map(makeChip);
    const reserve = document.createElement('span');
    reserve.className = button.className;
    reserve.textContent = `+${format.format(Math.max(99, labels.length))}`;
    measure.append(...readings, reserve);

    const visible = labels.map(makeChip);
    for (const chip of visible) chip.hidden = true;
    const items = labels.map((label, index) => {
      const item = document.createElement('li');
      item.append(makeChip(label, index));
      return item;
    });
    element.append(...visible, button, popup, measure);
    let displayed = -1;

    function fit() {
      const width = element.clientWidth;
      if (!width) return;
      const gap = Number.parseFloat(document.defaultView!.getComputedStyle(element).columnGap);
      let total = 0, count = 0;
      for (const label of readings) {
        total += (count ? gap : 0) + label.offsetWidth;
        const remaining = count + 1 < visible.length;
        if (total + (remaining ? gap + reserve.offsetWidth : 0) > width) break;
        count++;
      }
      if (count === displayed) return;
      displayed = count;
      const overflow = visible.length - count;
      visible.forEach((chip, index) => {chip.hidden = index >= count;});
      if (overflow === 0) {
        if (popup.matches(':popover-open')) popup.hidePopover();
        if (button.matches(':focus')) table.focus({preventScroll: true});
      }
      button.hidden = overflow === 0;
      button.textContent = `+${format.format(overflow)}`;
      button.setAttribute('aria-label', `${title} (${format.format(overflow)})`);
      popup.replaceChildren(...items.slice(count));
    }

    updates.set(element, fit);
    updates.set(measure, fit);
    observer.observe(element);
    observer.observe(measure);
    return {element, measure, popup, signature};
  }

  function remove(id: string) {
    const row = rows.get(id)!;
    if (row.popup.matches(':popover-open')) row.popup.hidePopover();
    observer.unobserve(row.element);
    observer.unobserve(row.measure);
    row.element.remove();
    rows.delete(id);
  }

  return {
    update(devices: readonly Device[], labels: readonly RegistryLabel[], title: string, locale: string) {
      const byId = new Map(labels.map(label => [label.id, label]));
      const collator = new Intl.Collator(locale);
      const active = new Set<string>();
      for (const {id, registration} of devices) {
        const entries = [...new Set(registration?.labels)].flatMap(key => byId.get(key) ?? []);
        if (!entries.length) continue;
        active.add(id);
        entries.sort((a, b) => collator.compare(a.name, b.name));
        const signature = JSON.stringify([entries, title, locale]);
        const previous = rows.get(id);
        if (previous?.signature === signature) continue;
        if (previous) remove(id);
        const row = create(id, entries, title, locale, signature);
        rows.set(id, row);
        table.append(row.element);
      }
      for (const id of rows.keys()) if (!active.has(id)) remove(id);
    },
    close() {
      for (const {popup} of rows.values()) if (popup.matches(':popover-open')) popup.hidePopover();
    },
    dispose() {
      for (const id of rows.keys()) remove(id);
      observer.disconnect();
    },
  };
}
