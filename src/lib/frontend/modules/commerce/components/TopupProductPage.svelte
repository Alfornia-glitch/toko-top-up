<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import Seo from '#lib/frontend/components/Seo.svelte';
	import { productMeta } from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import type { ProductPageDetail } from '#lib/frontend/modules/commerce/models.ts';
	import TopupProductContent from '#lib/frontend/modules/commerce/components/TopupProductContent.svelte';

	interface Props {
		product: ProductPageDetail | null;
		loading: boolean;
		notFound: boolean;
		error: string;
		ipaymuAvailable: boolean;
		onRetry: () => void;
	}

	let { product, loading, notFound, error, ipaymuAvailable, onRetry }: Props = $props();
</script>

<div
	class="relative flex min-h-screen w-full flex-col items-center bg-background"
	data-name="Shopix - Product Detail"
>
	{#if product}
		<Seo meta={productMeta(product, site.storeName)} />
	{/if}
	<SiteHeader />
	<main class="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-28 sm:pt-10 lg:px-8 lg:pb-12">
		{#if loading}
			<div class="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" aria-busy="true">
				<div class="flex flex-col gap-4">
					<Skeleton class="h-36 w-full rounded-2xl" />
					<Skeleton class="h-80 w-full rounded-2xl" />
				</div>
				<Skeleton class="h-96 w-full rounded-2xl" />
			</div>
		{:else if notFound}
			<Card.Root class="mx-auto max-w-lg">
				<Card.Content class="flex flex-col items-center gap-4 py-12 text-center">
					<p class="text-lg font-semibold text-foreground">{m.storefront_product_not_found()}</p>
					<p class="text-sm text-muted-foreground">
						{m.storefront_product_not_found_desc()}
					</p>
					<Button href="/products">{m.common_browse_products()}</Button>
				</Card.Content>
			</Card.Root>
		{:else if error}
			<Card.Root class="mx-auto max-w-lg">
				<Card.Content class="flex flex-col items-center gap-4 py-12 text-center">
					<p class="text-sm text-destructive">{error}</p>
					<div class="flex flex-wrap justify-center gap-2">
						<Button variant="outline" href="/products">{m.storefront_product_back()}</Button>
						<Button onclick={onRetry}>{m.common_retry()}</Button>
					</div>
				</Card.Content>
			</Card.Root>
		{:else if product}
			{#key product.id}
				<TopupProductContent {product} {ipaymuAvailable} />
			{/key}
		{/if}
	</main>
	<SiteFooter />
</div>
