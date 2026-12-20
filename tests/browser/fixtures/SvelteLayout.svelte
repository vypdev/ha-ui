<script lang="ts">
 import {untrack} from 'svelte';
 import Grid from '../../../packages/svelte/src/Grid.svelte';
 import Sections from '../../../packages/svelte/src/Sections.svelte';
 import SectionsView from '../../../packages/svelte/src/SectionsView.svelte';
 import MasonryView from '../../../packages/svelte/src/MasonryView.svelte';
 import SectionSizePicker from '../../../packages/svelte/src/SectionSizePicker.svelte';
 import SectionCardEditor from '../../../packages/svelte/src/SectionCardEditor.svelte';
 import {sectionsState,sectionsViewState} from '../../../packages/core/src/sections-contracts.js';
 import {dashboard,dashboardView} from '../layout-framework-fixture.js';
 import Row from '../../../packages/svelte/src/Row.svelte';
 import type {LayoutOptions} from '../layout-framework-fixture.js';
 const emptyDashboard=sectionsState({});
 const emptyView=sectionsViewState({});
 let {options}:{options:LayoutOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<LayoutOptions>){current={...current,...patch};}
</script>
{#snippet leading()}<span>Prep</span>{/snippet}
{#snippet trailing()}<button onclick={current.onReview}>Review row</button>{/snippet}
{#snippet main()}
<Grid state={current.grid}><div role="list">
 <Row state={current.row} leading={current.project?leading:undefined} trailing={current.project?trailing:undefined} />
</div></Grid>
{/snippet}
{#snippet group()}<Sections state={current.dashboard??dashboard} cards={{main}} onReorderRequest={current.onCardsReorder}/>{/snippet}
{#snippet other()}<Sections state={current.otherSection??emptyDashboard}/>{/snippet}
{#snippet header()}<h2>Dashboard header</h2>{/snippet}
{#snippet footer()}<p>Dashboard footer</p>{/snippet}
{#snippet sidePanel()}<input aria-label="Sidebar test draft" />{/snippet}
{#snippet masonryOne()}Masonry card one{/snippet}
{#snippet masonryTwo()}Masonry card two{/snippet}
<SectionsView state={current.view??dashboardView} sections={current.otherSection ? {group,other} : {group}}
 {header} {footer} onReorderRequest={current.onSectionsReorder} onTransferRequest={current.onTransfer} onCreateRequest={current.onCreate} onPanelChange={current.onPanelChange} sidebar={current.sidebar ? sidePanel : undefined}/>
<SectionsView state={emptyView}/>

<Sections id="empty-sections" state={emptyDashboard}></Sections>
{#if current.sizePicker}<SectionSizePicker state={current.sizePicker} onRequest={current.onSizeRequest} />{/if}
{#if current.editor}
 <SectionCardEditor state={current.editor} open={current.editorOpen ?? false} onRequest={current.onEditorRequest}>
  {#snippet configuration()}<p>Configure card fields</p>{/snippet}
  {#snippet preview()}<p>Tile preview</p>{/snippet}
 </SectionCardEditor>
{/if}
{#if current.masonry}<MasonryView state={current.masonry} cards={{one:masonryOne,two:masonryTwo}} />{/if}
