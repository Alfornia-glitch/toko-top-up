<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { onMount } from 'svelte';
	import {
		CreditCard,
		Gift,
		Heart,
		LifeBuoy,
		Mail,
		MapPin,
		Package,
		RotateCcw,
		Truck
	} from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import UserAvatar from '#lib/frontend/components/UserAvatar.svelte';
	import AccountPageShell from '#lib/frontend/modules/account/components/AccountPageShell.svelte';
	import {
		EmptyState,
		OrderStatusBadge,
		listAddresses,
		listOrders,
		listPaymentMethods,
		listWishlist,
		isUnauthorized
	} from '#lib/frontend/modules/account/index.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { formatDate, formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import type {
		Address,
		OrderSummary,
		PaymentMethod,
		WishlistItem
	} from '#lib/frontend/modules/commerce/models.ts';
	import { authClient } from '#lib/frontend/modules/auth/index.ts';
	import { api, unwrap } from '#lib/frontend/modules/shared/http.ts';

	const session = authClient.useSession();

	let loading = $state(true);
	let redirecting = false;

	let orders = $state<OrderSummary[] | null>(null);
	let ordersTotal = $state(0);
	let ordersError = $state('');

	let addresses = $state<Address[] | null>(null);
	let addressesError = $state('');

	let paymentMethods = $state<PaymentMethod[] | null>(null);
	let paymentMethodsError = $state('');

	let wishlist = $state<WishlistItem[] | null>(null);
	let wishlistError = $state('');

	const user = $derived($session.data?.user);

	const latestOrder = $derived(orders && orders.length > 0 ? orders[0] : null);

	const defaultAddress = $derived(
		addresses?.find((address) => address.isDefaultShipping) ?? addresses?.[0] ?? null
	);

	const defaultPaymentMethod = $derived(
		paymentMethods?.find((method) => method.isDefault && method.status !== 'removed') ??
			paymentMethods?.find((method) => method.status === 'active') ??
			null
	);

	const hasError = $derived(
		Boolean(ordersError || addressesError || paymentMethodsError || wishlistError)
	);

	function redirectToLogin(): void {
		if (redirecting) return;

		redirecting = true;
		const target = `${page.url.pathname}${page.url.search}`;
		void goto(`/login?redirectTo=${encodeURIComponent(target)}`, { replaceState: true });
	}

	function failureMessage(cause: unknown, fallback: string): string {
		if (isUnauthorized(cause)) {
			redirectToLogin();
			return '';
		}

		return errorMessage(cause, fallback);
	}

	async function loadDashboard(): Promise<void> {
		loading = true;
		ordersError = '';
		addressesError = '';
		paymentMethodsError = '';
		wishlistError = '';

		const [ordersResult, addressesResult, paymentMethodsResult, wishlistResult] =
			await Promise.allSettled([
				listOrders(1, 5),
				listAddresses(),
				listPaymentMethods(),
				listWishlist()
			]);

		if (ordersResult.status === 'fulfilled') {
			orders = ordersResult.value.data;
			ordersTotal = ordersResult.value.total ?? orders.length;
		} else {
			orders = [];
			ordersError = failureMessage(ordersResult.reason, 'account_home_orders_load_failed');
		}

		if (addressesResult.status === 'fulfilled') {
			addresses = addressesResult.value;
		} else {
			addresses = [];
			addressesError = failureMessage(addressesResult.reason, 'account_home_addresses_load_failed');
		}

		if (paymentMethodsResult.status === 'fulfilled') {
			paymentMethods = paymentMethodsResult.value;
		} else {
			paymentMethods = [];
			paymentMethodsError = failureMessage(
				paymentMethodsResult.reason,
				'account_home_payment_methods_load_failed'
			);
		}

		if (wishlistResult.status === 'fulfilled') {
			wishlist = wishlistResult.value;
		} else {
			wishlist = [];
			wishlistError = failureMessage(wishlistResult.reason, 'account_home_wishlist_load_failed');
		}

		loading = false;
	}

	onMount(() => {
		let started = false;

		const unsubscribe = session.subscribe((state) => {
			if (state.isPending || started) return;

			if (!state.data?.user) {
				redirectToLogin();
				return;
			}

			started = true;
			void loadDashboard();
		});

		return unsubscribe;
	});
</script>

