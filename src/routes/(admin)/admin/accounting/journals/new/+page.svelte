<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		JOURNAL_CATEGORIES,
		type AccountWithBalance,
		type JournalCategory,
		type JournalDetail
	} from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import JournalLinesEditor from '#lib/frontend/components/admin/accounting/JournalLinesEditor.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		amount,
		failure,
		todayIso,
		unwrap,
		unwrapList
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import {
		lineTotals,
		newLine,
		parseAmount,
		type EditorLine
	} from '#lib/frontend/components/admin/accounting/journal-lines.ts';
	import { categoryLabel } from '#lib/frontend/components/admin/accounting/labels.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';

	let accounts = $state<AccountWithBalance[]>([]);
	let loading = $state(true);
	let error = $state('');
	let saving = $state(false);

	let opening = $state(page.url.searchParams.get('type') === 'opening');
	let entryDate = $state(todayIso());
	let description = $state('');
	let category = $state<JournalCategory>('operating');
	let counterparty = $state('');
	let lines = $state<EditorLine[]>([newLine(), newLine()]);

	const totals = $derived(lineTotals(lines));
	const complete = $derived(
		lines.every((line) => line.accountId && (parseAmount(line.debit) || parseAmount(line.credit)))
	);
	const canSubmit = $derived(
		totals.balanced && complete && description.trim() !== '' && entryDate !== '' && !saving
	);

	onMount(async () => {
		try {
			accounts = unwrapList<AccountWithBalance>(await accountingFetch('accounts')).filter(
				(account) => account.active
			);
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!canSubmit) return;
		saving = true;
		error = '';
		try {
			const created = unwrap<JournalDetail>(
				await accountingFetch(opening ? 'opening-balance' : 'journals', {
					method: 'POST',
					body: {
						entryDate,
						description: description.trim(),
						category,
						counterparty: counterparty.trim() || null,
						lines: lines.map((line) => ({
							accountId: line.accountId,
							debit: parseAmount(line.debit),
							credit: parseAmount(line.credit),
							memo: line.memo.trim() || null
						}))
					}
				})
			);
			toast.success(m.admin_accounting_journal_saved());
			await goto(`${ACCOUNTING_BASE}/journals/${created.id}`);
		} catch (err) {
			error = failure(err, 'admin_accounting_journal_save_failed');
		} finally {
			saving = false;
		}
	}
</script>

<div class="space-y-6 pb-28 md:pb-0">
	<div class="space-y-2">
		<Button variant="ghost" size="sm" href={`${ACCOUNTING_BASE}/journals`} class="-ml-2">
			<ArrowLeft class="size-4" />
			{m.admin_accounting_back_to_journals()}
		</Button>
		<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
			{opening ? m.admin_accounting_opening_balance() : m.admin_accounting_journal_new()}
		</h1>
		<p class="text-sm text-muted-foreground">
			{opening ? m.admin_accounting_opening_hint() : m.admin_accounting_journal_new_hint()}
		</p>
	</div>

	<ErrorAlert message={error} />

	{#if loading}
		<Card.Root>
			<Card.Content class="space-y-3">
				<Skeleton class="h-8 w-full max-w-md" />
				<Skeleton class="h-40 w-full" />
			</Card.Content>
		</Card.Root>
	{:else}
		<form id="journal-form" class="space-y-6" onsubmit={submit}>
			<Card.Root>
				<Card.Content>
					<Field.Group>
						<Field.Field orientation="horizontal">
							<Switch id="journal-opening" bind:checked={opening} />
							<Field.Label for="journal-opening">{m.admin_accounting_opening_toggle()}</Field.Label>
						</Field.Field>

						<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
							<Field.Field>
								<Field.Label for="journal-date">{m.common_date()}</Field.Label>
								<Input
									id="journal-date"
									type="date"
									class="h-10 md:h-9"
									bind:value={entryDate}
									required
								/>
							</Field.Field>
							<Field.Field>
								<Field.Label for="journal-category">{m.admin_accounting_col_category()}</Field.Label
								>
								<Select.Root
									type="single"
									value={category}
									onValueChange={(value) => (category = value as JournalCategory)}
								>
									<Select.Trigger id="journal-category" class="w-full">
										{categoryLabel(category)}
									</Select.Trigger>
									<Select.Content>
										{#each JOURNAL_CATEGORIES as option (option)}
											<Select.Item value={option} label={categoryLabel(option)}>
												{categoryLabel(option)}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>
							<Field.Field>
								<Field.Label for="journal-counterparty">
									{m.admin_accounting_counterparty()}
								</Field.Label>
								<Input
									id="journal-counterparty"
									class="h-10 md:h-9"
									bind:value={counterparty}
									placeholder={m.common_optional()}
								/>
							</Field.Field>
						</div>

						<Field.Field>
							<Field.Label for="journal-description">{m.common_description()}</Field.Label>
							<Textarea id="journal-description" bind:value={description} rows={2} required />
						</Field.Field>
					</Field.Group>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_accounting_lines()}</Card.Title>
				</Card.Header>
				<Card.Content>
					<JournalLinesEditor bind:lines {accounts} />
				</Card.Content>
			</Card.Root>

			<div class="hidden flex-wrap justify-end gap-2 md:flex">
				<Button variant="outline" href={`${ACCOUNTING_BASE}/journals`}>{m.common_cancel()}</Button>
				<Button type="submit" disabled={!canSubmit}>
					{saving ? m.admin_accounting_saving() : m.admin_accounting_journal_post()}
				</Button>
			</div>
		</form>

		<!-- Mobile: running totals and post action stay pinned to the bottom -->
		<div class="fixed inset-x-0 bottom-0 z-20 space-y-2 border-t bg-background p-3 md:hidden">
			<div class="grid grid-cols-2 gap-x-4 text-sm">
				<div class="flex items-baseline justify-between gap-2">
					<span class="text-muted-foreground">{m.admin_accounting_debit()}</span>
					<MoneyCell value={totals.debit} plain bold />
				</div>
				<div class="flex items-baseline justify-between gap-2">
					<span class="text-muted-foreground">{m.admin_accounting_credit()}</span>
					<MoneyCell value={totals.credit} plain bold />
				</div>
			</div>
			<p class="text-xs {totals.balanced ? 'text-muted-foreground' : 'text-warning'}">
				{totals.balanced
					? m.admin_accounting_balanced()
					: m.admin_accounting_unbalanced_diff({ amount: amount(Math.abs(totals.difference)) })}
			</p>
			<Button type="submit" form="journal-form" class="h-11 w-full" disabled={!canSubmit}>
				{saving ? m.admin_accounting_saving() : m.admin_accounting_journal_post()}
			</Button>
		</div>
	{/if}
</div>
