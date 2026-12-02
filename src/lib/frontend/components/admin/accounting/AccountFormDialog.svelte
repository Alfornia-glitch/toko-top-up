<script lang="ts">
	import { Lock } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import {
		ACCOUNT_SUBTYPES_BY_TYPE,
		ACCOUNT_TYPES,
		DEFAULT_NORMAL_BALANCE,
		NORMAL_BALANCES,
		type AccountSubtype,
		type AccountType,
		type AccountWithBalance,
		type NormalBalance
	} from '#modules/accounting/index.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Dialog from '#lib/frontend/components/ui/dialog/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import { accountingFetch, failure } from './format.ts';
	import { accountTypeLabel, normalBalanceLabel, subtypeLabel } from './labels.ts';

	let {
		open = $bindable(false),
		account = null,
		onSaved
	}: {
		open?: boolean;
		/** Account to edit; `null` creates a new one. */
		account?: AccountWithBalance | null;
		onSaved: () => void;
	} = $props();

	const uid = $props.id();

	let code = $state('');
	let name = $state('');
	let type = $state<AccountType>('asset');
	let subtype = $state<AccountSubtype>('current_asset');
	let normalBalance = $state<NormalBalance>('debit');
	let isCash = $state(false);
	let active = $state(true);
	let saving = $state(false);
	let error = $state('');

	const editing = $derived(account !== null);
	const locked = $derived(account?.isSystem ?? false);
	const subtypes = $derived<readonly AccountSubtype[]>(ACCOUNT_SUBTYPES_BY_TYPE[type]);

	$effect(() => {
		if (!open) return;
		error = '';
		if (account) {
			code = account.code;
			name = account.name;
			type = account.type;
			subtype = account.subtype;
			normalBalance = account.normalBalance;
			isCash = account.isCash;
			active = account.active;
		} else {
			code = '';
			name = '';
			type = 'asset';
			subtype = 'current_asset';
			normalBalance = 'debit';
			isCash = false;
			active = true;
		}
	});

	function changeType(value: string) {
		type = value as AccountType;
		subtype = ACCOUNT_SUBTYPES_BY_TYPE[type][0];
		normalBalance = DEFAULT_NORMAL_BALANCE[type];
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		error = '';

		try {
			if (account) {
				const body = locked
					? { name: name.trim(), isCash }
					: { name: name.trim(), subtype, isCash, active };
				await accountingFetch(`accounts/${account.id}`, { method: 'PATCH', body });
			} else {
				await accountingFetch('accounts', {
					method: 'POST',
					body: { code: code.trim(), name: name.trim(), type, subtype, normalBalance, isCash }
				});
			}
			open = false;
			onSaved();
		} catch (err) {
			error = failure(err, 'admin_accounting_account_save_failed');
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[calc(100dvh-2rem)] overflow-y-auto max-md:max-w-[calc(100%-1rem)] sm:max-w-lg"
	>
		<Dialog.Header>
			<Dialog.Title class="flex flex-wrap items-center gap-2">
				{editing ? m.admin_accounting_account_edit() : m.admin_accounting_account_add()}
				{#if locked}
					<Badge variant="secondary">
						<Lock />
						{m.admin_accounting_account_system()}
					</Badge>
				{/if}
			</Dialog.Title>
			<Dialog.Description>
				{locked ? m.admin_accounting_account_system_hint() : m.admin_accounting_account_form_hint()}
			</Dialog.Description>
		</Dialog.Header>

		<form class="space-y-4" onsubmit={submit}>
			<Field.Group>
				<div class="grid gap-4 sm:grid-cols-3">
					<Field.Field>
						<Field.Label for="{uid}-code">{m.admin_accounting_col_code()}</Field.Label>
						<Input
							id="{uid}-code"
							class="h-10 md:h-9"
							bind:value={code}
							inputmode="numeric"
							pattern={'[0-9]{3,6}'}
							maxlength={6}
							disabled={editing}
							required
						/>
					</Field.Field>
					<Field.Field class="sm:col-span-2">
						<Field.Label for="{uid}-name">{m.admin_accounting_col_name()}</Field.Label>
						<Input id="{uid}-name" class="h-10 md:h-9" bind:value={name} required />
					</Field.Field>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<Field.Field>
						<Field.Label for="{uid}-type">{m.admin_accounting_col_type()}</Field.Label>
						<Select.Root type="single" value={type} onValueChange={changeType} disabled={editing}>
							<Select.Trigger id="{uid}-type" class="w-full">
								{accountTypeLabel(type)}
							</Select.Trigger>
							<Select.Content>
								{#each ACCOUNT_TYPES as option (option)}
									<Select.Item value={option} label={accountTypeLabel(option)}>
										{accountTypeLabel(option)}
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</Field.Field>

					<Field.Field>
						<Field.Label for="{uid}-subtype">{m.admin_accounting_col_subtype()}</Field.Label>
						<Select.Root
							type="single"
							value={subtype}
							onValueChange={(value) => (subtype = value as AccountSubtype)}
							disabled={locked}
						>
							<Select.Trigger id="{uid}-subtype" class="w-full">
								{subtypeLabel(subtype)}
							</Select.Trigger>
							<Select.Content>
								{#each subtypes as option (option)}
									<Select.Item value={option} label={subtypeLabel(option)}>
										{subtypeLabel(option)}
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</Field.Field>
				</div>

				<Field.Field>
					<Field.Label for="{uid}-normal">{m.admin_accounting_col_normal_balance()}</Field.Label>
					<Select.Root
						type="single"
						value={normalBalance}
						onValueChange={(value) => (normalBalance = value as NormalBalance)}
						disabled={editing}
					>
						<Select.Trigger id="{uid}-normal" class="w-full">
							{normalBalanceLabel(normalBalance)}
						</Select.Trigger>
						<Select.Content>
							{#each NORMAL_BALANCES as option (option)}
								<Select.Item value={option} label={normalBalanceLabel(option)}>
									{normalBalanceLabel(option)}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</Field.Field>

				<Field.Field orientation="horizontal">
					<Switch id="{uid}-cash" bind:checked={isCash} />
					<Field.Label for="{uid}-cash">{m.admin_accounting_account_is_cash()}</Field.Label>
				</Field.Field>

				{#if editing && !locked}
					<Field.Field orientation="horizontal">
						<Switch id="{uid}-active" bind:checked={active} />
						<Field.Label for="{uid}-active">{m.common_active()}</Field.Label>
					</Field.Field>
				{/if}
			</Field.Group>

			{#if error}
				<Field.Error>{error}</Field.Error>
			{/if}

			<Dialog.Footer class="flex-col-reverse gap-2 sm:flex-row">
				<Button
					type="button"
					variant="outline"
					class="h-10 w-full sm:w-auto"
					onclick={() => (open = false)}
				>
					{m.common_cancel()}
				</Button>
				<Button type="submit" class="h-10 w-full sm:w-auto" disabled={saving}>
					{saving ? m.admin_accounting_saving() : m.common_save()}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
