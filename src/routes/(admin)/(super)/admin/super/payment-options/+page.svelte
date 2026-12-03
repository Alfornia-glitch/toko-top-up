<script lang="ts">
	import { onMount } from 'svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import {
		MANUAL_PAYMENT_OPTION_IDS,
		resolvePaymentOffers,
		type ManualPaymentOptionId,
		type PaymentAvailability,
		type PaymentMethodsSettings,
		type PaymentOffers
	} from '#shared/payment-methods.ts';

	type Payload = {
		settings: PaymentMethodsSettings;
		availability: PaymentAvailability;
		providers: {
			qris: { configured: boolean; note: string };
			ipaymu: { configured: boolean; note?: string };
		};
	};

	const manualLabels: Record<ManualPaymentOptionId, () => string> = {
		cash: () => m.checkout_payment_manual_cash(),
		bank_transfer: () => m.checkout_payment_manual_bank_transfer(),
		other: () => m.checkout_payment_manual_other()
	};

	let payload = $state<Payload | null>(null);
	/** What is stored; the draft is what the switches edit until Save. */
	let saved = $state<PaymentMethodsSettings | null>(null);
	let draft = $state<PaymentMethodsSettings | null>(null);
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let notice = $state('');

	const dirty = $derived(JSON.stringify(draft) !== JSON.stringify(saved));
	/** What buyers would be offered if the draft were saved. */
	const preview: PaymentOffers | null = $derived(
		draft && payload ? resolvePaymentOffers(draft, payload.availability) : null
	);
	const noneOffered = $derived(preview !== null && preview.methods.length === 0);

	onMount(() => {
		void load();
	});

	function apply(next: Payload) {
		payload = next;
		saved = structuredClone(next.settings);
		draft = structuredClone(next.settings);
	}

	async function load() {
		loading = true;
		error = '';

		try {
			const response = await fetch('/api/admin/super/payment-options');
			const body = await response.json().catch(() => ({}));
			if (!response.ok) throw body;
			apply(body.data);
		} catch (cause) {
			error = errorMessage(cause, 'admin_super_payment_options_load_failed');
		} finally {
			loading = false;
		}
	}

	async function save() {
		if (!draft || saving) return;

		saving = true;
		error = '';
		notice = '';

		try {
			const response = await fetch('/api/admin/super/payment-options', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(draft)
			});
			const body = await response.json().catch(() => ({}));
			if (!response.ok) throw body;

			await load();
			notice = m.admin_super_payment_options_saved();
		} catch (cause) {
			error = errorMessage(cause, 'admin_super_payment_options_save_failed');
		} finally {
			saving = false;
		}
	}
</script>

<div class="space-y-6">
	<div
		class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-4"
	>
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{m.admin_super_payment_options_title()}
			</h1>
			<p class="text-sm text-muted-foreground">{m.admin_super_payment_options_subtitle()}</p>
		</div>
		<Button
			onclick={save}
			disabled={!dirty || saving || loading || !draft}
			class="h-10 w-full md:h-9 md:w-auto"
		>
			{#if saving}<Spinner />{/if}
			{saving ? m.common_saving() : m.common_save()}
		</Button>
	</div>

	{#if error}
		<div
			class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
			role="alert"
		>
			{error}
		</div>
	{/if}

	{#if notice}
		<p class="text-sm text-success" role="status">{notice}</p>
	{/if}

	{#if noneOffered}
		<div
			class="rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-sm text-foreground"
			role="alert"
		>
			{m.admin_super_payment_options_none_offered()}
		</div>
	{/if}

	{#if loading}
		<div class="space-y-4" aria-busy="true">
			<Skeleton class="h-32 w-full rounded-xl" />
			<Skeleton class="h-32 w-full rounded-xl" />
			<Skeleton class="h-32 w-full rounded-xl" />
		</div>
	{:else if draft && payload}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex flex-wrap items-center justify-between gap-3">
					<span>{m.checkout_payment_manual()}</span>
					<Badge variant="secondary">{m.admin_super_payment_options_always_available()}</Badge>
				</Card.Title>
				<Card.Description>{m.admin_super_payment_options_manual_desc()}</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col gap-4">
				<div class="flex items-center justify-between gap-4">
					<Label for="pm-manual" class="font-medium">{m.admin_super_payment_options_show()}</Label>
					<Switch id="pm-manual" bind:checked={draft.manual.enabled} />
				</div>
				<div class="flex flex-col gap-3 border-l-2 border-border pl-4">
					{#each MANUAL_PAYMENT_OPTION_IDS as option (option)}
						<div class="flex items-center justify-between gap-4">
							<Label for="pm-manual-{option}" class="font-normal">{manualLabels[option]()}</Label>
							<Switch
								id="pm-manual-{option}"
								bind:checked={draft.manual.options[option]}
								disabled={!draft.manual.enabled}
							/>
						</div>
					{/each}
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title class="flex flex-wrap items-center justify-between gap-3">
					<span>{m.checkout_payment_qris_title()}</span>
					<Badge variant={payload.providers.qris.configured ? 'default' : 'secondary'}>
						{payload.providers.qris.configured
							? m.admin_super_integrations_configured()
							: m.admin_super_integrations_not_configured()}
					</Badge>
				</Card.Title>
				<Card.Description>{m.admin_super_payment_options_qris_desc()}</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-4">
					<Label for="pm-qris" class="font-medium">{m.admin_super_payment_options_show()}</Label>
					<Switch id="pm-qris" bind:checked={draft.qris.enabled} />
				</div>
				{#if !payload.providers.qris.configured}
					<p class="text-xs text-muted-foreground">{m.admin_super_payment_options_hint_qris()}</p>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title class="flex flex-wrap items-center justify-between gap-3">
					<span>{m.checkout_payment_ipaymu()}</span>
					<Badge variant={payload.providers.ipaymu.configured ? 'default' : 'secondary'}>
						{payload.providers.ipaymu.configured
							? m.admin_super_integrations_configured()
							: m.admin_super_integrations_not_configured()}
					</Badge>
				</Card.Title>
				<Card.Description>{m.admin_super_payment_options_ipaymu_desc()}</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-4">
					<Label for="pm-ipaymu" class="font-medium">{m.admin_super_payment_options_show()}</Label>
					<Switch id="pm-ipaymu" bind:checked={draft.ipaymu.enabled} />
				</div>
				{#if !payload.providers.ipaymu.configured}
					<p class="text-xs text-muted-foreground">{m.admin_super_payment_options_hint_ipaymu()}</p>
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}
</div>
