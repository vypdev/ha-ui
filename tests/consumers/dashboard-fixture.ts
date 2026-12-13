import {headingState, stateDisplayState, tileState, type DashboardIntent} from '@vypdev/ha-ui/dashboard-contracts';
import {badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
import {sectionsState, sectionsViewState, type SectionsViewPanel} from '@vypdev/ha-ui/sections-contracts';
import type {TileEvent} from '@vypdev/ha-ui/dashboard';

export const installedDashboardDisplay = stateDisplayState({locale: 'es', state: {kind: 'number', value: 21.5, unit: '°C', precision: 1}});
const installedTimeline = stateDisplayState({...installedDashboardDisplay, timeZone: 'Europe/Madrid', clock: '24',
  content: [installedDashboardDisplay.state, {kind: 'timestamp', value: Date.UTC(2026, 11, 7, 9, 15, 24),
    format: {type: 'time', style: 'long'}}]});
export const installedDashboardHeading = headingState({id: 'installed-climate', label: 'Installed climate section', size: 'subtitle', actionable: true});
export const installedDashboardBadge = badgeState({id: 'installed-zones', value: 'Dashboard badge', kind: 'action', appearance: 'heading-button'});
const installedDashboardTile = tileState({id: 'installed-temperature', label: 'Installed temperature', display: installedTimeline,
  iconPath: 'M6 4H18V20H6Z', iconLabel: 'Installed adjust temperature', active: true, selected: false, actionable: true,
  gestures: {hold: true}, iconGestures: {doubleTap: true}});

export const installedDashboard = {tile: installedDashboardTile, last: ''};

function editableOrder<T extends {id: string}>(items: readonly T[], order: readonly string[] | undefined) {
  if (order === undefined) return items;
  return order.map(id => ({...items.find(item => item.id === id)!, reorderLabel: 'Move ' + id}));
}

export function installedSectionsView(spanish: boolean, detailsHidden: boolean, order?: readonly string[]) {
  const items = editableOrder([{id: 'activity', columns: 4}, {id: 'summary', hidden: detailsHidden}], order);
  return sectionsViewState({label: spanish ? 'Panel instalado' : 'Installed sections view',
    layout: spanish ? 'dense' : 'grid',
    items: order ? items.map(item => ({...item, transferLabel: 'Move to ' + item.id})) : items});
}

export function installedSidebarView(activePanel: SectionsViewPanel) {
  return sectionsViewState({label: 'Installed sidebar dashboard', items: [{id: 'main', columns: 2}],
    sidebar: {slot: 'dashboard-side', activePanel, contentLabel: 'Main panel', sidebarLabel: 'Side panel'}});
}

export function installedSectionCards(detailsHidden: boolean, order?: readonly string[], jobInSummary = false) {
  return sectionsState({label: 'Installed dashboard', layout: 'masonry', columns: 48,
    items: editableOrder([{id: 'job', columns: 12, compactColumns: 12, hidden: detailsHidden},
      {id: 'controls', columns: 12, compactColumns: 12}], order).filter(item => item.id !== 'job' || !jobInSummary)});
}

export function installedSummaryCards(jobInSummary: boolean) {
  return sectionsState({items: jobInSummary ? [{id: 'heading'}, {id: 'job', reorderLabel: 'Move job'}] : [{id: 'heading'}]});
}

export function guardInstalledDashboard(event: TileEvent): void {
  if (event.detail.kind === 'tile-icon' && !event.detail.gesture) event.preventDefault();
}

export function acceptInstalledDashboard(current: typeof installedDashboard, intent: DashboardIntent): typeof installedDashboard {
  return {
    tile: intent.kind === 'tile' ? {...current.tile, selected: !current.tile.selected} : current.tile,
    last: intent.kind === 'heading' || !intent.gesture ? intent.kind : `${intent.kind}/${intent.gesture}`,
  };
}
