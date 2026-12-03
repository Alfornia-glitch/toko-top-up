<script lang="ts">
	import { ArrowDown, ArrowUp, Trash2 } from '@lucide/svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	/** Move up, move down and remove for one row. 44px tap targets, keyboard reachable. */
	let {
		name,
		index,
		count,
		onMove,
		onRemove
	}: {
		/** Name of the row for screen readers, e.g. "Topic 2". */
		name: string;
		index: number;
		count: number;
		onMove: (delta: -1 | 1) => void;
		onRemove: () => void;
	} = $props();
</script>

<div class="flex shrink-0 items-center gap-1">
	<Button
		type="button"
		variant="ghost"
		size="icon"
		class="size-11"
		aria-label={m.admin_super_help_move_up({ name })}
		title={m.admin_super_help_move_up({ name })}
		disabled={index === 0}
		onclick={() => onMove(-1)}
	>
		<ArrowUp class="size-4" />
	</Button>
	<Button
		type="button"
		variant="ghost"
		size="icon"
		class="size-11"
		aria-label={m.admin_super_help_move_down({ name })}
		title={m.admin_super_help_move_down({ name })}
		disabled={index >= count - 1}
		onclick={() => onMove(1)}
	>
		<ArrowDown class="size-4" />
	</Button>
	<Button
		type="button"
		variant="ghost"
		size="icon"
		class="size-11 text-destructive hover:bg-destructive/10"
		aria-label={m.admin_super_help_remove({ name })}
		title={m.admin_super_help_remove({ name })}
		onclick={onRemove}
	>
		<Trash2 class="size-4" />
	</Button>
</div>
