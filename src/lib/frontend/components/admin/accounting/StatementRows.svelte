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

<tr class="bg-muted/40">
	<th
		colspan="2"
		scope="colgroup"
		class="px-4 py-2 text-left text-xs font-semibold tracking-wide uppercase"
	>
		{title}
	</th>
</tr>
{#each section.lines as line, index (line.accountId ?? `${line.code}-${index}`)}
	<tr class="border-b border-border/50">
		<td class="py-1.5 pr-3 pl-8">
			{#if line.code}
				<span class="mr-2 font-mono text-xs text-muted-foreground">{line.code}</span>
			{/if}
			{#if line.accountId}
				<a href={ledgerHref(line.accountId)} class="hover:underline print:no-underline"
					>{line.name}</a
				>
			{:else}
				<span class="italic">{line.name}</span>
			{/if}
		</td>
		<td class="px-4 py-1.5 text-right tabular-nums">{amount(line.amount)}</td>
	</tr>
{/each}
<tr class="border-b font-semibold">
	<td class="py-2 pr-3 pl-4">{totalLabel}</td>
	<td class="border-t px-4 py-2 text-right tabular-nums">{amount(section.total)}</td>
</tr>
