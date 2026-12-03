<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Carousel from '#lib/frontend/components/ui/carousel/index.ts';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';

	const categories = $derived(home.categories);
</script>

<section
	class="flex w-full flex-col items-center bg-card pt-5 pb-5 md:pt-24 md:pb-0"
	data-name="Category"
>
	<div class="flex w-full max-w-[1280px] flex-col gap-3 px-0 md:gap-8 md:px-8">
		<div class="flex items-end justify-between gap-3 text-foreground md:flex-wrap md:gap-8">
			<h2 class="text-lg leading-tight font-bold md:text-3xl md:leading-9">
				{m.components_shop_by_category()}
			</h2>
			<Button
				variant="link"
				href="/categories"
				class="h-auto shrink-0 px-0 text-sm font-medium whitespace-nowrap text-foreground md:h-8 md:px-2.5 md:text-lg"
			>
				{m.common_view_all()}
				<ChevronRightIcon class="size-4 md:hidden" />
			</Button>
		</div>

		<Carousel.Root
			opts={{ align: 'start', dragFree: true }}
			class="-mx-4 w-auto px-0 md:mx-0 md:w-full md:px-12"
		>
			<Carousel.Content class="-ms-3 ps-4 pe-4 md:-ms-4 md:ps-0 md:pe-0">
				{#each categories as category (category.id)}
					<Carousel.Item class="basis-auto ps-3 md:basis-1/4 md:ps-4 lg:basis-1/6">
						<a
							href={`/products?categoryId=${category.id}`}
							class="group flex w-[72px] flex-col items-center gap-2 rounded-xl p-0 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:w-auto md:gap-4 md:p-2"
						>
							<div
								class="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-muted ring-1 ring-black/5 transition-transform group-hover:scale-105 md:size-[124px] md:rounded-full"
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
										class="absolute inset-0 rounded-2xl md:rounded-full max-md:[&_span]:hidden"
										variant="ghost"
										label={category.name}
									/>
								{/if}
							</div>
							<div class="flex w-full flex-col items-center gap-0.5 text-center md:w-auto">
								<p
									class="line-clamp-2 text-xs leading-4 font-medium break-words text-foreground md:line-clamp-none md:text-lg md:leading-7"
								>
									{category.name}
								</p>
								<p class="hidden text-sm leading-5 text-muted-foreground md:block">
									{m.components_category_grid_products({ count: category.productCount })}
								</p>
							</div>
						</a>
					</Carousel.Item>
				{/each}
			</Carousel.Content>
			<Carousel.Previous class="start-0 max-md:hidden" />
			<Carousel.Next class="end-0 max-md:hidden" />
		</Carousel.Root>
	</div>
</section>
