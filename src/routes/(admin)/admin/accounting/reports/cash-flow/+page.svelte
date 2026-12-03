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
		amount,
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
			<Card.Content class="px-0">
				<!-- Mobile: grouped list -->
				<div class="text-sm md:hidden">
					<div
						class="flex items-baseline justify-between gap-3 bg-muted/30 px-4 py-2.5 font-semibold"
					>
						<span>{m.admin_accounting_cf_opening_cash()}</span>
						<MoneyCell value={report.openingCash} plain bold />
					</div>
					{#each JOURNAL_CATEGORIES as category (category)}
						{@const bucket = report.buckets[category]}
						<div class="border-b border-border/50 px-4 py-2.5">
							<div class="flex items-baseline justify-between gap-3">
								<span class="min-w-0">{categoryLabel(category)}</span>
								<MoneyCell value={bucket.net} plain />
							</div>
							<p class="mt-0.5 text-xs text-muted-foreground tabular-nums">
								{m.admin_accounting_cf_inflow()}
								{amount(bucket.inflow)} · {m.admin_accounting_cf_outflow()}
								{amount(bucket.outflow)}
							</p>
						</div>
					{/each}
					<div class="flex items-baseline justify-between gap-3 border-t px-4 py-2.5 font-semibold">
						<span>{m.admin_accounting_cf_net_change()}</span>
						<MoneyCell value={report.netChange} plain bold />
					</div>
					<div
						class="flex items-baseline justify-between gap-3 border-y-2 border-foreground bg-muted/60 px-4 py-3 text-base font-semibold"
					>
						<span>{m.admin_accounting_cf_closing_cash()}</span>
						<MoneyCell value={report.closingCash} plain bold />
					</div>
				</div>

				<!-- Desktop: table -->
				<table class="hidden w-full min-w-[32rem] text-sm md:table">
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
			<Card.Content class="px-0">
				{#if report.rows.length === 0}
					<p class="h-20 px-4 pt-6 text-center text-sm text-muted-foreground md:hidden">
						{m.admin_accounting_report_empty()}
					</p>
				{/if}
				<!-- Mobile: stacked rows -->
				<ul class="divide-y md:hidden">
					{#each report.rows as row (row.journalId)}
						<li class="space-y-1 px-4 py-2.5 text-sm">
							<div class="flex items-baseline justify-between gap-3">
								<a
									href={`${ACCOUNTING_BASE}/journals/${row.journalId}`}
									class="font-medium hover:underline print:no-underline">{row.journalNumber}</a
								>
								<MoneyCell value={row.net} plain />
							</div>
							<p>{row.description}</p>
							<p class="text-xs text-muted-foreground">
								{dateOnly(row.entryDate)} · {categoryLabel(row.category)}
							</p>
						</li>
					{/each}
				</ul>
				<!-- Desktop: table -->
				<div class="hidden overflow-x-auto md:block">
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
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
