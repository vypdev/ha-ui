import {html, nothing} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {
  calendarDateParts, calendarWeekOffset, calendarWeeks, clampCalendarDate, firstCalendarDate, lastCalendarDate,
  shiftCalendarDays, shiftCalendarMonths,
} from '../calendar-date.js';
import type {DatePickerLabels} from '../date-field-contracts.js';

const icons = {
  calendar: 'M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M19 19H5V8H19V19Z',
  rangeCalendar: 'M19,19H5V8H19M16,1V3H8V1H6V3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3H18V1M17,12H12V17H17V12Z',
  today: 'M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M19 19H5V8H19V19M7 10H12V15H7Z',
  close: 'M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12Z',
  clear: 'M22 3H7C6.31 3 5.77 3.35 5.41 3.88L0 12L5.41 20.12C5.77 20.65 6.31 21 7 21H22C23.1 21 24 20.1 24 19V5C24 3.9 23.1 3 22 3M19 15.59L17.59 17L14 13.41L10.41 17L9 15.59L12.59 12L9 8.41L10.41 7L14 10.59L17.59 7L19 8.41L15.41 12Z',
  previous: 'M15.41 7.41L14 6L8 12L14 18L15.41 16.59L10.83 12Z',
  next: 'M8.59 7.41L10 6L16 12L10 18L8.59 16.59L13.17 12Z',
};

