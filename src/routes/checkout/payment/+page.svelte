<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		Banknote,
		CreditCard,
		Lock,
		MapPin,
		ShoppingCart,
		Smartphone,
		Truck
	} from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { api, ApiError, unwrap } from '#lib/frontend/modules/shared/http.ts';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import type { Address } from '#lib/frontend/modules/commerce/models.ts';
	import type { PageData } from './$types';

	type Choice = 'manual' | 'ipaymu';
	type ManualMethod = 'cash' | 'bank_transfer' | 'other';

	let { data }: { data: PageData } = $props();

	const manualOptions: Array<{ value: ManualMethod; label: string; hint: string }> = [
		{
			value: 'cash',
			label: 'Cash',
			hint: 'Pay in cash. We will contact you with the payment details.'
		},
		{
			value: 'bank_transfer',
			label: 'Bank transfer',
			hint: 'Transfer the total to our bank account. Include your order number in the transfer.'
		},
		{
			value: 'other',
			label: 'Other',
			hint: 'Tell us how you would like to pay after placing the order.'
		}
	];

	let choice = $state<Choice>('manual');
	let manualMethod = $state<ManualMethod>('cash');
	let addresses = $state<Address[]>([]);
	let loading = $state(false);
	let placing = $state(false);
	let ready = $state(false);
	let error = $state('');

	const selectedAddress = $derived(
		addresses.find((address) => address.id === checkout.addressId) ?? null
	);
	const selectedShipping = $derived(
		site.shipping.find((option) => option.id === checkout.shippingId) ?? null
	);
	const shippingCents = $derived(selectedShipping?.priceCents ?? 0);
	const totalCents = $derived(cart.totalCents + shippingCents);
	const ipaymuAvailable = $derived(data.ipaymuAvailable);

	function selectChoice(value: Choice) {
		if (value === 'ipaymu' && !ipaymuAvailable) return;
		choice = value;
		error = '';
	}

	async function placeOrder() {
		error = '';

		if (!checkout.addressId || !checkout.shippingId) {
			await goto('/checkout/address');
			return;
		}

		const payment =
			choice === 'ipaymu'
				? { method: 'ipaymu' as const }
				: { method: 'manual' as const, manualMethod };

		placing = true;

		try {
			const result = unwrap(
				await api.post<{ data: { orderId: string; orderNumber: string; redirectUrl?: string } }>(
					'/api/checkout',
					{
						addressId: checkout.addressId,
						shippingId: checkout.shippingId,
						couponCode: cart.cart?.coupon?.code ?? null,
						note: checkout.note || null,
						payment
					}
				)
			);

			checkout.clear();
			await cart.refresh();

			if (result.redirectUrl) {
				window.location.href = result.redirectUrl;
				return;
			}

			await goto('/account/order-tracking?order=' + encodeURIComponent(result.orderNumber));
		} catch (cause) {
			if (cause instanceof ApiError && cause.status === 401) {
				await goto('/login?redirectTo=/checkout/payment');
				return;
			}

			error = cause instanceof Error ? cause.message : 'Could not place your order';
			placing = false;
		}
	}

	async function loadData() {
		loading = true;
		error = '';

		try {
			addresses = unwrap(await api.get<{ data: Address[] }>('/api/addresses'));
		} catch (cause) {
			if (cause instanceof ApiError && cause.status === 401) {
				await goto('/login?redirectTo=/checkout/payment');
				return;
			}

			error = cause instanceof Error ? cause.message : 'Could not load checkout details';
		} finally {
			loading = false;
		}
	}

	async function init() {
		checkout.load();
		await Promise.all([cart.refresh(), site.ensure()]);
		await loadData();
		ready = true;

		if (!checkout.addressId || !checkout.shippingId || !selectedAddress || !selectedShipping) {
			await goto('/checkout/address');
		}
	}

	onMount(() => {
		void init();
	});
</script>

<div
	class="relative flex size-full flex-col items-center bg-background"
	data-name="Shopix - Payment"
