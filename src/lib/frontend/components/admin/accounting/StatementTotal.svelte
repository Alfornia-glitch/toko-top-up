<script lang="ts">
	import { cn } from '#lib/frontend/utils.ts';
	import { amount } from './format.ts';

	let { label, value, grand = false }: { label: string; value: number; grand?: boolean } = $props();
</script>

<tr
	class={cn(
		'font-semibold',
		grand ? 'border-y-2 border-foreground bg-muted/60 text-base' : 'bg-muted/30'
	)}
>
	<td class="px-4 py-2.5">{label}</td>
	<td class="px-4 py-2.5 text-right tabular-nums">{amount(value)}</td>
</tr>
