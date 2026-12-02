<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowRight, ChevronDown, Minus, Plus, ShoppingCart, Tag, Trash2 } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import CheckoutSteps from '#lib/frontend/modules/commerce/components/CheckoutSteps.svelte';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import { cartForms } from '#lib/frontend/modules/commerce/cart-forms.svelte.ts';

	let couponCode = $state('');
	let couponError = $state('');
	// Mobile only: the coupon field and the summary details fold away. Desktop always shows both.
	let couponOpen = $state(false);
	let summaryOpen = $state(false);
	const couponExpanded = $derived(couponOpen || couponError !== '' || !!cart.cart?.coupon);

	// Product forms follow the cart lines, so reload them whenever the products change.
	const productKey = $derived(cart.items.map((item) => item.productId).join('|'));

	onMount(() => {
		checkout.load();
		void cart.refresh();
		void site.ensure();
	});

	$effect(() => {
		void productKey;
		void cartForms.load();
	});

	const isTopup = $derived(site.storefrontLayout === 'topup');
	// Top-up always asks for account details; a regular store asks only when a product has forms.
	const nextStep = $derived(
		isTopup || cartForms.needed ? '/checkout/account' : '/checkout/address'
	);

	const discountAmount = $derived(cart.discount > 0 ? -cart.discount : 0);
	const shipping = $derived(cart.cart?.shipping ?? 0);
	const shippingLabel = $derived(
		shipping > 0
			? formatMoney(shipping, cart.currency)
			: isTopup
				? formatMoney(0, cart.currency)
				: m.cart_calculated_at_checkout()
	);

	async function applyCoupon() {
		const code = couponCode.trim();

		if (!code) {
			couponError = m.cart_coupon_required();
			return;
		}

		couponError = '';
		await cart.applyCoupon(code);

		if (cart.error) {
			couponError = cart.error;
		} else {
			couponCode = '';
		}
	}
</script>

<div
	class="relative flex size-full flex-col content-stretch items-center bg-background"
	data-name="Shopix - Cart"
