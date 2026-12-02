<script lang="ts">
	import {
		isAccountOnlyDestination,
		readAccountDetails
	} from '#lib/frontend/modules/commerce/account-form.ts';
	import {
		formatDate as formatDateOnlyRaw,
		formatDateTime,
		formatMoney
	} from '#lib/frontend/modules/commerce/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { enumLabel, errorMessage, statusLabel } from '#lib/frontend/i18n/index.ts';
	import { onMount } from 'svelte';
	import { timelineMessage } from '#lib/frontend/i18n/events.ts';
	import { readShipmentEvents } from '#modules/orders/index.ts';
	import { page } from '$app/state';
	import { ArrowLeft, LoaderCircle, Package, Save, Truck } from '@lucide/svelte';
	import StatusBadge from '#lib/frontend/components/admin/StatusBadge.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Dialog from '#lib/frontend/components/ui/dialog/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';

	type OrderItem = {
		id: string;
		productNameSnapshot: string;
		skuSnapshot: string;
		imageUrlSnapshot: string | null;
		quantity: number;
		unitPrice: number;
		total: number;
		status: string;
	};

	type OrderEvent = {
		id: string;
		type: string;
		message: string;
		actorUserId: string | null;
		createdAt: string;
	};

	type Shipment = {
		id: string;
		carrier: string;
		/** Empty for a manual shipment without a tracking number. */
		trackingNumber: string;
		status: string;
		provider: string;
		externalId: string | null;
		shippedAt: string | null;
		deliveredAt: string | null;
		eventsJson: unknown[] | null;
		createdAt: string;
	};

	type Payment = {
		id: string;
		provider: string;
		providerRef: string | null;
		amount: number;
		status: string;
		paidAt: string | null;
		failureReason: string | null;
		method: string | null;
		note: string | null;
	};

	type Customer = {
		id: string;
		name: string | null;
		email: string | null;
	};

	type OrderDetail = {
		id: string;
		orderNumber: string;
		userId: string | null;
		status: string;
		paymentStatus: string;
		fulfillmentStatus: string;
		subtotal: number;
		discount: number;
		shipping: number;
		tax: number;
		grandTotal: number;
		currency: string;
		shippingAddressJson: unknown;
		billingAddressJson: unknown;
		trackingNumber: string | null;
		carrier: string | null;
		estimatedDeliveryAt: string | null;
		placedAt: string;
		notes: string | null;
		createdAt: string;
		updatedAt: string;
		customer: Customer | null;
		items: OrderItem[];
		events: OrderEvent[];
		shipments: Shipment[];
		payments: Payment[];
	};

	type AddressShape = {
		recipientName?: string;
		phone?: string;
		line1?: string;
		line2?: string;
		city?: string;
		region?: string;
		postalCode?: string;
		country?: string;
		/** Live courier rate the buyer chose at checkout (see `readShippingSnapshot`). */
		shipping?: {
			provider?: string;
			carrier?: string;
			serviceName?: string;
			cost?: number;
		};
	};

	/** Pickup slot from `GET .../kiriminaja/schedules`. */
	type PickupSlot = {
		clock: string;
		until: string | null;
		expired: boolean;
		libur: boolean;
	};

	/** A courier shipment in one of these statuses can no longer be cancelled. */
	const FINAL_SHIPMENT_STATUSES = ['delivered', 'returned'];

	/** Statuses an admin can record on a manual shipment. */
	const MANUAL_SHIPMENT_STATUSES = [
		'processing',
		'shipped',
		'in_transit',
		'out_for_delivery',
		'delivered',
		'returned',
		'problem',
		'cancelled'
	];

	/** A manual shipment in one of these statuses takes no more updates. */
	const MANUAL_FINAL_STATUSES = ['delivered', 'returned', 'cancelled'];

	const orderStatuses = [
		'pending',
		'paid',
		'processing',
		'shipped',
		'delivered',
		'cancelled',
		'refunded'
	];

	const ORDER_TRANSITIONS: Record<string, string[]> = {
		pending: ['paid', 'cancelled'],
		paid: ['processing', 'cancelled', 'refunded'],
		processing: ['shipped', 'cancelled', 'refunded'],
		shipped: ['delivered', 'refunded'],
		delivered: ['refunded'],
		cancelled: [],
		refunded: []
	};

	let order = $state<OrderDetail | null>(null);
	let loading = $state(true);
	let error = $state('');
	let actionError = $state('');

	let status = $state('');
	let trackingNumber = $state('');
	let carrier = $state('');
	let estimatedDelivery = $state('');
	let savingFulfillment = $state(false);

	let note = $state('');
	let savingNote = $state(false);

	let settleReference = $state('');
	let settleNote = $state('');
	let settling = $state(false);

	let shipOpen = $state(false);
	let shipCarrier = $state('');
	let shipTracking = $state('');
	let shipStatus = $state('shipped');
	let shipping = $state(false);
	let shipError = $state('');

	let updateOpen = $state(false);
	let updateShipmentId = $state<string | null>(null);
	let updateStatus = $state('');
	let updateAt = $state('');
	let updateLocation = $state('');
	let updateNote = $state('');
	let updateTracking = $state('');
	let updating = $state(false);
	let updateError = $state('');

	let schedules = $state<PickupSlot[]>([]);
	let schedulesLoading = $state(false);
	let schedule = $state('');
	let bookError = $state('');
	let booking = $state(false);

	let cancelOpen = $state(false);
	let cancelReason = $state('');
	let cancelError = $state('');
	let cancelling = $state(false);

	onMount(() => {
		void load(page.params.id);
	});

	async function load(id: string | undefined) {
		if (!id) {
			error = m.admin_ops_order_not_found_short();
			loading = false;
			return;
		}

		loading = true;
		error = '';

		try {
			const response = await fetch(`/api/admin/orders/${id}`);
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(errorMessage(payload, 'admin_ops_order_load_failed'));

			order = payload.data as OrderDetail;
			syncForm(order);
			if (isKiriminAjaOrder(order) && !activeKiriminAjaShipment(order)) {
				void loadSchedules(order.id);
			}
		} catch (err) {
			error = errorMessage(err, 'admin_ops_order_load_failed');
		} finally {
			loading = false;
		}
	}

	function syncForm(value: OrderDetail) {
		status = value.status;
		trackingNumber = value.trackingNumber ?? '';
		carrier = value.carrier ?? '';
		estimatedDelivery = toDatetimeLocal(value.estimatedDeliveryAt);
	}

	function toDatetimeLocal(value: string | null) {
		if (!value) return '';
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '';

		const pad = (input: number) => String(input).padStart(2, '0');
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
	}

	function isTransitionAllowed(from: string, to: string) {
		return from === to || (ORDER_TRANSITIONS[from] ?? []).includes(to);
	}

	const statusInvalid = $derived(order ? !isTransitionAllowed(order.status, status) : false);
	const shipmentDisabled = $derived(
		!order || ['pending', 'cancelled', 'refunded'].includes(order.status)
	);

	const accountGroups = $derived(readAccountDetails(order?.shippingAddressJson ?? null));
	// Top-up orders have no delivery address; regular orders with forms keep both.
	const accountOnly = $derived(isAccountOnlyDestination(order?.shippingAddressJson ?? null));

	const isKiriminAja = $derived(order ? isKiriminAjaOrder(order) : false);
	const activeShipment = $derived(order ? activeKiriminAjaShipment(order) : null);
	const openSlots = $derived(schedules.filter((slot) => !slot.expired && !slot.libur));
	const chosenService = $derived.by(() => {
		const shipping = parseAddress(order?.shippingAddressJson)?.shipping;
		if (!shipping?.serviceName) return null;
		return {
			service: [shipping.carrier, shipping.serviceName].filter(Boolean).join(' '),
			cost: shipping.cost ?? 0
		};
	});

	function isKiriminAjaOrder(value: OrderDetail): boolean {
		return parseAddress(value.shippingAddressJson)?.shipping?.provider === 'kiriminaja';
	}

	function activeKiriminAjaShipment(value: OrderDetail): Shipment | null {
		return (
			value.shipments.find(
				(shipment) => shipment.provider === 'kiriminaja' && shipment.status !== 'cancelled'
			) ?? null
		);
	}

	function formatSlot(clock: string): string {
		return formatDateTime(clock.replace(' ', 'T')) || clock;
	}

	const sortedEvents = $derived(
		[...(order?.events ?? [])].sort(
			(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
		)
	);

	function parseAddress(value: unknown): AddressShape | null {
		if (!value) return null;

		if (typeof value === 'string') {
			try {
				const parsed = JSON.parse(value);
				return parsed && typeof parsed === 'object' ? (parsed as AddressShape) : null;
			} catch {
				return null;
			}
		}

		return typeof value === 'object' ? (value as AddressShape) : null;
	}

	function addressLine(address: AddressShape) {
		return [address.city, address.region, address.postalCode].filter(Boolean).join(', ');
	}

	async function loadSchedules(id: string) {
		schedulesLoading = true;

		try {
			const response = await fetch(`/api/admin/orders/${id}/shipments/kiriminaja/schedules`);
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) {
				throw new Error(errorMessage(payload, 'admin_ops_order_kiriminaja_schedules_failed'));
			}

			schedules = payload.data as PickupSlot[];
			const open = schedules.filter((slot) => !slot.expired && !slot.libur);
			if (!open.some((slot) => slot.clock === schedule)) schedule = open[0]?.clock ?? '';
		} catch (err) {
			schedules = [];
			bookError = errorMessage(err, 'admin_ops_order_kiriminaja_schedules_failed');
		} finally {
			schedulesLoading = false;
		}
	}

	async function bookPickup(event: SubmitEvent) {
		event.preventDefault();
		if (!order) return;

		bookError = '';
		booking = true;

		try {
			const response = await fetch(`/api/admin/orders/${order.id}/shipments/kiriminaja`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(schedule ? { schedule } : {})
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) {
				throw new Error(errorMessage(payload, 'admin_ops_order_kiriminaja_book_failed'));
			}

			await load(order.id);
		} catch (err) {
			bookError = errorMessage(err, 'admin_ops_order_kiriminaja_book_failed');
		} finally {
			booking = false;
		}
	}

	function openCancel() {
		cancelReason = '';
		cancelError = '';
		cancelOpen = true;
	}

	async function cancelPickup(event: SubmitEvent) {
		event.preventDefault();
		if (!order) return;

		const reason = cancelReason.trim();
		if (reason.length < 5 || reason.length > 200) {
			cancelError = m.admin_ops_order_kiriminaja_reason_invalid();
			return;
		}

		cancelError = '';
		cancelling = true;

		try {
			const response = await fetch(`/api/admin/orders/${order.id}/shipments/kiriminaja/cancel`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ reason })
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) {
				throw new Error(errorMessage(payload, 'admin_ops_order_kiriminaja_cancel_failed'));
			}

			cancelOpen = false;
			cancelReason = '';
			await load(order.id);
		} catch (err) {
			cancelError = errorMessage(err, 'admin_ops_order_kiriminaja_cancel_failed');
		} finally {
			cancelling = false;
		}
	}

	async function saveFulfillment(event: SubmitEvent) {
		event.preventDefault();
		if (!order) return;

		actionError = '';

		if (!isTransitionAllowed(order.status, status)) {
			actionError = m.admin_ops_order_invalid_transition({
				from: statusLabel('order', order.status),
				to: statusLabel('order', status)
			});
			return;
		}

		savingFulfillment = true;

		try {
			const response = await fetch(`/api/admin/orders/${order.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					status,
					trackingNumber: trackingNumber.trim() || null,
					carrier: carrier.trim() || null,
					estimatedDeliveryAt: estimatedDelivery ? new Date(estimatedDelivery).toISOString() : null
				})
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(errorMessage(payload, 'admin_ops_order_update_failed'));

			await load(order.id);
		} catch (err) {
			actionError = errorMessage(err, 'admin_ops_order_update_failed');
		} finally {
			savingFulfillment = false;
		}
	}

	async function addNote(event: SubmitEvent) {
		event.preventDefault();
		if (!order || !note.trim()) return;

		actionError = '';
		savingNote = true;

		try {
			const response = await fetch(`/api/admin/orders/${order.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ note: note.trim() })
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(errorMessage(payload, 'admin_ops_order_note_failed'));

			note = '';
			await load(order.id);
		} catch (err) {
			actionError = errorMessage(err, 'admin_ops_order_note_failed');
		} finally {
			savingNote = false;
		}
	}

	/** Manual and iPaymu payments can be settled here. QRIS is verified from the payments queue. */
	const pendingPayment = $derived(
		order?.payments.find(
			(payment) =>
				payment.status === 'pending' &&
				(payment.provider === 'manual' || payment.provider === 'ipaymu')
		) ?? null
	);

	async function settlePayment(event: SubmitEvent) {
		event.preventDefault();
		if (!order || !pendingPayment) return;

		actionError = '';
		settling = true;

		try {
			const response = await fetch(`/api/admin/orders/${order.id}/settle`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					paymentId: pendingPayment.id,
					reference: settleReference.trim() || null,
					note: settleNote.trim() || null
				})
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(payload.error ?? 'Could not settle payment');

			settleReference = '';
			settleNote = '';
			await load(order.id);
		} catch (err) {
			actionError = err instanceof Error ? err.message : 'Could not settle payment';
		} finally {
			settling = false;
		}
	}

	function openShip() {
		if (!order) return;
		shipCarrier = order.carrier ?? '';
		shipTracking = order.trackingNumber ?? '';
		shipStatus = 'shipped';
		shipError = '';
		shipOpen = true;
	}

	function shipStatusLabel(value: string): string {
		return value === 'processing'
			? m.admin_ops_order_ship_status_processing()
			: m.admin_ops_order_ship_status_shipped();
	}

	function openShipmentUpdate(shipment: Shipment) {
		updateShipmentId = shipment.id;
		updateStatus = shipment.status;
		updateAt = toDatetimeLocal(new Date().toISOString());
		updateLocation = '';
		updateNote = '';
		updateTracking = shipment.trackingNumber ?? '';
		updateError = '';
		updateOpen = true;
	}

	async function updateShipmentStatus(event: SubmitEvent) {
		event.preventDefault();
		if (!order || !updateShipmentId) return;

		updateError = '';
		updating = true;

		try {
			const at = updateAt ? new Date(updateAt) : null;
			const response = await fetch(`/api/admin/orders/${order.id}/shipments/${updateShipmentId}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					status: updateStatus,
					at: at && !Number.isNaN(at.getTime()) ? at.toISOString() : undefined,
					location: updateLocation.trim() || null,
					note: updateNote.trim() || null,
					trackingNumber: updateTracking.trim() || null
				})
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(errorMessage(payload, 'admin_ops_order_update_failed'));

			updateOpen = false;
			await load(order.id);
		} catch (err) {
			updateError = errorMessage(err, 'admin_ops_order_update_failed');
		} finally {
			updating = false;
		}
	}

	async function shipOrder(event: SubmitEvent) {
		event.preventDefault();
		if (!order) return;

		shipError = '';

		const nextCarrier = shipCarrier.trim();
		const nextTracking = shipTracking.trim();

		if (!nextCarrier) {
			shipError = m.admin_ops_order_ship_required();
			return;
		}

		shipping = true;

		try {
			const response = await fetch(`/api/admin/orders/${order.id}/shipments`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					carrier: nextCarrier,
					trackingNumber: nextTracking || undefined,
					status: shipStatus
				})
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(errorMessage(payload, 'admin_ops_order_ship_failed'));

			shipOpen = false;
			await load(order.id);
		} catch (err) {
			shipError = errorMessage(err, 'admin_ops_order_ship_failed');
		} finally {
			shipping = false;
		}
	}

	function formatDate(value: string | null) {
		return formatDateTime(value) || '—';
	}

	function formatDateOnly(value: string | null) {
		return formatDateOnlyRaw(value) || '—';
	}
</script>

{#if loading}
	<div class="flex h-64 items-center justify-center">
		<LoaderCircle class="size-6 animate-spin text-muted-foreground" />
	</div>
{:else if error}
	<Card.Root>
		<Card.Content class="space-y-4 py-10 text-center">
			<p class="text-sm text-destructive">{error}</p>
			<div class="flex justify-center gap-2">
				<Button variant="outline" href="/admin/orders">
					<ArrowLeft class="size-4" />
					{m.admin_ops_order_back()}
				</Button>
				<Button onclick={() => void load(page.params.id)}>{m.common_retry()}</Button>
			</div>
		</Card.Content>
	</Card.Root>
{:else if order}
	<div class="space-y-4 pb-24 md:space-y-6 md:pb-0">
		<div
			class="flex flex-wrap items-start justify-between gap-3 max-md:rounded-xl max-md:border max-md:bg-card max-md:p-4"
		>
			<div class="min-w-0 flex-1 space-y-2">
				<Button variant="ghost" size="sm" href="/admin/orders" class="max-md:-ml-2">
					<ArrowLeft class="size-4" />
					{m.admin_ops_order_back()}
				</Button>
				<div class="flex flex-wrap items-center gap-2">
					<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
						{m.admin_ops_order_heading({ number: order.orderNumber })}
					</h1>
					<StatusBadge kind="order" status={order.status} />
					<StatusBadge kind="payment" status={order.paymentStatus} />
					<StatusBadge kind="fulfillment" status={order.fulfillmentStatus} />
				</div>
				<p class="text-sm text-muted-foreground">
					{m.admin_ops_order_placed({ date: formatDate(order.placedAt) })}
				</p>
				<p class="text-lg font-semibold md:hidden">
					{formatMoney(order.grandTotal, order.currency)}
				</p>
			</div>
			<div class="flex flex-wrap items-center gap-2 max-md:hidden">
				<Button variant="outline" onclick={openShip} disabled={shipmentDisabled}>
					<Truck class="size-4" />
					{m.admin_ops_order_ship()}
				</Button>
			</div>
		</div>

		{#if shipmentDisabled}
			<div class="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
				{m.admin_ops_order_ship_blocked({ status: statusLabel('order', order.status) })}
			</div>
		{/if}

		{#if actionError}
			<div
				class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
				role="alert"
			>
				{actionError}
			</div>
		{/if}

		<div class="grid gap-4 lg:grid-cols-3">
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.common_customer()}</Card.Title>
					<Card.Description>{m.admin_ops_order_customer_desc()}</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-1 text-sm">
					{#if order.customer}
						<p class="font-medium">{order.customer.name ?? m.admin_ops_return_unnamed()}</p>
						<p class="break-all text-muted-foreground">
							{order.customer.email ?? m.admin_ops_return_no_email()}
						</p>
						<p class="text-xs text-muted-foreground">
							{m.admin_ops_return_user_id({ id: order.customer.id })}
						</p>
					{:else}
						<p class="text-muted-foreground">{m.admin_ops_order_guest()}</p>
						{#if order.userId}
							<p class="text-xs text-muted-foreground">
								{m.admin_ops_return_user_id({ id: order.userId })}
							</p>
						{/if}
					{/if}
				</Card.Content>
			</Card.Root>

			{#if accountGroups}
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_ops_order_account_details()}</Card.Title>
					</Card.Header>
					<Card.Content class="flex flex-col gap-5">
						{#each accountGroups as group, index (index)}
							<div class="flex flex-col gap-2">
								{#if group.productName || group.name}
									<div class="flex flex-col">
										{#if group.productName}
											<p class="text-sm font-medium text-foreground">{group.productName}</p>
										{/if}
										{#if group.name}
											<p class="text-xs text-muted-foreground">{group.name}</p>
										{/if}
									</div>
								{/if}
								<dl class="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-0.5">
									{#each group.details as detail (detail.id)}
										<div
											class="flex justify-between gap-4 max-sm:border-b max-sm:pb-1.5 max-sm:last:border-0 sm:contents"
										>
											<dt class="text-muted-foreground">{detail.label}</dt>
											<dd class="text-right font-medium break-words text-foreground sm:text-left">
												{detail.value}
											</dd>
										</div>
									{/each}
								</dl>
							</div>
						{/each}
					</Card.Content>
				</Card.Root>
			{/if}

			{#if !accountOnly}
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_ops_order_shipping_address()}</Card.Title>
					</Card.Header>
					<Card.Content>
						{#if parseAddress(order.shippingAddressJson)}
							{@const address = parseAddress(order.shippingAddressJson) as AddressShape}
							<address class="space-y-0.5 text-sm text-muted-foreground not-italic">
								{#if address.recipientName}
									<p class="font-medium text-foreground">{address.recipientName}</p>
								{/if}
								{#if address.line1}<p>{address.line1}</p>{/if}
								{#if address.line2}<p>{address.line2}</p>{/if}
								{#if addressLine(address)}<p>{addressLine(address)}</p>{/if}
								{#if address.country}<p>{address.country}</p>{/if}
								{#if address.phone}<p>{address.phone}</p>{/if}
							</address>
						{:else}
							<p class="text-sm text-muted-foreground">{m.admin_ops_order_no_shipping_address()}</p>
						{/if}
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_ops_order_billing_address()}</Card.Title>
					</Card.Header>
					<Card.Content>
						{#if parseAddress(order.billingAddressJson)}
							{@const address = parseAddress(order.billingAddressJson) as AddressShape}
							<address class="space-y-0.5 text-sm text-muted-foreground not-italic">
								{#if address.recipientName}
									<p class="font-medium text-foreground">{address.recipientName}</p>
								{/if}
								{#if address.line1}<p>{address.line1}</p>{/if}
								{#if address.line2}<p>{address.line2}</p>{/if}
								{#if addressLine(address)}<p>{addressLine(address)}</p>{/if}
								{#if address.country}<p>{address.country}</p>{/if}
								{#if address.phone}<p>{address.phone}</p>{/if}
							</address>
						{:else}
							<p class="text-sm text-muted-foreground">{m.admin_ops_order_no_billing_address()}</p>
						{/if}
					</Card.Content>
				</Card.Root>
			{/if}
		</div>

		<Card.Root>
			<Card.Header>
				<Card.Title>{m.admin_ops_order_items()}</Card.Title>
				<Card.Description>
					{m.admin_ops_order_items_desc({ count: order.items.length })}
				</Card.Description>
			</Card.Header>
			<Card.Content>
				<!-- Mobile: compact item rows -->
				<ul class="divide-y md:hidden">
					{#each order.items as item (item.id)}
						<li class="flex gap-3 py-3 first:pt-0 last:pb-0">
							{#if item.imageUrlSnapshot}
								<img
									src={item.imageUrlSnapshot}
									alt={item.productNameSnapshot}
									class="size-12 shrink-0 rounded-md border bg-muted object-cover"
									loading="lazy"
								/>
							{:else}
								<div
									class="flex size-12 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground"
								>
									<Package class="size-4" />
								</div>
							{/if}
							<div class="min-w-0 flex-1 space-y-1">
								<p class="text-sm leading-snug font-medium break-words">
									{item.productNameSnapshot}
								</p>
								<p class="text-xs text-muted-foreground">
									{item.quantity} × {formatMoney(item.unitPrice, order.currency)}
								</p>
								<div class="flex items-center justify-between gap-2 pt-0.5">
									<StatusBadge status={item.status} />
									<span class="text-sm font-medium">{formatMoney(item.total, order.currency)}</span>
								</div>
							</div>
						</li>
					{/each}
				</ul>

				<div class="hidden md:block">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>{m.common_product()}</Table.Head>
								<Table.Head class="hidden md:table-cell">SKU</Table.Head>
								<Table.Head class="text-right">{m.admin_ops_order_col_qty()}</Table.Head>
								<Table.Head class="text-right">{m.admin_ops_order_col_unit_price()}</Table.Head>
								<Table.Head class="text-right">{m.common_total()}</Table.Head>
								<Table.Head>{m.common_status()}</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each order.items as item (item.id)}
								<Table.Row>
									<Table.Cell>
										<div class="flex items-center gap-3">
											{#if item.imageUrlSnapshot}
												<img
													src={item.imageUrlSnapshot}
													alt={item.productNameSnapshot}
													class="size-10 rounded-md border bg-muted object-cover"
													loading="lazy"
												/>
											{:else}
												<div
													class="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground"
												>
													<Package class="size-4" />
												</div>
											{/if}
											<span class="min-w-0 font-medium break-words">{item.productNameSnapshot}</span
											>
										</div>
									</Table.Cell>
									<Table.Cell class="hidden md:table-cell">
										<code class="text-xs text-muted-foreground">{item.skuSnapshot}</code>
									</Table.Cell>
									<Table.Cell class="text-right">{item.quantity}</Table.Cell>
									<Table.Cell class="text-right">
										{formatMoney(item.unitPrice, order.currency)}
									</Table.Cell>
									<Table.Cell class="text-right font-medium">
										{formatMoney(item.total, order.currency)}
									</Table.Cell>
									<Table.Cell><StatusBadge status={item.status} /></Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>
			</Card.Content>
		</Card.Root>

		<div class="grid gap-4 lg:grid-cols-2">
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_totals()}</Card.Title>
					<Card.Description>{order.currency}</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-2 text-sm">
					<div class="flex items-center justify-between">
						<span class="text-muted-foreground">{m.common_subtotal()}</span>
						<span>{formatMoney(order.subtotal, order.currency)}</span>
					</div>
					{#if order.discount !== 0}
						<div class="flex items-center justify-between">
							<span class="text-muted-foreground">{m.common_discount()}</span>
							<span>-{formatMoney(order.discount, order.currency)}</span>
						</div>
					{/if}
					<div class="flex items-center justify-between">
						<span class="text-muted-foreground">{m.common_shipping()}</span>
						<span>{formatMoney(order.shipping, order.currency)}</span>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-muted-foreground">{m.common_tax()}</span>
						<span>{formatMoney(order.tax, order.currency)}</span>
					</div>
					<Separator />
					<div class="flex items-center justify-between text-base font-semibold">
						<span>{m.admin_ops_order_grand_total()}</span>
						<span>{formatMoney(order.grandTotal, order.currency)}</span>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_fulfillment()}</Card.Title>
					<Card.Description>{m.admin_ops_order_fulfillment_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<form class="grid gap-4" onsubmit={saveFulfillment}>
						<Field.Group>
							<Field.Field>
								<Field.Label for="order-status">{m.admin_ops_order_status_label()}</Field.Label>
								<Select.Root type="single" bind:value={status}>
									<Select.Trigger id="order-status" class="w-full max-md:h-10">
										<Select.Value placeholder={m.admin_ops_order_select_status()} />
									</Select.Trigger>
									<Select.Content>
										{#each orderStatuses as option (option)}
											<Select.Item
												value={option}
												label={statusLabel('order', option)}
												disabled={!isTransitionAllowed(order.status, option)}
											>
												{statusLabel('order', option)}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
								{#if statusInvalid}
									<Field.Error>
										{m.admin_ops_order_invalid_transition({
											from: statusLabel('order', order.status),
											to: statusLabel('order', status)
										})}
									</Field.Error>
								{:else}
									<Field.Description>
										{m.admin_ops_order_current_status({
											status: statusLabel('order', order.status)
										})}
									</Field.Description>
								{/if}
							</Field.Field>

							<div class="grid gap-4 sm:grid-cols-2">
								<Field.Field>
									<Field.Label for="order-carrier">{m.admin_ops_order_carrier()}</Field.Label>
									<Input
										id="order-carrier"
										bind:value={carrier}
										placeholder={m.admin_ops_order_carrier_placeholder_main()}
										class="max-md:h-10"
									/>
								</Field.Field>

								<Field.Field>
									<Field.Label for="order-tracking">{m.admin_ops_order_tracking()}</Field.Label>
									<Input
										id="order-tracking"
										bind:value={trackingNumber}
										placeholder={m.admin_ops_order_tracking()}
										class="max-md:h-10"
									/>
								</Field.Field>
							</div>

							<Field.Field>
								<Field.Label for="order-eta">{m.admin_ops_order_eta()}</Field.Label>
								<Input
									id="order-eta"
									type="datetime-local"
									bind:value={estimatedDelivery}
									class="max-md:h-10"
								/>
								<Field.Description>{m.admin_ops_order_eta_hint()}</Field.Description>
							</Field.Field>
						</Field.Group>

						<div class="flex justify-end">
							<Button
								type="submit"
								class="w-full sm:w-auto"
								disabled={savingFulfillment || statusInvalid}
							>
								<Save class="size-4" />
								{savingFulfillment ? m.common_saving() : m.admin_ops_order_save_fulfillment()}
							</Button>
						</div>
					</form>
				</Card.Content>
			</Card.Root>
		</div>

		<div class="grid gap-4 lg:grid-cols-2">
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_timeline()}</Card.Title>
					<Card.Description>{m.admin_ops_order_timeline_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if sortedEvents.length === 0}
						<p class="text-sm text-muted-foreground">{m.admin_ops_order_no_events()}</p>
					{:else}
						<ol class="space-y-3 md:space-y-4">
							{#each sortedEvents as event (event.id)}
								<li class="flex gap-3">
									<span class="mt-1.5 size-2 shrink-0 rounded-full bg-primary"></span>
									<div class="min-w-0 space-y-0.5 md:space-y-1">
										<div class="flex flex-wrap items-center gap-2">
											<StatusBadge status={event.type} />
											<span class="text-xs text-muted-foreground">
												{formatDate(event.createdAt)}
											</span>
										</div>
										<p class="text-sm break-words">{timelineMessage(event)}</p>
									</div>
								</li>
							{/each}
						</ol>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_add_note()}</Card.Title>
					<Card.Description>{m.admin_ops_order_add_note_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<form class="space-y-3" onsubmit={addNote}>
						<Textarea
							bind:value={note}
							placeholder={m.admin_ops_order_note_placeholder()}
							rows={3}
							required
						/>
						<div class="flex justify-end">
							<Button type="submit" class="w-full sm:w-auto" disabled={savingNote || !note.trim()}>
								{savingNote ? m.admin_ops_order_adding() : m.admin_ops_order_add_note()}
							</Button>
						</div>
					</form>
				</Card.Content>
			</Card.Root>
		</div>

		{#if isKiriminAja}
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_kiriminaja_title()}</Card.Title>
					<Card.Description>{m.admin_ops_order_kiriminaja_desc()}</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					{#if chosenService}
						<p class="text-sm text-muted-foreground">
							{m.admin_ops_order_kiriminaja_service({
								service: chosenService.service,
								cost: formatMoney(chosenService.cost, order.currency)
							})}
						</p>
					{/if}

					{#if activeShipment}
						<div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
							<div class="min-w-0 space-y-1">
								<p class="text-sm">{m.admin_ops_order_kiriminaja_booked()}</p>
								<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
									<StatusBadge kind="fulfillment" status={activeShipment.status} />
									<span class="break-all">{activeShipment.trackingNumber}</span>
								</div>
							</div>
							<Button
								variant="outline"
								class="max-md:w-full"
								onclick={openCancel}
								disabled={shipmentDisabled ||
									cancelling ||
									FINAL_SHIPMENT_STATUSES.includes(activeShipment.status)}
							>
								{m.admin_ops_order_kiriminaja_cancel()}
							</Button>
						</div>
					{:else}
						<form class="grid gap-4 sm:max-w-sm" onsubmit={bookPickup}>
							<Field.Field>
								<Field.Label for="kiriminaja-schedule"
									>{m.admin_ops_order_kiriminaja_schedule()}</Field.Label
								>
								<Select.Root type="single" bind:value={schedule}>
									<Select.Trigger
										id="kiriminaja-schedule"
										class="w-full max-md:h-10"
										disabled={schedulesLoading || openSlots.length === 0}
									>
										<Select.Value
											placeholder={schedulesLoading
												? m.common_loading()
												: m.admin_ops_order_kiriminaja_no_slots()}
										/>
									</Select.Trigger>
									<Select.Content>
										{#each openSlots as slot (slot.clock)}
											<Select.Item value={slot.clock} label={formatSlot(slot.clock)}>
												{formatSlot(slot.clock)}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>

							{#if bookError}
								<Field.Error>{bookError}</Field.Error>
							{/if}

							<div>
								<Button
									type="submit"
									class="w-full sm:w-auto"
									disabled={booking || shipmentDisabled || schedulesLoading || !schedule}
								>
									<Truck class="size-4" />
									{booking
										? m.admin_ops_order_kiriminaja_booking()
										: m.admin_ops_order_kiriminaja_book()}
								</Button>
							</div>
						</form>
					{/if}
				</Card.Content>
			</Card.Root>
		{/if}

		{#if pendingPayment}
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_settle_title()}</Card.Title>
					<Card.Description>{m.admin_ops_settle_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<form class="grid gap-4 sm:grid-cols-2" onsubmit={settlePayment}>
						<Field.Field>
							<Field.Label for="settle-reference">{m.admin_ops_settle_reference()}</Field.Label>
							<Input
								id="settle-reference"
								bind:value={settleReference}
								placeholder={m.admin_ops_settle_reference_placeholder()}
								class="max-md:h-10"
							/>
							<Field.Description>
								{m.admin_ops_settle_chosen({
									method: pendingPayment.method
										? pendingPayment.method.replace('_', ' ')
										: m.admin_ops_settle_no_method()
								})}
							</Field.Description>
						</Field.Field>
						<Field.Field>
							<Field.Label for="settle-note">{m.admin_ops_settle_note()}</Field.Label>
							<Input
								id="settle-note"
								bind:value={settleNote}
								placeholder={m.admin_ops_settle_note_placeholder()}
								class="max-md:h-10"
							/>
						</Field.Field>
						<div class="flex justify-end sm:col-span-2">
							<Button type="submit" class="w-full sm:w-auto" disabled={settling}>
								{settling ? m.admin_ops_settle_submitting() : m.admin_ops_settle_submit()}
							</Button>
						</div>
					</form>
				</Card.Content>
			</Card.Root>
		{/if}

		<div class="grid gap-4 lg:grid-cols-2">
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_shipments()}</Card.Title>
					<Card.Description>{m.admin_ops_order_shipments_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if order.shipments.length === 0}
						<p class="text-sm text-muted-foreground">{m.admin_ops_order_no_shipments()}</p>
					{:else}
						<ul class="divide-y">
							{#each order.shipments as shipment (shipment.id)}
								<li class="space-y-1 py-3 first:pt-0 last:pb-0">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<div>
											<p class="text-sm font-medium">{shipment.carrier}</p>
											<p class="text-xs text-muted-foreground">
												{shipment.provider === 'kiriminaja'
													? 'KiriminAja'
													: m.admin_ops_order_shipment_manual()}
											</p>
											<p class="text-xs text-muted-foreground">
												{#if shipment.externalId && shipment.trackingNumber === shipment.externalId}
													{m.admin_ops_order_awb_pending()}
												{:else}
													{shipment.trackingNumber || '—'}
												{/if}
											</p>
										</div>
										<StatusBadge kind="fulfillment" status={shipment.status} />
									</div>
									<p class="text-xs text-muted-foreground">
										{m.admin_ops_order_shipment_dates({
											shipped: formatDate(shipment.shippedAt),
											delivered: formatDate(shipment.deliveredAt)
										})}
									</p>
									{#if shipment.provider === 'manual'}
										{@const history = readShipmentEvents(shipment.eventsJson).reverse()}
										<div class="space-y-2 pt-1">
											<p class="text-xs font-medium">{m.admin_ops_order_shipment_history()}</p>
											{#if history.length === 0}
												<p class="text-xs text-muted-foreground">
													{m.admin_ops_order_shipment_no_history()}
												</p>
											{:else}
												<ol class="space-y-1 border-l pl-3">
													{#each history as entry, index (`${entry.at}-${index}`)}
														<li class="text-xs">
															<span class="font-medium">
																{statusLabel('fulfillment', entry.status)}
															</span>
															<span class="text-muted-foreground">
																{[entry.location, entry.note, formatDateTime(entry.at)]
																	.filter(Boolean)
																	.join(' · ')}
															</span>
														</li>
													{/each}
												</ol>
											{/if}
											{#if !MANUAL_FINAL_STATUSES.includes(shipment.status)}
												<Button
													variant="outline"
													size="sm"
													class="max-md:h-10 max-md:w-full sm:w-auto"
													onclick={() => openShipmentUpdate(shipment)}
													disabled={shipmentDisabled}
												>
													{m.admin_ops_order_update_status()}
												</Button>
											{/if}
										</div>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_payments()}</Card.Title>
					<Card.Description>{m.admin_ops_order_payments_desc()}</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if order.payments.length === 0}
						<p class="text-sm text-muted-foreground">{m.admin_ops_order_no_payments()}</p>
					{:else}
						<ul class="divide-y">
							{#each order.payments as payment (payment.id)}
								<li class="space-y-1 py-3 first:pt-0 last:pb-0">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<div>
											<p class="text-sm font-medium">
												{enumLabel('payment_type', payment.provider)}
												{payment.method ? ` · ${payment.method.replace('_', ' ')}` : ''}
											</p>
											{#if payment.providerRef}
												<p class="text-xs text-muted-foreground">Ref {payment.providerRef}</p>
											{/if}
										</div>
										<div class="flex items-center gap-2">
											<span class="text-sm font-medium">
												{formatMoney(payment.amount, order.currency)}
											</span>
											<StatusBadge kind="payment" status={payment.status} />
										</div>
									</div>
									<p class="text-xs text-muted-foreground">
										{m.admin_ops_order_paid_on({ date: formatDateOnly(payment.paidAt) })}
									</p>
									{#if payment.note}
										<p class="text-xs text-muted-foreground">Note: {payment.note}</p>
									{/if}
									{#if payment.failureReason}
										<p class="text-xs text-destructive">{payment.failureReason}</p>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>

		{#if order.notes}
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.admin_ops_order_notes()}</Card.Title>
				</Card.Header>
				<Card.Content>
					<p class="text-sm whitespace-pre-line text-muted-foreground">{order.notes}</p>
				</Card.Content>
			</Card.Root>
		{/if}
	</div>

	<!-- Mobile sticky action bar -->
	<div
		class="fixed inset-x-0 bottom-0 z-30 border-t bg-background p-3 md:hidden"
		data-name="order-mobile-actions"
	>
		<Button variant="outline" class="h-11 w-full" onclick={openShip} disabled={shipmentDisabled}>
			<Truck class="size-4" />
			{m.admin_ops_order_ship()}
		</Button>
	</div>

	<Dialog.Root bind:open={shipOpen}>
		<Dialog.Content
			class="max-h-[calc(100svh-2rem)] overflow-y-auto max-md:max-w-[calc(100%-1rem)] sm:max-w-md"
		>
			<Dialog.Header>
				<Dialog.Title>{m.admin_ops_order_ship()}</Dialog.Title>
				<Dialog.Description>{m.admin_ops_order_ship_dialog_desc()}</Dialog.Description>
			</Dialog.Header>

			<form class="grid gap-4" onsubmit={shipOrder}>
				<Field.Field>
					<Field.Label for="ship-carrier">{m.admin_ops_order_carrier()}</Field.Label>
					<Input
						id="ship-carrier"
						bind:value={shipCarrier}
						placeholder={m.admin_ops_order_carrier_placeholder_ship()}
						class="max-md:h-10"
						required
					/>
				</Field.Field>

				<Field.Field>
					<Field.Label for="ship-status">{m.admin_ops_order_ship_status()}</Field.Label>
					<Select.Root type="single" bind:value={shipStatus}>
						<Select.Trigger id="ship-status" class="w-full max-md:h-10">
							<Select.Value placeholder={m.admin_ops_order_ship_status()} />
						</Select.Trigger>
						<Select.Content>
							{#each ['shipped', 'processing'] as option (option)}
								<Select.Item value={option} label={shipStatusLabel(option)}>
									{shipStatusLabel(option)}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</Field.Field>

				<Field.Field>
					<Field.Label for="ship-tracking">{m.admin_ops_order_tracking_optional()}</Field.Label>
					<Input
						id="ship-tracking"
						bind:value={shipTracking}
						placeholder={m.admin_ops_order_tracking()}
						class="max-md:h-10"
					/>
				</Field.Field>

				{#if shipError}
					<Field.Error>{shipError}</Field.Error>
				{/if}

				<Dialog.Footer>
					<Button
						type="button"
						variant="outline"
						class="w-full sm:w-auto"
						onclick={() => (shipOpen = false)}
						disabled={shipping}
					>
						{m.common_cancel()}
					</Button>
					<Button type="submit" class="w-full sm:w-auto" disabled={shipping}>
						<Truck class="size-4" />
						{shipping ? m.admin_ops_order_creating() : m.admin_ops_order_create_shipment()}
					</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={updateOpen}>
		<Dialog.Content
			class="max-h-[calc(100svh-2rem)] overflow-y-auto max-md:max-w-[calc(100%-1rem)] sm:max-w-md"
		>
			<Dialog.Header>
				<Dialog.Title>{m.admin_ops_order_update_status_title()}</Dialog.Title>
				<Dialog.Description>{m.admin_ops_order_update_status_desc()}</Dialog.Description>
			</Dialog.Header>

			<form class="grid gap-4" onsubmit={updateShipmentStatus}>
				<Field.Field>
					<Field.Label for="update-status">{m.admin_ops_order_ship_status()}</Field.Label>
					<Select.Root type="single" bind:value={updateStatus}>
						<Select.Trigger id="update-status" class="w-full max-md:h-10">
							<Select.Value placeholder={m.admin_ops_order_ship_status()} />
						</Select.Trigger>
						<Select.Content>
							{#each MANUAL_SHIPMENT_STATUSES as option (option)}
								<Select.Item value={option} label={statusLabel('fulfillment', option)}>
									{statusLabel('fulfillment', option)}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</Field.Field>

				<Field.Field>
					<Field.Label for="update-at">{m.admin_ops_order_update_at()}</Field.Label>
					<Input id="update-at" type="datetime-local" bind:value={updateAt} class="max-md:h-10" />
					<Field.Description>{m.admin_ops_order_update_at_hint()}</Field.Description>
				</Field.Field>

				<Field.Field>
					<Field.Label for="update-location">{m.admin_ops_order_update_location()}</Field.Label>
					<Input
						id="update-location"
						bind:value={updateLocation}
						maxlength={200}
						class="max-md:h-10"
					/>
				</Field.Field>

				<Field.Field>
					<Field.Label for="update-tracking">{m.admin_ops_order_tracking_optional()}</Field.Label>
					<Input
						id="update-tracking"
						bind:value={updateTracking}
						maxlength={200}
						class="max-md:h-10"
					/>
				</Field.Field>

				<Field.Field>
					<Field.Label for="update-note">{m.admin_ops_order_update_note()}</Field.Label>
					<Textarea id="update-note" bind:value={updateNote} rows={2} maxlength={2000} />
				</Field.Field>

				{#if updateError}
					<Field.Error>{updateError}</Field.Error>
				{/if}

				<Dialog.Footer>
					<Button
						type="button"
						variant="outline"
						class="w-full sm:w-auto"
						onclick={() => (updateOpen = false)}
						disabled={updating}
					>
						{m.common_cancel()}
					</Button>
					<Button type="submit" class="w-full sm:w-auto" disabled={updating}>
						{updating ? m.admin_ops_order_update_saving() : m.admin_ops_order_update_save()}
					</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={cancelOpen}>
		<Dialog.Content
			class="max-h-[calc(100svh-2rem)] overflow-y-auto max-md:max-w-[calc(100%-1rem)] sm:max-w-md"
		>
			<Dialog.Header>
				<Dialog.Title>{m.admin_ops_order_kiriminaja_cancel_title()}</Dialog.Title>
				<Dialog.Description>{m.admin_ops_order_kiriminaja_cancel_desc()}</Dialog.Description>
			</Dialog.Header>

			<form class="grid gap-4" onsubmit={cancelPickup}>
				<Field.Field>
					<Field.Label for="kiriminaja-cancel-reason"
						>{m.admin_ops_order_kiriminaja_reason()}</Field.Label
					>
					<Textarea
						id="kiriminaja-cancel-reason"
						bind:value={cancelReason}
						rows={3}
						maxlength={200}
						required
					/>
					<Field.Description>
						{m.admin_ops_order_kiriminaja_reason_count({ count: cancelReason.trim().length })}
					</Field.Description>
				</Field.Field>

				{#if cancelError}
					<Field.Error>{cancelError}</Field.Error>
				{/if}

				<Dialog.Footer>
					<Button
						type="button"
						variant="outline"
						class="w-full sm:w-auto"
						onclick={() => (cancelOpen = false)}
						disabled={cancelling}
					>
						{m.common_cancel()}
					</Button>
					<Button
						type="submit"
						variant="destructive"
						class="w-full sm:w-auto"
						disabled={cancelling}
					>
						{cancelling
							? m.admin_ops_order_kiriminaja_cancelling()
							: m.admin_ops_order_kiriminaja_cancel()}
					</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	</Dialog.Root>
{:else}
	<Card.Root>
		<Card.Content class="space-y-4 py-10 text-center">
			<p class="text-sm text-muted-foreground">{m.admin_ops_order_not_found()}</p>
			<Button href="/admin/orders">{m.admin_ops_order_back()}</Button>
		</Card.Content>
	</Card.Root>
{/if}
