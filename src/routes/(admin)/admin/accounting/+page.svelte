<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import {
		BookOpen,
		Boxes,
		Calculator,
		FileText,
		HandCoins,
		Landmark,
		ListTree,
		RefreshCw,
		Settings,
		TrendingUp,
		TriangleAlert,
		Wallet
	} from '@lucide/svelte';
	import type {
		AccountingPage,
		AccountingSummary,
		AccountingSyncResult,
		JournalListItem
	} from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import DateRangeFilter from '#lib/frontend/components/admin/accounting/DateRangeFilter.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import JournalKindBadge from '#lib/frontend/components/admin/accounting/JournalKindBadge.svelte';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		buildQuery,
		dateOnly,
		failure,
		money,
		monthRange,
		unwrap
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import StatCard from '#lib/frontend/components/admin/StatCard.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';

	const initial = monthRange(0);
	let from = $state(initial.from);
	let to = $state(initial.to);

	let summary = $state<AccountingSummary | null>(null);
	let summaryLoading = $state(true);
	let summaryError = $state('');

	let recent = $state<JournalListItem[]>([]);
	let recentLoading = $state(true);
	let recentError = $state('');

	let syncing = $state(false);

	const links = [
		{
			href: `${ACCOUNTING_BASE}/journals`,
			icon: BookOpen,
			title: () => m.admin_accounting_nav_journals(),
			text: () => m.admin_accounting_link_journals()
		},
		{
			href: `${ACCOUNTING_BASE}/accounts`,
			icon: ListTree,
			title: () => m.admin_accounting_nav_accounts(),
			text: () => m.admin_accounting_link_accounts()
		},
		{
			href: `${ACCOUNTING_BASE}/reports/income-statement`,
			icon: TrendingUp,
			title: () => m.admin_accounting_nav_income_statement(),
			text: () => m.admin_accounting_link_income_statement()
		},
		{
			href: `${ACCOUNTING_BASE}/reports/balance-sheet`,
			icon: Landmark,
			title: () => m.admin_accounting_nav_balance_sheet(),
			text: () => m.admin_accounting_link_balance_sheet()
		},
		{
			href: `${ACCOUNTING_BASE}/reports/cash-flow`,
			icon: Wallet,
			title: () => m.admin_accounting_nav_cash_flow(),
			text: () => m.admin_accounting_link_cash_flow()
		},
		{
			href: `${ACCOUNTING_BASE}/reports/trial-balance`,
			icon: FileText,
			title: () => m.admin_accounting_nav_trial_balance(),
			text: () => m.admin_accounting_link_trial_balance()
		},
		{
			href: `${ACCOUNTING_BASE}/costs`,
			icon: Calculator,
			title: () => m.admin_accounting_nav_costs(),
			text: () => m.admin_accounting_link_costs()
		},
		{
			href: `${ACCOUNTING_BASE}/settings`,
			icon: Settings,
			title: () => m.admin_accounting_nav_settings(),
			text: () => m.admin_accounting_link_settings()
		}
	];

	onMount(() => {
		void loadSummary();
		void loadRecent();
	});

	async function loadSummary() {
		summaryLoading = true;
		summaryError = '';
		try {
			summary = unwrap<AccountingSummary>(
				await accountingFetch(`reports/summary${buildQuery({ from, to })}`)
			);
		} catch (err) {
			summaryError = failure(err, 'admin_accounting_load_failed');
		} finally {
			summaryLoading = false;
		}
	}

	async function loadRecent() {
		recentLoading = true;
		recentError = '';
		try {
			const payload = await accountingFetch<AccountingPage<JournalListItem>>(
				`journals${buildQuery({ page: 1, pageSize: 8 })}`
			);
			recent = payload.data ?? [];
		} catch (err) {
			recentError = failure(err, 'admin_accounting_load_failed');
		} finally {
			recentLoading = false;
		}
	}

	async function sync() {
		syncing = true;
		try {
			const result = unwrap<AccountingSyncResult>(
				await accountingFetch('sync', { method: 'POST', body: {} })
			);
			toast.success(
				m.admin_accounting_sync_done({ posted: result.posted ?? 0, skipped: result.skipped ?? 0 })
			);
			void loadSummary();
			void loadRecent();
		} catch (err) {
			toast.error(failure(err, 'admin_accounting_sync_failed'));
		} finally {
			syncing = false;
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">{m.admin_accounting_title()}</h1>
			<p class="text-sm text-muted-foreground">{m.admin_accounting_subtitle()}</p>
		</div>
		<Button variant="outline" onclick={sync} disabled={syncing}>
			<RefreshCw class={syncing ? 'size-4 animate-spin' : 'size-4'} />
			{syncing ? m.admin_accounting_syncing() : m.admin_accounting_sync()}
		</Button>
	</div>

	<DateRangeFilter bind:from bind:to onApply={loadSummary} />

	<ErrorAlert message={summaryError} />

	{#if summary && summary.unbalancedJournalCount > 0}
		<div
			class="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm"
			role="alert"
		>
			<TriangleAlert class="mt-0.5 size-4 shrink-0 text-warning" />
			<p>{m.admin_accounting_unbalanced_warning({ count: summary.unbalancedJournalCount })}</p>
		</div>
	{/if}

	<div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
		{#if summaryLoading || !summary}
			{#each Array(5) as _, index (index)}
				<Card.Root class="gap-2 py-4">
					<Card.Header><Skeleton class="h-4 w-24" /></Card.Header>
					<Card.Content><Skeleton class="h-7 w-32" /></Card.Content>
				</Card.Root>
			{/each}
		{:else}
			<StatCard
				title={m.admin_accounting_stat_revenue()}
				value={money(summary.revenue)}
				hint={m.admin_accounting_stat_period_hint()}
				icon={TrendingUp}
			/>
			<StatCard
				title={m.admin_accounting_stat_net_profit()}
				value={money(summary.netProfit)}
				hint={m.admin_accounting_stat_period_hint()}
				icon={HandCoins}
			/>
			<StatCard
				title={m.admin_accounting_stat_cash()}
				value={money(summary.cashBalance)}
				hint={m.admin_accounting_stat_as_of({ date: dateOnly(summary.asOf) })}
				icon={Wallet}
			/>
			<StatCard
				title={m.admin_accounting_stat_inventory()}
				value={money(summary.inventory)}
				hint={m.admin_accounting_stat_as_of({ date: dateOnly(summary.asOf) })}
				icon={Boxes}
			/>
			<StatCard
				title={m.admin_accounting_stat_receivables()}
				value={money(summary.receivables)}
				hint={m.admin_accounting_stat_as_of({ date: dateOnly(summary.asOf) })}
				icon={Landmark}
			/>
		{/if}
	</div>

	<Card.Root>
		<Card.Header
			class="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
		>
			<div class="space-y-1">
				<Card.Title>{m.admin_accounting_recent_title()}</Card.Title>
				{#if summary}
					<Card.Description>
						{m.admin_accounting_journal_count({ count: summary.journalCount })}
					</Card.Description>
				{/if}
			</div>
			<div class="flex flex-wrap gap-2">
				<Button variant="outline" size="sm" href={`${ACCOUNTING_BASE}/journals/new`}>
					{m.admin_accounting_journal_new()}
				</Button>
				<Button variant="ghost" size="sm" href={`${ACCOUNTING_BASE}/journals`}>
					{m.common_view_all()}
				</Button>
			</div>
		</Card.Header>
		<Card.Content class="px-0">
			{#if recentError}
				<p class="px-6 text-sm text-destructive" role="alert">{recentError}</p>
			{:else}
				<!-- Mobile: stacked rows -->
				<ul class="divide-y md:hidden">
					{#if recentLoading}
						{#each Array(4) as _, index (index)}
							<li class="space-y-2 px-4 py-3">
								<Skeleton class="h-4 w-2/3" /><Skeleton class="h-4 w-full" />
							</li>
						{/each}
					{:else if recent.length === 0}
						<li class="px-4 py-10 text-center text-sm text-muted-foreground">
							{m.admin_accounting_journals_empty()}
						</li>
					{:else}
						{#each recent as journal (journal.id)}
							<li class="space-y-1 px-4 py-3 text-sm">
								<div class="flex items-baseline justify-between gap-3">
									<a
										href={`${ACCOUNTING_BASE}/journals/${journal.id}`}
										class="font-medium hover:underline"
									>
										{journal.number}
									</a>
									<MoneyCell value={journal.amount} />
								</div>
								<p class="truncate">{journal.description}</p>
								<div class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
									<span>{dateOnly(journal.entryDate)}</span>
									<JournalKindBadge kind={journal.kind} />
									{#if journal.voidedByJournalId}
										<Badge variant="destructive">{m.admin_accounting_voided()}</Badge>
									{/if}
								</div>
							</li>
						{/each}
					{/if}
				</ul>
				<div class="hidden md:block">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head class="pl-6">{m.admin_accounting_col_number()}</Table.Head>
								<Table.Head>{m.common_date()}</Table.Head>
								<Table.Head>{m.common_description()}</Table.Head>
								<Table.Head>{m.admin_accounting_col_kind()}</Table.Head>
								<Table.Head class="pr-6 text-right">{m.common_total()}</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#if recentLoading}
								{#each Array(4) as _, index (index)}
									<Table.Row>
										{#each Array(5) as _, cell (cell)}
											<Table.Cell><Skeleton class="h-4 w-full max-w-28" /></Table.Cell>
										{/each}
									</Table.Row>
								{/each}
							{:else if recent.length === 0}
								<Table.Row>
									<Table.Cell colspan={5} class="h-24 text-center text-muted-foreground">
										{m.admin_accounting_journals_empty()}
									</Table.Cell>
								</Table.Row>
							{:else}
								{#each recent as journal (journal.id)}
									<Table.Row>
										<Table.Cell class="pl-6 font-medium whitespace-nowrap">
											<a href={`${ACCOUNTING_BASE}/journals/${journal.id}`} class="hover:underline">
												{journal.number}
											</a>
										</Table.Cell>
										<Table.Cell class="whitespace-nowrap text-muted-foreground">
											{dateOnly(journal.entryDate)}
										</Table.Cell>
										<Table.Cell class="max-w-72 truncate">{journal.description}</Table.Cell>
										<Table.Cell class="whitespace-nowrap">
											<div class="flex items-center gap-1.5">
												<JournalKindBadge kind={journal.kind} />
												{#if journal.voidedByJournalId}
													<Badge variant="destructive">{m.admin_accounting_voided()}</Badge>
												{/if}
											</div>
										</Table.Cell>
										<Table.Cell class="pr-6"><MoneyCell value={journal.amount} /></Table.Cell>
									</Table.Row>
								{/each}
							{/if}
						</Table.Body>
					</Table.Root>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<div>
		<h2 class="mb-3 text-sm font-medium text-muted-foreground">
			{m.admin_accounting_quick_links()}
		</h2>
		<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			{#each links as link (link.href)}
				{@const Icon = link.icon}
				<a
					href={link.href}
					class="flex items-start gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-muted/50 md:p-4"
				>
					<Icon class="mt-0.5 size-5 shrink-0 text-muted-foreground" />
					<div class="min-w-0">
						<p class="text-sm font-medium">{link.title()}</p>
						<p class="text-xs text-muted-foreground">{link.text()}</p>
					</div>
				</a>
			{/each}
		</div>
	</div>
</div>
