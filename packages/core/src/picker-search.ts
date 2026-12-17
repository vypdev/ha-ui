import Fuse, {type FuseIndex, type FuseOptionKey, type FuseResult} from 'fuse.js';
import type {PickerKind, PickerOption} from './picker-contracts.js';

export interface PickerSearchEntry {
  readonly option: PickerOption;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly domainLabel: string;
  readonly floor: string;
  readonly group: string;
  readonly keywords: readonly string[];
}

type SearchKind = Exclude<PickerKind, 'icon'>;

const genericKeys = [
  {name: 'name', weight: 10},
  {name: 'description', weight: 7},
  {name: 'id', weight: 3},
  {name: 'keywords', weight: 6},
  {name: 'group', weight: 4},
];
const searchKeys: Record<SearchKind, FuseOptionKey<PickerSearchEntry>[]> = {
  generic: genericKeys,
  color: genericKeys,
  area: [
    {name: 'name', weight: 10},
    {name: 'keywords', weight: 8},
    {name: 'floor', weight: 6},
    {name: 'description', weight: 6},
    {name: 'group', weight: 4},
    {name: 'id', weight: 2},
  ],
  entity: [
    {name: 'name', weight: 10},
    {name: 'keywords', weight: 8},
    {name: 'description', weight: 7},
    {name: 'domainLabel', weight: 6},
    {name: 'group', weight: 6},
    {name: 'id', weight: 3},
  ],
};
interface PickerSearchCache {
  readonly index: FuseIndex<PickerSearchEntry>;
  first?: {term: string; results: FuseResult<PickerSearchEntry>[]};
}

const indexes = new WeakMap<readonly PickerSearchEntry[], PickerSearchCache>();

export function searchPickerEntries(entries: readonly PickerSearchEntry[], kind: SearchKind, query: string): PickerSearchEntry[] {
  const keys = searchKeys[kind];
  let cached = indexes.get(entries);
  if (!cached) {
    cached = {index: Fuse.createIndex(keys, entries)};
    indexes.set(entries, cached);
  }
  let matches: Map<PickerSearchEntry, number> | undefined;
  for (const [position, term] of query.split(' ').entries()) {
    const next = new Map<PickerSearchEntry, number>();
    // Keep only the leading term so typing later terms reuses that scan without growing the cache.
    let results = position === 0 && cached.first?.term === term ? cached.first.results : undefined;
    if (!results) {
      const fuse = new Fuse(entries, {
        keys, threshold: 0.3, minMatchCharLength: Math.min(2, term.length), ignoreLocation: true,
        includeScore: true, shouldSort: false,
      }, cached.index);
      results = fuse.search(term);
      if (position === 0) cached.first = {term, results};
    }
    for (const {item, score} of results) {
      const previous = matches?.get(item);
      if (!matches || previous !== undefined) {
        // Scores multiply across all terms. A log sum keeps long queries in range.
        next.set(item, (previous ?? 0) - Math.log(Math.max(Number.MIN_VALUE, score!)));
      }
    }
    if (!next.size) return [];
    matches = next;
  }
  const ordered = [...matches!].sort((a, b) => b[1] - a[1]).map(([entry]) => entry);
  if (kind === 'entity') {
    const exact = ordered.findIndex(({id}) => id === query);
    if (exact > 0) ordered.unshift(...ordered.splice(exact, 1));
  }
  return ordered;
}
