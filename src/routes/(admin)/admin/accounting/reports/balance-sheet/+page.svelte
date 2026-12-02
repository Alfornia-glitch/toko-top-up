<script lang="ts">
	import { onMount } from 'svelte';
	import type { BalanceSheetReport } from '#modules/accounting/index.ts';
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
		todayIso,
		unwrap
	} from '#lib/frontend/components/admin/accounting/format.ts';

	let asOf = $state(todayIso());
	let from = $state('');
	let report = $state<BalanceSheetReport | null>(null);
	let loading = $state(true);
	let error = $state('');

	const period = $derived(
		report ? m.admin_accounting_period_as_of({ date: dateOnly(report.asOf) }) : ''
	);

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';
		try {
			report = unwrap<BalanceSheetReport>(
				await accountingFetch(`reports/balance-sheet${buildQuery({ asOf })}`)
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
		title={m.admin_accounting_balance_sheet_title()}
		subtitle={m.admin_accounting_balance_sheet_subtitle()}
		{period}
	>
		{#if report}<BalanceBadge balanced={report.balanced} />{/if}
	</ReportHeader>

	<DateRangeFilter bind:from bind:to={asOf} mode="asOf" onApply={load} />
	<ErrorAlert message={error} />

	{#if loading}
		<Card.Root
			><Card.Content class="space-y-3">
				{#each Array(8) as _, index (index)}<Skeleton class="h-4 w-full" />{/each}
			</Card.Content></Card.Root
		>
	{:else if report}
		<div class="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
			<Card.Root>
				<Card.Content class="overflow-x-auto px-0">
					<table class="w-full min-w-[22rem] text-sm">
						<tbody>
							<StatementRows
								title={m.admin_accounting_bs_current_assets()}
								section={report.currentAssets}
								totalLabel={m.admin_accounting_bs_total_current_assets()}
								to={report.asOf}
							/>
							<StatementRows
								title={m.admin_accounting_bs_fixed_assets()}
								section={report.fixedAssets}
								totalLabel={m.admin_accounting_bs_total_fixed_assets()}
								to={report.asOf}
							/>
							<StatementTotal
								grand
								label={m.admin_accounting_bs_total_assets()}
								value={report.totalAssets}
							/>
						</tbody>
					</table>
				</Card.Content>
			</Card.Root>
			<Card.Root>
				<Card.Content class="overflow-x-auto px-0">
					<table class="w-full min-w-[22rem] text-sm">
						<tbody>
							<StatementRows
								title={m.admin_accounting_bs_current_liabilities()}
								section={report.currentLiabilities}
								totalLabel={m.admin_accounting_bs_total_current_liabilities()}
								to={report.asOf}
							/>
							<StatementRows
								title={m.admin_accounting_bs_long_term_liabilities()}
								section={report.longTermLiabilities}
								totalLabel={m.admin_accounting_bs_total_long_term_liabilities()}
								to={report.asOf}
							/>
							<StatementTotal
								label={m.admin_accounting_bs_total_liabilities()}
								value={report.totalLiabilities}
							/>
							<StatementRows
								title={m.admin_accounting_bs_equity()}
								section={report.equity}
								totalLabel={m.admin_accounting_bs_total_equity()}
								to={report.asOf}
							/>
							<StatementTotal
								grand
								label={m.admin_accounting_bs_total_liabilities_equity()}
								value={report.totalLiabilitiesAndEquity}
							/>
						</tbody>
					</table>
				</Card.Content>
			</Card.Root>
		</div>
	{/if}
</div>
