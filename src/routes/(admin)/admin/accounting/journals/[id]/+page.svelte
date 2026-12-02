<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, Ban } from '@lucide/svelte';
	import type { JournalDetail } from '#modules/accounting/index.ts';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import BalanceBadge from '#lib/frontend/components/admin/accounting/BalanceBadge.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import JournalKindBadge from '#lib/frontend/components/admin/accounting/JournalKindBadge.svelte';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		dateOnly,
		failure,
		unwrap
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import { categoryLabel } from '#lib/frontend/components/admin/accounting/labels.ts';
	import ConfirmDialog from '#lib/frontend/components/admin/ConfirmDialog.svelte';
	import { formatDateTime } from '#lib/frontend/modules/commerce/format.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Dialog from '#lib/frontend/components/ui/dialog/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';

	const id = $derived(page.params.id ?? '');

	let journal = $state<JournalDetail | null>(null);
	let loading = $state(true);
	let error = $state('');

	let reasonOpen = $state(false);
	let confirmOpen = $state(false);
	let reason = $state('');

	const canVoid = $derived(
		journal !== null && journal.kind !== 'void' && journal.voidedByJournalId === null
	);

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';
		try {
			journal = unwrap<JournalDetail>(await accountingFetch(`journals/${id}`));
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	}

	function continueVoid() {
		if (!reason.trim()) return;
		reasonOpen = false;
		confirmOpen = true;
	}

	async function voidJournal() {
		try {
			await accountingFetch(`journals/${id}/void`, {
				method: 'POST',
				body: { reason: reason.trim() }
			});
			toast.success(m.admin_accounting_void_done());
			reason = '';
			await load();
		} catch (err) {
			toast.error(failure(err, 'admin_accounting_void_failed'));
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="space-y-2">
			<Button variant="ghost" size="sm" href={`${ACCOUNTING_BASE}/journals`} class="-ml-2">
				<ArrowLeft class="size-4" />
				{m.admin_accounting_back_to_journals()}
			</Button>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{journal?.number ?? m.admin_accounting_journal_detail()}
			</h1>
		</div>
		{#if canVoid}
			<Button variant="destructive" onclick={() => (reasonOpen = true)}>
				<Ban class="size-4" />
				{m.admin_accounting_void()}
			</Button>
		{/if}
	</div>

	<ErrorAlert message={error} />

	{#if loading}
		<Card.Root>
			<Card.Content class="space-y-3">
				<Skeleton class="h-5 w-48" />
				<Skeleton class="h-5 w-full max-w-md" />
				<Skeleton class="h-32 w-full" />
			</Card.Content>
		</Card.Root>
	{:else if journal}
		<Card.Root>
			<Card.Header>
				<div class="flex flex-wrap items-center gap-2">
					<JournalKindBadge kind={journal.kind} />
					{#if journal.voidedByJournalId}
						<Badge variant="destructive">{m.admin_accounting_voided()}</Badge>
					{/if}
					<BalanceBadge balanced={journal.totalDebit === journal.totalCredit} />
				</div>
				<Card.Title class="text-base">{journal.description}</Card.Title>
			</Card.Header>
			<Card.Content>
				<dl class="space-y-3 text-sm sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0 lg:grid-cols-4">
					<div class="flex items-baseline justify-between gap-3 sm:block">
						<dt class="text-muted-foreground">{m.common_date()}</dt>
						<dd class="text-right font-medium sm:text-left">{dateOnly(journal.entryDate)}</dd>
					</div>
					<div class="flex items-baseline justify-between gap-3 sm:block">
						<dt class="text-muted-foreground">{m.admin_accounting_col_category()}</dt>
						<dd class="text-right font-medium sm:text-left">{categoryLabel(journal.category)}</dd>
					</div>
					<div class="flex items-baseline justify-between gap-3 sm:block">
						<dt class="text-muted-foreground">{m.admin_accounting_counterparty()}</dt>
						<dd class="text-right font-medium sm:text-left">{journal.counterparty || '—'}</dd>
					</div>
					<div class="flex items-baseline justify-between gap-3 sm:block">
						<dt class="text-muted-foreground">{m.admin_accounting_created_at()}</dt>
						<dd class="text-right font-medium sm:text-left">
							{formatDateTime(journal.createdAt) || '—'}
						</dd>
					</div>
					{#if journal.sourceType === 'order' && journal.sourceId}
						<div class="flex items-baseline justify-between gap-3 sm:block">
							<dt class="text-muted-foreground">{m.admin_accounting_source()}</dt>
							<dd class="text-right font-medium sm:text-left">
								<a href={`/admin/orders/${journal.sourceId}`} class="text-primary hover:underline">
									{m.admin_accounting_source_order()}
								</a>
							</dd>
						</div>
					{:else if journal.sourceType === 'return' && journal.sourceId}
						<div class="flex items-baseline justify-between gap-3 sm:block">
							<dt class="text-muted-foreground">{m.admin_accounting_source()}</dt>
							<dd class="text-right font-medium sm:text-left">
								<a href="/admin/returns" class="text-primary hover:underline">
									{m.admin_accounting_source_return()}
								</a>
							</dd>
						</div>
					{/if}
					{#if journal.reversesJournalId}
						<div class="flex items-baseline justify-between gap-3 sm:block">
							<dt class="text-muted-foreground">{m.admin_accounting_reverses()}</dt>
							<dd class="text-right font-medium sm:text-left">
								<a
									href={`${ACCOUNTING_BASE}/journals/${journal.reversesJournalId}`}
									class="text-primary hover:underline"
								>
									{m.admin_accounting_view_journal()}
								</a>
							</dd>
						</div>
					{/if}
					{#if journal.voidedByJournalId}
						<div class="flex items-baseline justify-between gap-3 sm:block">
							<dt class="text-muted-foreground">{m.admin_accounting_voided_by()}</dt>
							<dd class="text-right font-medium sm:text-left">
								<a
									href={`${ACCOUNTING_BASE}/journals/${journal.voidedByJournalId}`}
									class="text-primary hover:underline"
								>
									{m.admin_accounting_view_journal()}
								</a>
							</dd>
						</div>
					{/if}
				</dl>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>{m.admin_accounting_lines()}</Card.Title>
			</Card.Header>
			<Card.Content class="px-0">
				<!-- Mobile: stacked line cards -->
				<ul class="divide-y md:hidden">
					{#each journal.lines as line (line.id)}
						<li class="space-y-2 px-4 py-3 text-sm">
							<a
								href={`${ACCOUNTING_BASE}/reports/ledger?accountId=${line.accountId}`}
								class="font-medium hover:underline"
							>
								<span class="mr-2 font-mono text-xs text-muted-foreground">{line.accountCode}</span>
								{line.accountName}
							</a>
							{#if line.memo}<p class="text-xs text-muted-foreground">{line.memo}</p>{/if}
							<div class="grid grid-cols-2 gap-3">
								<div class="flex items-baseline justify-between gap-2">
									<span class="text-muted-foreground">{m.admin_accounting_debit()}</span>
									<MoneyCell value={line.debit} plain dashZero />
								</div>
								<div class="flex items-baseline justify-between gap-2">
									<span class="text-muted-foreground">{m.admin_accounting_credit()}</span>
									<MoneyCell value={line.credit} plain dashZero />
								</div>
							</div>
						</li>
					{/each}
					<li
						class="flex items-baseline justify-between gap-3 border-t px-4 py-3 text-sm font-semibold"
					>
						<span>{m.common_total()}</span>
						<span class="grid grid-cols-2 gap-3">
							<MoneyCell value={journal.totalDebit} plain bold />
							<MoneyCell value={journal.totalCredit} plain bold />
						</span>
					</li>
				</ul>
				<!-- Desktop: table -->
				<div class="hidden md:block">
					<Table.Root class="min-w-[640px]">
						<Table.Header>
							<Table.Row>
								<Table.Head class="pl-6">{m.admin_accounting_col_account()}</Table.Head>
								<Table.Head>{m.admin_accounting_col_memo()}</Table.Head>
								<Table.Head class="text-right">{m.admin_accounting_debit()}</Table.Head>
								<Table.Head class="pr-6 text-right">{m.admin_accounting_credit()}</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each journal.lines as line (line.id)}
								<Table.Row>
									<Table.Cell class="pl-6 whitespace-nowrap">
										<a
											href={`${ACCOUNTING_BASE}/reports/ledger?accountId=${line.accountId}`}
											class="hover:underline"
										>
											<span class="mr-2 font-mono text-xs text-muted-foreground">
												{line.accountCode}
											</span>
											{line.accountName}
										</a>
									</Table.Cell>
									<Table.Cell class="text-muted-foreground">{line.memo ?? ''}</Table.Cell>
									<Table.Cell><MoneyCell value={line.debit} plain dashZero /></Table.Cell>
									<Table.Cell class="pr-6"
										><MoneyCell value={line.credit} plain dashZero /></Table.Cell
									>
								</Table.Row>
							{/each}
						</Table.Body>
						<Table.Footer>
							<Table.Row class="font-semibold">
								<Table.Cell class="pl-6" colspan={2}>{m.common_total()}</Table.Cell>
								<Table.Cell><MoneyCell value={journal.totalDebit} plain bold /></Table.Cell>
								<Table.Cell class="pr-6"
									><MoneyCell value={journal.totalCredit} plain bold /></Table.Cell
								>
							</Table.Row>
						</Table.Footer>
					</Table.Root>
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>

<Dialog.Root bind:open={reasonOpen}>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto">
		<Dialog.Header>
			<Dialog.Title>{m.admin_accounting_void_title()}</Dialog.Title>
			<Dialog.Description>{m.admin_accounting_void_description()}</Dialog.Description>
		</Dialog.Header>
		<Field.Field>
			<Field.Label for="void-reason">{m.admin_accounting_void_reason()}</Field.Label>
			<Textarea id="void-reason" bind:value={reason} rows={3} />
		</Field.Field>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (reasonOpen = false)}>{m.common_cancel()}</Button>
			<Button variant="destructive" disabled={!reason.trim()} onclick={continueVoid}>
				{m.admin_accounting_void_continue()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<ConfirmDialog
	bind:open={confirmOpen}
	title={m.admin_accounting_void_confirm_title()}
	description={m.admin_accounting_void_confirm_description({ number: journal?.number ?? '' })}
	confirmLabel={m.admin_accounting_void()}
	destructive
	onConfirm={voidJournal}
/>
