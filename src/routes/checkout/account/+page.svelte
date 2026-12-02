<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowRight, ChevronDown, UserRound } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import CheckoutSteps from '#lib/frontend/modules/commerce/components/CheckoutSteps.svelte';
	import ProductAccountForms from '#lib/frontend/modules/commerce/components/ProductAccountForms.svelte';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { cartForms } from '#lib/frontend/modules/commerce/cart-forms.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import {
		accountErrorsByProduct,
		focusFirstInvalidField
	} from '#lib/frontend/modules/commerce/account-form.ts';

	let ready = $state(false);
	/** Errors show after the first submit, then follow the values as they change. */
	let submitted = $state(false);
	/** Mobile only: the order summary folds away. Desktop always shows it. */
	let summaryOpen = $state(false);

	const isTopup = $derived(site.storefrontLayout === 'topup');
	// Forms are the last thing this step asks for; the next step depends on the layout.
	const nextStep = $derived(isTopup ? '/checkout/payment' : '/checkout/address');
	const shownErrors = $derived(
		submitted
			? accountErrorsByProduct(cartForms.groups, checkout.chosenForm, checkout.formValues)
			: {}
	);

	async function continueToNext(event: SubmitEvent) {
		event.preventDefault();
		submitted = true;

		const found = accountErrorsByProduct(
			cartForms.groups,
			checkout.chosenForm,
			checkout.formValues
		);
		if (Object.values(found).some((errors) => Object.keys(errors).length > 0)) {
			await tick();
			focusFirstInvalidField();
			return;
		}

		await goto(nextStep);
	}

	async function init() {
		checkout.load();

		await Promise.all([cart.refresh(), site.ensure(), cartForms.load()]);

		// Nothing to ask for: go straight on. An empty cart keeps this page's empty state.
		if (cart.items.length > 0 && !cartForms.needed) {
			await goto(nextStep, { replaceState: true });
			return;
		}

		ready = true;
	}

	onMount(() => {
		void init();
	});
</script>

<div
	class="relative flex size-full flex-col items-center bg-background"
	data-name="Shopix - Account details"
>
	<SiteHeader />
	<div class="flex w-full flex-col items-center bg-card pb-28 md:py-14">
		<main class="mx-auto w-full max-w-[1280px] px-4 sm:px-8">
			<div class="flex flex-col gap-1 pt-4 pb-3 md:p-0">
				<h1 class="text-xl font-bold tracking-tight text-foreground md:text-3xl md:font-semibold">
					{m.checkout_account_title()}
				</h1>
				<p class="text-sm text-muted-foreground">
					{m.checkout_account_subtitle()}
				</p>
			</div>

			<CheckoutSteps current="account" />

			{#if !ready}
				<div
					class="mt-5 grid grid-cols-1 gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
					aria-busy="true"
					aria-live="polite"
				>
					<Skeleton class="h-80 w-full rounded-xl" />
					<Skeleton class="h-96 w-full rounded-xl" />
				</div>
			{:else if cart.items.length === 0}
				<Card.Root class="mt-5 w-full md:mt-8">
					<Card.Content class="flex flex-col items-center gap-4 py-8 text-center md:py-12">
						<Card.Title class="text-lg">{m.cart_empty_title()}</Card.Title>
						<Card.Description>{m.checkout_address_empty_description()}</Card.Description>
						<Button href="/products" class="w-full md:w-auto">{m.common_browse_products()}</Button>
					</Card.Content>
				</Card.Root>
			{:else}
				<form
					id="checkout-account-form"
					class="mt-5 grid grid-cols-1 gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
					novalidate
					onsubmit={continueToNext}
				>
					<div class="flex flex-col gap-4 md:gap-6">
						{#each cartForms.groups as group (group.productId)}
							<Card.Root>
								<Card.Header>
									<Card.Title class="flex items-center gap-2">
										<UserRound class="size-4" aria-hidden="true" />
										{group.productName}
									</Card.Title>
									<Card.Description>{m.checkout_account_card_description()}</Card.Description>
								</Card.Header>
								<Card.Content>
									<ProductAccountForms
										productId={group.productId}
										forms={group.forms}
										errors={shownErrors[group.productId]}
										idPrefix="checkout"
									/>
								</Card.Content>
							</Card.Root>
						{/each}
					</div>

					<Card.Root class="w-full min-w-0 lg:sticky lg:top-24">
						<Card.Header>
							<Card.Title>{m.cart_order_summary()}</Card.Title>
							<Card.Description>{m.cart_items_in_cart({ count: cart.count })}</Card.Description>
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
							{#each cart.items as item (item.id)}
								<div class="flex items-center gap-3 md:gap-4">
									<div class="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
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
										<p class="text-xs font-medium text-muted-foreground">
											{formatMoney(item.unitPrice, cart.currency)} × {item.quantity}
										</p>
									</div>
								</div>
							{/each}

							<Separator />

							<dl class="flex flex-col gap-2.5 text-sm">
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.common_subtotal()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.subtotal, cart.currency)}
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
								<span>{formatMoney(cart.total, cart.currency)}</span>
							</div>
						</Card.Content>
						<Card.Footer class={summaryOpen ? '' : 'max-md:hidden'}>
							<Button type="submit" size="lg" class="h-10 w-full max-md:hidden">
								{isTopup ? m.checkout_account_continue() : m.checkout_account_continue_address()}
								<ArrowRight class="size-4" />
							</Button>
						</Card.Footer>
					</Card.Root>
				</form>

				<div
					class="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
				>
					<div class="flex items-center justify-between gap-3 text-sm">
						<span class="text-muted-foreground">{m.cart_total_payable()}</span>
						<span class="text-base font-bold text-foreground">
							{formatMoney(cart.total, cart.currency)}
						</span>
					</div>
					<Button type="submit" form="checkout-account-form" size="lg" class="h-11 w-full">
						{isTopup ? m.checkout_account_continue() : m.checkout_account_continue_address()}
						<ArrowRight class="size-4" />
					</Button>
				</div>
			{/if}
		</main>
	</div>
	<SiteFooter />
</div>
