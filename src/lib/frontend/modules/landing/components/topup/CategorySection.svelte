<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';

	const categories = $derived(home.categories);
</script>

<section
	class="w-full px-4 py-5 md:px-8 md:py-0"
	data-name="Category"
	aria-labelledby="game-populer"
>
	<div class="mt-0 mb-3 flex items-end justify-between gap-3 md:mt-10 md:mb-4 md:items-center">
		<h3 id="game-populer" class="text-lg leading-tight font-bold md:text-xl md:font-semibold">
			{m.components_landing_category_title()}
		</h3>
		<a
			href="/categories"
			class="flex shrink-0 items-center gap-0.5 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground"
		>
			{m.common_view_all()}
			<ChevronRightIcon class="size-4 md:hidden" />
		</a>
	</div>

	{#if categories.length === 0}
		<p class="text-sm text-muted-foreground">{m.components_landing_category_empty()}</p>
	{:else}
		<div class="grid grid-cols-4 gap-x-2 gap-y-4 md:grid-cols-3 md:gap-4 lg:grid-cols-6">
			{#each categories as category (category.id)}
				<a
					href={`/products?categoryId=${category.id}`}
					class="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<Card.Root
						class="gap-0 overflow-hidden py-0 transition group-hover:-translate-y-0.5 group-hover:border-primary max-md:bg-transparent max-md:ring-0 max-md:group-hover:translate-y-0"
					>
						<div class="relative aspect-square bg-muted">
							{#if category.imageUrl}
								<img
									src={category.imageUrl}
									alt=""
									loading="lazy"
									draggable="false"
									class="absolute inset-0 size-full object-cover"
								/>
							{:else}
								<ImagePlaceholder
									class="absolute inset-0 max-md:[&_span]:hidden"
									variant="ghost"
									label={category.name}
								/>
							{/if}
						</div>
						<div class="px-0.5 pt-1.5 pb-0 md:p-3">
							<p
								class="line-clamp-2 text-xs leading-4 font-medium md:line-clamp-none md:truncate md:text-sm md:leading-5 md:font-semibold"
							>
								{category.name}
							</p>
							<p class="mt-0.5 text-[10px] leading-3 text-muted-foreground md:text-xs md:leading-4">
								{m.components_category_grid_products({ count: category.productCount })}
							</p>
						</div>
					</Card.Root>
				</a>
			{/each}
		</div>
	{/if}
</section>
