<script lang="ts">
	import type { StatementSection } from '#modules/accounting/index.ts';
	import { amount, ACCOUNTING_BASE, buildQuery } from './format.ts';

	let {
		title,
		section,
		totalLabel,
		from,
		to
	}: {
		title: string;
		section: StatementSection;
		totalLabel: string;
		/** Range passed to the ledger link of each account row. */
		from?: string | null;
		to?: string | null;
	} = $props();

	function ledgerHref(accountId: string): string {
		return `${ACCOUNTING_BASE}/reports/ledger${buildQuery({ accountId, from, to })}`;
	}
</script>

<div class="bg-muted/40 px-4 py-2 text-xs font-semibold tracking-wide uppercase">{title}</div>
{#each section.lines as line, index (line.accountId ?? `${line.code}-${index}`)}
	<div
		class="flex items-baseline justify-between gap-3 border-b border-border/50 py-2.5 pr-4 pl-6 text-sm md:py-1.5 md:pl-8"
	>
		<span class="min-w-0">
			{#if line.code}
				<span class="mr-2 font-mono text-xs text-muted-foreground">{line.code}</span>
			{/if}
			{#if line.accountId}
				<a href={ledgerHref(line.accountId)} class="break-words hover:underline print:no-underline"
					>{line.name}</a
				>
			{:else}
				<span class="italic">{line.name}</span>
			{/if}
		</span>
		<span class="shrink-0 text-right tabular-nums">{amount(line.amount)}</span>
	</div>
{/each}
<div
	class="flex items-baseline justify-between gap-3 border-t py-2.5 pr-4 pl-4 text-sm font-semibold md:py-2"
>
	<span>{totalLabel}</span>
	<span class="shrink-0 text-right tabular-nums">{amount(section.total)}</span>
</div>
