<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Headset, ShieldCheck, Star, Zap } from '@lucide/svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import * as AlertDialog from '#lib/frontend/components/ui/alert-dialog/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { ApiError } from '#lib/frontend/modules/shared/http.ts';
	import { authClient } from '#lib/frontend/modules/auth/index.ts';
	import ProductAccountForms from '#lib/frontend/modules/commerce/components/ProductAccountForms.svelte';
	import PaymentMethodPicker from '#lib/frontend/modules/commerce/components/PaymentMethodPicker.svelte';
	import TopupStepCard from '#lib/frontend/modules/commerce/components/TopupStepCard.svelte';
	import TopupVariantPicker from '#lib/frontend/modules/commerce/components/TopupVariantPicker.svelte';
	import {
		buildCheckoutForms,
		focusFirstInvalidField,
		selectedProductForm,
		validateAccountForm
	} from '#lib/frontend/modules/commerce/account-form.ts';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { cartForms } from '#lib/frontend/modules/commerce/cart-forms.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import { formatMoney, formatNumber, ratingValue } from '#lib/frontend/modules/commerce/format.ts';
	import type {
		ProductOption,
		ProductPageDetail,
		ProductVariant
	} from '#lib/frontend/modules/commerce/models.ts';
	import {
		applyCouponCode,
		paymentPayload,
		setOnlyCartItem,
		submitCheckout,
		type ManualMethod,
		type PaymentMode
	} from '#lib/frontend/modules/commerce/place-order.ts';

	interface Props {
		product: ProductPageDetail;
		ipaymuAvailable: boolean;
	}

	let { product, ipaymuAvailable }: Props = $props();

	const session = authClient.useSession();
	const sessionUser = $derived($session.data?.user ?? null);
	const currency = $derived(product.currency);
	const rating = $derived(ratingValue(product.ratingAvg));
	const heroImage = $derived(product.images[0] ?? null);
	/** A broken image URL falls back to the placeholder instead of spilling its alt text. */
	let heroFailed = $state(false);

	// Amount (variant) choice. Option groups with several values filter the variants above the grid.
	const choiceOptions = $derived(product.options.filter((option) => option.values.length > 1));
	let optionChoices = $state<Record<string, string>>({});
	let selectedVariantId = $state<string | null>(null);
	let quantity = $state(1);
	let variantError = $state('');

	function variantValue(variant: ProductVariant, option: ProductOption): string | undefined {
		return variant.optionValuesJson?.[option.name] ?? option.values[0]?.value;
	}

	/** The value picked for an option group; before a pick, the first variant's value. */
	function currentValue(option: ProductOption): string {
		const chosen = optionChoices[option.name];
		if (chosen !== undefined) return chosen;
		const first = product.variants[0];
		return (first && variantValue(first, option)) ?? '';
	}

	const visibleVariants = $derived(
		product.variants.filter((variant) =>
			choiceOptions.every((option) => variantValue(variant, option) === currentValue(option))
		)
	);
	const selectedVariant = $derived(
		product.variants.find((variant) => variant.id === selectedVariantId) ?? null
	);
	const maxQuantity = $derived(Math.max(1, Math.min(99, selectedVariant?.stock ?? 1)));
	const orderQuantity = $derived(Math.min(quantity, maxQuantity));
	const orderTotal = $derived(selectedVariant ? selectedVariant.price * orderQuantity : 0);

	// Payment method, as on the checkout payment step.
	let paymentMode = $state<PaymentMode>('manual');
	let manualMethod = $state<ManualMethod>('cash');

	// Account details: the selected form of the product, when it has any.
	let accountSubmitted = $state(false);
	const productForm = $derived(
		product.forms.length > 0
			? selectedProductForm({ productId: product.id, forms: product.forms }, checkout.chosenForm)
			: null
	);
	const accountErrors = $derived(
		accountSubmitted && productForm
			? validateAccountForm(productForm.fields, checkout.formValues[productForm.id] ?? {})
			: {}
	);

	/** Step numbers renumber when the account step is hidden. */
	const stepNumbers = $derived.by(() => {
		let step = 0;
		const next = () => ++step;
		return {
			account: productForm ? next() : 0,
			variant: next(),
			payment: next(),
			coupon: next(),
			contact: next()
		};
	});

	let couponInput = $state('');
	let couponError = $state('');
	let couponNotice = $state('');

	let placing = $state(false);
	let orderError = $state('');
	let confirmOpen = $state(false);
	/** Cart lines that the buy-now order would replace. */
	const otherItems = $derived(cart.items.filter((item) => item.variantId !== selectedVariant?.id));

	onMount(() => {
		void cart.refresh();
	});

	// A pick clears the variant error as soon as the buyer makes one.
	$effect(() => {
		if (selectedVariantId) variantError = '';
	});

	function loginHref() {
		return `/login?redirectTo=${encodeURIComponent(`${page.url.pathname}${page.url.search}`)}`;
	}

	function changeOption(option: ProductOption, value: string) {
		optionChoices = { ...optionChoices, [option.name]: value };
		const current = selectedVariant;
		if (current && !visibleVariants.some((variant) => variant.id === current.id)) {
			selectedVariantId = null;
		}
	}

	async function useCoupon() {
		const code = couponInput.trim();
		couponError = '';
		couponNotice = '';

		if (!code) {
			couponError = m.cart_coupon_required();
			return;
		}
		// No cart yet: the code is applied when the order is placed.
		if (cart.items.length === 0) {
			couponNotice = m.storefront_topup_coupon_later({ code });
			return;
		}

		try {
			await applyCouponCode(code);
			couponNotice = m.storefront_topup_coupon_applied({ code });
		} catch (cause) {
			couponError = errorMessage(cause, 'common_something_went_wrong');
		}
	}

	async function placeOrder() {
		if (placing) return;
		orderError = '';

		if (!selectedVariant) {
			variantError = m.storefront_topup_pick_variant();
			document.getElementById('topup-variant')?.scrollIntoView({ block: 'center' });
			return;
		}

		if ($session.isPending) return;
		if (!sessionUser) {
			void goto(loginHref());
			return;
		}

		if (productForm) {
			accountSubmitted = true;
			if (Object.keys(accountErrors).length > 0) {
				await tick();
				focusFirstInvalidField();
				return;
			}
		}

		if (otherItems.length > 0) {
			confirmOpen = true;
			return;
		}

		await checkoutNow();
	}

	function confirmReplaceCart() {
		confirmOpen = false;
		void checkoutNow();
	}

	/** Buy-now: the cart holds this amount only, the coupon is applied, then the order is placed. */
	async function checkoutNow() {
		const variant = selectedVariant;
		if (!variant || placing) return;

		placing = true;
		orderError = '';

		try {
			await setOnlyCartItem(variant.id, orderQuantity);

			const code = couponInput.trim();
			if (code) {
				try {
					await applyCouponCode(code);
				} catch (cause) {
					couponError = errorMessage(cause, 'common_something_went_wrong');
					placing = false;
					return;
				}
			}

			await cartForms.load();
			await submitCheckout({
				forms: buildCheckoutForms(cartForms.groups, checkout.chosenForm, checkout.formValues),
				couponCode: cart.cart?.coupon?.code ?? null,
				payment: paymentPayload(paymentMode, manualMethod)
			});
		} catch (cause) {
			placing = false;
			if (cause instanceof ApiError && cause.status === 401) {
				void goto(loginHref());
				return;
			}
			orderError = errorMessage(cause, 'checkout_payment_place_failed');
		}
	}
