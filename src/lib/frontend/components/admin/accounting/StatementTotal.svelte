<script lang="ts">
	import { cn } from '#lib/frontend/utils.ts';
	import { amount } from './format.ts';

	let { label, value, grand = false }: { label: string; value: number; grand?: boolean } = $props();
</script>

<div
	class={cn(
		'flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm font-semibold',
		grand ? 'border-y-2 border-foreground bg-muted/60 text-base' : 'border-t bg-muted/30'
	)}
>
	<span>{label}</span>
	<span class="shrink-0 text-right tabular-nums">{amount(value)}</span>
</div>
