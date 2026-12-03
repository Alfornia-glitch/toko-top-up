<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Minus, Plus } from '@lucide/svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { formatMoney, discountPercent } from '#lib/frontend/modules/commerce/format.ts';
	import type { ProductOption, ProductVariant } from '#lib/frontend/modules/commerce/models.ts';

	interface Props {
		/** Option groups with more than one value; each gets a chip row above the grid. */
		choiceOptions: ProductOption[];
		/** The value currently picked for an option group. */
		optionValue: (option: ProductOption) => string;
		onOptionChange: (option: ProductOption, value: string) => void;
		/** Variants that match the picked option values. */
		variants: ProductVariant[];
		selectedId?: string | null;
		quantity?: number;
		maxQuantity: number;
		currency: string;
		error?: string;
	}

	let {
		choiceOptions,
		optionValue,
		onOptionChange,
		variants,
		selectedId = $bindable(null),
		quantity = $bindable(1),
		maxQuantity,
		currency,
		error = ''
	}: Props = $props();

	function choose(variant: ProductVariant) {
		if (variant.stock <= 0) return;
		selectedId = variant.id;
		quantity = 1;
	}
</script>

<div class="flex flex-col gap-4">
	{#each choiceOptions as option (option.id)}
		<div class="flex flex-col gap-2">
			<span class="text-sm font-medium text-foreground">{option.name}</span>
			<div class="flex flex-wrap gap-2" role="group" aria-label={option.name}>
				{#each option.values as value (value.value)}
					{@const active = optionValue(option) === value.value}
					<button
						type="button"
						aria-pressed={active}
						onclick={() => onOptionChange(option, value.value)}
						class="rounded-full border px-4 py-1.5 text-sm font-medium transition-colors {active
							? 'border-primary bg-primary text-primary-foreground'
							: 'border-border text-foreground hover:bg-muted'}"
					>
						{value.value}
					</button>
				{/each}
			</div>
		</div>
	{/each}

	{#if variants.length === 0}
		<p class="text-sm text-muted-foreground">{m.storefront_topup_no_variants()}</p>
	{:else}
		<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
			{#each variants as variant (variant.id)}
				{@const discount = discountPercent(variant.price, variant.compareAtPrice)}
				{@const soldOut = variant.stock <= 0}
				<button
					type="button"
					disabled={soldOut}
					aria-pressed={selectedId === variant.id}
					onclick={() => choose(variant)}
					class="relative flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 {selectedId ===
					variant.id
						? 'border-primary bg-muted/30 ring-1 ring-primary/20'
						: 'border-border hover:bg-muted/30'}"
				>
					{#if discount > 0}
						<span
							class="absolute top-3 right-3 rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive"
						>
							{m.storefront_topup_discount({ percent: discount })}
						</span>
					{/if}
					<span class="pr-16 text-sm font-semibold text-foreground">{variant.name}</span>
					<span class="text-base font-bold text-foreground">
						{formatMoney(variant.price, currency)}
					</span>
					{#if variant.compareAtPrice && variant.compareAtPrice > variant.price}
						<span class="text-xs text-muted-foreground line-through">
							{formatMoney(variant.compareAtPrice, currency)}
						</span>
					{/if}
					{#if soldOut}
						<span class="text-xs font-medium text-destructive">
							{m.storefront_product_out_of_stock()}
						</span>
					{/if}
				</button>
			{/each}
		</div>

		{#if selectedId}
			<div class="flex items-center justify-between gap-3">
				<span class="text-sm font-medium text-foreground">{m.storefront_topup_quantity()}</span>
				<div class="flex items-center gap-2">
					<Button
						variant="outline"
						size="icon"
						aria-label={m.storefront_product_decrease_qty()}
						disabled={quantity <= 1}
						onclick={() => (quantity = Math.max(1, quantity - 1))}
					>
						<Minus />
					</Button>
					<span class="w-10 text-center text-sm font-semibold text-foreground" aria-live="polite">
						{quantity}
					</span>
					<Button
						variant="outline"
						size="icon"
						aria-label={m.storefront_product_increase_qty()}
						disabled={quantity >= maxQuantity}
						onclick={() => (quantity = Math.min(maxQuantity, quantity + 1))}
					>
						<Plus />
					</Button>
				</div>
			</div>
		{/if}
	{/if}

	{#if error}
		<p class="text-sm text-destructive" role="alert">{error}</p>
	{/if}
</div>
