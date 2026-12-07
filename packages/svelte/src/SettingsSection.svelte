<script lang="ts">
 import type {HaSettingsSection} from '@vypdev/ha-ui/settings';
 import type {SettingsSectionProps} from './types.js';
 let {state,children,id,class:className,style,dir,lang}:SettingsSectionProps=$props();
 let host:HaSettingsSection;
 $effect(()=>{host.state=state;});
</script>
<vyp-ha-settings-section bind:this={host} {id} class={className} {style} {dir} {lang}>
 {@render children?.()}
</vyp-ha-settings-section>