>
	<SiteHeader />
	<div class="flex w-full flex-col items-center bg-card pb-28 md:py-14">
		<main class="mx-auto w-full max-w-[1280px] px-4 sm:px-8">
			<div class="flex flex-col gap-1 pt-4 pb-3 md:p-0">
				<h1 class="text-xl font-bold tracking-tight text-foreground md:text-3xl md:font-semibold">
					{m.cart_title()}
				</h1>
				<p class="text-sm text-muted-foreground" aria-live="polite">
					{m.cart_items_in_cart({ count: cart.count })}
				</p>
			</div>

			<CheckoutSteps current="cart" />

			{#if cart.loading && !cart.cart}
				<div
					class="mt-5 grid grid-cols-1 gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
					aria-busy="true"
					aria-live="polite"
				>
					<div class="flex flex-col gap-3 md:gap-4">
						<Skeleton class="h-11 w-full rounded-lg" />
						<Skeleton class="h-28 w-full rounded-xl md:h-40" />
						<Skeleton class="h-28 w-full rounded-xl md:h-40" />
					</div>
					<Skeleton class="h-96 w-full rounded-xl" />
				</div>
			{:else}
				{#if cart.error}
					<div
						class="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive md:mt-6"
						role="alert"
					>
						{cart.error}
					</div>
				{/if}

				<div
					class="mt-5 grid grid-cols-1 gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
				>
					<div class="flex min-w-0 flex-col gap-3 md:gap-4">
						<Button
							variant="outline"
							href="/products"
							class="h-11 w-full justify-between px-4 text-sm"
						>
							<span class="font-medium">{m.cart_add_more()}</span>
							<ArrowRight class="size-4" />
						</Button>

						{#if cart.items.length === 0}
							<Card.Root>
								<Card.Content class="flex flex-col items-center gap-4 py-8 text-center md:py-12">
									<div class="flex size-14 items-center justify-center rounded-full bg-muted">
										<ShoppingCart class="size-7 text-muted-foreground" />
									</div>
									<div class="flex flex-col gap-1">
										<Card.Title class="text-lg">{m.cart_empty_title()}</Card.Title>
										<Card.Description>
											{m.cart_empty_description()}
										</Card.Description>
									</div>
									<div
										class="flex w-full flex-col items-stretch gap-2 md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-center"
									>
										<Button href="/products" class="w-full md:w-auto"
											>{m.common_browse_products()}</Button
										>
										<Button variant="outline" href="/cart/empty" class="w-full md:w-auto"
											>{m.cart_view_empty()}</Button
										>
									</div>
								</Card.Content>
							</Card.Root>
						{:else}
							<div class="flex flex-col gap-3 md:gap-4">
								{#each cart.items as item (item.id)}
									<Card.Root class="[--card-spacing:--spacing(3)] md:[--card-spacing:--spacing(4)]">
										<Card.Content class="flex gap-3 md:gap-5">
											<div
												class="relative size-18 shrink-0 overflow-hidden rounded-lg bg-muted md:size-32"
											>
												{#if item.imageUrl}
													<img
														src={item.imageUrl}
														alt={item.productName}
														loading="lazy"
														class="size-full object-contain p-1.5"
													/>
												{:else}
													<ImagePlaceholder class="size-full" label={item.productName} />
												{/if}
											</div>

											<div class="flex min-w-0 flex-1 flex-col gap-1.5 md:gap-2">
												<div class="flex items-start justify-between gap-2 md:gap-3">
													<div class="flex min-w-0 flex-col gap-0.5">
														{#if item.brandName}
															<span
																class="hidden text-[11px] font-medium tracking-wide text-muted-foreground uppercase md:block"
															>
																{item.brandName}
															</span>
														{/if}
														<p
															class="line-clamp-2 text-sm leading-snug font-medium text-foreground md:line-clamp-none md:truncate md:text-base md:leading-normal md:font-semibold"
														>
															{item.productName}
														</p>
														<p class="truncate text-xs text-muted-foreground">
															{item.variantName}
														</p>
													</div>
													<Button
														variant="ghost"
														size="icon-sm"
														class="-mt-2 -mr-2 size-10 text-muted-foreground hover:text-destructive md:mt-0 md:mr-0 md:size-8"
														aria-label={m.cart_remove_item({ name: item.productName })}
														onclick={() => void cart.remove(item.id)}
														disabled={cart.loading}
													>
														<Trash2 class="size-4" />
													</Button>
												</div>

												<div
													class="mt-auto flex items-end justify-between gap-3 pt-1 md:flex-wrap md:pt-2"
												>
													<div class="flex flex-col">
														<span class="text-sm font-semibold text-foreground md:text-base">
															{formatMoney(item.unitPrice, cart.currency)}
														</span>
														{#if item.compareAtPrice && item.compareAtPrice > item.unitPrice}
															<span class="text-xs text-muted-foreground line-through">
																{formatMoney(item.compareAtPrice, cart.currency)}
															</span>
														{/if}
													</div>

													<div class="flex flex-wrap items-center gap-3">
														<div class="flex items-center rounded-lg border bg-background">
															<Button
																variant="ghost"
																size="icon-sm"
																class="size-10 rounded-r-none md:size-8"
																aria-label={m.cart_decrease_item({ name: item.productName })}
																onclick={() => void cart.update(item.id, item.quantity - 1)}
																disabled={cart.loading || item.quantity <= 1}
															>
																<Minus class="size-3.5" />
															</Button>
															<span
																class="min-w-9 text-center text-sm font-medium text-foreground md:min-w-8"
																aria-live="polite"
															>
																{item.quantity}
															</span>
															<Button
																variant="ghost"
																size="icon-sm"
																class="size-10 rounded-l-none md:size-8"
																aria-label={m.cart_increase_item({ name: item.productName })}
																onclick={() => void cart.update(item.id, item.quantity + 1)}
																disabled={cart.loading || item.quantity >= item.stock}
															>
																<Plus class="size-3.5" />
															</Button>
														</div>

														<div class="hidden flex-col items-end md:flex">
															<span
																class="text-[11px] tracking-wide text-muted-foreground uppercase"
															>
																{m.cart_line_total()}
															</span>
															<span class="text-sm font-semibold text-foreground">
																{formatMoney(item.unitPrice * item.quantity, cart.currency)}
															</span>
														</div>
													</div>
												</div>
											</div>
										</Card.Content>
									</Card.Root>
								{/each}
							</div>
						{/if}
					</div>

					<Card.Root class="w-full min-w-0 lg:sticky lg:top-24">
						<Card.Header>
							<Card.Title>{m.cart_order_summary()}</Card.Title>
							{#if cart.loading}
								<Card.Description class="flex items-center gap-1.5">
									<Spinner class="size-3" />
									{m.cart_updating()}
								</Card.Description>
							{:else}
								<Card.Description>
									{m.cart_items_in_cart({ count: cart.count })}
								</Card.Description>
							{/if}
							<Card.Action class="md:hidden">
								<Button
									variant="ghost"
									size="icon"
									class="size-10 text-muted-foreground"
									aria-label={m.cart_order_summary()}
									aria-expanded={summaryOpen}
									onclick={() => (summaryOpen = !summaryOpen)}
								>
									<ChevronDown
										class="size-4 transition-transform {summaryOpen ? 'rotate-180' : ''}"
									/>
								</Button>
							</Card.Action>
						</Card.Header>

						<Card.Content class="flex flex-col gap-4 {summaryOpen ? '' : 'max-md:hidden'}">
							<div class="rounded-lg border bg-muted/40 p-3">
								<button
									type="button"
									class="flex w-full items-center justify-between gap-2 text-left text-sm font-medium text-foreground md:mb-2 md:cursor-default {couponExpanded
										? 'mb-2'
										: ''}"
									aria-expanded={couponExpanded}
									aria-controls="cart-coupon-body"
									disabled={!!cart.cart?.coupon}
									onclick={() => (couponOpen = !couponOpen)}
								>
									<span class="flex min-h-10 items-center gap-1.5 md:min-h-0">
										<Tag class="size-4 text-muted-foreground" />
										{m.cart_coupon()}
									</span>
									<ChevronDown
										class="size-4 text-muted-foreground transition-transform md:hidden {couponExpanded
											? 'rotate-180'
											: ''}"
										aria-hidden="true"
									/>
								</button>

								<div id="cart-coupon-body" class={couponExpanded ? '' : 'max-md:hidden'}>
									{#if cart.cart?.coupon}
										<div class="flex items-center justify-between gap-2">
											<Badge variant="secondary" class="font-mono">
												{cart.cart?.coupon?.code}
											</Badge>
											<Button
												variant="ghost"
												size="sm"
												class="h-10 text-muted-foreground hover:text-foreground md:h-7"
												onclick={() => void cart.removeCoupon()}
												disabled={cart.loading}
											>
												{m.common_remove()}
											</Button>
										</div>
									{:else}
										<form
											class="flex items-center gap-2"
											onsubmit={(event) => {
												event.preventDefault();
												void applyCoupon();
											}}
										>
											<Input
												bind:value={couponCode}
												placeholder={m.cart_coupon_placeholder()}
												aria-label={m.cart_coupon()}
												autocomplete="off"
												class="h-10 min-w-0 flex-1 bg-background sm:h-9"
												disabled={cart.loading}
												oninput={() => (couponError = '')}
											/>
											<Button
												type="submit"
												size="sm"
												class="h-10 shrink-0 px-4 sm:h-9"
												disabled={cart.loading || couponCode.trim().length === 0}
											>
												{m.common_apply()}
											</Button>
										</form>
									{/if}

									{#if couponError}
										<p class="mt-2 text-xs text-destructive" role="alert">{couponError}</p>
									{/if}
								</div>
							</div>

							<dl class="flex flex-col gap-2.5 text-sm">
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.common_subtotal()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.subtotal, cart.currency)}
									</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.cart_subtotal_shipping()}</dt>
									<dd class="text-right font-medium text-foreground">{shippingLabel}</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.cart_discount()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(discountAmount, cart.currency)}
									</dd>
								</div>
							</dl>

							<Separator />

							<div
								class="flex items-start justify-between gap-4 text-base font-semibold text-foreground"
							>
								<span>{m.cart_total_payable()}</span>
								<span>{formatMoney(cart.total, cart.currency)}</span>
							</div>
						</Card.Content>

						<Card.Footer class="flex-col items-stretch gap-2 {summaryOpen ? '' : 'max-md:hidden'}">
							<Button
								size="lg"
								class="h-10 w-full max-md:hidden"
								onclick={() => goto(nextStep)}
								disabled={cart.items.length === 0 || cart.loading}
							>
								{m.cart_continue()}
								<ArrowRight class="size-4" />
							</Button>
							<p class="text-center text-xs text-muted-foreground">
								{isTopup ? m.cart_account_note() : m.cart_shipping_note()}
							</p>
						</Card.Footer>
					</Card.Root>
				</div>
			{/if}
		</main>
	</div>

	{#if cart.items.length > 0 && !(cart.loading && !cart.cart)}
		<div
			class="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
		>
			<div class="flex items-center justify-between gap-3 text-sm">
				<span class="text-muted-foreground">{m.cart_total_payable()}</span>
				<span class="text-base font-bold text-foreground">
					{formatMoney(cart.total, cart.currency)}
				</span>
			</div>
			<Button size="lg" class="h-11 w-full" onclick={() => goto(nextStep)} disabled={cart.loading}>
				{m.cart_continue()}
				<ArrowRight class="size-4" />
			</Button>
		</div>
	{/if}

	<SiteFooter />
</div>
