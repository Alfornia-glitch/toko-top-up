<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { CircleCheck, CircleX, Clock, Receipt, RotateCw } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { formatDate, formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let refreshing = $state(false);

	async function refresh() {
		refreshing = true;
		try {
			await invalidateAll();
		} finally {
			refreshing = false;
		}
	}

	const copy = $derived.by(() => {
		switch (data.state) {
			case 'paid':
				return {
					title: 'Payment received',
					body: 'Thank you. Your payment is confirmed and we are preparing your order.',
					badge: 'Paid',
					badgeVariant: 'default' as const,
					icon: CircleCheck
				};
			case 'failed':
				return {
					title: 'Payment not completed',
					body: 'This payment was not completed, so the order has been cancelled.',
					badge: 'Cancelled',
					badgeVariant: 'destructive' as const,
					icon: CircleX
				};
			case 'refunded':
				return {
					title: 'Order refunded',
					body: 'The payment for this order has been refunded.',
					badge: 'Refunded',
					badgeVariant: 'secondary' as const,
					icon: Receipt
				};
			default:
				return {
					title: 'Waiting for payment confirmation',
					body: "We're waiting for iPaymu to confirm your payment. This usually takes a moment. Refresh to check again.",
					badge: 'Pending',
					badgeVariant: 'secondary' as const,
					icon: Clock
				};
		}
	});
</script>

<div class="relative flex size-full flex-col items-center bg-background">
	<SiteHeader />
	<div
		class="flex min-h-[70svh] w-full flex-col items-center justify-center bg-background py-6 md:min-h-0 md:justify-start md:bg-white md:py-14"
	>
		<main class="mx-auto w-full max-w-[640px] px-4 sm:px-8">
			<Card.Root>
				<Card.Header class="items-center text-center md:items-start md:text-left">
					<span
						class="mx-auto flex size-14 items-center justify-center rounded-full bg-muted md:hidden"
					>
						<copy.icon class="size-7 text-muted-foreground" />
					</span>
					<div
						class="flex flex-col items-center gap-3 md:flex-row md:items-start md:justify-between md:gap-4"
					>
						<div class="flex flex-col items-center gap-1 md:items-stretch">
							<Card.Title class="text-xl">{copy.title}</Card.Title>
							<Card.Description>Order {data.order.orderNumber}</Card.Description>
						</div>
						<Badge variant={copy.badgeVariant}>{copy.badge}</Badge>
					</div>
				</Card.Header>

				<Card.Content class="flex flex-col gap-4 text-center md:text-left">
					<div class="flex items-start gap-3">
						<copy.icon class="mt-0.5 hidden size-5 shrink-0 text-muted-foreground md:block" />
						<p class="flex-1 text-sm text-muted-foreground">{copy.body}</p>
					</div>

					{#if data.leftPaymentPage && data.state === 'pending'}
						<p class="text-sm text-muted-foreground">
							You left the payment page before paying. The order stays open until the payment
							expires.
						</p>
					{/if}

					<div
						class="flex flex-wrap justify-between gap-2 border-t pt-4 text-sm max-md:flex-col max-md:items-center max-md:text-center"
					>
						<span class="text-muted-foreground">
							Placed {formatDate(data.order.placedAt)}
						</span>
						<span class="font-medium">
							{formatMoney(data.order.grandTotal, data.order.currency)}
						</span>
					</div>
				</Card.Content>

				<Card.Footer class="flex flex-col gap-2 md:flex-row md:justify-end">
					{#if data.state === 'pending'}
						<Button
							variant="outline"
							class="h-11 w-full md:h-10 md:w-auto"
							onclick={refresh}
							disabled={refreshing}
						>
							{#if refreshing}
								<Spinner />
							{:else}
								<RotateCw class="size-4" />
							{/if}
							Refresh status
						</Button>
					{/if}
					<Button
						class="h-11 w-full md:h-10 md:w-auto"
						href={`/account/orders/${encodeURIComponent(data.order.orderNumber)}`}
					>
						View order
					</Button>
				</Card.Footer>
			</Card.Root>
		</main>
	</div>
	<SiteFooter />
</div>
