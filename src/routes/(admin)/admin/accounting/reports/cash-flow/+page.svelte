<script lang="ts">
	import { onMount } from 'svelte';
	import { JOURNAL_CATEGORIES, type CashFlowReport } from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import DateRangeFilter from '#lib/frontend/components/admin/accounting/DateRangeFilter.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import ReportHeader from '#lib/frontend/components/admin/accounting/ReportHeader.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		buildQuery,
		dateOnly,
		failure,
		monthRange,
		unwrap
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import { categoryLabel } from '#lib/frontend/components/admin/accounting/labels.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';

	const initial = monthRange(0);
	let from = $state(initial.from);
	let to = $state(initial.to);
	let report = $state<CashFlowReport | null>(null);
	let loading = $state(true);
	let error = $state('');

	const period = $derived(
		report
			? m.admin_accounting_period_range({ from: dateOnly(report.from), to: dateOnly(report.to) })
			: ''
	);

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';
		try {
			report = unwrap<CashFlowReport>(
				await accountingFetch(`reports/cash-flow${buildQuery({ from, to })}`)
			);
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	}
</script>

<div class="space-y-6">
	<ReportHeader
		title={m.admin_accounting_cash_flow_title()}
		subtitle={m.admin_accounting_cash_flow_subtitle()}
		{period}
	/>

	<DateRangeFilter bind:from bind:to onApply={load} />
	<ErrorAlert message={error} />

	{#if loading}
		<Card.Root>
			<Card.Content class="space-y-3">
				{#each Array(6) as _, index (index)}<Skeleton class="h-4 w-full" />{/each}
			</Card.Content>
		</Card.Root>
	{:else if report}
		<Card.Root>
			<Card.Content class="overflow-x-auto px-0">
				<table class="w-full min-w-[32rem] text-sm">
					<thead class="border-b bg-muted/50 text-xs text-muted-foreground">
						<tr>
							<th class="px-4 py-2 text-left font-medium"></th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_cf_inflow()}</th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_cf_outflow()}</th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_cf_net()}</th>
						</tr>
					</thead>
					<tbody>
						<tr class="border-b bg-muted/30 font-semibold">
							<td class="px-4 py-2" colspan="3">{m.admin_accounting_cf_opening_cash()}</td>
							<td class="px-4 py-2"><MoneyCell value={report.openingCash} plain bold /></td>
						</tr>
						{#each JOURNAL_CATEGORIES as category (category)}
							{@const bucket = report.buckets[category]}
							<tr class="border-b border-border/50">
								<td class="py-1.5 pr-3 pl-8">{categoryLabel(category)}</td>
								<td class="px-4 py-1.5"><MoneyCell value={bucket.inflow} plain /></td>
								<td class="px-4 py-1.5"><MoneyCell value={bucket.outflow} plain /></td>
								<td class="px-4 py-1.5"><MoneyCell value={bucket.net} plain /></td>
							</tr>
						{/each}
						<tr class="border-b font-semibold">
							<td class="px-4 py-2" colspan="3">{m.admin_accounting_cf_net_change()}</td>
							<td class="px-4 py-2"><MoneyCell value={report.netChange} plain bold /></td>
						</tr>
						<tr class="border-y-2 border-foreground bg-muted/60 text-base font-semibold">
							<td class="px-4 py-2.5" colspan="3">{m.admin_accounting_cf_closing_cash()}</td>
							<td class="px-4 py-2.5"><MoneyCell value={report.closingCash} plain bold /></td>
						</tr>
					</tbody>
				</table>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>{m.admin_accounting_cf_transactions()}</Card.Title>
			</Card.Header>
			<Card.Content class="overflow-x-auto px-0">
				<table class="w-full min-w-[40rem] text-sm">
					<thead class="border-y bg-muted/50 text-xs text-muted-foreground">
						<tr>
							<th class="px-4 py-2 text-left font-medium">{m.common_date()}</th>
							<th class="px-4 py-2 text-left font-medium">{m.admin_accounting_col_number()}</th>
							<th class="px-4 py-2 text-left font-medium">{m.common_description()}</th>
							<th class="px-4 py-2 text-left font-medium">{m.admin_accounting_col_category()}</th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_cf_net()}</th>
						</tr>
					</thead>
					<tbody class="divide-y">
						{#if report.rows.length === 0}
							<tr>
								<td colspan="5" class="h-20 text-center text-muted-foreground">
									{m.admin_accounting_report_empty()}
								</td>
							</tr>
						{/if}
						{#each report.rows as row (row.journalId)}
							<tr>
								<td class="px-4 py-1.5 whitespace-nowrap text-muted-foreground">
									{dateOnly(row.entryDate)}
								</td>
								<td class="px-4 py-1.5 whitespace-nowrap">
									<a
										href={`${ACCOUNTING_BASE}/journals/${row.journalId}`}
										class="font-medium hover:underline print:no-underline">{row.journalNumber}</a
									>
								</td>
								<td class="px-4 py-1.5">{row.description}</td>
								<td class="px-4 py-1.5 whitespace-nowrap">{categoryLabel(row.category)}</td>
								<td class="px-4 py-1.5"><MoneyCell value={row.net} plain /></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