<AccountPageShell title={m.account_home_title()} description={m.account_home_description()}>
	{#if hasError}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			<span>{m.account_home_partial_error()}</span>
			<Button variant="outline" size="sm" onclick={() => void loadDashboard()}
				>{m.common_retry()}</Button
			>
		</div>
	{/if}

	<Card.Root class="max-md:hidden">
		<Card.Content class="flex flex-col gap-4">
			<div class="flex items-center gap-4">
				<UserAvatar
					image={user?.image}
					name={user?.name}
					email={user?.email}
					class="size-14 sm:size-16"
					labelClass="text-lg"
				/>
				<div class="min-w-0 space-y-1">
					<div class="flex flex-wrap items-center gap-2">
						<p class="truncate text-lg font-semibold text-foreground">
							{user?.name || m.account_home_fallback_name()}
						</p>
						<Badge variant="secondary">{m.account_home_role_customer()}</Badge>
					</div>
					<p class="truncate text-sm text-muted-foreground">
						{user?.email || m.account_home_no_email()}
					</p>
				</div>
			</div>
			<Separator />
			<div class="flex flex-wrap items-center gap-2">
				<Button href="/account/orders">{m.account_home_view_orders()}</Button>
				<Button variant="outline" href="/account/addresses">{m.account_home_my_addresses()}</Button>
			</div>
		</Card.Content>
	</Card.Root>

	{#if loading}
		<div class="grid grid-cols-2 gap-3 md:gap-4">
			{#each Array(4) as _, index (index)}
				<Card.Root>
					<Card.Content class="flex flex-col gap-3">
						<Skeleton class="h-4 w-24" />
						<Skeleton class="h-8 w-32" />
						<Skeleton class="h-5 w-40" />
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
		<Card.Root>
			<Card.Header>
				<Card.Title>{m.account_home_recent_orders()}</Card.Title>
				<Card.Description>{m.account_home_recent_orders_loading()}</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3">
				{#each Array(3) as _, index (index)}
					<Skeleton class="h-12 w-full" />
				{/each}
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="grid grid-cols-2 gap-3 md:gap-4">
			<Card.Root>
				<Card.Content class="flex h-full flex-col gap-2 max-md:px-3 max-md:py-3 md:gap-3">
					<div class="flex items-start justify-between gap-3">
						<div class="space-y-1">
							<p class="text-xs text-muted-foreground md:text-sm">{m.common_orders()}</p>
							<p class="text-xl font-semibold text-foreground tabular-nums md:text-2xl">
								{ordersTotal}
							</p>
						</div>
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
						>
							<Package class="size-4" aria-hidden="true" />
						</div>
					</div>
					<div class="min-h-10">
						{#if ordersError}
							<div
								class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
								role="alert"
							>
								{ordersError}
							</div>
						{:else if latestOrder}
							<div class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
								<OrderStatusBadge status={latestOrder.status} />
								<span>{formatDate(latestOrder.placedAt)}</span>
							</div>
						{:else}
							<p class="text-sm text-muted-foreground">{m.account_home_no_orders()}</p>
						{/if}
					</div>
					<Button
						variant="outline"
						size="sm"
						class="mt-auto w-full max-md:h-10 max-md:px-2 md:w-fit"
						href="/account/orders"
					>
						{m.account_home_view_orders()}
					</Button>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Content class="flex h-full flex-col gap-2 max-md:px-3 max-md:py-3 md:gap-3">
					<div class="flex items-start justify-between gap-3">
						<div class="space-y-1">
							<p class="text-xs text-muted-foreground md:text-sm">{m.common_wishlist()}</p>
							<p class="text-xl font-semibold text-foreground tabular-nums md:text-2xl">
								{wishlist?.length ?? 0}
							</p>
						</div>
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
						>
							<Heart class="size-4" aria-hidden="true" />
						</div>
					</div>
					<div class="min-h-10">
						{#if wishlistError}
							<div
								class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
								role="alert"
							>
								{wishlistError}
							</div>
						{:else if wishlist && wishlist.length > 0}
							<p class="truncate text-sm text-muted-foreground">{wishlist[0].name}</p>
						{:else}
							<p class="text-sm text-muted-foreground">{m.account_home_no_wishlist()}</p>
						{/if}
					</div>
					<Button
						variant="outline"
						size="sm"
						class="mt-auto w-full max-md:h-10 max-md:px-2 md:w-fit"
						href="/account/wishlist"
					>
						{m.account_home_view_wishlist()}
					</Button>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Content class="flex h-full flex-col gap-2 max-md:px-3 max-md:py-3 md:gap-3">
					<div class="flex items-start justify-between gap-3">
						<div class="space-y-1">
							<p class="text-xs text-muted-foreground md:text-sm">{m.common_addresses()}</p>
							<p class="text-xl font-semibold text-foreground tabular-nums md:text-2xl">
								{addresses?.length ?? 0}
							</p>
						</div>
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
						>
							<MapPin class="size-4" aria-hidden="true" />
						</div>
					</div>
					<div class="min-h-10">
						{#if addressesError}
							<div
								class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
								role="alert"
							>
								{addressesError}
							</div>
						{:else if defaultAddress}
							<p class="truncate text-sm font-medium text-foreground">
								{defaultAddress.recipientName}
							</p>
							<p class="truncate text-xs text-muted-foreground">{defaultAddress.city}</p>
						{:else}
							<p class="text-sm text-muted-foreground">{m.account_home_no_addresses()}</p>
						{/if}
					</div>
					<Button
						variant="outline"
						size="sm"
						class="mt-auto w-full max-md:h-10 max-md:px-2 md:w-fit"
						href="/account/addresses"
					>
						{m.account_home_manage_addresses()}
					</Button>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Content class="flex h-full flex-col gap-2 max-md:px-3 max-md:py-3 md:gap-3">
					<div class="flex items-start justify-between gap-3">
						<div class="space-y-1">
							<p class="text-xs text-muted-foreground md:text-sm">
								{m.account_home_payment_methods()}
							</p>
							<p class="text-xl font-semibold text-foreground tabular-nums md:text-2xl">
								{paymentMethods?.length ?? 0}
							</p>
						</div>
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
						>
							<CreditCard class="size-4" aria-hidden="true" />
						</div>
					</div>
					<div class="min-h-10">
						{#if paymentMethodsError}
							<div
								class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
								role="alert"
							>
								{paymentMethodsError}
							</div>
						{:else if defaultPaymentMethod}
							<p class="truncate text-sm font-medium text-foreground">
								{defaultPaymentMethod.brand} •••• {defaultPaymentMethod.last4}
							</p>
							<p class="text-xs text-muted-foreground">
								{defaultPaymentMethod.isDefault
									? m.account_home_method_default()
									: m.account_home_method_saved()}
							</p>
						{:else}
							<p class="text-sm text-muted-foreground">{m.account_home_no_payment_methods()}</p>
						{/if}
					</div>
					<Button
						variant="outline"
						size="sm"
						class="mt-auto w-full max-md:h-10 max-md:px-2 md:w-fit"
						href="/account/payment"
					>
						{m.account_home_manage_payment()}
					</Button>
				</Card.Content>
			</Card.Root>
		</div>

		<Card.Root>
			<Card.Header class="flex flex-row flex-wrap items-start justify-between gap-3">
				<div class="space-y-1">
					<Card.Title>{m.account_home_recent_orders()}</Card.Title>
					<Card.Description>{m.account_home_recent_orders_description()}</Card.Description>
				</div>
				<Button variant="outline" size="sm" href="/account/orders">{m.common_view_all()}</Button>
			</Card.Header>
			<Card.Content>
				{#if ordersError}
					<div
						class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
						role="alert"
					>
						{ordersError}
					</div>
				{:else if orders && orders.length > 0}
					<ul class="divide-y divide-border">
						{#each orders as order (order.id)}
							<li>
								<a
									href={`/account/orders/${order.orderNumber}`}
									class="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
								>
									<div class="min-w-0 space-y-1">
										<p class="truncate text-sm font-medium text-foreground">
											#{order.orderNumber}
										</p>
										<p class="text-xs text-muted-foreground">{formatDate(order.placedAt)}</p>
									</div>
									<div class="flex flex-wrap items-center gap-3 sm:justify-end">
										<OrderStatusBadge status={order.status} />
										<span class="text-sm font-medium text-foreground tabular-nums">
											{formatMoney(order.grandTotal, order.currency)}
										</span>
									</div>
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<EmptyState
						title={m.account_home_empty_orders_title()}
						description={m.account_home_empty_orders_description()}
					>
						{#snippet icon()}
							<Package class="size-5" aria-hidden="true" />
						{/snippet}
						{#snippet action()}
							<Button href="/products">{m.common_browse_products()}</Button>
						{/snippet}
					</EmptyState>
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.account_home_quick_links()}</Card.Title>
			<Card.Description>{m.account_home_quick_links_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
			<Button variant="outline" class="justify-start" href="/account/payment">
				<CreditCard class="size-4" aria-hidden="true" />
				{m.common_payment()}
			</Button>
			<Button variant="outline" class="justify-start" href="/account/gift-cards">
				<Gift class="size-4" aria-hidden="true" />
				{m.account_home_gift_cards()}
			</Button>
			<Button variant="outline" class="justify-start" href="/account/returns-refunds">
				<RotateCcw class="size-4" aria-hidden="true" />
				{m.account_home_returns_refunds()}
			</Button>
			<Button variant="outline" class="justify-start" href="/account/support-tickets">
				<LifeBuoy class="size-4" aria-hidden="true" />
				{m.account_home_support_tickets()}
			</Button>
			<Button variant="outline" class="justify-start" href="/account/newsletter">
				<Mail class="size-4" aria-hidden="true" />
				{m.account_home_newsletter()}
			</Button>
			<Button variant="outline" class="justify-start" href="/account/order-tracking">
				<Truck class="size-4" aria-hidden="true" />
				{m.account_home_track_order()}
			</Button>
		</Card.Content>
	</Card.Root>
</AccountPageShell>
