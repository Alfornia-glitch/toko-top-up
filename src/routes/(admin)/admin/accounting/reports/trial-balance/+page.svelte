<script lang="ts">
	import { onMount } from 'svelte';
	import type { TrialBalanceReport } from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import BalanceBadge from '#lib/frontend/components/admin/accounting/BalanceBadge.svelte';
	import DateRangeFilter from '#lib/frontend/components/admin/accounting/DateRangeFilter.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import ReportHeader from '#lib/frontend/components/admin/accounting/ReportHeader.svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		buildQuery,
		dateOnly,
		failure,
		todayIso,
		unwrap
	} from '#lib/frontend/components/admin/accounting/format.ts';

	let from = $state('');
	let to = $state(todayIso());
	let report = $state<TrialBalanceReport | null>(null);
	let loading = $state(true);
	let error = $state('');

	const period = $derived(
		report
			? report.from
				? m.admin_accounting_period_range({ from: dateOnly(report.from), to: dateOnly(report.to) })
				: m.admin_accounting_period_until({ date: dateOnly(report.to ?? to) })
			: ''
	);

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';
		try {
			report = unwrap<TrialBalanceReport>(
				await accountingFetch(`reports/trial-balance${buildQuery({ from, to })}`)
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
		title={m.admin_accounting_trial_balance_title()}
		subtitle={m.admin_accounting_trial_balance_subtitle()}
		{period}
	>
		{#if report}<BalanceBadge balanced={report.totals.balanced} />{/if}
	</ReportHeader>

	<DateRangeFilter bind:from bind:to onApply={load} />
	<ErrorAlert message={error} />

	<Card.Root>
		<Card.Content class="overflow-x-auto px-0">
			<table class="w-full min-w-[40rem] text-xs md:text-sm">
				<thead class="border-b bg-muted/50 text-xs text-muted-foreground">
					<tr>
						<th
							rowspan="2"
							class="sticky left-0 z-10 w-20 bg-muted px-3 py-2 text-left font-medium md:px-4"
							>{m.admin_accounting_col_code()}</th
						>
						<th
							rowspan="2"
							class="sticky left-20 z-10 bg-muted px-3 py-2 text-left font-medium md:px-4"
							>{m.admin_accounting_col_name()}</th
						>
						<th colspan="2" class="border-l px-4 py-1.5 text-center font-medium"
							>{m.admin_accounting_movement()}</th
						>
						<th colspan="2" class="border-l px-4 py-1.5 text-center font-medium"
							>{m.admin_accounting_col_balance()}</th
						>
					</tr>
					<tr>
						<th class="border-l px-4 py-1.5 text-right font-medium">{m.admin_accounting_debit()}</th
						>
						<th class="px-4 py-1.5 text-right font-medium">{m.admin_accounting_credit()}</th>
						<th class="border-l px-4 py-1.5 text-right font-medium">{m.admin_accounting_debit()}</th
						>
						<th class="px-4 py-1.5 text-right font-medium">{m.admin_accounting_credit()}</th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#if loading}
						{#each Array(6) as _, index (index)}
							<tr><td colspan="6" class="px-4 py-2"><Skeleton class="h-4 w-full" /></td></tr>
						{/each}
					{:else if !report || report.rows.length === 0}
						<tr>
							<td colspan="6" class="h-24 text-center text-muted-foreground">
								{m.admin_accounting_report_empty()}
							</td>
						</tr>
					{:else}
						{#each report.rows as row (row.accountId)}
							<tr>
								<td class="sticky left-0 z-[1] w-20 bg-card px-3 py-1.5 font-mono text-xs md:px-4"
									>{row.code}</td
								>
								<td class="sticky left-20 z-[1] bg-card px-3 py-1.5 md:px-4">
									<a
										href={`${ACCOUNTING_BASE}/reports/ledger${buildQuery({ accountId: row.accountId, from, to })}`}
										class="hover:underline print:no-underline">{row.name}</a
									>
								</td>
								<td class="border-l px-4 py-1.5"><MoneyCell value={row.debit} plain dashZero /></td>
								<td class="px-4 py-1.5"><MoneyCell value={row.credit} plain dashZero /></td>
								<td class="border-l px-4 py-1.5"
									><MoneyCell value={row.balanceDebit} plain dashZero /></td
								>
								<td class="px-4 py-1.5"><MoneyCell value={row.balanceCredit} plain dashZero /></td>
							</tr>
						{/each}
					{/if}
				</tbody>
				{#if report && !loading}
					<tfoot class="border-t-2 border-foreground bg-muted/40 font-semibold">
						<tr>
							<td colspan="2" class="sticky left-0 z-[1] bg-muted px-3 py-2 md:px-4"
								>{m.common_total()}</td
							>
							<td class="border-l px-4 py-2"
								><MoneyCell value={report.totals.debit} plain bold /></td
							>
							<td class="px-4 py-2"><MoneyCell value={report.totals.credit} plain bold /></td>
							<td class="border-l px-4 py-2"
								><MoneyCell value={report.totals.balanceDebit} plain bold /></td
							>
							<td class="px-4 py-2"><MoneyCell value={report.totals.balanceCredit} plain bold /></td
							>
						</tr>
					</tfoot>
				{/if}
			</table>
		</Card.Content>
	</Card.Root>
</div>
