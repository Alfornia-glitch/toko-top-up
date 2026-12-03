<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { onMount } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { ChevronDown, Lock, MapPin, Truck, UserRound } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { api, ApiError, unwrap } from '#lib/frontend/modules/shared/http.ts';
	import CheckoutSteps from '#lib/frontend/modules/commerce/components/CheckoutSteps.svelte';
	import PaymentMethodPicker from '#lib/frontend/modules/commerce/components/PaymentMethodPicker.svelte';
	import {
		buildCheckoutForms,
		isCheckoutFormsComplete,
		selectedProductForm
	} from '#lib/frontend/modules/commerce/account-form.ts';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { cartForms } from '#lib/frontend/modules/commerce/cart-forms.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import {
		paymentPayload,
		submitCheckout,
		type ManualMethod,
		type PaymentMode
	} from '#lib/frontend/modules/commerce/place-order.ts';
	import type { Address } from '#lib/frontend/modules/commerce/models.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let mode = $state<PaymentMode>('manual');
	let manualMethod = $state<ManualMethod>('cash');
	let addresses = $state<Address[]>([]);
	let loading = $state(false);
	let placing = $state(false);
	let ready = $state(false);
	let error = $state('');
	/** Set when the server rejected the account forms, so the buyer can go back and fix them. */
	let formsRejected = $state(false);
	/** Mobile only: the order summary folds away. Desktop always shows it. */
	let summaryOpen = $state(false);

	const isTopup = $derived(site.storefrontLayout === 'topup');
	/** Account details per cart product, for the summary: the chosen form's non-empty values. */
	const formSummary = $derived(
		cartForms.groups.flatMap((group) => {
			const form = selectedProductForm(group, checkout.chosenForm);
			if (!form) return [];
			const formValues = checkout.formValues[form.id] ?? {};
			const details = form.fields.flatMap((field) => {
				const value = (formValues[field.id] ?? '').trim();
				return value ? [{ id: field.id, label: field.label, value }] : [];
			});
			return [
				{ productId: group.productId, productName: group.productName, formName: form.name, details }
			];
		})
	);
	const selectedAddress = $derived(
		addresses.find((address) => address.id === checkout.addressId) ?? null
	);
	const selectedShipping = $derived(
		site.shipping.find((option) => option.id === checkout.shippingId) ?? null
	);
	/** The live KiriminAja rate behind `checkout.shippingId`, when one was chosen at the address step. */
	const liveRate = $derived(
		checkout.shippingRate && checkout.shippingRate.id === checkout.shippingId
			? checkout.shippingRate
			: null
	);
	const shipping = $derived(isTopup ? 0 : (liveRate?.price ?? selectedShipping?.price ?? 0));
	const total = $derived(cart.total + shipping);
	/** Methods the superadmin enabled and the gateway can take. Nothing offered disables placing the order. */
	const noPaymentOffered = $derived(data.paymentOptions.methods.length === 0);

	/** The step the buyer must complete before paying, or null when the order can be placed. */
	function missingStep(): string | null {
		if (!isCheckoutFormsComplete(cartForms.groups, checkout.chosenForm, checkout.formValues)) {
			return '/checkout/account';
		}
		if (
			!isTopup &&
			!(
				checkout.addressId &&
				checkout.shippingId &&
				selectedAddress &&
				(selectedShipping || liveRate)
			)
		) {
			return '/checkout/address';
		}
		return null;
	}

	async function placeOrder() {
		error = '';
		formsRejected = false;
		if (noPaymentOffered) return;

		const step = missingStep();
		if (step) {
			await goto(step);
			return;
		}

		placing = true;

		try {
			await submitCheckout({
				...(isTopup ? {} : { addressId: checkout.addressId, shippingId: checkout.shippingId }),
				forms: buildCheckoutForms(cartForms.groups, checkout.chosenForm, checkout.formValues),
				couponCode: cart.cart?.coupon?.code ?? null,
				payment: paymentPayload(mode, manualMethod)
			});
		} catch (cause) {
			if (cause instanceof ApiError && cause.status === 401) {
				await goto('/login?redirectTo=/checkout/payment');
				return;
			}

			error = errorMessage(cause, 'checkout_payment_place_failed');
			// 422 with an account form code: the cart or the form changed, so the buyer goes back to fix it.
			formsRejected =
				cause instanceof ApiError &&
				cause.status === 422 &&
				cartForms.needed &&
				String(cause.code ?? '').startsWith('account_form');
			// A method was switched off after the page loaded: reload the offers so the picker falls back to a current one.
			if (cause instanceof ApiError && cause.code === 'payment_method_unavailable') {
				await invalidateAll();
			}
			placing = false;
		}
	}

	async function loadData() {
		loading = true;
		error = '';

		try {
			const addressPayload = isTopup ? null : await api.get<{ data: Address[] }>('/api/addresses');
			addresses = addressPayload ? unwrap(addressPayload) : [];
		} catch (cause) {
			if (cause instanceof ApiError && cause.status === 401) {
				await goto('/login?redirectTo=/checkout/payment');
				return;
			}

			error = errorMessage(cause, 'checkout_payment_load_failed');
		} finally {
			loading = false;
		}
	}

	async function init() {
		checkout.load();
		await Promise.all([cart.refresh(), site.ensure(), cartForms.load()]);
		await loadData();
		ready = true;

		const step = missingStep();
		if (step) await goto(step);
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
	<div class="flex w-full flex-col items-center bg-card pb-28 md:py-14">
		<main class="mx-auto w-full max-w-[1280px] px-4 sm:px-8">
			<div class="flex flex-col gap-1 pt-4 pb-3 md:p-0">
				<h1 class="text-xl font-bold tracking-tight text-foreground md:text-3xl md:font-semibold">
					{m.common_payment()}
				</h1>
				<p class="text-sm text-muted-foreground">
					{m.checkout_payment_subtitle()}
				</p>
			</div>

			<CheckoutSteps current="payment" />

			{#if !ready}
				<div
					class="mt-5 grid grid-cols-1 gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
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
				<div
					class="mt-5 grid grid-cols-1 gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
				>
					<div class="flex min-w-0 flex-col gap-6">
						{#if formSummary.length > 0}
							<Card.Root>
								<Card.Content class="flex flex-col gap-4 py-4 sm:flex-row sm:items-start">
									<div class="flex min-w-0 flex-1 items-start gap-3">
										<span
											class="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
										>
											<UserRound class="size-4" />
										</span>
										<div class="flex min-w-0 flex-1 flex-col gap-3">
											<p class="text-sm font-medium text-foreground">
												{m.checkout_account_card_title()}
											</p>
											{#each formSummary as group (group.productId)}
												<div class="flex flex-col gap-1">
													<p class="text-sm font-medium text-foreground">
														{group.productName}
														<span class="font-normal text-muted-foreground">· {group.formName}</span
														>
													</p>
													<dl class="grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-[auto_1fr]">
														{#each group.details as detail (detail.id)}
															<dt class="text-muted-foreground">{detail.label}</dt>
															<dd class="font-medium break-words text-foreground">
																{detail.value}
															</dd>
														{/each}
													</dl>
												</div>
											{/each}
										</div>
									</div>
									<a
										href="/checkout/account"
										class="inline-flex min-h-10 items-center text-sm font-medium underline-offset-4 hover:underline"
									>
										{m.checkout_payment_change()}
									</a>
								</Card.Content>
							</Card.Root>
						{/if}

						{#if !isTopup && selectedAddress && (selectedShipping || liveRate)}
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
												{m.checkout_payment_deliver_to({ name: selectedAddress.recipientName })}
											</p>
											<p class="text-sm text-muted-foreground">
												{[selectedAddress.line1, selectedAddress.city, selectedAddress.country]
													.filter(Boolean)
													.join(', ')}
											</p>
										</div>
									</div>
									<div class="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
										<div class="flex items-center gap-1.5 text-sm text-muted-foreground">
											<Truck class="size-4" />
											{#if liveRate}
												<span>{liveRate.serviceName}</span>
												{#if liveRate.etd}
													<span class="text-xs"
														>({m.checkout_etd_days({ days: liveRate.etd })})</span
													>
												{/if}
											{:else if selectedShipping}
												<span>{selectedShipping.label}</span>
												<span class="text-xs">
													({m.checkout_days_range({
														min: selectedShipping.minDays,
														max: selectedShipping.maxDays
													})})
												</span>
											{/if}
										</div>
										<a
											href="/checkout/address"
											class="inline-flex min-h-10 items-center text-sm font-medium underline-offset-4 hover:underline"
										>
											{m.checkout_payment_change()}
										</a>
									</div>
								</Card.Content>
							</Card.Root>
						{/if}

						<Card.Root>
							<Card.Header>
								<Card.Title>{m.checkout_payment_method()}</Card.Title>
								<Card.Description>{m.checkout_payment_method_description()}</Card.Description>
							</Card.Header>
							<Card.Content class="flex flex-col gap-6">
								<PaymentMethodPicker
									bind:mode
									bind:manualMethod
									methods={data.paymentOptions.methods}
									manualOptions={data.paymentOptions.manualOptions}
									onchange={() => (error = '')}
								/>

								{#if error}
									<div
										class="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
										role="alert"
									>
										<p>{error}</p>
										{#if formsRejected}
											<a href="/checkout/account" class="font-medium underline underline-offset-4">
												{m.checkout_account_back()}
											</a>
										{/if}
									</div>
								{/if}
							</Card.Content>
						</Card.Root>
					</div>

					<Card.Root class="w-full min-w-0 lg:sticky lg:top-24">
						<Card.Header>
							<Card.Title>{m.cart_order_summary()}</Card.Title>
							<Card.Description>
								{m.cart_items_in_cart({ count: cart.count })}
							</Card.Description>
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
							<div class="flex flex-col gap-4">
								{#each cart.items as item (item.id)}
									<div class="flex items-center gap-3 md:gap-4">
										<div
											class="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted md:size-20"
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
										<div class="flex min-w-0 flex-1 flex-col gap-0.5">
											<p class="truncate text-sm font-semibold text-foreground">
												{item.productName}
											</p>
											<p class="truncate text-xs text-muted-foreground">{item.variantName}</p>
											<p class="text-xs font-medium text-success">
												{formatMoney(item.unitPrice, cart.currency)} × {item.quantity}
											</p>
										</div>
									</div>
								{/each}
							</div>

							<Separator />

							<dl class="flex flex-col gap-2.5 text-sm">
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.common_subtotal()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.subtotal, cart.currency)}
									</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.cart_subtotal_shipping()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(shipping, cart.currency)}
									</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.cart_discount()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.discount, cart.currency)}
									</dd>
								</div>
							</dl>

							<Separator />

							<div
								class="flex items-start justify-between gap-4 text-base font-semibold text-foreground"
							>
								<span>{m.cart_total_payable()}</span>
								<span>{formatMoney(total, cart.currency)}</span>
							</div>
						</Card.Content>
						<Card.Footer class="flex-col items-stretch gap-2 {summaryOpen ? '' : 'max-md:hidden'}">
							<Button
								size="lg"
								class="h-10 w-full max-md:hidden"
								disabled={placing || loading || !ready || noPaymentOffered}
								onclick={placeOrder}
							>
								{#if placing}
									<Spinner />
								{:else}
									<Lock class="size-4" />
								{/if}
								{placing ? m.checkout_payment_placing() : m.checkout_payment_place()}
							</Button>
							<p class="text-center text-xs text-muted-foreground">
								{m.checkout_payment_secure()}
							</p>
						</Card.Footer>
					</Card.Root>
				</div>
				<div
					class="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
				>
					<div class="flex items-center justify-between gap-3 text-sm">
						<span class="text-muted-foreground">{m.cart_total_payable()}</span>
						<span class="text-base font-bold text-foreground"
							>{formatMoney(total, cart.currency)}</span
						>
					</div>
					<Button
						size="lg"
						class="h-11 w-full"
						disabled={placing || loading || !ready || noPaymentOffered}
						onclick={placeOrder}
					>
						{#if placing}
							<Spinner />
						{:else}
							<Lock class="size-4" />
						{/if}
						{placing ? m.checkout_payment_placing() : m.checkout_payment_place()}
					</Button>
				</div>
			{/if}
		</main>
	</div>
	<SiteFooter />
</div>
