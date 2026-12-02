<script lang="ts" module>
	import { formatMoney, formatNumber } from '#lib/frontend/modules/commerce/format.ts';
	export interface StorefrontProduct {
		id: string;
		sku: string;
		name: string;
		slug: string;
		shortDescription: string | null;
		price: number;
		compareAtPrice: number | null;
		currency: string;
		ratingAvg: number;
		ratingCount: number;
		soldCount: number;
		isFeatured: boolean;
		isNewArrival: boolean;
		isDeal: boolean;
		brandName: string | null;
		categoryName: string | null;
		imageUrl: string | null;
		stock: number;
	}
</script>

<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Star } from '@lucide/svelte';
	import WishlistButton from '#lib/frontend/components/shared/WishlistButton.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';

	let { product, layout = 'grid' }: { product: StorefrontProduct; layout?: 'grid' | 'list' } =
		$props();

	let failedUrl = $state<string | null>(null);

	function ratingValue(value: number) {
		if (!Number.isFinite(value) || value <= 0) return 0;
		return Math.min(5, value > 5 ? value / 100 : value);
	}

	const rating = $derived(ratingValue(product.ratingAvg));
	const compareAt = $derived(
		product.compareAtPrice && product.compareAtPrice > product.price ? product.compareAtPrice : null
	);
	const discount = $derived(
		compareAt ? Math.round(((compareAt - product.price) / compareAt) * 100) : 0
	);
</script>

<div class="group relative h-full w-full">
	<a
		href={`/products/${product.slug}`}
		data-name="Product Card"
		class={`flex h-full w-full overflow-hidden rounded-[12px] border border-border bg-card transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)] md:rounded-[14px] ${
			layout === 'list' ? 'flex-row' : 'flex-col'
		}`}
	>
		<div
			class={`relative shrink-0 overflow-hidden bg-muted ${
				layout === 'list'
					? 'h-24 w-24 sm:h-[220px] sm:w-[201px]'
					: 'aspect-square w-full md:aspect-auto md:h-[280px]'
			}`}
		>
			{#if product.imageUrl && failedUrl !== product.imageUrl}
				<img
					src={product.imageUrl}
					alt={product.name}
					loading="lazy"
					onerror={() => (failedUrl = product.imageUrl)}
					class="size-full object-cover transition duration-300 group-hover:scale-105"
				/>
			{:else}
				<ImagePlaceholder class="size-full" label={product.name} />
			{/if}
			<div
				class="absolute top-2 left-2 flex max-w-[calc(100%-3.5rem)] flex-wrap gap-1 md:top-3 md:left-3 md:max-w-none md:gap-2"
			>
				{#if product.isNewArrival}
					<Badge
						class="h-4 rounded-full bg-success px-1.5 text-[10px] text-success-foreground md:h-5 md:px-2.5 md:text-xs"
						>{m.components_product_form_new_arrival()}</Badge
					>
				{/if}
				{#if compareAt}
					<Badge
						class="h-4 rounded-full bg-destructive px-1.5 text-[10px] text-white md:h-5 md:px-2.5 md:text-xs"
						>-{discount}%</Badge
					>
				{/if}
			</div>
		</div>
		<div
			class={`flex min-w-0 flex-1 flex-col gap-1 p-2.5 md:gap-3 md:px-4 md:py-4 ${
				layout === 'list' ? 'pr-10 md:pr-4' : ''
			}`}
		>
			<div class="flex flex-col gap-1">
				{#if product.brandName}
					<p
						class="text-[10px] font-medium tracking-wide text-muted-foreground uppercase md:text-xs"
					>
						{product.brandName}
					</p>
				{/if}
				<p
					class="line-clamp-2 min-h-[36px] text-[13px] leading-[18px] font-medium text-foreground md:min-h-0 md:text-sm md:leading-5 md:font-semibold"
				>
					{product.name}
				</p>
			</div>
			<div class="flex items-center gap-1 md:gap-1.5">
				<div class="flex items-center gap-0.5">
					{#each [0, 1, 2, 3, 4] as index (index)}
						<Star
							class={`size-3 md:size-3.5 ${
								index < Math.round(rating) ? 'fill-rating text-rating' : 'text-muted-foreground/40'
							}`}
						/>
					{/each}
				</div>
				<span class="text-[11px] text-muted-foreground md:text-xs"
					>{formatNumber(rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ({product.ratingCount})</span
				>
			</div>
			<div class="mt-auto flex flex-col items-start md:flex-row md:items-baseline md:gap-2">
				<span class="text-[15px] font-bold text-foreground md:text-base md:font-semibold">
					{formatMoney(product.price, product.currency)}
				</span>
				{#if compareAt}
					<span class="text-[11px] text-muted-foreground line-through md:text-sm">
						{formatMoney(compareAt, product.currency)}
					</span>
				{/if}
			</div>
		</div>
	</a>
	<div
		class={`absolute z-10 ${layout === 'list' ? '' : 'top-2 md:top-3'} ${
			layout === 'list'
				? 'right-2 bottom-2.5 sm:top-3 sm:right-auto sm:bottom-auto sm:left-[157px]'
				: 'right-2 md:right-3'
		}`}
	>
		<WishlistButton productId={product.id} class="max-md:size-10" />
	</div>
</div>
