<script lang="ts">
  import {untrack} from 'svelte';
  import AppShell from '../../../packages/svelte/src/AppShell.svelte';
  import DataTable from '../../../packages/svelte/src/DataTable.svelte';
  import SearchFilters from '../../../packages/svelte/src/SearchFilters.svelte';
  import Picker from '../../../packages/svelte/src/Picker.svelte';
  import Toast from '../../../packages/svelte/src/Toast.svelte';
  import {initialShell,type ShellOptions,type ToastOptions,type DataTableOptions,type SearchFiltersOptions,type PickerOptions} from '../shell-framework-fixture.js';
  let {options,toastOptions,tableOptions,searchOptions,pickerOptions}: {options?: ShellOptions;toastOptions?:ToastOptions;tableOptions?:DataTableOptions;searchOptions?:SearchFiltersOptions;pickerOptions?:PickerOptions} = $props();
  let current = $state.raw(untrack(() => options ?? {state:initialShell,project:false}));
  let picker = $state.raw(untrack(() => pickerOptions));
  let search = $state.raw(untrack(() => searchOptions));
  let table=$state.raw(untrack(()=>tableOptions));
  let notification=$state.raw(untrack(()=>toastOptions));
  export function update(patch: Partial<ShellOptions>) {current = {...current, ...patch};}
  export function updateTable(patch: Partial<DataTableOptions>) {table={...table!,...patch};}
  export function updateSearch(patch: Partial<SearchFiltersOptions>) {search = {...search!, ...patch};}
  export function updatePicker(patch: Partial<PickerOptions>) {picker = {...picker!, ...patch};}
  export function updateToast(patch: Partial<ToastOptions>) {notification={...notification!,...patch};}
</script>

{#snippet leading()}<span>Before</span>{/snippet}
{#snippet actions()}<button type="button">Save</button>{/snippet}
{#snippet floatingActions()}<button type="button">Add device</button>{/snippet}
{#snippet sidebar()}<a href="#overview">Overview</a>{/snippet}
{#snippet sidebarControl()}<button type="button">Toggle density</button>{/snippet}
{#snippet sidebarFooter()}<a href="#docs">Help</a>{/snippet}
{#snippet sectionNavigation()}<a href="#registry">Registry</a>{/snippet}
{#snippet more()}<button type="button">More</button>{/snippet}
{#snippet projectedDevice()}<p>Projected device</p>{/snippet}
{#if picker}
  <Picker state={picker.state} onRequest={picker.onRequest} onIntent={picker.onIntent} onAddAreaRequest={picker.onAddAreaRequest}/>
{:else if search}
  <SearchFilters state={search.state} onRequest={search.onRequest} onIntent={search.onIntent}
    actions={search.project ? more : undefined} children={search.project ? projectedDevice : undefined}/>
{:else if notification}
  <Toast state={notification.state} onRequest={notification.onRequest} onIntent={notification.onIntent}/>
{:else if table}
  <DataTable state={table.state} onRequest={table.onRequest} onIntent={table.onIntent}
    onSearchRequest={table.onSearchRequest} onSearchIntent={table.onSearchIntent}
    searchAction={table.projectSearchAction ? more : undefined}/>
{:else}
<AppShell state={current.state} sidebar={current.project ? sidebar : undefined}
  sidebarControl={current.project ? sidebarControl : undefined} sidebarFooter={current.project ? sidebarFooter : undefined}
  leading={current.project ? leading : undefined} actions={current.project ? actions : undefined}
  sectionNavigation={current.project ? sectionNavigation : undefined} floatingActions={current.project ? floatingActions : undefined}
  onRequest={current.onRequest} onIntent={current.onIntent}>
  <p>Settings content</p>
</AppShell>
{/if}
