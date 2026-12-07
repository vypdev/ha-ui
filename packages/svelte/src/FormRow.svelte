<script lang="ts">
 import type {HaFormRow} from '@vypdev/ha-ui/settings';
 import type {FormRowProps} from './types.js';
 let {state,children,prefix,id,class:className,style,dir,lang}:FormRowProps=$props();
 let host:HaFormRow;
 $effect(()=>{host.state=state;});
</script>
<vyp-ha-form-row bind:this={host} {id} class={className} {style} {dir} {lang}>
 {#if prefix}<div slot="prefix" data-vyp-ha-settings-projection>{@render prefix()}</div>{/if}
 {@render children?.()}
</vyp-ha-form-row>
