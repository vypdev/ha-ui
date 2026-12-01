import {searchFiltersState, type SearchFilterIntent, type SearchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';

export const installedSearch = searchFiltersState({
  label: 'Installed filters', searchLabel: 'Installed search',
  groups: [{id: 'area', label: 'Search area', options: [{id: 'hall', label: 'Search hall'}]}],
  actions: [{id: 'add', label: 'Add installed device'}],
  results: {phase: 'ready', count: 2},
});

export function acceptInstalledSearch(state: SearchFiltersState, intent: SearchFilterIntent): SearchFiltersState {
  switch (intent.kind) {
    case 'query':
      return searchFiltersState({...state, query: intent.value,
        results: intent.value ? {phase: 'empty', message: 'No installed devices match'} : installedSearch.results});
    case 'filter-pane': return searchFiltersState({...state, filtersOpen: intent.open});
    case 'filter': return searchFiltersState({...state, groups: state.groups.map(group => ({...group, selected: intent.selected}))});
    case 'clear-filters': return searchFiltersState({...state, groups: installedSearch.groups});
    case 'action': return searchFiltersState({...state, results: {phase: 'error', message: 'Could not add installed device', retryLabel: 'Retry addition'}});
    case 'retry': return searchFiltersState({...state, results: installedSearch.results});
  }
}