</script>

<div class="flex flex-col gap-6">
	<section
		class="flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-6"
		aria-label={product.name}
	>
		<div
			class="relative aspect-square w-28 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted sm:w-36"
		>
			{#if heroImage && !heroFailed}
				<img
					src={heroImage.url}
					alt={heroImage.alt ?? product.name}
					class="size-full object-cover"
					onerror={() => (heroFailed = true)}
				/>
			{:else}
				<ImagePlaceholder class="size-full" label={product.name} />
			{/if}
		</div>
		<div class="flex min-w-0 flex-1 flex-col gap-2">
			<h1 class="text-2xl leading-tight font-bold text-foreground sm:text-3xl">{product.name}</h1>
			{#if product.brandName}
				<p class="text-sm text-muted-foreground">{product.brandName}</p>
			{/if}
			<div class="flex flex-wrap gap-2 pt-1">
				<Badge variant="secondary" class="gap-1.5">
					<Zap class="size-3.5" />
					{m.storefront_topup_badge_fast()}
				</Badge>
				<Badge variant="secondary" class="gap-1.5">
					<Headset class="size-3.5" />
					{m.storefront_topup_badge_support()}
				</Badge>
				<Badge variant="secondary" class="gap-1.5">
					<ShieldCheck class="size-3.5" />
					{m.storefront_topup_badge_secure()}
				</Badge>
			</div>
		</div>
	</section>

	<div class="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
		<div class="flex min-w-0 flex-col gap-4">
			{#if productForm}
				<TopupStepCard
					id="topup-account"
					number={stepNumbers.account}
					title={m.storefront_topup_step_account()}
				>
					<ProductAccountForms
						productId={product.id}
						forms={product.forms}
						errors={accountErrors}
						idPrefix="topup"
					/>
					{#if accountSubmitted && Object.keys(accountErrors).length > 0}
						<p class="text-sm text-destructive" role="alert">
							{m.storefront_product_account_invalid()}
						</p>
					{/if}
				</TopupStepCard>
			{/if}

			<TopupStepCard
				id="topup-variant"
				number={stepNumbers.variant}
				title={m.storefront_topup_step_variant()}
			>
				<TopupVariantPicker
					{choiceOptions}
					optionValue={currentValue}
					onOptionChange={changeOption}
					variants={visibleVariants}
					bind:selectedId={selectedVariantId}
					bind:quantity
					{maxQuantity}
					{currency}
					error={variantError}
				/>
			</TopupStepCard>

			<TopupStepCard
				id="topup-payment"
				number={stepNumbers.payment}
				title={m.storefront_topup_step_payment()}
			>
				<PaymentMethodPicker
					bind:mode={paymentMode}
					bind:manualMethod
					{ipaymuAvailable}
					onchange={() => (orderError = '')}
				/>
			</TopupStepCard>

			<TopupStepCard
				id="topup-coupon"
				number={stepNumbers.coupon}
				title={m.storefront_topup_step_coupon()}
			>
				<div class="flex flex-col gap-2">
					<div class="flex flex-col gap-2 sm:flex-row">
						<Input
							bind:value={couponInput}
							placeholder={m.cart_coupon_placeholder()}
							aria-label={m.cart_coupon()}
							oninput={() => {
								couponError = '';
								couponNotice = '';
							}}
						/>
						<Button
							variant="outline"
							class="sm:shrink-0"
							disabled={cart.loading || couponInput.trim().length === 0}
							onclick={useCoupon}
						>
							{m.storefront_topup_coupon_use()}
						</Button>
					</div>
					{#if couponNotice}
						<p class="text-sm text-success">{couponNotice}</p>
					{/if}
					{#if couponError}
						<p class="text-sm text-destructive" role="alert">{couponError}</p>
					{/if}
				</div>
			</TopupStepCard>

			<TopupStepCard
				id="topup-contact"
				number={stepNumbers.contact}
				title={m.storefront_topup_step_contact()}
			>
				{#if $session.isPending}
					<Skeleton class="h-12 w-full" />
				{:else if sessionUser}
					<dl class="grid gap-4 text-sm sm:grid-cols-2">
						<div class="flex flex-col gap-1">
							<dt class="text-muted-foreground">{m.storefront_topup_contact_name()}</dt>
							<dd class="font-medium break-words text-foreground">{sessionUser.name}</dd>
						</div>
						<div class="flex flex-col gap-1">
							<dt class="text-muted-foreground">{m.storefront_topup_contact_email()}</dt>
							<dd class="font-medium break-all text-foreground">{sessionUser.email}</dd>
						</div>
					</dl>
				{:else}
					<div class="flex flex-col items-start gap-3">
						<p class="text-sm text-muted-foreground">{m.storefront_topup_contact_login()}</p>
						<Button href={loginHref()}>{m.common_login()}</Button>
					</div>
				{/if}
			</TopupStepCard>

			<TopupStepCard id="topup-description" title={m.common_description()}>
				<div class="text-sm leading-6 text-muted-foreground">
					{product.description ?? m.storefront_product_no_description()}
				</div>
			</TopupStepCard>
		</div>

		<aside class="flex flex-col gap-4 lg:sticky lg:top-24">
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.storefront_topup_rating_title()}</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-2">
					<div class="flex items-center gap-3">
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
						<span class="text-lg font-bold text-foreground">
							{formatNumber(rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
						</span>
					</div>
					<p class="text-sm text-muted-foreground">
						{m.storefront_topup_rating_count({ count: formatNumber(product.ratingCount) })}
					</p>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.storefront_topup_help_title()}</Card.Title>
					<Card.Description>{m.storefront_topup_help_description()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<Button variant="outline" href="/help" class="w-full">
						{m.storefront_topup_help_link()}
					</Button>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.cart_order_summary()}</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-3">
					{#if selectedVariant}
						<div class="flex items-start justify-between gap-3 text-sm">
							<div class="flex min-w-0 flex-col gap-0.5">
								<span class="font-medium break-words text-foreground">{selectedVariant.name}</span>
								<span class="text-xs text-muted-foreground">
									{formatMoney(selectedVariant.price, currency)} × {orderQuantity}
								</span>
							</div>
							<span class="font-semibold text-foreground">{formatMoney(orderTotal, currency)}</span>
						</div>
					{:else}
						<p class="text-sm text-muted-foreground">{m.storefront_topup_summary_empty()}</p>
					{/if}

					<Separator />

					<div
						class="flex items-start justify-between gap-3 text-base font-semibold text-foreground"
					>
						<span>{m.common_total()}</span>
						<span>{formatMoney(orderTotal, currency)}</span>
					</div>
				</Card.Content>
			</Card.Root>

			{#if orderError}
				<p class="hidden text-sm text-destructive lg:block" role="status">{orderError}</p>
			{/if}

			<Button
				size="lg"
				class="hidden h-11 w-full lg:inline-flex"
				disabled={placing}
				onclick={placeOrder}
			>
				{#if placing}
					<Spinner />
				{/if}
				{placing ? m.checkout_payment_placing() : m.storefront_topup_order_button()}
			</Button>
		</aside>
	</div>
</div>

<!-- Mobile: the order button stays at the bottom of the screen while the buyer fills the steps. -->
<div
	class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden"
>
	{#if orderError}
		<p class="mx-auto mb-2 max-w-[1280px] text-xs text-destructive" role="alert">{orderError}</p>
	{/if}
	<div class="mx-auto flex max-w-[1280px] items-center gap-3">
		<div class="flex min-w-0 flex-1 flex-col">
			<span class="text-xs text-muted-foreground">{m.common_total()}</span>
			<span class="truncate text-base font-bold text-foreground">
				{formatMoney(orderTotal, currency)}
			</span>
		</div>
		<Button size="lg" class="h-11 px-6" disabled={placing} onclick={placeOrder}>
			{#if placing}
				<Spinner />
			{/if}
			{placing ? m.checkout_payment_placing() : m.storefront_topup_order_button()}
		</Button>
	</div>
</div>

<AlertDialog.Root bind:open={confirmOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.storefront_topup_confirm_title()}</AlertDialog.Title>
			<AlertDialog.Description>{m.storefront_topup_confirm_description()}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common_cancel()}</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmReplaceCart}>
				{m.storefront_topup_confirm_replace()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
