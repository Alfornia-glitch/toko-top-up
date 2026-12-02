<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { CreditCard, MapPin, ShoppingCart, UserRound } from '@lucide/svelte';
	import { site } from '../site.svelte.ts';
	import { cartForms } from '../cart-forms.svelte.ts';

	type Step = 'cart' | 'account' | 'address' | 'payment';

	let { current }: { current: Step } = $props();

	const order: Step[] = ['cart', 'account', 'address', 'payment'];
	const isTopup = $derived(site.storefrontLayout === 'topup');
	// Top-up stores always ask for account details; regular stores only when a cart product has forms.
	const showAccount = $derived(isTopup || cartForms.needed);
	// Top-up stores never take a delivery address.
	const showAddress = $derived(!isTopup);

	const steps = $derived(
		[
			{
				id: 'cart' as const,
				href: '/cart',
				label: m.common_cart(),
				icon: ShoppingCart,
				show: true
			},
			{
				id: 'account' as const,
				href: '/checkout/account',
				label: m.checkout_account_step(),
				icon: UserRound,
				show: showAccount
			},
			{
				id: 'address' as const,
				href: '/checkout/address',
				label: m.common_address(),
				icon: MapPin,
				show: showAddress
			},
			{
				id: 'payment' as const,
				href: '/checkout/payment',
				label: m.common_payment(),
				icon: CreditCard,
				show: true
			}
		].filter((step) => step.show)
	);

	const reached = (step: Step) => order.indexOf(step) <= order.indexOf(current);
</script>

<nav
	aria-label={m.cart_checkout_progress()}
	class="mt-6 overflow-x-auto rounded-xl border bg-muted/40 p-4 sm:p-5"
>
	<div class="flex w-max min-w-full items-center gap-2 sm:w-full sm:gap-4">
		{#each steps as step, index (step.id)}
			{#if index > 0}
				<div class="h-px min-w-4 flex-1 bg-border" aria-hidden="true"></div>
			{/if}
			<a
				href={step.href}
				aria-current={step.id === current ? 'step' : undefined}
				class="flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap sm:gap-3"
			>
				<span
					class="flex size-9 shrink-0 items-center justify-center rounded-full {reached(step.id)
						? 'bg-primary text-primary-foreground shadow-sm'
						: 'border bg-background text-muted-foreground'}"
				>
					<step.icon class="size-4" />
				</span>
				<span
					class="text-sm font-medium sm:text-base {reached(step.id)
						? 'text-foreground'
						: 'text-muted-foreground'}">{step.label}</span
				>
			</a>
		{/each}
	</div>
</nav>
