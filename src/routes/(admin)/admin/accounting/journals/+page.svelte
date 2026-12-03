<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Plus } from '@lucide/svelte';
	import {
		JOURNAL_KINDS,
		type AccountingPage,
		type JournalListItem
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
		failure
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import { kindLabel } from '#lib/frontend/components/admin/accounting/labels.ts';
	import DataTable from '#lib/frontend/components/admin/DataTable.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';

	const pageSize = 25;

	const columns = $derived([
		{ key: 'number', label: m.admin_accounting_col_number(), mobile: 'title' as const },
		{ key: 'entryDate', label: m.common_date(), mobile: 'meta' as const },
		{ key: 'description', label: m.common_description(), mobile: 'subtitle' as const },
		{ key: 'kind', label: m.admin_accounting_col_kind(), mobile: 'badge' as const },
		{ key: 'amount', label: m.common_total(), class: 'text-right', mobile: 'meta' as const },
		{ key: 'state', label: m.common_status(), mobile: 'meta' as const }
	]);

	let from = $state('');
	let to = $state('');
	let kind = $state('all');
	let q = $state('');
	let page = $state(1);
	let total = $state(0);
	let rows = $state<JournalListItem[]>([]);
	let loading = $state(true);
	let error = $state('');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		void load();
	});

	onDestroy(() => {
		if (searchTimer) clearTimeout(searchTimer);
	});

	async function load() {
		loading = true;
		error = '';
		try {
			const payload = await accountingFetch<AccountingPage<JournalListItem>>(
				`journals${buildQuery({
					page,
					pageSize,
					from,
					to,
					kind: kind === 'all' ? '' : kind,
					q: q.trim()
				})}`
			);
			rows = payload.data ?? [];
			total = Number(payload.total ?? 0);
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	}

	function applyFilters() {
		page = 1;
		void load();
	}

	function handleSearch() {
		if (searchTimer) clearTimeout(searchTimer);
		searchTimer = setTimeout(applyFilters, 300);
	}

	function handlePageChange(next: number) {
		page = next;
		void load();
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{m.admin_accounting_journals_title()}
			</h1>
			<p class="text-sm text-muted-foreground">{m.admin_accounting_journals_subtitle()}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" href={`${ACCOUNTING_BASE}/journals/new?type=opening`}>
				{m.admin_accounting_opening_balance()}
			</Button>
			<Button href={`${ACCOUNTING_BASE}/journals/new`}>
				<Plus class="size-4" />
				{m.admin_accounting_journal_new()}
			</Button>
		</div>
	</div>

	<ErrorAlert message={error} />

	<DateRangeFilter bind:from bind:to presets={false} onApply={applyFilters} />

	<Card.Root>
		<Card.Content class="grid gap-3 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="journal-search">{m.common_search()}</Label>
				<Input
					id="journal-search"
					bind:value={q}
					oninput={handleSearch}
					placeholder={m.admin_accounting_journals_search_placeholder()}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="journal-kind">{m.admin_accounting_col_kind()}</Label>
				<Select.Root
					type="single"
					value={kind}
					onValueChange={(value) => {
						kind = value;
						applyFilters();
					}}
				>
					<Select.Trigger id="journal-kind" class="w-full">
						{kind === 'all'
							? m.admin_accounting_all_kinds()
							: kindLabel(kind as (typeof JOURNAL_KINDS)[number])}
					</Select.Trigger>
					<Select.Content>
						<Select.Item value="all" label={m.admin_accounting_all_kinds()}>
							{m.admin_accounting_all_kinds()}
						</Select.Item>
						{#each JOURNAL_KINDS as option (option)}
							<Select.Item value={option} label={kindLabel(option)}>
								{kindLabel(option)}
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
		</Card.Content>
	</Card.Root>

	<DataTable
		{columns}
		rows={rows as unknown as Record<string, unknown>[]}
		{loading}
		emptyMessage={m.admin_accounting_journals_empty()}
		{page}
		{pageSize}
		{total}
		onPageChange={handlePageChange}
	>
		{#snippet cell(row, column)}
			{@const journal = row as unknown as JournalListItem}
			{#if column.key === 'number'}
				<a href={`${ACCOUNTING_BASE}/journals/${journal.id}`} class="font-medium hover:underline">
					{journal.number}
				</a>
			{:else if column.key === 'entryDate'}
				<span class="text-muted-foreground">{dateOnly(journal.entryDate)}</span>
			{:else if column.key === 'description'}
				<span class="block max-w-80 truncate">{journal.description}</span>
			{:else if column.key === 'kind'}
				<JournalKindBadge kind={journal.kind} />
			{:else if column.key === 'amount'}
				<MoneyCell value={journal.amount} />
			{:else if column.key === 'state'}
				{#if journal.voidedByJournalId}
					<Badge variant="destructive">{m.admin_accounting_voided()}</Badge>
				{:else}
					<Badge variant="success">{m.admin_accounting_posted()}</Badge>
				{/if}
			{/if}
		{/snippet}
	</DataTable>
</div>
