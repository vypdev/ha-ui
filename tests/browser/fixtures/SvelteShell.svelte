<script lang="ts">
  import {untrack} from 'svelte';
  import AppShell from '../../../packages/svelte/src/AppShell.svelte';
  import Toast from '../../../packages/svelte/src/Toast.svelte';
  import {initialShell,type ShellOptions,type ToastOptions} from '../shell-framework-fixture.js';
  let {options,toastOptions}: {options?: ShellOptions;toastOptions?:ToastOptions} = $props();
  let current = $state.raw(untrack(() => options ?? {state:initialShell,project:false}));
  let notification=$state.raw(untrack(()=>toastOptions));
  export function update(patch: Partial<ShellOptions>) {current = {...current, ...patch};}
  export function updateToast(patch: Partial<ToastOptions>) {notification={...notification!,...patch};}
</script>

{#snippet leading()}<span>Before</span>{/snippet}
{#snippet actions()}<button type="button">Save</button>{/snippet}
{#snippet sidebar()}<a href="#overview">Overview</a>{/snippet}
{#if notification}
  <Toast state={notification.state} onRequest={notification.onRequest} onIntent={notification.onIntent}/>
{:else}
<AppShell state={current.state} sidebar={current.project ? sidebar : undefined}
  leading={current.project ? leading : undefined} actions={current.project ? actions : undefined}
  onRequest={current.onRequest} onIntent={current.onIntent}>
  <p>Settings content</p>
</AppShell>
{/if}
