<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Banknote, QrCode, Smartphone } from '@lucide/svelte';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import type { ManualMethod, PaymentMode } from '#lib/frontend/modules/commerce/place-order.ts';

	interface Props {
		mode?: PaymentMode;
		manualMethod?: ManualMethod;
		/** iPaymu is offered only when the gateway is configured for the store currency. */
		ipaymuAvailable: boolean;
		/** Called after the buyer picks a method, so the page can clear a stale error. */
		onchange?: () => void;
	}

	let {
		mode = $bindable('manual'),
		manualMethod = $bindable('cash'),
		ipaymuAvailable,
		onchange
	}: Props = $props();

	const manualOptions: Array<{ value: ManualMethod; label: () => string; hint: () => string }> = [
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

	function selectMode(value: string) {
		if (value === 'ipaymu' && !ipaymuAvailable) return;
		if (value === 'manual' || value === 'ipaymu' || value === 'qris') mode = value;
		onchange?.();
	}
</script>

<RadioGroup.Root value={mode} onValueChange={selectMode} class="flex flex-col gap-3">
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

	{#if ipaymuAvailable}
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
</RadioGroup.Root>

{#if mode === 'manual'}
	<div class="flex flex-col gap-3">
		<p class="text-sm font-medium text-foreground">
			{m.checkout_payment_manual_how()}
		</p>
		<RadioGroup.Root
			value={manualMethod}
			onValueChange={(value) => (manualMethod = value as ManualMethod)}
			class="grid gap-3 sm:grid-cols-3"
		>
			{#each manualOptions as option (option.value)}
				<label
					class="flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors {manualMethod ===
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
			{manualOptions.find((option) => option.value === manualMethod)?.hint()}
		</p>
	</div>
{/if}
