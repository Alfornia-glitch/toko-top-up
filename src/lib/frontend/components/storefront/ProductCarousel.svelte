<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ChevronRight } from '@lucide/svelte';
	import StorefrontProductCard, {
		type StorefrontProduct
	} from '#lib/frontend/components/storefront/StorefrontProductCard.svelte';

	let {
		title,
		products,
		viewAllHref,
		emptyLabel = m.components_product_carousel_empty()
	}: {
		title: string;
		products: StorefrontProduct[];
		viewAllHref?: string;
		emptyLabel?: string;
	} = $props();
</script>

<div
	class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center bg-card py-5 md:py-[96px]"
	data-name="Product list"
>
	<div
		class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-center justify-center gap-3 px-4 md:gap-[32px] md:px-[32px]"
		data-name="Flex Vertical"
	>
		<div
			class="relative flex w-full shrink-0 content-stretch items-end justify-between gap-3 md:items-center md:gap-[16px]"
			data-name="Flex Horizontal"
		>
			<p
				class="relative min-w-0 flex-[1_0_0] font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:text-[30px] md:leading-[36px]"
			>
				{title}
			</p>
			{#if viewAllHref}
				<a
					href={viewAllHref}
					class="relative flex shrink-0 items-center gap-0.5 font-['Geist:Medium'] text-sm leading-normal font-medium whitespace-nowrap text-foreground transition hover:text-muted-foreground md:gap-0 md:text-[18px] md:leading-[28px]"
				>
					{m.common_view_all()}
					<ChevronRight class="size-4 md:hidden" aria-hidden="true" />
				</a>
			{/if}
		</div>
		{#if products.length === 0}
			<p
				class="relative w-full shrink-0 text-center text-[16px] leading-[24px] text-muted-foreground"
			>
				{emptyLabel}
			</p>
		{:else}
			<div
				class="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 md:m-0 md:grid md:w-full md:snap-none md:grid-cols-2 md:gap-4 md:overflow-visible md:p-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
			>
				{#each products as product (product.id)}
					<div class="w-[156px] shrink-0 snap-start md:w-auto">
						<StorefrontProductCard {product} />
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
