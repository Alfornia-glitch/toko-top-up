<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { AccountWithBalance, LedgerReport } from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import AccountPicker from '#lib/frontend/components/admin/accounting/AccountPicker.svelte';
	import DateRangeFilter from '#lib/frontend/components/admin/accounting/DateRangeFilter.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import JournalKindBadge from '#lib/frontend/components/admin/accounting/JournalKindBadge.svelte';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import ReportHeader from '#lib/frontend/components/admin/accounting/ReportHeader.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		buildQuery,
		dateOnly,
		failure,
		monthRange,
		unwrap,
		unwrapList
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';

	const params = page.url.searchParams;
	const hasRange = params.has('from') || params.has('to');
	const initial = monthRange(0);

	let accounts = $state<AccountWithBalance[]>([]);
	let accountId = $state(params.get('accountId') ?? '');
	let from = $state(hasRange ? (params.get('from') ?? '') : initial.from);
	let to = $state(hasRange ? (params.get('to') ?? '') : initial.to);
	let report = $state<LedgerReport | null>(null);
	let loading = $state(false);
	let error = $state('');

	const period = $derived(
		report
			? report.from
				? m.admin_accounting_period_range({ from: dateOnly(report.from), to: dateOnly(report.to) })
				: m.admin_accounting_period_until({ date: dateOnly(report.to) })
			: ''
	);
	const totalDebit = $derived((report?.rows ?? []).reduce((sum, row) => sum + row.debit, 0));
	const totalCredit = $derived((report?.rows ?? []).reduce((sum, row) => sum + row.credit, 0));

	onMount(async () => {
		try {
			accounts = unwrapList<AccountWithBalance>(await accountingFetch('accounts')).sort((a, b) =>
				a.code.localeCompare(b.code)
			);
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		}
		if (accountId) void load();
	});

	async function load() {
		if (!accountId) return;
		loading = true;
		error = '';
		void goto(`${ACCOUNTING_BASE}/reports/ledger${buildQuery({ accountId, from, to })}`, {
			replaceState: true
		});
		try {
			report = unwrap<LedgerReport>(
				await accountingFetch(`reports/ledger${buildQuery({ accountId, from, to })}`)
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
		title={m.admin_accounting_ledger_title()}
		subtitle={m.admin_accounting_ledger_subtitle()}
		period={report ? `${report.account.code} · ${report.account.name} · ${period}` : ''}
	/>

	<DateRangeFilter bind:from bind:to onApply={load}>
		<div class="w-full min-w-0 flex-1 space-y-1.5 sm:min-w-64">
			<Label for="ledger-account">{m.admin_accounting_col_account()}</Label>
			<AccountPicker
				id="ledger-account"
				{accounts}
				bind:value={accountId}
				onChange={(id) => {
					accountId = id;
					void load();
				}}
			/>
		</div>
	</DateRangeFilter>
	<ErrorAlert message={error} />

	{#if !accountId}
		<Card.Root>
			<Card.Content class="py-10 text-center text-sm text-muted-foreground">
				{m.admin_accounting_ledger_pick()}
			</Card.Content>
		</Card.Root>
	{:else}
		<Card.Root>
			<Card.Content class="overflow-x-auto px-0">
				<table class="w-full min-w-[48rem] text-xs md:text-sm">
					<thead class="border-b bg-muted/50 text-xs text-muted-foreground">
						<tr>
							<th class="sticky left-0 z-10 bg-muted px-3 py-2 text-left font-medium md:px-4"
								>{m.common_date()}</th
							>
							<th class="px-4 py-2 text-left font-medium">{m.admin_accounting_col_number()}</th>
							<th class="px-4 py-2 text-left font-medium">{m.common_description()}</th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_debit()}</th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_credit()}</th>
							<th class="px-4 py-2 text-right font-medium">{m.admin_accounting_col_running()}</th>
						</tr>
					</thead>
					<tbody class="divide-y">
						{#if loading || !report}
							{#each Array(6) as _, index (index)}
								<tr><td colspan="6" class="px-4 py-2"><Skeleton class="h-4 w-full" /></td></tr>
							{/each}
						{:else}
							<tr class="bg-muted/30 font-medium">
								<td colspan="5" class="px-4 py-2">{m.admin_accounting_opening()}</td>
								<td class="px-4 py-2"><MoneyCell value={report.opening} plain bold /></td>
							</tr>
							{#if report.rows.length === 0}
								<tr>
									<td colspan="6" class="h-20 text-center text-muted-foreground">
										{m.admin_accounting_report_empty()}
									</td>
								</tr>
							{/if}
							{#each report.rows as row, index (`${row.journalId}-${index}`)}
								<tr>
									<td
										class="sticky left-0 z-[1] bg-card px-3 py-1.5 whitespace-nowrap text-muted-foreground md:px-4"
									>
										{dateOnly(row.entryDate)}
									</td>
									<td class="px-4 py-1.5 whitespace-nowrap">
										<a
											href={`${ACCOUNTING_BASE}/journals/${row.journalId}`}
											class="font-medium hover:underline print:no-underline"
										>
											{row.journalNumber}
										</a>
									</td>
									<td class="px-4 py-1.5">
										<div class="flex flex-wrap items-center gap-2">
											<span>{row.description}</span>
											{#if row.kind === 'void'}<JournalKindBadge kind={row.kind} />{/if}
										</div>
										{#if row.memo}<p class="text-xs text-muted-foreground">{row.memo}</p>{/if}
									</td>
									<td class="px-4 py-1.5"><MoneyCell value={row.debit} plain dashZero /></td>
									<td class="px-4 py-1.5"><MoneyCell value={row.credit} plain dashZero /></td>
									<td class="px-4 py-1.5"><MoneyCell value={row.running} plain /></td>
								</tr>
							{/each}
						{/if}
					</tbody>
					{#if report && !loading}
						<tfoot class="border-t-2 border-foreground bg-muted/40 font-semibold">
							<tr>
								<td colspan="3" class="px-4 py-2">{m.admin_accounting_closing()}</td>
								<td class="px-4 py-2"><MoneyCell value={totalDebit} plain bold /></td>
								<td class="px-4 py-2"><MoneyCell value={totalCredit} plain bold /></td>
								<td class="px-4 py-2"><MoneyCell value={report.closing} plain bold /></td>
							</tr>
						</tfoot>
					{/if}
				</table>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
