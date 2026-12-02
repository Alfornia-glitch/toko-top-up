<script lang="ts">
	import { onMount } from 'svelte';
	import { BookOpen, Lock, Pencil, Plus } from '@lucide/svelte';
	import {
		ACCOUNT_TYPES,
		type AccountType,
		type AccountWithBalance
	} from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import AccountFormDialog from '#lib/frontend/components/admin/accounting/AccountFormDialog.svelte';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import MoneyCell from '#lib/frontend/components/admin/accounting/MoneyCell.svelte';
	import {
		ACCOUNTING_BASE,
		accountingFetch,
		failure,
		unwrapList
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import {
		accountTypeLabel,
		normalBalanceLabel,
		subtypeLabel
	} from '#lib/frontend/components/admin/accounting/labels.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { cn } from '#lib/frontend/utils.ts';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';

	let accounts = $state<AccountWithBalance[]>([]);
	let loading = $state(true);
	let error = $state('');
	let typeFilter = $state('all');
	let q = $state('');

	let dialogOpen = $state(false);
	let editing = $state<AccountWithBalance | null>(null);

	const filtered = $derived.by(() => {
		const term = q.trim().toLowerCase();
		return accounts.filter(
			(account) =>
				(typeFilter === 'all' || account.type === typeFilter) &&
				(!term || account.code.includes(term) || account.name.toLowerCase().includes(term))
		);
	});

	const groups = $derived(
		ACCOUNT_TYPES.map((type) => ({
			type,
			items: filtered.filter((account) => account.type === type)
		})).filter((group) => group.items.length > 0)
	);

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';
		try {
			accounts = unwrapList<AccountWithBalance>(await accountingFetch('accounts')).sort((a, b) =>
				a.code.localeCompare(b.code)
			);
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	}

	function openAdd() {
		editing = null;
		dialogOpen = true;
	}

	function openEdit(account: AccountWithBalance) {
		editing = account;
		dialogOpen = true;
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{m.admin_accounting_accounts_title()}
			</h1>
			<p class="text-sm text-muted-foreground">{m.admin_accounting_accounts_subtitle()}</p>
		</div>
		<Button onclick={openAdd}>
			<Plus class="size-4" />
			{m.admin_accounting_account_add()}
		</Button>
	</div>

	<ErrorAlert message={error} />

	<Card.Root>
		<Card.Content class="grid gap-3 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="account-search">{m.common_search()}</Label>
				<Input
					id="account-search"
					bind:value={q}
					placeholder={m.admin_accounting_accounts_search_placeholder()}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="account-type-filter">{m.admin_accounting_col_type()}</Label>
				<Select.Root
					type="single"
					value={typeFilter}
					onValueChange={(value) => (typeFilter = value)}
				>
					<Select.Trigger id="account-type-filter" class="w-full">
						{typeFilter === 'all'
							? m.admin_accounting_all_types()
							: accountTypeLabel(typeFilter as AccountType)}
					</Select.Trigger>
					<Select.Content>
						<Select.Item value="all" label={m.admin_accounting_all_types()}>
							{m.admin_accounting_all_types()}
						</Select.Item>
						{#each ACCOUNT_TYPES as option (option)}
							<Select.Item value={option} label={accountTypeLabel(option)}>
								{accountTypeLabel(option)}
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
		</Card.Content>
	</Card.Root>

	<!-- Mobile: grouped account cards -->
	<div class="space-y-5 md:hidden">
		{#if loading}
			<div class="space-y-3 rounded-xl border bg-card p-3">
				{#each Array(4) as _, index (index)}<Skeleton class="h-10 w-full" />{/each}
			</div>
		{:else if groups.length === 0}
			<div class="rounded-xl border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
				{m.admin_accounting_accounts_empty()}
			</div>
		{:else}
			{#each groups as group (group.type)}
				<section class="space-y-2">
					<h2 class="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						{accountTypeLabel(group.type)}
					</h2>
					<ul class="divide-y overflow-hidden rounded-xl border bg-card">
						{#each group.items as account (account.id)}
							<li class={cn('space-y-2 p-3', !account.active && 'opacity-60')}>
								<div class="flex items-start justify-between gap-3">
									<div class="min-w-0">
										<p class="font-mono text-xs text-muted-foreground">{account.code}</p>
										<p class="font-medium break-words">{account.name}</p>
									</div>
									<MoneyCell value={account.balance} />
								</div>
								<div class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
									<span>{subtypeLabel(account.subtype)}</span>
									<span aria-hidden="true">·</span>
									<span>{normalBalanceLabel(account.normalBalance)}</span>
									{#if account.isSystem}
										<Badge variant="secondary">
											<Lock />
											{m.admin_accounting_account_system()}
										</Badge>
									{/if}
									{#if account.isCash}
										<Badge variant="success">{m.common_yes()}</Badge>
									{/if}
									{#if !account.active}
										<Badge variant="outline">{m.common_inactive()}</Badge>
									{/if}
								</div>
								<div class="flex justify-end gap-1">
									<Button
										variant="ghost"
										size="icon"
										class="size-10"
										href={`${ACCOUNTING_BASE}/reports/ledger?accountId=${account.id}`}
										aria-label={m.admin_accounting_view_ledger()}
										title={m.admin_accounting_view_ledger()}
									>
										<BookOpen class="size-4" />
									</Button>
									<Button
										variant="ghost"
										size="icon"
										class="size-10"
										onclick={() => openEdit(account)}
										aria-label={m.common_edit()}
										title={m.common_edit()}
									>
										<Pencil class="size-4" />
									</Button>
								</div>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		{/if}
	</div>

	<!-- Desktop: table -->
	<div class="hidden overflow-hidden rounded-lg border bg-card md:block">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{m.admin_accounting_col_code()}</Table.Head>
					<Table.Head>{m.admin_accounting_col_name()}</Table.Head>
					<Table.Head>{m.admin_accounting_col_subtype()}</Table.Head>
					<Table.Head>{m.admin_accounting_col_normal_balance()}</Table.Head>
					<Table.Head>{m.admin_accounting_col_cash()}</Table.Head>
					<Table.Head class="text-right">{m.admin_accounting_col_balance()}</Table.Head>
					<Table.Head class="text-right">{m.common_actions()}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if loading}
					{#each Array(6) as _, index (index)}
						<Table.Row>
							{#each Array(7) as _, cell (cell)}
								<Table.Cell><Skeleton class="h-4 w-full max-w-28" /></Table.Cell>
							{/each}
						</Table.Row>
					{/each}
				{:else if groups.length === 0}
					<Table.Row>
						<Table.Cell colspan={7} class="h-24 text-center text-muted-foreground">
							{m.admin_accounting_accounts_empty()}
						</Table.Cell>
					</Table.Row>
				{:else}
					{#each groups as group (group.type)}
						<Table.Row class="bg-muted/40 hover:bg-muted/40">
							<Table.Cell colspan={7} class="text-xs font-semibold tracking-wide uppercase">
								{accountTypeLabel(group.type)}
							</Table.Cell>
						</Table.Row>
						{#each group.items as account (account.id)}
							<Table.Row class={account.active ? '' : 'opacity-60'}>
								<Table.Cell class="font-mono text-xs">{account.code}</Table.Cell>
								<Table.Cell>
									<div class="flex items-center gap-2">
										<span class="whitespace-nowrap">{account.name}</span>
										{#if account.isSystem}
											<Badge variant="secondary">
												<Lock />
												{m.admin_accounting_account_system()}
											</Badge>
										{/if}
										{#if !account.active}
											<Badge variant="outline">{m.common_inactive()}</Badge>
										{/if}
									</div>
								</Table.Cell>
								<Table.Cell class="whitespace-nowrap text-muted-foreground">
									{subtypeLabel(account.subtype)}
								</Table.Cell>
								<Table.Cell class="whitespace-nowrap text-muted-foreground">
									{normalBalanceLabel(account.normalBalance)}
								</Table.Cell>
								<Table.Cell>
									{#if account.isCash}
										<Badge variant="success">{m.common_yes()}</Badge>
									{:else}
										<span class="text-muted-foreground">–</span>
									{/if}
								</Table.Cell>
								<Table.Cell><MoneyCell value={account.balance} /></Table.Cell>
								<Table.Cell>
									<div class="flex justify-end gap-1">
										<Button
											variant="ghost"
											size="icon"
											href={`${ACCOUNTING_BASE}/reports/ledger?accountId=${account.id}`}
											aria-label={m.admin_accounting_view_ledger()}
											title={m.admin_accounting_view_ledger()}
										>
											<BookOpen class="size-4" />
										</Button>
										<Button
											variant="ghost"
											size="icon"
											onclick={() => openEdit(account)}
											aria-label={m.common_edit()}
											title={m.common_edit()}
										>
											<Pencil class="size-4" />
										</Button>
									</div>
								</Table.Cell>
							</Table.Row>
						{/each}
					{/each}
				{/if}
			</Table.Body>
		</Table.Root>
	</div>
</div>

<AccountFormDialog bind:open={dialogOpen} account={editing} onSaved={load} />
