<script lang="ts">
  import {onMount} from 'svelte';
  import {shellIntent} from '@vypdev/ha-ui/shell-contracts';
  import type {HaAppShell, ShellRequestEvent} from '@vypdev/ha-ui/shell';
  import type {AppShellProps} from './types.js';
  let {state, children, sidebar, sidebarControl, sidebarFooter, leading, sectionNavigation, actions, floatingActions, onRequest, onIntent, id, class: className, style, dir, lang}: AppShellProps = $props();
  let host: HaAppShell;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: ShellRequestEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = shellIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-shell-request', handle);
    return () => host.removeEventListener('ha-shell-request', handle);
  });
</script>

<vyp-ha-app-shell bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#if sidebar}<div slot="sidebar">{@render sidebar()}</div>{/if}
  {#if sidebarControl}<div slot="sidebar-control">{@render sidebarControl()}</div>{/if}
  {#if sidebarFooter}<div slot="sidebar-footer">{@render sidebarFooter()}</div>{/if}
  {#if leading}<div slot="leading">{@render leading()}</div>{/if}
  {#if sectionNavigation}<div slot="section-navigation">{@render sectionNavigation()}</div>{/if}
  {#if actions}<div slot="actions">{@render actions()}</div>{/if}
  {#if floatingActions}<div slot="floating-actions">{@render floatingActions()}</div>{/if}
  {@render children?.()}
</vyp-ha-app-shell>
