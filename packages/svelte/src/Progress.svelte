<script lang="ts">
 import type {HaProgress} from '@vypdev/ha-ui/progress';
 import type {ProgressProps} from './types.js';
 let {state,id,class:className,style,dir,lang}:ProgressProps=$props();
 let host:HaProgress;
 $effect(()=>{host.state=state;});
</script>
<vyp-ha-progress bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-progress>