export function calendarIcon(name: keyof typeof icons) {
  return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${icons[name]}></path></svg>`;
}

export function calendarFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, {...options, calendar: 'gregory', timeZone: 'UTC'});
}

export type CalendarPickerMode = 'anchored' | 'centered' | 'sheet';

export function calendarPickerMode(host: HTMLElement): CalendarPickerMode {
  if (host.ownerDocument.defaultView!.matchMedia('(max-width: 870px), (max-height: 500px)').matches) return 'sheet';
  for (let node: Node | null = host; node !== null;) {
    if (node instanceof HTMLDialogElement && node.open) return 'centered';
    node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
  }
  return 'anchored';
}

export function positionCalendarPicker(anchor: HTMLElement, surface: HTMLElement, align: 'center' | 'start' = 'center'): void {
  const view = anchor.ownerDocument.defaultView!;
  const viewport = view.visualViewport;
  const inset = 16, gap = align === 'start' ? 0 : 4;
  const left = (viewport?.offsetLeft ?? 0) + inset, top = (viewport?.offsetTop ?? 0) + inset;
  const right = left + (viewport?.width ?? view.innerWidth) - 2 * inset;
  const bottom = top + (viewport?.height ?? view.innerHeight) - 2 * inset;
  const zoom = 'currentCSSZoom' in surface ? surface.currentCSSZoom : 1;
  const box = anchor.getBoundingClientRect();
  surface.style.setProperty('--date-picker-available-width', `${(right - left) / zoom}px`);
  surface.style.maxHeight = `${(bottom - top) / zoom}px`;
  const {width, height} = surface.getBoundingClientRect();
  const below = bottom - box.bottom - gap, above = box.top - top - gap;
  const down = below >= height || below >= above;
  const available = Math.max(0, down ? below : above);
  surface.style.maxHeight = `${available / zoom}px`;
  const aligned = align === 'center' ? box.left + (box.width - width) / 2
    : view.getComputedStyle(anchor).direction === 'rtl' ? box.right - width : box.left;
  surface.style.left = `${Math.max(left, Math.min(right - width, aligned)) / zoom}px`;
  surface.style.top = `${Math.max(top, down ? box.bottom + gap : box.top - gap - Math.min(height, available)) / zoom}px`;
}

interface CalendarMonthOptions {
  host: HTMLElement;
  locale: string;
  firstWeekday: number | null;
  labels: Pick<DatePickerLabels, 'previous' | 'next' | 'today'>;
  active: string;
  today: string;
  min: string | null;
  max: string | null;
  start: string | null;
  end?: string | null;
  showOutside?: boolean;
  pick: (date: string) => void;
  goToToday: () => void;
  moveFocus: (date: string, focus: boolean) => void;
}

function weekStart(locale: string, firstWeekday: number | null): number {
  if (firstWeekday !== null) return firstWeekday;
  const local = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => {firstDay: number}; weekInfo?: {firstDay: number};
  };
  return (local.getWeekInfo?.().firstDay ?? local.weekInfo?.firstDay ?? (local.maximize().region === 'US' ? 7 : 1)) % 7;
}

const weekdayDates = Array.from({length: 7}, (_, day) => new Date(Date.UTC(2024, 0, 7 + day)));

export function renderCalendarMonth(options: CalendarMonthOptions) {
  const {host, locale, labels, active, today, min, max, start, end = null, showOutside = false, pick, goToToday, moveFocus} = options;
  const first = weekStart(locale, options.firstWeekday);
  const month = active.slice(0, 7);
  const monthTitle = calendarFormatter(locale, {month: 'long', year: 'numeric'}).format(calendarDateParts(active));
  const accessibleDate = calendarFormatter(locale, showOutside ? {year: 'numeric', month: 'long', day: 'numeric'} : {month: 'long', day: 'numeric'});
  const weekday = calendarFormatter(locale, {weekday: 'narrow'}), longWeekday = calendarFormatter(locale, {weekday: 'long'});
  const number = new Intl.NumberFormat(locale);
  const inRange = (value: string) => clampCalendarDate(value, min, max) === value;
  const moveMonth = (amount: number, focus = false) =>
    moveFocus(shiftCalendarMonths(active, amount) ?? (amount < 0 ? firstCalendarDate : lastCalendarDate), focus);
  const key = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      moveMonth((event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1), true);
      return;
    }
    const rtl = host.ownerDocument.defaultView!.getComputedStyle(host).direction === 'rtl';
    const offset = calendarWeekOffset(active, first);
    const amounts: Record<string, number> = {ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1,
      ArrowUp: -7, ArrowDown: 7, Home: -offset, End: 6 - offset};
    if (!Object.hasOwn(amounts, event.key)) return;
    const amount = amounts[event.key];
    event.preventDefault();
    moveFocus(shiftCalendarDays(active, amount) ?? (amount < 0 ? firstCalendarDate : lastCalendarDate), true);
  };
  const day = (value: string | null) => {
    if (value === null || (!showOutside && !value.startsWith(month))) return html`<td></td>`;
    const date = calendarDateParts(value);
    const band = start === null || end === null || start === end || value < start || value > end ? nothing
      : value === start ? 'start' : value === end ? 'end' : 'interior';
    return html`<td data-band=${band}>
      <button type="button" class="day" data-date=${value} tabindex=${value === active ? 0 : -1}
        ?data-outside=${!value.startsWith(month)} aria-pressed=${String(value === start || value === end || band !== nothing)}
        aria-label=${accessibleDate.format(date)} aria-current=${value === today ? 'date' : nothing}
        ?disabled=${!inRange(value)} @click=${() => pick(value)}>${number.format(date.getUTCDate())}</button>
    </td>`;
  };
  return html`<div class="month-navigation">
    <button type="button" tabindex="-1" class="icon directional" aria-label=${labels.previous}
      ?disabled=${month <= (min ?? firstCalendarDate).slice(0, 7)} @click=${() => moveMonth(-1)}>${calendarIcon('previous')}</button>
    <span class="month-name" id="month" aria-live="polite">${monthTitle}</span>
    <button type="button" class="icon" aria-label=${labels.today} ?disabled=${!inRange(today)}
      @click=${goToToday}>${calendarIcon('today')}</button>
    <button type="button" tabindex="-1" class="icon directional" aria-label=${labels.next}
      ?disabled=${month >= (max ?? lastCalendarDate).slice(0, 7)} @click=${() => moveMonth(1)}>${calendarIcon('next')}</button>
  </div>
  <div class="month-body"><table aria-labelledby="month" @keydown=${key}>
    <thead><tr>${weekdayDates.map((_, index) => {
      const date = weekdayDates[(index + first) % 7];
      return html`<th scope="col" aria-label=${longWeekday.format(date)}>${weekday.format(date)}</th>`;
    })}</tr></thead>
    <tbody>${repeat(calendarWeeks(active, first), (_, week) => `${month}-${week}`, week =>
      html`<tr>${week.map(day)}</tr>`)}</tbody>
  </table></div>`;
}
