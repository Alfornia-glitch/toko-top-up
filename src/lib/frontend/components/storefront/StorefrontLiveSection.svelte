<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ChevronRight } from '@lucide/svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import StorefrontProductCard from '#lib/frontend/components/storefront/StorefrontProductCard.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
</script>

{#if home.featured.length > 0}
	<section class="w-full bg-card py-5 md:py-16" data-name="Storefront Live">
		<div class="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 md:gap-8 lg:gap-12 lg:px-8">
			<div class="flex flex-col gap-3 md:gap-6">
				<div class="flex items-end justify-between gap-3 md:items-center md:gap-4">
					<div>
						<h2
							class="text-lg leading-tight font-bold text-foreground md:text-[30px] md:leading-[36px]"
						>
							{m.components_live_featured_title()}
						</h2>
						<p class="mt-0.5 text-xs text-muted-foreground md:mt-0 md:text-sm">
							{m.components_live_featured_subtitle()}
						</p>
					</div>
					<a
						href="/products?featured=true"
						class="flex shrink-0 items-center gap-0.5 text-sm font-medium whitespace-nowrap text-foreground transition hover:text-muted-foreground md:gap-0"
					>
						{m.common_view_all()}
						<ChevronRight class="size-4 md:hidden" aria-hidden="true" />
					</a>
				</div>
				<div
					class="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 md:m-0 md:grid md:w-full md:snap-none md:grid-cols-2 md:gap-4 md:overflow-visible md:p-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
				>
					{#each home.featured as product (product.id)}
						<div class="w-[156px] shrink-0 snap-start md:w-auto">
							<StorefrontProductCard {product} />
						</div>
					{/each}
				</div>
			</div>

			{#if home.brands.length > 0}
				<div class="flex flex-col gap-3 md:gap-4">
					<h3 class="text-lg leading-tight font-bold text-foreground md:text-xl">
						{m.components_shop_by_brand()}
					</h3>
					<div
						class="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 md:m-0 md:grid md:w-full md:snap-none md:grid-cols-2 md:gap-4 md:overflow-visible md:p-0 lg:grid-cols-6 [&::-webkit-scrollbar]:hidden"
					>
						{#each home.brands as brand (brand.id)}
							<a
								href={`/products?brandId=${brand.id}`}
								class="flex h-10 shrink-0 snap-start items-center justify-center rounded-full border border-border bg-card px-4 text-sm transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)] md:h-20 md:rounded-[14px] md:px-4"
							>
								{#if brand.logoUrl}
									<img
										src={brand.logoUrl}
										alt={brand.name}
										loading="lazy"
										class="max-h-5 w-auto object-contain md:max-h-10"
									/>
								{:else}
									<span class="text-sm font-semibold whitespace-nowrap text-foreground"
										>{brand.name}</span
									>
								{/if}
							</a>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</section>
{/if}
