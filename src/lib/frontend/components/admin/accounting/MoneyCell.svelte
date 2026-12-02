<script lang="ts">
	import { cn } from '#lib/frontend/utils.ts';
	import { amount, money } from './format.ts';

	let {
		value,
		plain = false,
		dashZero = false,
		bold = false,
		class: className
	}: {
		value: number;
		/** Number only, without the currency symbol. */
		plain?: boolean;
		/** Show an en dash instead of zero. */
		dashZero?: boolean;
		bold?: boolean;
		class?: string;
	} = $props();
</script>

<span
	class={cn('block text-right whitespace-nowrap tabular-nums', bold && 'font-semibold', className)}
>
	{#if dashZero && value === 0}
		<span class="text-muted-foreground">–</span>
	{:else}
		{plain ? amount(value) : money(value)}
	{/if}
</span>
