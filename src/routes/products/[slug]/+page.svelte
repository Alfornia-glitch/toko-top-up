<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { formatMoney, formatNumber } from '#lib/frontend/modules/commerce/format.ts';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { LoaderCircle, Minus, Plus, RotateCcw, Star, Truck } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import Seo from '#lib/frontend/components/Seo.svelte';
	import { productMeta } from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import WishlistButton from '#lib/frontend/components/shared/WishlistButton.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import ProductAccountForms from '#lib/frontend/modules/commerce/components/ProductAccountForms.svelte';
	import {
		focusFirstInvalidField,
		selectedProductForm,
		validateAccountForm
	} from '#lib/frontend/modules/commerce/account-form.ts';
	import type {
		ProductPageDetail,
		PublicProductForm
	} from '#lib/frontend/modules/commerce/models.ts';
	import TopupProductPage from '#lib/frontend/modules/commerce/components/TopupProductPage.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import * as Tabs from '#lib/frontend/components/ui/tabs/index.ts';

	let product = $state<ProductPageDetail | null>(null);
	let loading = $state(true);
	let notFound = $state(false);
	let error = $state('');
	let activeImage = $state(0);
	let railEl = $state<HTMLDivElement | null>(null);

	/** Keeps the mobile dot indicator in step with the swipe position. */
	function syncRail() {
		if (!railEl || railEl.clientWidth === 0) return;
		activeImage = Math.round(railEl.scrollLeft / railEl.clientWidth);
	}

	function scrollToImage(index: number) {
		activeImage = index;
		railEl?.scrollTo({ left: index * (railEl.clientWidth ?? 0), behavior: 'smooth' });
	}
	let quantity = $state(1);
	let selectedOptions = $state<Record<string, string>>({});
	/** Account errors show after a failed add to cart, then follow the values as they change. */
	let accountSubmitted = $state(false);

	const slug = $derived((page.params as { slug?: string }).slug);

	onMount(() => {
		checkout.load();
		void load(slug);
	});

	async function load(slug: string | undefined) {
		if (!slug) {
			notFound = true;
			loading = false;
			return;
		}

		loading = true;
		notFound = false;
		error = '';
		product = null;

		try {
			const response = await fetch(`/api/storefront/products/${encodeURIComponent(slug)}`);

			if (response.status === 404) {
				notFound = true;
				return;
			}

			const payload = await response.json().catch(() => ({}));

			if (!response.ok) {
				error = errorMessage(payload, 'storefront_product_load_failed');
				return;
			}

			const data = payload.data as ProductPageDetail;
			product = data;
			activeImage = 0;
			quantity = 1;
			selectedOptions = initialOptions(data);
		} catch (err) {
			error = errorMessage(err, 'storefront_product_load_failed');
		} finally {
			loading = false;
		}
	}

	function initialOptions(data: ProductPageDetail) {
		const initial: Record<string, string> = {};
		const firstVariant = data.variants[0];

		for (const option of data.options) {
			initial[option.name] =
				firstVariant?.optionValuesJson?.[option.name] ?? option.values[0]?.value ?? '';
		}

		return initial;
	}

	function ratingValue(value: number) {
		if (!Number.isFinite(value) || value <= 0) return 0;
		return Math.min(5, value > 5 ? value / 100 : value);
	}

	async function addToCart() {
		if (!selectedVariant || displayStock <= 0) return;

		if (productForm) {
			accountSubmitted = true;
			if (Object.keys(accountErrors).length > 0) {
				await tick();
				focusFirstInvalidField();
				return;
			}
		}

		await cart.add(selectedVariant.id, quantity);
	}

	const rating = $derived(product ? ratingValue(product.ratingAvg) : 0);
	const images = $derived(product?.images ?? []);
	const selectedVariant = $derived.by(() => {
		const current = product;
		if (!current) return null;

		return (
			current.variants.find((variant) => {
				const values = variant.optionValuesJson ?? {};
				return current.options.every(
					(option) =>
						(values[option.name] ?? option.values[0]?.value) === selectedOptions[option.name]
				);
			}) ?? null
		);
	});
	const displayPrice = $derived(selectedVariant?.price ?? product?.price ?? 0);
	const compareAt = $derived.by(() => {
		const value = selectedVariant?.compareAtPrice ?? product?.compareAtPrice ?? null;
		return value && value > displayPrice ? value : null;
	});
	const displayStock = $derived(selectedVariant?.stock ?? 0);
	/** The account form the buyer has selected for this product (the default when none is picked). */
	const productForm = $derived(
		product && product.forms.length > 0
			? selectedProductForm({ productId: product.id, forms: product.forms }, checkout.chosenForm)
			: null
	);
	const accountErrors = $derived(
		accountSubmitted && productForm
			? validateAccountForm(productForm.fields, checkout.formValues[productForm.id] ?? {})
			: {}
	);
