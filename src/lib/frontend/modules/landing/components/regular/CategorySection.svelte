<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Carousel from '#lib/frontend/components/ui/carousel/index.ts';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';

	const categories = $derived(home.categories);
</script>

<section class="flex w-full flex-col items-center bg-card pt-12 md:pt-24" data-name="Category">
	<div class="flex w-full max-w-[1280px] flex-col gap-6 px-4 sm:gap-8 sm:px-8">
		<div class="flex flex-wrap items-end justify-between gap-4 text-foreground sm:gap-8">
			<h2 class="text-2xl leading-8 font-bold sm:text-3xl sm:leading-9">
				{m.components_shop_by_category()}
			</h2>
			<Button
				variant="link"
				href="/categories"
				class="text-base font-medium text-foreground sm:text-lg"
			>
				{m.common_view_all()}
			</Button>
		</div>

		<Carousel.Root opts={{ align: 'start', dragFree: true }} class="w-full px-10 sm:px-12">
			<Carousel.Content>
				{#each categories as category (category.id)}
					<Carousel.Item class="basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/6">
						<a
							href={`/products?categoryId=${category.id}`}
							class="group flex flex-col items-center gap-4 rounded-xl p-2 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							<div
								class="relative size-24 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-black/5 transition-transform group-hover:scale-105 md:size-[124px]"
							>
								{#if category.imageUrl}
									<img
										src={category.imageUrl}
										alt={category.name}
										loading="lazy"
										class="absolute inset-0 size-full object-cover"
									/>
								{:else}
									<ImagePlaceholder
										class="absolute inset-0 rounded-full"
										variant="ghost"
										label={category.name}
									/>
								{/if}
							</div>
							<div class="flex flex-col items-center gap-0.5 text-center">
								<p
									class="text-base leading-6 font-medium break-words text-foreground sm:text-lg sm:leading-7"
								>
									{category.name}
								</p>
								<p class="text-sm leading-5 text-muted-foreground">
									{m.components_category_grid_products({ count: category.productCount })}
								</p>
							</div>
						</a>
					</Carousel.Item>
				{/each}
			</Carousel.Content>
			<Carousel.Previous class="start-0" />
			<Carousel.Next class="end-0" />
		</Carousel.Root>
	</div>
</section>
