<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount } from 'svelte';
	import { ArrowRight } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import ProductCarousel from '#lib/frontend/components/storefront/ProductCarousel.svelte';
	import DealCountdown from '#lib/frontend/components/storefront/DealCountdown.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
	import { discountPercent, formatMoney } from '#lib/frontend/modules/commerce/format.ts';

	const categoryBanners = $derived(home.banners.filter((banner) => banner.key === 'category'));
	const rootCategories = $derived(home.categories.filter((category) => category.parentId === null));
	const firstDeal = $derived(home.deals[0]);
	const remainingDeals = $derived(home.deals.slice(1));

	onMount(() => {
		void home.ensure();
	});
</script>

<div
	class="relative flex size-full flex-col content-stretch items-center bg-card"
	data-name="Category"
>
	<SiteHeader />

	{#if categoryBanners.length > 1}
		<section
			class="relative flex w-full max-w-[1440px] shrink-0 content-stretch items-center justify-center py-5 md:py-[56px]"
			data-name="Hero"
		>
			<div
				class="grid w-full max-w-[1280px] grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-[32px] lg:grid-cols-3"
			>
				{#each categoryBanners as banner (banner.id)}
					<a
						href={banner.ctaUrl ?? '/products'}
						class="group relative flex min-h-[160px] flex-col justify-end overflow-clip rounded-[16px] bg-primary p-4 text-primary-foreground md:min-h-[240px] md:rounded-[8px] md:p-[24px]"
						data-name="Card"
					>
						{#if banner.imageUrl}
							<img
								src={banner.imageUrl}
								alt={banner.title}
								loading="lazy"
								class="pointer-events-none absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-105"
							/>
							<div class="pointer-events-none absolute inset-0 bg-black/40"></div>
						{:else}
							<ImagePlaceholder variant="dark" class="pointer-events-none absolute inset-0" />
						{/if}
						<div class="relative flex flex-col gap-[8px]">
							<p
								class="font-['Geist:Bold'] text-lg leading-tight font-bold md:text-[24px] md:leading-[32px]"
							>
								{banner.title}
							</p>
							{#if banner.subtitle}
								<p class="font-['Geist:Regular'] text-[16px] leading-[24px]">
									{banner.subtitle}
								</p>
							{/if}
							{#if banner.ctaLabel}
								<span
									class="mt-[8px] inline-flex w-fit items-center gap-[6px] rounded-[10px] bg-muted px-[16px] py-[8px] font-['Geist:Medium'] text-[14px] leading-[20px] font-medium text-primary"
								>
									{banner.ctaLabel}
									<ArrowRight class="size-[16px]" />
								</span>
							{/if}
						</div>
					</a>
				{/each}
			</div>
		</section>
	{/if}

	{#each rootCategories as root (root.id)}
		{@const children = home.categories.filter((category) => category.parentId === root.id)}
		{@const cards = children.length > 0 ? children : [root]}
		<section
			class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center py-5 md:py-[56px]"
			data-name="Product category"
		>
			<div
				class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-start gap-[24px] overflow-clip px-4 md:px-[32px]"
				data-name="Flex Vertical"
			>
				<div
					class="relative flex w-full shrink-0 content-stretch items-start justify-between gap-[16px]"
					data-name="Flex Horizontal"
				>
					<h2
						class="relative min-w-0 flex-[1_0_0] font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:text-[30px] md:leading-[36px]"
					>
						{root.name}
					</h2>
					<a
						href={`/products?categoryId=${root.id}`}
						class="shrink-0 font-['Geist:Medium'] text-sm leading-5 font-medium whitespace-nowrap text-foreground transition hover:text-muted-foreground md:text-[18px] md:leading-[28px]"
					>
						{m.common_view_all()}
					</a>
				</div>
				<div
					class="relative grid w-full shrink-0 grid-cols-3 content-stretch items-start gap-2 md:grid-cols-2 md:gap-4 lg:grid-cols-4"
					data-name="Flex Horizontal"
				>
					{#each cards as category (category.id)}
						<a
							href={`/products?categoryId=${category.id}`}
							class="group flex flex-col overflow-hidden rounded-xl bg-card pb-2 shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)] md:rounded-[14px] md:pb-[16px]"
							data-name="Categories Card"
						>
							<div
								class="relative aspect-square w-full overflow-hidden bg-muted"
								data-name="card-header"
							>
								{#if category.imageUrl}
									<img
										src={category.imageUrl}
										alt={category.name}
										loading="lazy"
										class="size-full object-cover transition duration-300 group-hover:scale-105"
									/>
								{:else}
									<ImagePlaceholder class="size-full" label={category.name} />
								{/if}
							</div>
							<div
								class="flex w-full flex-col gap-1 px-2 pt-2 md:gap-[4px] md:px-[16px] md:pt-[16px]"
								data-name="card-body"
							>
								<p
									class="font-['Geist:SemiBold'] text-xs leading-4 font-semibold [word-break:break-word] text-foreground md:text-[18px] md:leading-[28px]"
								>
									{category.name}
								</p>
								<p class="hidden text-[14px] leading-[20px] text-muted-foreground md:block">
									{m.storefront_categories_products_count({ count: category.productCount })}
								</p>
							</div>
						</a>
					{/each}
				</div>
			</div>
		</section>
	{/each}

	{#if home.brands.length > 0}
		<section
			class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center py-5 md:py-[56px]"
			data-name="Product category"
		>
			<div
				class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-center justify-center gap-8 overflow-clip px-4 md:gap-[32px] md:px-[32px]"
				data-name="Flex Vertical"
			>
				<div
					class="relative flex w-full shrink-0 content-stretch items-start justify-between"
					data-name="Flex Horizontal"
				>
					<h2
						class="relative min-w-0 flex-[1_0_0] font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:text-[30px] md:leading-[36px]"
					>
						{m.storefront_categories_brands_title()}
					</h2>
				</div>
				<div
					class="relative grid w-full shrink-0 grid-cols-2 content-stretch items-start gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5"
					data-name="Flex Horizontal"
				>
					{#each home.brands as brand (brand.id)}
						<a
							href={`/products?brandId=${brand.id}`}
							class="group flex flex-col items-center gap-[12px] rounded-[14px] bg-card px-[16px] py-[24px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)]"
							data-name="Categories Card"
						>
							<div class="flex h-[64px] w-full items-center justify-center" data-name="card-header">
								{#if brand.logoUrl}
									<img
										src={brand.logoUrl}
										alt={brand.name}
										loading="lazy"
										class="max-h-[56px] max-w-[140px] object-contain"
									/>
								{:else}
									<span
										class="font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold text-foreground"
									>
										{brand.name}
									</span>
								{/if}
							</div>
							<div class="flex w-full flex-col items-center" data-name="card-body">
								<p
									class="text-center font-['Geist:Medium'] text-[14px] leading-[20px] text-foreground"
								>
									{brand.name}
								</p>
							</div>
						</a>
					{/each}
				</div>
			</div>
		</section>
	{/if}

	{#if firstDeal}
		{@const discount = discountPercent(firstDeal.price, firstDeal.compareAtPrice)}
		<section
			class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center py-5 md:py-[56px]"
			data-name="Feature"
		>
			<div
				class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-center justify-center gap-[32px] px-4 md:px-[32px]"
				data-name="Flex Vertical"
			>
				<div
					class="relative flex w-full shrink-0 content-stretch items-center justify-between gap-[16px]"
					data-name="Flex Horizontal"
				>
					<h2
						class="relative min-w-0 flex-[1_0_0] font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:text-[30px] md:leading-[36px]"
					>
						{m.storefront_categories_deals_title()}
					</h2>
					<a
						href="/products?deal=true"
						class="shrink-0 font-['Geist:Medium'] text-sm leading-5 font-medium whitespace-nowrap text-foreground transition hover:text-muted-foreground md:text-[18px] md:leading-[28px]"
					>
						{m.common_view_all()}
					</a>
				</div>
				<div
					class="relative flex w-full shrink-0 overflow-clip rounded-[14px] bg-primary"
					data-name="Card"
				>
					{#if firstDeal.imageUrl}
						<img
							loading="lazy"
							decoding="async"
							src={firstDeal.imageUrl}
							alt={firstDeal.name}
							class="pointer-events-none absolute inset-0 size-full object-cover"
						/>
						<div class="pointer-events-none absolute inset-0 bg-black/50"></div>
					{:else}
						<ImagePlaceholder variant="dark" class="pointer-events-none absolute inset-0" />
					{/if}
					<div
						class="relative flex w-full flex-col gap-4 px-4 py-6 text-white sm:px-6 lg:max-w-[640px]"
					>
						<div class="flex flex-col gap-[8px]">
							{#if firstDeal.brandName}
								<p class="text-[14px] leading-[20px] tracking-wide text-white/70 uppercase">
									{firstDeal.brandName}
								</p>
							{/if}
							<p
								class="font-['Geist:Bold'] text-2xl leading-8 font-bold md:text-[36px] md:leading-[40px]"
							>
								{firstDeal.name}
							</p>
							{#if firstDeal.shortDescription}
								<p class="font-['Geist:Regular'] text-[18px] leading-[28px]">
									{firstDeal.shortDescription}
								</p>
							{/if}
						</div>
						<div class="flex flex-wrap items-baseline gap-[8px]">
							<span class="text-[24px] leading-[32px] font-semibold">
								{formatMoney(firstDeal.price, firstDeal.currency)}
							</span>
							{#if firstDeal.compareAtPrice && firstDeal.compareAtPrice > firstDeal.price}
								<span class="text-[18px] leading-[28px] text-white/70 line-through">
									{formatMoney(firstDeal.compareAtPrice, firstDeal.currency)}
								</span>
								<span
									class="rounded-full bg-destructive px-[10px] py-[2px] text-[14px] leading-[20px] font-medium"
								>
									-{discount}%
								</span>
							{/if}
						</div>
						<div class="flex w-full max-w-[420px] flex-col gap-[8px]" data-name="Flex Vertical">
							<p class="font-['Geist:SemiBold'] text-[16px] leading-[24px] font-semibold">
								{m.storefront_categories_offer_expires()}
							</p>
							<DealCountdown endsAt={firstDeal.dealEndsAt} />
						</div>
						<a
							href={`/products/${firstDeal.slug}`}
							class="flex w-fit items-center justify-center gap-[6px] overflow-clip rounded-[10px] bg-destructive px-[16px] py-[8px] text-white"
							data-name="Solid Button"
						>
							<span
								class="font-['Geist:Medium'] text-[14px] leading-[20px] font-medium whitespace-nowrap"
							>
								{m.storefront_categories_shop_now()}
							</span>
							<ArrowRight class="size-[16px]" />
						</a>
					</div>
				</div>
			</div>
		</section>
	{/if}

	{#if remainingDeals.length > 0}
		<ProductCarousel
			title={m.storefront_categories_deals_title()}
			products={remainingDeals}
			viewAllHref="/products?deal=true"
		/>
	{/if}

	<ProductCarousel
		title={m.storefront_categories_new_arrivals()}
		products={home.newArrivals}
		viewAllHref="/products?newArrival=true"
	/>

	{#if home.popular.length > 0}
		<ProductCarousel
			title={m.storefront_categories_popular()}
			products={home.popular}
			viewAllHref="/products?sort=popular"
		/>
	{/if}

	<SiteFooter />
</div>
