<script lang="ts">
	import { onMount } from 'svelte';
	import type { IncomeStatementReport } from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import BalanceBadge from '#lib/frontend/components/admin/accounting/BalanceBadge.svelte';
	import DateRangeFilter from '#lib/frontend/components/admin/accounting/DateRangeFilter.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import ReportHeader from '#lib/frontend/components/admin/accounting/ReportHeader.svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import StatementRows from '#lib/frontend/components/admin/accounting/StatementRows.svelte';
	import StatementTotal from '#lib/frontend/components/admin/accounting/StatementTotal.svelte';
	import {
		accountingFetch,
		buildQuery,
		dateOnly,
		failure,
		monthRange,
		unwrap
	} from '#lib/frontend/components/admin/accounting/format.ts';

	const initial = monthRange(0);
	let from = $state(initial.from);
	let to = $state(initial.to);
	let report = $state<IncomeStatementReport | null>(null);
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
			report = unwrap<IncomeStatementReport>(
				await accountingFetch(`reports/income-statement${buildQuery({ from, to })}`)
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
		title={m.admin_accounting_income_statement_title()}
		subtitle={m.admin_accounting_income_statement_subtitle()}
		{period}
	/>

	<DateRangeFilter bind:from bind:to onApply={load} />
	<ErrorAlert message={error} />

	<Card.Root>
		<Card.Content class="overflow-x-auto px-0">
			{#if loading}
				<div class="space-y-3 px-6">
					{#each Array(8) as _, index (index)}<Skeleton class="h-4 w-full" />{/each}
				</div>
			{:else if report}
				<table class="w-full min-w-[640px] text-sm">
					<tbody>
						<StatementRows
							title={m.admin_accounting_is_revenue()}
							section={report.revenue}
							totalLabel={m.admin_accounting_is_total_revenue()}
							{from}
							{to}
						/>
						<StatementRows
							title={m.admin_accounting_is_cogs()}
							section={report.cogs}
							totalLabel={m.admin_accounting_is_total_cogs()}
							{from}
							{to}
						/>
						<StatementTotal
							label={m.admin_accounting_is_gross_profit()}
							value={report.grossProfit}
						/>
						<StatementRows
							title={m.admin_accounting_is_opex()}
							section={report.operatingExpenses}
							totalLabel={m.admin_accounting_is_total_opex()}
							{from}
							{to}
						/>
						<StatementTotal
							label={m.admin_accounting_is_operating_profit()}
							value={report.operatingProfit}
						/>
						<StatementRows
							title={m.admin_accounting_is_other_revenue()}
							section={report.otherRevenue}
							totalLabel={m.admin_accounting_is_total_other_revenue()}
							{from}
							{to}
						/>
						<StatementRows
							title={m.admin_accounting_is_depreciation()}
							section={report.depreciation}
							totalLabel={m.admin_accounting_is_total_depreciation()}
							{from}
							{to}
						/>
						<StatementRows
							title={m.admin_accounting_is_interest()}
							section={report.interest}
							totalLabel={m.admin_accounting_is_total_interest()}
							{from}
							{to}
						/>
						<StatementRows
							title={m.admin_accounting_is_tax()}
							section={report.tax}
							totalLabel={m.admin_accounting_is_total_tax()}
							{from}
							{to}
						/>
						<StatementTotal
							grand
							label={m.admin_accounting_is_net_profit()}
							value={report.netProfit}
						/>
					</tbody>
				</table>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
