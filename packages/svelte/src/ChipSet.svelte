<script lang="ts">
 import type {ChipSetProps} from './types.js';
 let {children,...attributes}:ChipSetProps=$props();
</script>
<vyp-ha-chip-set {...attributes}>
 {@render children?.()}
</vyp-ha-chip-set>