</script>

{#if site.storefrontLayout === 'topup'}
	<TopupProductPage {product} {loading} {notFound} {error} onRetry={() => void load(slug)} />
{:else}
	<div
		class="relative flex min-h-screen w-full flex-col items-center bg-background"
		data-name="Shopix - Product Detail"
	>
		{#if product}
			<Seo meta={productMeta(product, site.storeName, site.seo)} />
		{/if}
		<SiteHeader />
		<main class="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-28 sm:py-10 lg:px-8 lg:pb-10">
			{#if loading}
				<div class="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
					<Skeleton class="aspect-square w-full rounded-[14px]" />
					<div class="flex flex-col gap-4">
						<Skeleton class="h-4 w-24" />
						<Skeleton class="h-8 w-3/4" />
						<Skeleton class="h-5 w-40" />
						<Skeleton class="h-10 w-32" />
						<Skeleton class="h-24 w-full" />
						<Skeleton class="h-9 w-full" />
						<Skeleton class="h-9 w-full" />
					</div>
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
							<Button onclick={() => void load(slug)}>{m.common_retry()}</Button>
						</div>
					</Card.Content>
				</Card.Root>
			{:else if product}
				<div class="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
					<div class="flex flex-col gap-4">
						<div class="flex flex-col gap-4 max-lg:-mx-4">
							<div class="relative lg:hidden">
								<div
									bind:this={railEl}
									onscroll={syncRail}
									class="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden"
									data-name="Gallery rail"
								>
									{#if images.length > 0}
										{#each images as image (image.id)}
											<div
												class="aspect-square w-full shrink-0 snap-start overflow-hidden bg-muted"
											>
												<img
													src={image.url}
													alt={image.alt ?? product.name}
													class="size-full object-cover"
												/>
											</div>
										{/each}
									{:else}
										<div class="aspect-square w-full shrink-0 snap-start bg-muted">
											<ImagePlaceholder class="size-full" label={product.name} />
										</div>
									{/if}
								</div>
								{#if images.length > 1}
									<div
										class="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5"
									>
										{#each images as image, index (image.id)}
											<button
												type="button"
												onclick={() => scrollToImage(index)}
												aria-label={m.storefront_product_view_image({
													name: image.alt ?? product.name
												})}
												class={`pointer-events-auto h-1.5 rounded-full transition-all ${
													index === activeImage ? 'w-5 bg-foreground' : 'w-1.5 bg-foreground/30'
												}`}
											></button>
										{/each}
									</div>
								{/if}
							</div>
							<div class="hidden flex-col gap-4 lg:flex">
								<div
									class="relative aspect-square overflow-hidden rounded-[14px] border border-border bg-muted"
								>
									{#if images[activeImage]}
										<img
											src={images[activeImage].url}
											alt={images[activeImage].alt ?? product.name}
											class="size-full object-cover"
										/>
									{:else}
										<ImagePlaceholder class="size-full" label={product.name} />
									{/if}
								</div>
								{#if images.length > 1}
									<div class="flex gap-3 overflow-x-auto pb-1">
										{#each images as image, index (image.id)}
											<button
												type="button"
												onclick={() => (activeImage = index)}
												aria-label={m.storefront_product_view_image({
													name: image.alt ?? product.name
												})}
												class={`relative size-20 shrink-0 overflow-hidden rounded-[10px] border bg-muted transition ${
													index === activeImage
														? 'border-foreground ring-2 ring-foreground/10'
														: 'border-border hover:border-ring'
												}`}
											>
												<img src={image.url} alt="" class="size-full object-cover" loading="lazy" />
											</button>
										{/each}
									</div>
								{/if}
							</div>
						</div>
					</div>

					<div class="flex flex-col gap-4 lg:gap-6">
						<div class="flex flex-col gap-3">
							<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
								{#if product.categoryName}
									<span>{product.categoryName}</span>
									<span aria-hidden="true">/</span>
								{/if}
								{#if product.brandName}
									<span class="font-medium text-foreground">{product.brandName}</span>
								{/if}
							</div>
							<h1 class="text-xl leading-tight font-bold break-words text-foreground sm:text-3xl">
								{product.name}
							</h1>
							<div class="flex flex-wrap items-center gap-2">
								<div class="flex items-center gap-0.5">
									{#each [0, 1, 2, 3, 4] as index (index)}
										<Star
											class={`size-4 ${
												index < Math.round(rating)
													? 'fill-rating text-rating'
													: 'text-muted-foreground/40'
											}`}
										/>
									{/each}
								</div>
								<span class="text-sm text-muted-foreground">
									{m.storefront_product_rating_sold({
										rating: formatNumber(rating, {
											minimumFractionDigits: 1,
											maximumFractionDigits: 1
										}),
										count: formatNumber(product.ratingCount),
										sold: formatNumber(product.soldCount)
									})}
								</span>
							</div>
						</div>

						<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
							<span class="text-xl font-bold text-foreground sm:text-3xl">
								{formatMoney(displayPrice, product.currency)}
							</span>
							{#if compareAt}
								<span class="text-lg text-muted-foreground line-through">
									{formatMoney(compareAt, product.currency)}
								</span>
							{/if}
						</div>

						{#if product.shortDescription}
							<p class="text-sm leading-6 text-muted-foreground">{product.shortDescription}</p>
						{/if}

						<Separator />

						{#if product.options.length > 0}
							<div class="flex flex-col gap-4">
								{#each product.options as option (option.id)}
									<div class="flex flex-col gap-2">
										<span class="text-sm font-medium text-foreground">{option.name}</span>
										<div
											role="group"
											aria-label={option.name}
											class="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 md:hidden [&::-webkit-scrollbar]:hidden"
										>
											{#each option.values as value (value.value)}
												{@const active = selectedOptions[option.name] === value.value}
												<button
													type="button"
													aria-pressed={active}
													onclick={() => (selectedOptions[option.name] = value.value)}
													class={`h-10 shrink-0 rounded-full border px-4 text-sm font-medium ${
														active
															? 'border-foreground bg-foreground text-background'
															: 'border-border bg-card text-foreground'
													}`}
												>
													{value.value}
												</button>
											{/each}
										</div>
										<div class="hidden md:block">
											<Select.Root type="single" bind:value={selectedOptions[option.name]}>
												<Select.Trigger class="w-full justify-between">
													<Select.Value
														placeholder={m.storefront_product_select_option({ name: option.name })}
													/>
												</Select.Trigger>
												<Select.Content>
													{#each option.values as value (value.value)}
														<Select.Item value={value.value} label={value.value}>
															{value.value}
														</Select.Item>
													{/each}
												</Select.Content>
											</Select.Root>
										</div>
									</div>
								{/each}
							</div>
						{/if}

						<div class="flex flex-wrap items-center gap-3">
							{#if displayStock > 10}
								<Badge class="bg-success/10 text-success">{m.storefront_product_in_stock()}</Badge>
							{:else if displayStock > 0}
								<Badge class="bg-warning/10 text-warning"
									>{m.storefront_product_low_stock({ count: displayStock })}</Badge
								>
							{:else}
								<Badge variant="destructive">{m.storefront_product_out_of_stock()}</Badge>
							{/if}
							{#if selectedVariant}
								<span class="text-xs text-muted-foreground"
									>{m.storefront_product_sku({ sku: selectedVariant.sku })}</span
								>
							{:else}
								<span class="text-xs text-muted-foreground"
									>{m.storefront_product_sku({ sku: product.sku })}</span
								>
							{/if}
						</div>

						{#if product.forms.length > 0}
							<section class="flex flex-col gap-4" aria-labelledby="product-account-title">
								<h2 id="product-account-title" class="text-base font-semibold text-foreground">
									{m.storefront_product_account_title()}
								</h2>
								<div class="rounded-[14px] border border-border p-4">
									<ProductAccountForms
										productId={product.id}
										forms={product.forms}
										errors={accountErrors}
										idPrefix="product"
									/>
								</div>
								{#if accountSubmitted && Object.keys(accountErrors).length > 0}
									<p class="text-sm text-destructive" role="alert">
										{m.storefront_product_account_invalid()}
									</p>
								{/if}
							</section>
						{/if}

						<div class="flex flex-wrap items-center gap-3">
							<div
								class="flex items-center gap-2 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-border max-lg:bg-background max-lg:px-4 max-lg:pt-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-lg:shadow-[0_-4px_16px_color-mix(in_oklab,var(--foreground)_10%,transparent)] lg:contents lg:gap-3"
							>
								<div class="flex items-center gap-2">
									<Button
										variant="outline"
										size="icon"
										aria-label={m.storefront_product_decrease_qty()}
										disabled={quantity <= 1}
										onclick={() => (quantity = Math.max(1, quantity - 1))}
									>
										<Minus />
									</Button>
									<Input
										type="number"
										min="1"
										max={Math.max(1, displayStock)}
										bind:value={quantity}
										class="w-14 min-w-0 text-center lg:w-16"
									/>
									<Button
										variant="outline"
										size="icon"
										aria-label={m.storefront_product_increase_qty()}
										disabled={displayStock <= 0 || quantity >= displayStock}
										onclick={() => (quantity = Math.min(Math.max(1, displayStock), quantity + 1))}
									>
										<Plus />
									</Button>
								</div>
								<Button
									size="lg"
									class="h-11 min-w-0 flex-1 px-4 sm:px-6 lg:h-10"
									disabled={displayStock <= 0}
									onclick={addToCart}
								>
									{m.storefront_product_add_to_cart()}
								</Button>
							</div>
							<WishlistButton productId={product.id} label class="max-w-full" />
						</div>

						<div
							class="grid gap-3 rounded-[14px] border border-border bg-primary-foreground p-4 text-sm text-muted-foreground"
						>
							<div class="flex items-start gap-2">
								<Truck class="mt-0.5 size-4 shrink-0 text-foreground" />
								<span>{product.shippingInfo ?? m.storefront_product_default_shipping()}</span>
							</div>
							<div class="flex items-start gap-2">
								<RotateCcw class="mt-0.5 size-4 shrink-0 text-foreground" />
								<span>{product.returnPolicy ?? m.storefront_product_default_returns()}</span>
							</div>
						</div>

						<Tabs.Root value="description" class="w-full">
							<Tabs.List variant="line" class="w-full justify-start gap-6">
								<Tabs.Trigger value="description" class="flex-none"
									>{m.storefront_product_tab_description()}</Tabs.Trigger
								>
								<Tabs.Trigger value="shipping" class="flex-none"
									>{m.storefront_product_tab_shipping()}</Tabs.Trigger
								>
								<Tabs.Trigger value="returns" class="flex-none"
									>{m.storefront_product_tab_returns()}</Tabs.Trigger
								>
							</Tabs.List>
							<Tabs.Content
								value="description"
								class="pt-4 text-sm leading-6 text-muted-foreground"
							>
								{product.description ?? m.storefront_product_no_description()}
							</Tabs.Content>
							<Tabs.Content value="shipping" class="pt-4 text-sm leading-6 text-muted-foreground">
								{product.shippingInfo ?? m.storefront_product_default_shipping()}
							</Tabs.Content>
							<Tabs.Content value="returns" class="pt-4 text-sm leading-6 text-muted-foreground">
								{product.returnPolicy ?? m.storefront_product_default_returns()}
							</Tabs.Content>
						</Tabs.Root>
					</div>
				</div>
			{:else}
				<div class="flex h-64 items-center justify-center">
					<LoaderCircle class="size-6 animate-spin text-muted-foreground" />
				</div>
			{/if}
		</main>
		<SiteFooter />
	</div>
{/if}
