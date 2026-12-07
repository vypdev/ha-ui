<script lang="ts">
 import type {HaPageActions} from '@vypdev/ha-ui/settings';
 import type {PageActionsProps} from './types.js';
 let {state,children,id,class:className,style,dir,lang}:PageActionsProps=$props();
 let host:HaPageActions;
 $effect(()=>{host.state=state;});
</script>
<vyp-ha-page-actions bind:this={host} {id} class={className} {style} {dir} {lang}>
 {@render children?.()}
</vyp-ha-page-actions>
