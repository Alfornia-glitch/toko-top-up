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
		class={`flex h-full w-full overflow-hidden rounded-[14px] border border-border bg-card transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)] ${
			layout === 'list' ? 'flex-col sm:flex-row' : 'flex-col'
		}`}
	>
		<div
			class={`relative shrink-0 overflow-hidden bg-muted ${
				layout === 'list'
					? 'h-[200px] w-full sm:h-[220px] sm:w-[201px]'
					: 'h-[200px] w-full sm:h-[280px]'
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
			<div class="absolute top-3 left-3 flex flex-wrap gap-2">
				{#if product.isNewArrival}
					<Badge class="rounded-full bg-success px-2.5 text-success-foreground"
						>{m.components_product_form_new_arrival()}</Badge
					>
				{/if}
				{#if compareAt}
					<Badge class="rounded-full bg-destructive px-2.5 text-white">-{discount}%</Badge>
				{/if}
			</div>
		</div>
		<div class="flex min-w-0 flex-1 flex-col gap-3 px-4 py-4">
			<div class="flex flex-col gap-1">
				{#if product.brandName}
					<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{product.brandName}
					</p>
				{/if}
				<p class="line-clamp-2 text-sm font-semibold text-foreground">{product.name}</p>
			</div>
			<div class="flex items-center gap-1.5">
				<div class="flex items-center gap-0.5">
					{#each [0, 1, 2, 3, 4] as index (index)}
						<Star
							class={`size-3.5 ${
								index < Math.round(rating) ? 'fill-rating text-rating' : 'text-muted-foreground/40'
							}`}
						/>
					{/each}
				</div>
				<span class="text-xs text-muted-foreground"
					>{formatNumber(rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ({product.ratingCount})</span
				>
			</div>
			<div class="mt-auto flex items-baseline gap-2">
				<span class="text-base font-semibold text-foreground">
					{formatMoney(product.price, product.currency)}
				</span>
				{#if compareAt}
					<span class="text-sm text-muted-foreground line-through">
						{formatMoney(compareAt, product.currency)}
					</span>
				{/if}
			</div>
		</div>
	</a>
	<div
		class={`absolute top-3 z-10 ${
			layout === 'list' ? 'right-3 sm:right-auto sm:left-[157px]' : 'right-3'
		}`}
	>
		<WishlistButton productId={product.id} />
	</div>
</div>
