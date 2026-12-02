<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Printer } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';

	let {
		title,
		subtitle,
		period,
		children
	}: { title: string; subtitle?: string; period?: string; children?: Snippet } = $props();
</script>

<div class="flex flex-wrap items-start justify-between gap-3">
	<div>
		<p class="hidden text-sm text-muted-foreground print:block">{site.storeName}</p>
		<h1 class="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
		{#if period}
			<p class="text-sm font-medium">{period}</p>
		{/if}
		{#if subtitle}
			<p class="text-sm text-muted-foreground print:hidden">{subtitle}</p>
		{/if}
	</div>
	<div class="flex flex-wrap items-center gap-2">
		{@render children?.()}
		<Button type="button" variant="outline" class="print:hidden" onclick={() => window.print()}>
			<Printer class="size-4" />
			{m.admin_accounting_print()}
		</Button>
	</div>
</div>
