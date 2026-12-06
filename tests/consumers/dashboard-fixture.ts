import {headingState, stateDisplayState, tileState, type DashboardIntent} from '@vypdev/ha-ui/dashboard-contracts';
import {badgeState} from '@vypdev/ha-ui/chip-badge-contracts';
import {sectionsState, sectionsViewState} from '@vypdev/ha-ui/sections-contracts';
import type {TileEvent} from '@vypdev/ha-ui/dashboard';

export const installedDashboardDisplay = stateDisplayState({locale: 'es', state: {kind: 'number', value: 21.5, unit: '°C', precision: 1}});
export const installedDashboardHeading = headingState({id: 'installed-climate', label: 'Installed climate section', size: 'subtitle', actionable: true});
export const installedDashboardBadge = badgeState({id: 'installed-zones', value: 'Dashboard badge', kind: 'action', appearance: 'heading-button'});
const installedDashboardTile = tileState({id: 'installed-temperature', label: 'Installed temperature', display: installedDashboardDisplay,
  iconPath: 'M6 4H18V20H6Z', iconLabel: 'Installed adjust temperature', active: true, selected: false, actionable: true});

export const installedDashboard = {tile: installedDashboardTile, last: ''};

export function installedSectionsView(spanish: boolean, detailsHidden: boolean) {
  return sectionsViewState({label: spanish ? 'Panel instalado' : 'Installed sections view',
    layout: spanish ? 'dense' : 'grid', items: [{id: 'activity', columns: 4}, {id: 'summary', hidden: detailsHidden}]});
}

export function installedSectionCards(detailsHidden: boolean) {
  return sectionsState({label: 'Installed dashboard', layout: 'masonry', columns: 48,
    items: [{id: 'job', columns: 12, compactColumns: 12, hidden: detailsHidden}, {id: 'controls', columns: 12, compactColumns: 12}]});
}

export function guardInstalledDashboard(event: TileEvent): void {
  if (event.detail.kind === 'tile-icon') event.preventDefault();
}

export function acceptInstalledDashboard(current: typeof installedDashboard, intent: DashboardIntent): typeof installedDashboard {
  return {
    tile: intent.kind === 'tile' ? {...current.tile, selected: !current.tile.selected} : current.tile,
    last: intent.kind,
  };
}
