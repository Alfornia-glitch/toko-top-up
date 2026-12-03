<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount, untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page as appPage } from '$app/state';
	import { ArrowRight, LayoutGrid, List, SlidersHorizontal, X } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import StorefrontProductCard from '#lib/frontend/components/storefront/StorefrontProductCard.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Checkbox } from '#lib/frontend/components/ui/checkbox/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Pagination from '#lib/frontend/components/ui/pagination/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import * as Sheet from '#lib/frontend/components/ui/sheet/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { listProducts } from '#lib/frontend/modules/commerce/products.ts';
	import type { ProductQuery } from '#lib/frontend/modules/commerce/products.ts';
	import type { ProductListResult } from '#lib/frontend/modules/commerce/models.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
	import ProductListingToolbar from '#lib/frontend/pages/ProductListingToolbar.svelte';

	let {
		query = {},
		basePath = '/products',
		lockedCategoryId = undefined,
		showBanner = true,
		before = undefined
	}: {
		query?: ProductQuery;
		basePath?: string;
		/** Category pages pin their category: it stays applied and is hidden from the filters. */
		lockedCategoryId?: string;
		showBanner?: boolean;
		before?: Snippet;
	} = $props();

	type SortValue = NonNullable<ProductQuery['sort']>;

	interface Filters {
		categoryId?: string;
		brandId?: string;
		minPrice?: number;
		maxPrice?: number;
		color?: string;
		sort?: SortValue;
	}

	const SORT_OPTIONS: { value: SortValue; label: () => string }[] = [
		{ value: 'recommended', label: m.storefront_listing_sort_recommended },
		{ value: 'popular', label: m.storefront_listing_sort_popular },
		{ value: 'price_asc', label: m.storefront_listing_sort_price_asc },
		{ value: 'price_desc', label: m.storefront_listing_sort_price_desc },
		{ value: 'newest', label: m.storefront_listing_sort_newest }
	];

	let result = $state<ProductListResult | null>(null);
	let loading = $state(true);
	let error = $state('');
	let filters = $state<Filters>(
		untrack(() => ({
			categoryId: lockedCategoryId ?? query.categoryId,
			brandId: query.brandId,
			minPrice: query.minPrice,
			maxPrice: query.maxPrice,
			color: query.color,
			sort: query.sort
		}))
	);
	let page = $state(untrack(() => query.page ?? 1));
	let minInput = $state(untrack(() => (query.minPrice != null ? String(query.minPrice) : '')));
	let maxInput = $state(untrack(() => (query.maxPrice != null ? String(query.maxPrice) : '')));

	let requestId = 0;

	onMount(() => {
		void home.ensure();
	});

	const banner = $derived(showBanner ? home.banner('promo') : undefined);
	const searchTerm = $derived(query.q?.trim() ?? '');
	const sort = $derived(filters.sort ?? 'recommended');
	const sortLabel = $derived(SORT_OPTIONS.find((option) => option.value === sort)?.label() ?? '');
	const categoryName = $derived(
		result?.facets.categories.find((category) => category.id === filters.categoryId)?.name ??
			home.categories.find((category) => category.id === filters.categoryId)?.name ??
			''
	);
	const brandName = $derived(
		result?.facets.brands.find((brand) => brand.id === filters.brandId)?.name ??
			home.brands.find((brand) => brand.id === filters.brandId)?.name ??
			''
	);
	const heading = $derived(
		searchTerm
			? m.storefront_listing_search_results({ query: searchTerm })
			: categoryName || m.common_products()
	);
	const countLabel = $derived(
		loading
			? m.storefront_listing_loading()
			: m.storefront_listing_total({ count: result?.total ?? 0 })
	);
	const priceLabel = $derived(
		filters.minPrice != null && filters.maxPrice != null
			? `${formatMoney(filters.minPrice)} – ${formatMoney(filters.maxPrice)}`
			: filters.minPrice != null
				? m.storefront_listing_price_from({ price: formatMoney(filters.minPrice) })
				: filters.maxPrice != null
					? m.storefront_listing_price_up_to({ price: formatMoney(filters.maxPrice) })
					: ''
	);
	const hasActiveFilters = $derived(
		Boolean(
			(!lockedCategoryId && filters.categoryId) || filters.brandId || priceLabel || filters.color
		)
	);
	const priceRanges = $derived.by(() => {
		const bounds = result?.facets.price;
		if (!bounds || bounds.max <= bounds.min) return [];
		const step = (bounds.max - bounds.min) / 4;
		return Array.from({ length: 4 }, (_, index) => ({
			min: Math.round(bounds.min + step * index),
			max: index === 3 ? bounds.max : Math.round(bounds.min + step * (index + 1))
		}));
	});

	function currentSearch(overrides: Record<string, string | number | null | undefined> = {}) {
		const params = new URLSearchParams(appPage.url.search);
		const values: Record<string, string | number | null | undefined> = {
			categoryId: lockedCategoryId ? null : filters.categoryId,
			brandId: filters.brandId,
			minPrice: filters.minPrice,
			maxPrice: filters.maxPrice,
			color: filters.color,
			sort: filters.sort && filters.sort !== 'recommended' ? filters.sort : null,
			page: page > 1 ? page : null,
			...overrides
		};

		for (const [key, value] of Object.entries(values)) {
			if (value === null || value === undefined || value === '') params.delete(key);
			else params.set(key, String(value));
		}

		return params.toString();
	}

	function syncUrl(overrides: Record<string, string | number | null | undefined> = {}) {
		const search = currentSearch(overrides);
		void goto(`${basePath}${search ? `?${search}` : ''}`, { replace: true, reset: false });
	}

	function viewHref(list: boolean) {
		const search = currentSearch({ view: list ? 'list' : null });
		return `${basePath}${search ? `?${search}` : ''}`;
	}

	function selectCategory(id: string) {
		filters.categoryId = filters.categoryId === id ? undefined : id;
		page = 1;
		syncUrl({ categoryId: filters.categoryId ?? null, page: null });
	}

	function selectBrand(id: string) {
		filters.brandId = filters.brandId === id ? undefined : id;
		page = 1;
		syncUrl({ brandId: filters.brandId ?? null, page: null });
	}

	function selectColor(color: string) {
		filters.color = filters.color === color ? undefined : color;
		page = 1;
		syncUrl({ color: filters.color ?? null, page: null });
	}

	function changeSort(next: SortValue) {
		filters.sort = next;
		page = 1;
		syncUrl({ sort: next === 'recommended' ? null : next, page: null });
	}

	function parsePrice(value: string) {
		if (value.trim() === '') return undefined;
		const parsed = Math.round(Number(value));
		return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
	}

	function applyPrice(event?: SubmitEvent) {
		event?.preventDefault();
		filters.minPrice = parsePrice(minInput);
		filters.maxPrice = parsePrice(maxInput);
		page = 1;
		syncUrl({ minPrice: filters.minPrice ?? null, maxPrice: filters.maxPrice ?? null, page: null });
	}

	function applyRange(min: number, max: number) {
		minInput = String(min);
		maxInput = String(max);
		applyPrice();
	}

	function clearPrice() {
		minInput = '';
		maxInput = '';
		applyPrice();
	}

	function clearAll() {
		filters.categoryId = lockedCategoryId;
		filters.brandId = undefined;
		filters.color = undefined;
		filters.minPrice = undefined;
		filters.maxPrice = undefined;
		minInput = '';
		maxInput = '';
		page = 1;
		syncUrl({
			categoryId: null,
			brandId: null,
			minPrice: null,
			maxPrice: null,
			color: null,
			page: null
		});
	}

	function selectPage(next: number) {
		if (next === page) return;
		page = next;
		syncUrl({ page: next > 1 ? next : null });
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	async function loadProducts() {
		const request = ++requestId;
		loading = true;
		error = '';

		try {
			const response = await listProducts({
				...query,
				page,
				...filters,
				categoryId: lockedCategoryId ?? filters.categoryId
			});
			if (request !== requestId) return;
			result = response;
		} catch (cause) {
			if (request !== requestId) return;
			result = null;
			error = errorMessage(cause, 'storefront_listing_load_failed');
		} finally {
			if (request === requestId) loading = false;
		}
	}

	$effect(() => {
		void loadProducts();
	});
</script>

{#snippet filterSection(title: string, body: Snippet)}
	<div class="flex flex-col gap-3">
		<h3 class="text-sm font-semibold text-foreground">{title}</h3>
		{@render body()}
	</div>
{/snippet}

{#snippet categoryOptions()}
	<div class="flex flex-col gap-0.5">
		{#each result?.facets.categories ?? [] as category (category.id)}
			{@const active = filters.categoryId === category.id}
			<button
				type="button"
				aria-pressed={active}
				class="flex h-9 items-center rounded-lg px-2.5 text-left text-sm transition-colors {active
					? 'bg-primary/10 font-medium text-primary'
					: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
				onclick={() => selectCategory(category.id)}
			>
				{category.name}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet brandOptions()}
	<div class="flex flex-col gap-2.5">
		{#each result?.facets.brands ?? [] as brand (brand.id)}
			<label class="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
				<Checkbox
					checked={filters.brandId === brand.id}
					onCheckedChange={() => selectBrand(brand.id)}
				/>
				{brand.name}
			</label>
		{/each}
	</div>
{/snippet}

{#snippet priceOptions()}
	<form class="flex flex-col gap-3" onsubmit={applyPrice}>
		<div class="flex items-center gap-2">
			<Input
				type="number"
				min="0"
				inputmode="numeric"
				aria-label={m.storefront_listing_min()}
				placeholder={m.storefront_listing_min()}
				bind:value={minInput}
			/>
			<span class="text-muted-foreground" aria-hidden="true">–</span>
			<Input
				type="number"
				min="0"
				inputmode="numeric"
				aria-label={m.storefront_listing_max()}
				placeholder={m.storefront_listing_max()}
				bind:value={maxInput}
			/>
		</div>
		<Button type="submit" variant="outline" size="sm" class="w-full">{m.common_apply()}</Button>
		{#if priceRanges.length > 0}
			<div class="flex flex-wrap gap-1.5">
				{#each priceRanges as range, index (index)}
					{@const active = filters.minPrice === range.min && filters.maxPrice === range.max}
					<button
						type="button"
						aria-pressed={active}
						class="rounded-full border px-2.5 py-1 text-xs transition-colors {active
							? 'border-primary bg-primary text-primary-foreground'
							: 'border-border text-muted-foreground hover:text-foreground'}"
						onclick={() => applyRange(range.min, range.max)}
					>
						{formatMoney(range.min)} – {formatMoney(range.max)}
					</button>
				{/each}
			</div>
		{/if}
	</form>
{/snippet}

{#snippet colorOptions()}
	<div class="flex flex-wrap gap-1.5">
		{#each result?.facets.colors ?? [] as color (color)}
			{@const active = filters.color === color}
			<button
				type="button"
				aria-pressed={active}
				class="inline-flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1.5 text-xs transition-colors {active
					? 'border-primary bg-primary/10 text-primary'
					: 'border-border text-muted-foreground hover:text-foreground'}"
				onclick={() => selectColor(color)}
			>
				<span
					class="size-3.5 rounded-full border border-foreground/15"
					style="background-color: {color.toLowerCase()}"
					aria-hidden="true"
				></span>
				{color}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet filterPanel()}
	<div class="flex flex-col gap-5">
		<div class="flex items-center justify-between">
			<h2 class="text-base font-semibold text-foreground">{m.common_filters()}</h2>
			{#if hasActiveFilters}
				<Button variant="link" size="sm" class="h-auto px-0 text-destructive" onclick={clearAll}>
					{m.common_clear()}
				</Button>
			{/if}
		</div>
		{#if !lockedCategoryId && (result?.facets.categories.length ?? 0) > 0}
			<Separator />
			{@render filterSection(m.common_category(), categoryOptions)}
		{/if}
		{#if (result?.facets.brands.length ?? 0) > 0}
			<Separator />
			{@render filterSection(m.common_brand(), brandOptions)}
		{/if}
		<Separator />
		{@render filterSection(m.common_price(), priceOptions)}
		{#if (result?.facets.colors.length ?? 0) > 0}
			<Separator />
			{@render filterSection(m.storefront_listing_color(), colorOptions)}
		{/if}
	</div>
{/snippet}

{#snippet activeChip(label: string, onRemove: () => void)}
	<Badge variant="secondary" class="h-7 gap-1 rounded-full pr-1 pl-3 text-xs">
		{label}
		<button
			type="button"
			class="flex size-5 items-center justify-center rounded-full hover:bg-foreground/10"
			aria-label={`${m.common_clear()} ${label}`}
			onclick={onRemove}
		>
			<X class="size-3" />
		</button>
	</Badge>
{/snippet}

<div class="relative flex min-h-screen w-full flex-col items-center bg-background">
	<SiteHeader />
	{@render before?.()}

	{#if banner}
		<section class="w-full max-w-[1280px] px-4 pt-4 md:px-8 md:pt-8">
			<Card.Root
				class="group relative h-[180px] gap-0 rounded-2xl py-0 ring-0 md:h-[280px] {banner.imageUrl
					? 'bg-black text-white'
					: 'bg-muted text-foreground'}"
			>
				{#if banner.imageUrl}
					<picture>
						{#if banner.mobileImageUrl}
							<source media="(max-width: 767px)" srcset={banner.mobileImageUrl} />
						{/if}
						<img
							src={banner.imageUrl}
							alt={banner.title}
							class="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
						/>
					</picture>
					<div
						class="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent"
						aria-hidden="true"
					></div>
				{:else}
					<ImagePlaceholder class="absolute inset-0" label={banner.title} />
				{/if}
				<div
					class="relative my-auto flex max-w-[65%] flex-col items-start gap-2 p-5 md:max-w-xl md:gap-3 md:p-10"
				>
					<p class="text-xl leading-tight font-bold tracking-tight md:text-4xl">{banner.title}</p>
					{#if banner.subtitle}
						<p
							class="line-clamp-2 text-xs md:text-base {banner.imageUrl
								? 'text-white/80'
								: 'text-muted-foreground'}"
						>
							{banner.subtitle}
						</p>
					{/if}
					{#if banner.ctaLabel && banner.ctaUrl}
						<Button
							href={banner.ctaUrl}
							variant={banner.imageUrl ? 'secondary' : 'default'}
							class="mt-1 px-3 md:h-9 md:px-4"
						>
							{banner.ctaLabel}
							<ArrowRight data-icon="inline-end" />
						</Button>
					{/if}
				</div>
			</Card.Root>
		</section>
	{/if}

	<div
		class="flex w-full max-w-[1280px] flex-col gap-4 px-4 pt-4 pb-12 md:px-8 md:pt-8 md:pb-16 lg:flex-row lg:items-start lg:gap-8"
	>
		<aside class="hidden lg:sticky lg:top-24 lg:block lg:w-64 lg:shrink-0">
			<Card.Root class="px-5 py-5">
				{@render filterPanel()}
			</Card.Root>
		</aside>

		<div class="flex min-w-0 flex-1 flex-col gap-4 md:gap-6">
			<div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
				<div class="flex min-w-0 flex-col gap-1">
					{#if !lockedCategoryId}
						<h1 class="text-xl leading-tight font-bold tracking-tight text-foreground md:text-3xl">
							{heading}
						</h1>
					{/if}
					<p class="text-sm text-muted-foreground">{countLabel}</p>
				</div>
				<div class="hidden shrink-0 items-center gap-2 md:flex">
					<Sheet.Root>
						<Sheet.Trigger>
							{#snippet child({ props })}
								<Button variant="outline" class="h-9 gap-2 px-3 lg:hidden" {...props}>
									<SlidersHorizontal />
									{m.common_filters()}
								</Button>
							{/snippet}
						</Sheet.Trigger>
						<Sheet.Content side="left" class="w-full overflow-y-auto p-5 sm:max-w-sm">
							<Sheet.Header class="sr-only">
								<Sheet.Title>{m.common_filters()}</Sheet.Title>
							</Sheet.Header>
							{@render filterPanel()}
						</Sheet.Content>
					</Sheet.Root>

					<div class="ms-auto flex items-center gap-2">
						<div class="flex h-9 items-center gap-0.5 rounded-lg border bg-background p-0.5">
							<a
								href={viewHref(false)}
								aria-label={m.storefront_listing_view_grid()}
								aria-current="page"
								class="flex size-8 items-center justify-center rounded-md bg-muted"
							>
								<LayoutGrid class="size-4" aria-hidden="true" />
							</a>
							<a
								href={viewHref(true)}
								aria-label={m.storefront_listing_view_list()}
								class="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
							>
								<List class="size-4" aria-hidden="true" />
							</a>
						</div>
						<Select.Root
							type="single"
							value={sort}
							onValueChange={(value) => changeSort(value as SortValue)}
						>
							<Select.Trigger class="h-9 w-56" aria-label={m.common_sort()}>
								{sortLabel}
							</Select.Trigger>
							<Select.Content align="end">
								{#each SORT_OPTIONS as option (option.value)}
									<Select.Item value={option.value} label={option.label()}>
										{option.label()}
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</div>
				</div>
			</div>

			<ProductListingToolbar
				{sort}
				isList={false}
				gridHref={viewHref(false)}
				listHref={viewHref(true)}
				onSort={changeSort}
				filters={filterPanel}
			/>

			{#if hasActiveFilters}
				<div
					class="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden"
				>
					{#if !lockedCategoryId && filters.categoryId && categoryName}
						{@render activeChip(categoryName, () => selectCategory(filters.categoryId ?? ''))}
					{/if}
					{#if filters.brandId && brandName}
						{@render activeChip(brandName, () => selectBrand(filters.brandId ?? ''))}
					{/if}
					{#if priceLabel}
						{@render activeChip(priceLabel, clearPrice)}
					{/if}
					{#if filters.color}
						{@render activeChip(filters.color, () => selectColor(filters.color ?? ''))}
					{/if}
				</div>
			{/if}

			{#if loading}
				<div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
					{#each [0, 1, 2, 3, 4, 5] as skeleton (skeleton)}
						<Skeleton class="h-[300px] w-full rounded-xl md:h-[420px]" />
					{/each}
				</div>
			{:else if error}
				<Card.Root class="items-center gap-3 py-12 text-center">
					<p class="text-sm text-destructive">{error}</p>
					<Button variant="outline" onclick={() => void loadProducts()}>{m.common_retry()}</Button>
				</Card.Root>
			{:else if result && result.data.length === 0}
				<Card.Root class="items-center gap-3 py-12 text-center">
					<p class="text-sm text-muted-foreground">{m.storefront_listing_empty()}</p>
					{#if hasActiveFilters}
						<Button variant="outline" onclick={clearAll}>{m.common_clear()}</Button>
					{/if}
				</Card.Root>
			{:else if result}
				<div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
					{#each result.data as product (product.id)}
						<StorefrontProductCard {product} />
					{/each}
				</div>
				{#if result.total > result.pageSize}
					<Pagination.Root
						count={result.total}
						perPage={result.pageSize}
						{page}
						onPageChange={selectPage}
						class="pt-2"
					>
						{#snippet children({ pages, currentPage })}
							<Pagination.Content>
								<Pagination.Item>
									<Pagination.Previous />
								</Pagination.Item>
								{#each pages as entry (entry.key)}
									{#if entry.type === 'ellipsis'}
										<Pagination.Item>
											<Pagination.Ellipsis />
										</Pagination.Item>
									{:else}
										<Pagination.Item>
											<Pagination.Link page={entry} isActive={currentPage === entry.value}>
												{entry.value}
											</Pagination.Link>
										</Pagination.Item>
									{/if}
								{/each}
								<Pagination.Item>
									<Pagination.Next />
								</Pagination.Item>
							</Pagination.Content>
						{/snippet}
					</Pagination.Root>
				{/if}
			{/if}
		</div>
	</div>
	<SiteFooter />
</div>
