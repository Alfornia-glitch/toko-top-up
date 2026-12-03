<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Save } from '@lucide/svelte';
	import type { AccountWithBalance, AccountingSettings } from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import {
		accountingFetch,
		failure,
		unwrap,
		unwrapList
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import { providerLabel } from '#lib/frontend/components/admin/accounting/labels.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';

	type CashKey =
		'cashAccountManual' | 'cashAccountQris' | 'cashAccountIpaymu' | 'cashAccountDefault';

	const providers: { provider: string; key: CashKey }[] = [
		{ provider: 'manual', key: 'cashAccountManual' },
		{ provider: 'qris', key: 'cashAccountQris' },
		{ provider: 'ipaymu', key: 'cashAccountIpaymu' },
		{ provider: 'default', key: 'cashAccountDefault' }
	];

	let cashAccounts = $state<AccountWithBalance[]>([]);
	let values = $state<Record<CashKey, string>>({
		cashAccountManual: '',
		cashAccountQris: '',
		cashAccountIpaymu: '',
		cashAccountDefault: ''
	});
	let autoPost = $state(true);
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');

	onMount(async () => {
		try {
			const [settings, accounts] = await Promise.all([
				accountingFetch('settings').then((payload) => unwrap<AccountingSettings>(payload)),
				accountingFetch('accounts').then((payload) => unwrapList<AccountWithBalance>(payload))
			]);
			cashAccounts = accounts
				.filter((account) => account.isCash && account.active)
				.sort((a, b) => a.code.localeCompare(b.code));
			values = {
				cashAccountManual: settings.cashAccountManual,
				cashAccountQris: settings.cashAccountQris,
				cashAccountIpaymu: settings.cashAccountIpaymu,
				cashAccountDefault: settings.cashAccountDefault
			};
			autoPost = settings.autoPost;
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	});

	function accountLabel(code: string): string {
		const account = cashAccounts.find((item) => item.code === code);
		return account ? `${account.code} · ${account.name}` : code;
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		error = '';
		try {
			await accountingFetch('settings', { method: 'PUT', body: { ...values, autoPost } });
			toast.success(m.admin_accounting_settings_saved());
		} catch (err) {
			error = failure(err, 'admin_accounting_settings_save_failed');
		} finally {
			saving = false;
		}
	}
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
			{m.admin_accounting_settings_title()}
		</h1>
		<p class="text-sm text-muted-foreground">{m.admin_accounting_settings_subtitle()}</p>
	</div>

	<ErrorAlert message={error} />

	{#if loading}
		<Card.Root>
			<Card.Content class="space-y-4">
				{#each Array(5) as _, index (index)}<Skeleton class="h-8 w-full max-w-md" />{/each}
			</Card.Content>
		</Card.Root>
	{:else}
		<form class="space-y-6" onsubmit={save}>
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_accounting_settings_cash_title()}</Card.Title>
					<Card.Description>{m.admin_accounting_settings_cash_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<Field.Group class="max-w-xl">
						{#each providers as item (item.key)}
							<Field.Field>
								<Field.Label for={`cash-${item.provider}`}
									>{providerLabel(item.provider)}</Field.Label
								>
								<Select.Root
									type="single"
									value={values[item.key]}
									onValueChange={(value) => (values[item.key] = value)}
								>
									<Select.Trigger id={`cash-${item.provider}`} class="w-full">
										{accountLabel(values[item.key])}
									</Select.Trigger>
									<Select.Content>
										{#each cashAccounts as account (account.id)}
											<Select.Item value={account.code} label={`${account.code} · ${account.name}`}>
												{account.code} · {account.name}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>
						{/each}
					</Field.Group>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_accounting_settings_auto_title()}</Card.Title>
					<Card.Description>{m.admin_accounting_settings_auto_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<Field.Field orientation="horizontal">
						<Switch id="auto-post" bind:checked={autoPost} />
						<Field.Label for="auto-post">{m.admin_accounting_settings_auto_label()}</Field.Label>
					</Field.Field>
				</Card.Content>
			</Card.Root>

			<div class="flex justify-stretch md:justify-end">
				<Button type="submit" class="h-10 w-full md:w-auto" disabled={saving}>
					<Save class="size-4" />
					{saving ? m.admin_accounting_saving() : m.common_save_changes()}
				</Button>
			</div>
		</form>
	{/if}
</div>
