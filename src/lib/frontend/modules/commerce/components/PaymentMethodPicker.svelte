<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Banknote, QrCode, Smartphone } from '@lucide/svelte';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import type { ManualMethod, PaymentMode } from '#lib/frontend/modules/commerce/place-order.ts';
	import type { ManualPaymentOptionId, PaymentMethodId } from '#shared/payment-methods.ts';

	interface Props {
		mode?: PaymentMode;
		manualMethod?: ManualMethod;
		/** The methods the buyer may pick (enabled by the superadmin and available). */
		methods: PaymentMethodId[];
		/** The enabled manual sub-options; only these are listed. */
		manualOptions: ManualPaymentOptionId[];
		/** Called after the buyer picks a method, so the page can clear a stale error. */
		onchange?: () => void;
	}

	let {
		mode = $bindable('manual'),
		manualMethod = $bindable('cash'),
		methods,
		manualOptions,
		onchange
	}: Props = $props();

	const offered = (id: PaymentMethodId) => methods.includes(id);

	const manualChoices: Array<{
		value: ManualPaymentOptionId;
		label: () => string;
		hint: () => string;
	}> = [
		{
			value: 'cash',
			label: () => m.checkout_payment_manual_cash(),
			hint: () => m.checkout_payment_manual_cash_hint()
		},
		{
			value: 'bank_transfer',
			label: () => m.checkout_payment_manual_bank_transfer(),
			hint: () => m.checkout_payment_manual_bank_transfer_hint()
		},
		{
			value: 'other',
			label: () => m.checkout_payment_manual_other(),
			hint: () => m.checkout_payment_manual_other_hint()
		}
	];
	const visibleManual = $derived(
		manualChoices.filter((option) => manualOptions.includes(option.value))
	);

	// A method switched off after the page loaded (or none to begin with) falls back to the first offered one.
	$effect(() => {
		if (methods.length > 0 && !methods.includes(mode)) mode = methods[0]!;
	});
	$effect(() => {
		if (manualOptions.length > 0 && !manualOptions.includes(manualMethod)) {
			manualMethod = manualOptions[0]!;
		}
	});

	function selectMode(value: string) {
		if (!methods.includes(value as PaymentMethodId)) return;
		mode = value as PaymentMode;
		onchange?.();
	}
</script>

{#if methods.length === 0}
	<p
		class="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground"
		role="status"
	>
		{m.checkout_payment_none_available()}
	</p>
{:else}
	<RadioGroup.Root value={mode} onValueChange={selectMode} class="flex flex-col gap-3">
		{#if offered('manual')}
			<label
				class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors {mode ===
				'manual'
					? 'border-primary bg-muted/30 ring-1 ring-primary/20'
					: 'hover:bg-muted/30'}"
			>
				<RadioGroup.Item value="manual" aria-label={m.checkout_payment_manual()} class="mt-0.5" />
				<div class="flex min-w-0 flex-1 flex-col gap-0.5">
					<span class="flex items-center gap-2 text-sm font-medium text-foreground">
						<Banknote class="size-4 text-muted-foreground" />
						{m.checkout_payment_manual()}
					</span>
					<span class="text-sm text-muted-foreground">
						{m.checkout_payment_manual_description()}
					</span>
				</div>
			</label>
		{/if}

		{#if offered('ipaymu')}
			<label
				class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors {mode ===
				'ipaymu'
					? 'border-primary bg-muted/30 ring-1 ring-primary/20'
					: 'hover:bg-muted/30'}"
			>
				<RadioGroup.Item value="ipaymu" aria-label={m.checkout_payment_ipaymu()} class="mt-0.5" />
				<div class="flex min-w-0 flex-1 flex-col gap-0.5">
					<span class="flex items-center gap-2 text-sm font-medium text-foreground">
						<Smartphone class="size-4 text-muted-foreground" />
						{m.checkout_payment_ipaymu()}
					</span>
					<span class="text-sm text-muted-foreground">
						{m.checkout_payment_ipaymu_description()}
					</span>
				</div>
			</label>
		{/if}

		{#if offered('qris')}
			<label
				class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors {mode ===
				'qris'
					? 'border-primary bg-muted/30 ring-1 ring-primary/20'
					: 'hover:bg-muted/30'}"
			>
				<RadioGroup.Item value="qris" aria-label={m.checkout_payment_qris_title()} class="mt-0.5" />
				<div class="flex min-w-0 flex-1 flex-col gap-0.5">
					<span class="flex items-center gap-2 text-sm font-medium text-foreground">
						<QrCode class="size-4 text-muted-foreground" />
						{m.checkout_payment_qris_title()}
					</span>
					<span class="text-sm text-muted-foreground">
						{m.checkout_payment_qris_description()}
					</span>
				</div>
			</label>
		{/if}
	</RadioGroup.Root>
{/if}

{#if mode === 'manual' && offered('manual') && visibleManual.length > 0}
	<div class="flex flex-col gap-3">
		<p class="text-sm font-medium text-foreground">
			{m.checkout_payment_manual_how()}
		</p>
		<RadioGroup.Root
			value={manualMethod}
			onValueChange={(value) => (manualMethod = value as ManualMethod)}
			class="grid gap-3 md:grid-cols-3"
		>
			{#each visibleManual as option (option.value)}
				<label
					class="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors {manualMethod ===
					option.value
						? 'border-primary bg-muted/30 ring-1 ring-primary/20'
						: 'hover:bg-muted/30'}"
				>
					<RadioGroup.Item value={option.value} aria-label={option.label()} />
					<span class="text-sm font-medium text-foreground">{option.label()}</span>
				</label>
			{/each}
		</RadioGroup.Root>
		<p class="text-sm text-muted-foreground">
			{visibleManual.find((option) => option.value === manualMethod)?.hint()}
		</p>
	</div>
{/if}
