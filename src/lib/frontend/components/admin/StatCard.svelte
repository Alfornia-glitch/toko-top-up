<script lang="ts">
	import type { Component } from 'svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { cn } from '#lib/frontend/utils.ts';

	let {
		title,
		value,
		hint,
		icon: Icon,
		class: className
	}: {
		title: string;
		value: string | number;
		hint?: string;
		icon?: Component<{ class?: string }>;
		class?: string;
	} = $props();
</script>

<Card.Root
	class={cn(
		'gap-2 py-4 max-md:gap-1.5 max-md:py-3 max-md:[--card-spacing:--spacing(3)]',
		className
	)}
>
	<Card.Header class="flex flex-row items-center justify-between gap-2 space-y-0">
		<Card.Description class="min-w-0 text-xs font-medium break-words md:text-sm"
			>{title}</Card.Description
		>
		{#if Icon}
			<Icon class="size-3.5 shrink-0 text-muted-foreground md:size-4" />
		{/if}
	</Card.Header>
	<Card.Content>
		<div class="text-lg font-semibold tracking-tight break-words md:text-2xl">{value}</div>
		{#if hint}
			<p
				class="line-clamp-2 text-[11px] break-words text-muted-foreground md:line-clamp-none md:text-xs"
			>
				{hint}
			</p>
		{/if}
	</Card.Content>
</Card.Root>