>
	<SiteHeader />
	<div class="flex w-full flex-col items-center bg-white py-10 sm:py-14">
		<main class="mx-auto w-full max-w-[1280px] px-4 sm:px-8">
			<div class="flex flex-col gap-1">
				<h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Payment</h1>
				<p class="text-sm text-muted-foreground">
					Choose how you would like to pay for your order.
				</p>
			</div>

			<nav aria-label="Checkout progress" class="mt-6 rounded-xl border bg-muted/40 p-4 sm:p-5">
				<div class="flex items-center gap-2 sm:gap-4">
					<a href="/cart" class="flex items-center gap-2 sm:gap-3">
						<span
							class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
						>
							<ShoppingCart class="size-4" />
						</span>
						<span class="text-sm font-medium text-foreground sm:text-base">Cart</span>
					</a>
					<div class="h-px flex-1 bg-border" aria-hidden="true"></div>
					<a href="/checkout/address" class="flex items-center gap-2 sm:gap-3">
						<span
							class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
						>
							<MapPin class="size-4" />
						</span>
						<span class="text-sm font-medium text-foreground sm:text-base">Address</span>
					</a>
					<div class="h-px flex-1 bg-border" aria-hidden="true"></div>
					<a href="/checkout/payment" aria-current="step" class="flex items-center gap-2 sm:gap-3">
						<span
							class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
						>
							<CreditCard class="size-4" />
						</span>
						<span class="text-sm font-medium text-foreground sm:text-base">Payment</span>
					</a>
				</div>
			</nav>

			{#if !ready}
				<div
					class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
					aria-busy="true"
					aria-live="polite"
				>
					<div class="flex flex-col gap-4">
						<Skeleton class="h-24 w-full rounded-xl" />
						<Skeleton class="h-80 w-full rounded-xl" />
					</div>
					<Skeleton class="h-96 w-full rounded-xl" />
				</div>
			{:else}
				<div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
					<div class="flex min-w-0 flex-col gap-6">
						{#if selectedAddress && selectedShipping}
							<Card.Root>
								<Card.Content class="flex flex-col gap-4 py-4 sm:flex-row sm:items-start">
									<div class="flex min-w-0 flex-1 items-start gap-3">
										<span
											class="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
										>
											<MapPin class="size-4" />
										</span>
										<div class="flex min-w-0 flex-col gap-0.5">
											<p class="text-sm font-medium text-foreground">
												Deliver to {selectedAddress.recipientName}
											</p>
											<p class="text-sm text-muted-foreground">
												{[selectedAddress.line1, selectedAddress.city, selectedAddress.country]
													.filter(Boolean)
													.join(', ')}
											</p>
										</div>
									</div>
									<div class="flex items-center gap-3 sm:flex-col sm:items-end">
										<div class="flex items-center gap-1.5 text-sm text-muted-foreground">
											<Truck class="size-4" />
											<span>{selectedShipping.label}</span>
											<span class="text-xs">
												({selectedShipping.minDays}–{selectedShipping.maxDays} days)
											</span>
										</div>
										<a
											href="/checkout/address"
											class="text-sm font-medium underline-offset-4 hover:underline"
										>
											Change
										</a>
									</div>
								</Card.Content>
							</Card.Root>
						{/if}

						<Card.Root>
							<Card.Header>
								<Card.Title>Payment method</Card.Title>
								<Card.Description>Choose how you would like to pay.</Card.Description>
							</Card.Header>
							<Card.Content class="flex flex-col gap-6">
								<RadioGroup.Root
									value={choice}
									onValueChange={(value) => selectChoice(value as Choice)}
									class="flex flex-col gap-3"
								>
									<label
										class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors {choice ===
										'manual'
											? 'border-primary bg-muted/30 ring-1 ring-primary/20'
											: 'hover:bg-muted/30'}"
									>
										<RadioGroup.Item
											value="manual"
											aria-label="Cash or manual settlement"
											class="mt-0.5"
										/>
										<div class="flex min-w-0 flex-1 flex-col gap-0.5">
											<span class="flex items-center gap-2 text-sm font-medium text-foreground">
												<Banknote class="size-4 text-muted-foreground" />
												Cash / manual settlement
											</span>
											<span class="text-sm text-muted-foreground">
												Place the order now and pay by cash or bank transfer. We confirm the payment
												before the order ships.
											</span>
										</div>
									</label>

									{#if ipaymuAvailable}
										<label
											class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors {choice ===
											'ipaymu'
												? 'border-primary bg-muted/30 ring-1 ring-primary/20'
												: 'hover:bg-muted/30'}"
										>
											<RadioGroup.Item value="ipaymu" aria-label="iPaymu" class="mt-0.5" />
											<div class="flex min-w-0 flex-1 flex-col gap-0.5">
												<span class="flex items-center gap-2 text-sm font-medium text-foreground">
													<Smartphone class="size-4 text-muted-foreground" />
													iPaymu (VA, QRIS, e-wallet)
												</span>
												<span class="text-sm text-muted-foreground">
													You will continue to the iPaymu page to complete the payment.
												</span>
											</div>
										</label>
									{/if}
								</RadioGroup.Root>

								{#if choice === 'manual'}
									<div class="flex flex-col gap-3">
										<p class="text-sm font-medium text-foreground">How will you pay?</p>
										<RadioGroup.Root
											value={manualMethod}
											onValueChange={(value) => (manualMethod = value as ManualMethod)}
											class="grid gap-3 sm:grid-cols-3"
										>
											{#each manualOptions as option (option.value)}
												<label
													class="flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors {manualMethod ===
													option.value
														? 'border-primary bg-muted/30 ring-1 ring-primary/20'
														: 'hover:bg-muted/30'}"
												>
													<RadioGroup.Item value={option.value} aria-label={option.label} />
													<span class="text-sm font-medium text-foreground">{option.label}</span>
												</label>
											{/each}
										</RadioGroup.Root>
										<p class="text-sm text-muted-foreground">
											{manualOptions.find((option) => option.value === manualMethod)?.hint}
										</p>
									</div>
								{/if}

								{#if error}
									<div
										class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
										role="alert"
									>
										{error}
									</div>
								{/if}
							</Card.Content>
						</Card.Root>
					</div>

					<Card.Root class="lg:sticky lg:top-24">
						<Card.Header>
							<Card.Title>Order summary</Card.Title>
							<Card.Description>
								You have {cart.count}
								{cart.count === 1 ? 'item' : 'items'} in your cart
							</Card.Description>
						</Card.Header>
						<Card.Content class="flex flex-col gap-4">
							<div class="flex flex-col gap-4">
								{#each cart.items as item (item.id)}
									<div class="flex items-center gap-4">
										<div class="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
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
										<div class="flex min-w-0 flex-1 flex-col gap-0.5">
											<p class="truncate text-sm font-semibold text-foreground">
												{item.productName}
											</p>
											<p class="truncate text-xs text-muted-foreground">{item.variantName}</p>
											<p class="text-xs font-medium text-emerald-600">
												{formatMoney(item.unitPriceCents, cart.currency)} × {item.quantity}
											</p>
										</div>
									</div>
								{/each}
							</div>

							<Separator />

							<dl class="flex flex-col gap-2.5 text-sm">
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">Subtotal</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.subtotalCents, cart.currency)}
									</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">Shipping Cost (+)</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(shippingCents, cart.currency)}
									</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">Discount (-)</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.discountCents, cart.currency)}
									</dd>
								</div>
							</dl>

							<Separator />

							<div
								class="flex items-start justify-between gap-4 text-base font-semibold text-foreground"
							>
								<span>Total Payable</span>
								<span>{formatMoney(totalCents, cart.currency)}</span>
							</div>
						</Card.Content>
						<Card.Footer class="flex-col items-stretch gap-2">
							<Button
								size="lg"
								class="h-10 w-full"
								disabled={placing || loading || !ready}
								onclick={placeOrder}
							>
								{#if placing}
									<Spinner />
								{:else}
									<Lock class="size-4" />
								{/if}
								{placing ? 'Placing order...' : 'Place Order'}
							</Button>
							<p class="text-center text-xs text-muted-foreground">
								Your payment details are handled securely.
							</p>
						</Card.Footer>
					</Card.Root>
				</div>
			{/if}
		</main>
	</div>
	<SiteFooter />
</div>
