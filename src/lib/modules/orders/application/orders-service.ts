import {
	ConflictError,
	ForbiddenError,
	NotFoundError,
	UnprocessableError,
	assertActor,
	assertPermission,
	createEvent,
	err,
	hasPermission,
	newId,
	ok,
	systemClock,
	toAppError,
	type Actor,
	type AppError,
	type Clock,
	type EventBus,
	type Result
} from '#shared';
import { ORDER_EVENTS } from '../contracts.ts';
import {
	FINAL_SHIPMENT_STATUSES,
	MANUAL_PROVIDER,
	SHIPPED_SHIPMENT_STATUSES,
	assertTransitionAllowed,
	generateOrderNumber,
	progressedOrderStatus,
	readShipmentDestination,
	readShipmentEvents,
	readShippingSnapshot,
	toAdminListItem,
	type AdminOrderDetail,
	type AdminOrderListItem,
	type CreateOrderInput,
	type CreatedOrder,
	type DateRange,
	type CustomerOrderDetail,
	type CustomerOrderSummary,
	type FailPaymentInput,
	type ManualShipmentUpdateInput,
	type Order,
	type OrderEvent,
	type OrderStatus,
	type OrderStock,
	type OrderTotals,
	type OrderListQuery,
	type OrdersRepository,
	type OrdersUserDirectory,
	type OrderUpdateInput,
	type PickupScheduleSlot,
	type Payment,
	type PaymentSession,
	type SalesData,
	type SettlePaymentInput,
	type Shipment,
	type ShipmentProvider,
	type ShipmentStatus,
	type ShipmentTracking,
	type ShipmentUpdateInput,
	type UserOrderTotals,
	type ShipmentCreateInput
} from '../domain/orders.ts';

type Outcome<T> = Promise<Result<T, AppError>>;

/** Order status each courier-reported shipment status moves the order to (when it moves it at all). */
const ORDER_STEP_FOR_SHIPMENT: Partial<
	Record<ShipmentStatus, 'processing' | 'shipped' | 'delivered'>
> = {
	processing: 'processing',
	shipped: 'shipped',
	in_transit: 'shipped',
	out_for_delivery: 'shipped',
	delivered: 'delivered'
};

const SHIPMENT_LABEL: Record<ShipmentStatus, string> = {
	pending: 'pending',
	processing: 'processing',
	shipped: 'shipped',
	in_transit: 'in transit',
	out_for_delivery: 'out for delivery',
	delivered: 'delivered',
	returned: 'returned',
	problem: 'reported a problem',
	cancelled: 'cancelled'
};

export interface ShipmentUpdateResult {
	/** False when the update was a repeat or the shipment is unknown. */
	applied: boolean;
	orderId: string | null;
}

export interface KiriminAjaBooking {
	shipmentId: string;
	pickupNumber: string | null;
	order: AdminOrderDetail;
}

export interface LiveTracking {
	/** `true` when the courier was queried just now; `false` when the stored shipments are returned. */
	live: boolean;
	awb: string | null;
	courier: string | null;
	status: string | null;
	statusCode: string | null;
	histories: ShipmentTracking['histories'];
	shipments: Array<{
		id: string;
		carrier: string;
		trackingNumber: string;
		status: string;
		shippedAt: Date | null;
		deliveredAt: Date | null;
	}>;
}

/**
 * Settling and failing payments is for admins (manual settlement) and for the payment callback,
 * whose system actor holds only `payments:settle`. Admin checks stay as they are for everything else.
 */
function assertPaymentOperator(actor: Actor | null): Actor {
	const current = assertActor(actor);
	if (!hasPermission(current, 'admin:access') && !hasPermission(current, 'payments:settle')) {
		throw new ForbiddenError('Forbidden');
	}
	return current;
}

export interface OrdersService {
	listOrders(
		query: OrderListQuery,
		actor: Actor | null
	): Outcome<{ data: AdminOrderListItem[]; page: number; pageSize: number; total: number }>;
	getOrder(id: string, actor: Actor | null): Outcome<AdminOrderDetail>;
	updateOrder(id: string, input: OrderUpdateInput, actor: Actor | null): Outcome<AdminOrderDetail>;
	createShipment(
		id: string,
		input: ShipmentCreateInput,
		actor: Actor | null
	): Outcome<{ shipmentId: string; order: AdminOrderDetail }>;
	/**
	 * Admin: moves a manual shipment to its next status and records the event. Courier shipments are
	 * refused (the webhook owns them), as are final shipments. Repeating the current status with no
	 * new note, location or tracking number changes nothing.
	 */
	updateManualShipment(
		orderId: string,
		shipmentId: string,
		input: ManualShipmentUpdateInput,
		actor: Actor | null
	): Outcome<AdminOrderDetail>;
	/** Admin: books a pickup with the courier for an order that chose a live rate at checkout. */
	bookKiriminAjaShipment(
		id: string,
		input: { schedule?: string | null | undefined },
		actor: Actor | null
	): Outcome<KiriminAjaBooking>;
	/** Admin: cancels the courier pickup of an active provider shipment that already has an AWB. */
	cancelKiriminAjaShipment(
		id: string,
		reason: string,
		actor: Actor | null
	): Outcome<AdminOrderDetail>;
	/** Admin: pickup slots the courier offers. */
	listShippingSchedules(actor: Actor | null): Outcome<PickupScheduleSlot[]>;
	/** Customer: live tracking from the courier when the order has an active provider shipment, otherwise the stored shipments. */
	getMyTracking(numberOrId: string, actor: Actor | null): Outcome<LiveTracking>;
	/**
	 * Service-to-service, used by the courier webhook. Applies a status reported by the courier to
	 * the matching shipment and moves the order forward. Repeats are no-ops; unknown references are ignored.
	 */
	applyShipmentUpdate(input: ShipmentUpdateInput): Outcome<ShipmentUpdateResult>;

	/** Customer operations act on the calling actor's own orders. */
	listMyOrders(
		page: { page: number; pageSize: number },
		actor: Actor | null
	): Outcome<{ data: CustomerOrderSummary[]; page: number; pageSize: number; total: number }>;
	getMyOrder(numberOrId: string, actor: Actor | null): Outcome<CustomerOrderDetail>;

	/** Reporting reads (admin): orders placed in a range, and the best-selling products among revenue orders. */
	getSalesData(range: DateRange, topLimit: number, actor: Actor | null): Outcome<SalesData>;
	getTotals(actor: Actor | null): Outcome<OrderTotals>;
	/** Order count and total spend per user, over all of their orders (admin). */
	getUserTotals(userIds: string[], actor: Actor | null): Outcome<UserOrderTotals[]>;
	/** Every order a user has placed, newest first (admin). */
	listUserOrders(userId: string, actor: Actor | null): Outcome<Order[]>;
	/** Number of orders a user has placed (admin). */
	getUserOrderCount(userId: string, actor: Actor | null): Outcome<number>;
	/** Which of these products appear on at least one order item. */
	getProductIdsWithItems(productIds: string[], actor: Actor | null): Outcome<string[]>;

	/** Payments of one order, newest first (admin). */
	listPaymentsForOrder(orderId: string, actor: Actor | null): Outcome<Payment[]>;
	/** Admins, and the payment callback's system actor. */
	getPaymentById(paymentId: string, actor: Actor | null): Outcome<Payment>;
	/**
	 * Marks a pending payment as received: the payment succeeds, the order moves
	 * pending -> paid and the payment status becomes paid. Settling an already
	 * succeeded payment changes nothing and returns the current order (admin, or the payment callback).
	 */
	settlePayment(paymentId: string, input: SettlePaymentInput): Outcome<AdminOrderDetail>;
	/**
	 * Marks a pending payment failed and cancels its pending order, releasing the stock
	 * the order holds. A cancelled order is returned unchanged (admin, or the payment callback).
	 */
	failPayment(paymentId: string, input: FailPaymentInput): Outcome<AdminOrderDetail>;

	/** Service-to-service, used by checkout. Creates the order, items, placed event and payment atomically. */
	createOrder(input: CreateOrderInput): Outcome<CreatedOrder>;
	/** Service-to-service, used by checkout: stores the gateway session on a pending payment. */
	attachPaymentSession(paymentId: string, session: PaymentSession): Outcome<void>;
	/** Service-to-service compensation: cancels an order and records why on its payments. Idempotent. Stock is not touched; checkout releases it. */
	cancelOrder(orderId: string, reason: string): Outcome<void>;
	/**
	 * Service-to-service fulfilment hook: a verified payment moves the order to paid.
	 * Idempotent: an order that is already paid (or further along) is left untouched.
	 */
	markPaid(orderId: string, actorUserId: string | null, note?: string): Outcome<void>;
}

export function createOrdersService(
	repository: OrdersRepository,
	users: OrdersUserDirectory,
	clock: Clock = systemClock,
	shipping?: ShipmentProvider,
	stock?: OrderStock,
	eventBus?: EventBus
): OrdersService {
	async function run<T>(action: () => Promise<T>): Outcome<T> {
		try {
			return ok(await action());
		} catch (error) {
			return err(toAppError(error));
		}
	}

	function event(
		orderId: string,
		type: string,
		message: string | null,
		actorUserId: string | null,
		now: Date
	): OrderEvent {
		return { id: newId(), orderId, type, message, actorUserId, createdAt: now };
	}

	async function adminDetail(order: Order): Promise<AdminOrderDetail> {
		const [items, events, shipments, payments, customers] = await Promise.all([
			repository.listItems(order.id),
			repository.listEvents(order.id),
			repository.listShipments(order.id),
			repository.listPayments(order.id),
			order.userId ? users.findUsers([order.userId]) : Promise.resolve(new Map())
		]);
		const customer = order.userId ? customers.get(order.userId) : undefined;

		return {
			...order,
			customerName: customer?.name ?? null,
			customerEmail: customer?.email ?? null,
			customer: order.userId
				? { id: order.userId, name: customer?.name ?? null, email: customer?.email ?? null }
				: null,
			items,
			events,
			shipments,
			payments
		};
	}

	async function requireOrder(id: string): Promise<Order> {
		const order = await repository.findOrder(id);
		if (!order) throw new NotFoundError('Order not found', { messageKey: 'order_not_found' });
		return order;
	}

	function requireShipping(): ShipmentProvider {
		if (!shipping)
			throw new ConflictError('Live shipping is not configured', {
				messageKey: 'shipping_not_configured'
			});
		return shipping;
	}

	/** Shifts an order out of the statuses that cannot take a shipment. */
	function assertShippable(order: Order): void {
		if (['pending', 'cancelled', 'refunded'].includes(order.status)) {
			throw new UnprocessableError(`Cannot ship an order with status "${order.status}"`, {
				messageKey: 'order_ship_invalid_status',
				params: { status: order.status }
			});
		}
	}

	interface ShipmentInsert {
		carrier: string;
		/** Empty for a manual shipment without a tracking number. */
		trackingNumber: string;
		status: 'pending' | 'processing' | 'shipped';
		provider: string;
		externalId: string | null;
		eventsJson?: unknown[];
		/** Order event text. Defaults to the courier pickup or handover wording. */
		message?: string;
	}

	/** Creates a shipment row and moves the order along with it. Shared by manual and provider shipments. */
	async function insertShipment(
		orderId: string,
		order: Order,
		input: ShipmentInsert,
		actorId: string | null
	): Promise<string> {
		const now = clock.now();
		const shipped = input.status === 'shipped';
		const shipment: Shipment = {
			id: newId(),
			orderId,
			carrier: input.carrier,
			trackingNumber: input.trackingNumber,
			status: input.status,
			provider: input.provider,
			externalId: input.externalId,
			shippedAt: shipped ? now : null,
			deliveredAt: null,
			eventsJson: input.eventsJson ?? [],
			createdAt: now,
			updatedAt: now
		};

		const orderPatch: Partial<Order> = shipped
			? {
					status: order.status === 'delivered' ? 'delivered' : 'shipped',
					fulfillmentStatus: 'fulfilled',
					carrier: input.carrier,
					trackingNumber: input.trackingNumber || null,
					updatedAt: now
				}
			: {
					status: order.status === 'paid' ? 'processing' : order.status,
					carrier: input.carrier,
					updatedAt: now
				};

		const message =
			input.message ??
			(shipped
				? `Shipped with ${input.carrier}${input.trackingNumber ? ` (${input.trackingNumber})` : ''}`
				: `Pickup requested with ${input.carrier}`);

		await repository.insertShipment(
			shipment,
			orderPatch,
			event(orderId, 'shipment', message, actorId, now)
		);
		return shipment.id;
	}

	function isActiveProviderShipment(shipment: Shipment, providerName: string): boolean {
		return (
			shipment.provider === providerName &&
			shipment.status !== 'cancelled' &&
			shipment.externalId !== null
		);
	}

	interface StatusReport {
		status: ShipmentStatus;
		at: Date;
		awb: string | null;
		note: string | null;
		location: string | null;
		actorId: string | null;
		source: 'courier' | 'manual';
	}

	/**
	 * Moves a shipment to the reported status, appends the event, stamps the dates and moves the order
	 * forward. Shared by the courier webhook and manual updates. Courier events read "Courier update: …",
	 * manual ones "Shipment update: …".
	 */
	async function applyStatus(
		order: Order,
		shipment: Shipment,
		report: StatusReport,
		now: Date
	): Promise<void> {
		const { status, at, awb, note, location, actorId, source } = report;

		const entry: Record<string, unknown> = { at, status, awb, note };
		if (location) entry.location = location;
		if (actorId) entry.actorUserId = actorId;

		const shipmentPatch: Partial<Shipment> = {
			status,
			eventsJson: [...(shipment.eventsJson ?? []), entry],
			updatedAt: now
		};
		if (awb) shipmentPatch.trackingNumber = awb;
		if (SHIPPED_SHIPMENT_STATUSES.includes(status) && !shipment.shippedAt) {
			shipmentPatch.shippedAt = at;
		}
		if (status === 'delivered') shipmentPatch.deliveredAt = at;

		const orderPatch: Partial<Order> = { updatedAt: now };
		const step = ORDER_STEP_FOR_SHIPMENT[status];
		const nextStatus: OrderStatus = step ? progressedOrderStatus(order.status, step) : order.status;
		if (nextStatus !== order.status) orderPatch.status = nextStatus;
		if (step === 'shipped' || step === 'delivered') orderPatch.fulfillmentStatus = 'fulfilled';
		if (awb) orderPatch.trackingNumber = awb;

		const detail = [awb ? `AWB ${awb}` : null, location, note].filter(Boolean).join(', ');
		const prefix = source === 'courier' ? 'Courier update' : 'Shipment update';
		const events = [
			event(
				order.id,
				'shipment',
				`${prefix}: ${SHIPMENT_LABEL[status]}${detail ? ` (${detail})` : ''}`,
				actorId,
				now
			)
		];
		if (nextStatus !== order.status) {
			events.push(
				event(
					order.id,
					'status_change',
					`Status changed from ${order.status} to ${nextStatus}`,
					actorId,
					now
				)
			);
		}

		await repository.updateShipment(order.id, shipment.id, shipmentPatch, orderPatch, events);
	}

	async function requirePayment(id: string): Promise<Payment> {
		const payment = await repository.findPayment(id);
		if (!payment) throw new NotFoundError('Payment not found');
		return payment;
	}

	/**
	 * Settles a payment that is still pending. Returns false when a concurrent call
	 * settled it first, in which case nothing was written.
	 */
	async function settleLoaded(
		order: Order,
		payment: Payment,
		input: {
			providerRef?: string | null | undefined;
			method?: string | null | undefined;
			note?: string | null | undefined;
			paidAt?: Date | undefined;
			actorUserId: string | null;
		}
	): Promise<boolean> {
		if (order.status === 'cancelled' || order.status === 'refunded') {
			throw new UnprocessableError(`Cannot settle a payment on a ${order.status} order`);
		}

		const now = clock.now();
		const actorUserId = input.actorUserId;
		const method = input.method ?? payment.method;
		const reference = input.providerRef ?? payment.providerRef;
		const movesToPaid = order.status === 'pending';

		const events: OrderEvent[] = [];
		if (movesToPaid) {
			events.push(
				event(order.id, 'status_change', 'Status changed from pending to paid', actorUserId, now)
			);
		}
		events.push(
			event(
				order.id,
				'payment',
				[
					'Payment settled',
					method ? `via ${method}` : null,
					reference ? `(ref ${reference})` : null
				]
					.filter(Boolean)
					.join(' '),
				actorUserId,
				now
			)
		);

		const settled = await repository.settlePayment(
			payment.id,
			order.id,
			{
				status: 'succeeded',
				paidAt: input.paidAt ?? now,
				providerRef: reference,
				method,
				note: input.note ?? payment.note,
				failureReason: null,
				updatedAt: now
			},
			{
				...(movesToPaid ? { status: 'paid' as const } : {}),
				paymentStatus: 'paid',
				updatedAt: now
			},
			events
		);
		if (settled) {
			await eventBus?.publish(
				createEvent(ORDER_EVENTS.paymentSettled, {
					orderId: order.id,
					paidAt: (input.paidAt ?? now).toISOString()
				})
			);
		}
		return settled;
	}

	/** Cancels the order and records the reason on its payments: paid money is refunded, unpaid attempts fail. */
	async function cancelRecord(order: Order, reason: string, actorUserId: string | null) {
		const now = clock.now();
		const payments = await repository.listPayments(order.id);
		const paidMoney = payments.some((payment) => payment.status === 'succeeded');

		const paymentPatches: Array<{ id: string; patch: Partial<Payment> }> = [];
		for (const payment of payments) {
			if (payment.status === 'succeeded') {
				paymentPatches.push({
					id: payment.id,
					patch: { status: 'refunded', failureReason: reason, updatedAt: now }
				});
			} else if (payment.status === 'pending') {
				paymentPatches.push({
					id: payment.id,
					patch: { status: 'failed', failureReason: reason, updatedAt: now }
				});
			}
		}

		await repository.cancelOrderRecord(
			order.id,
			{
				status: 'cancelled',
				paymentStatus: paidMoney ? 'refunded' : 'failed',
				updatedAt: now
			},
			[event(order.id, 'status_change', `Order cancelled: ${reason}`, actorUserId, now)],
			paymentPatches
		);
		await eventBus?.publish(
			createEvent(ORDER_EVENTS.orderCancelled, { orderId: order.id, wasPaid: paidMoney })
		);
	}

	return {
		listOrders: (query, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				const matchingUserIds = query.q ? await users.findUserIdsMatching(query.q) : [];
				const { data, total } = await repository.listOrders(
					{
						q: query.q,
						matchingUserIds,
						status: query.status,
						paymentStatus: query.paymentStatus,
						fulfillmentStatus: query.fulfillmentStatus,
						sort: query.sort
					},
					{ page: query.page, pageSize: query.pageSize }
				);
				const customers = await users.findUsers([
					...new Set(data.flatMap((order) => (order.userId ? [order.userId] : [])))
				]);
				return {
					data: data.map((order) =>
						toAdminListItem(order, order.userId ? customers.get(order.userId) : undefined)
					),
					page: query.page,
					pageSize: query.pageSize,
					total
				};
			}),

		getOrder: (id, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				return adminDetail(await requireOrder(id));
			}),

		updateOrder: (id, input, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const existing = await requireOrder(id);

				const nextStatus = input.status ?? existing.status;
				if (!assertTransitionAllowed(existing.status, nextStatus)) {
					throw new UnprocessableError(
						`Cannot move an order from "${existing.status}" to "${nextStatus}"`,
						{
							messageKey: 'order_transition_invalid',
							params: { from: existing.status, to: nextStatus }
						}
					);
				}

				// Cancelling through the admin releases the stock checkout reserved, and fails the
				// order's open payment, the same as a failed payment does.
				if (input.status === 'cancelled' && existing.status !== 'cancelled') {
					await cancelRecord(existing, 'Cancelled by admin', admin.id);
					if (stock) {
						const lines = (await repository.listItems(id)).flatMap((item) =>
							item.variantId ? [{ variantId: item.variantId, quantity: item.quantity }] : []
						);
						try {
							await stock.releaseForOrder(id, lines);
						} catch (error) {
							console.error('[orders] stock release failed after admin cancel', error);
						}
					}
					return adminDetail(await requireOrder(id));
				}

				// pending -> paid settles the order's pending payment, so the payment row and the
				// order header cannot drift apart. settlePayment writes the status change itself.
				const settles = input.status === 'paid' && existing.status === 'pending';
				if (settles) {
					const pending = (await repository.listPayments(id)).find(
						(payment) => payment.status === 'pending'
					);
					if (!pending) {
						throw new UnprocessableError('Order has no pending payment to settle');
					}
					if (pending.provider === 'qris') {
						throw new UnprocessableError('QRIS payments are verified from the payments queue');
					}
					const settled = await settleLoaded(existing, pending, { actorUserId: admin.id });
					if (!settled) {
						throw new ConflictError('The payment was settled by someone else; reload the order');
					}
				}

				const now = clock.now();
				const patch: Partial<Order> = { updatedAt: now };
				if (input.status && !settles) patch.status = input.status;
				if (input.paymentStatus) patch.paymentStatus = input.paymentStatus;
				if (input.fulfillmentStatus) patch.fulfillmentStatus = input.fulfillmentStatus;
				if (input.trackingNumber !== undefined) patch.trackingNumber = input.trackingNumber;
				if (input.carrier !== undefined) patch.carrier = input.carrier;
				if (input.estimatedDeliveryAt !== undefined) {
					patch.estimatedDeliveryAt = input.estimatedDeliveryAt
						? new Date(input.estimatedDeliveryAt)
						: null;
				}
				if (input.status === 'refunded' && !input.paymentStatus) patch.paymentStatus = 'refunded';

				const events: OrderEvent[] = [];
				if (input.status && input.status !== existing.status && !settles) {
					events.push(
						event(
							id,
							'status_change',
							`Status changed from ${existing.status} to ${input.status}`,
							admin.id,
							now
						)
					);
				}
				if (input.note) events.push(event(id, 'note', input.note, admin.id, now));

				if (events.length || Object.keys(patch).length > 1) {
					await repository.updateOrder(id, patch, events);
				}
				if (input.status === 'refunded' && existing.status !== 'refunded') {
					await eventBus?.publish(createEvent(ORDER_EVENTS.orderRefunded, { orderId: id }));
				}
				return adminDetail(await requireOrder(id));
			}),

		createShipment: (id, input, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const existing = await requireOrder(id);
				assertShippable(existing);

				const status = input.status ?? 'shipped';
				const trackingNumber = input.trackingNumber?.trim() ?? '';
				const carrier = input.carrier;
				const provider = input.provider ?? MANUAL_PROVIDER;

				const shipmentId = await insertShipment(
					id,
					existing,
					{
						carrier,
						trackingNumber,
						status,
						provider,
						externalId: input.externalId ?? null,
						eventsJson: [
							{
								at: clock.now(),
								status,
								awb: trackingNumber || null,
								note: null
							}
						],
						...(provider === MANUAL_PROVIDER && status === 'processing'
							? { message: `Packed with ${carrier}` }
							: {})
					},
					admin.id
				);

				return { shipmentId, order: await adminDetail(await requireOrder(id)) };
			}),

		updateManualShipment: (orderId, shipmentId, input, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const order = await requireOrder(orderId);
				const shipment = (await repository.listShipments(orderId)).find(
					(candidate) => candidate.id === shipmentId
				);
				if (!shipment) {
					throw new NotFoundError('Shipment not found on this order', {
						messageKey: 'shipment_not_on_order'
					});
				}
				if (shipment.provider !== MANUAL_PROVIDER) {
					throw new ConflictError('Courier shipments are updated by the courier', {
						messageKey: 'shipment_not_manual'
					});
				}
				if (FINAL_SHIPMENT_STATUSES.includes(shipment.status as ShipmentStatus)) {
					throw new ConflictError('This shipment is already final', {
						messageKey: 'shipment_final'
					});
				}
				assertShippable(order);

				const awb = input.trackingNumber?.trim() || null;
				const note = input.note?.trim() || null;
				const location = input.location?.trim() || null;
				const awbChanged = awb !== null && awb !== shipment.trackingNumber;

				if (shipment.status === input.status && !note && !location && !awbChanged) {
					return adminDetail(order);
				}

				const now = clock.now();
				await applyStatus(
					order,
					shipment,
					{
						status: input.status,
						at: input.at ?? now,
						awb,
						note,
						location,
						actorId: admin.id,
						source: 'manual'
					},
					now
				);

				return adminDetail(await requireOrder(orderId));
			}),

		bookKiriminAjaShipment: (id, input, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const provider = requireShipping();
				const order = await requireOrder(id);
				assertShippable(order);

				const snapshot = readShippingSnapshot(order.shippingAddressJson);
				if (!snapshot || snapshot.provider !== provider.name) {
					throw new UnprocessableError('This order did not choose live courier shipping', {
						messageKey: 'shipping_snapshot_missing'
					});
				}

				const shipments = await repository.listShipments(order.id);
				if (shipments.some((shipment) => isActiveProviderShipment(shipment, provider.name))) {
					throw new ConflictError('This order already has an active courier shipment', {
						messageKey: 'shipment_exists'
					});
				}

				const destination = readShipmentDestination(order.shippingAddressJson);
				if (!destination) {
					throw new UnprocessableError(
						'The delivery address needs a district for courier shipping',
						{
							messageKey: 'shipping_address_incomplete'
						}
					);
				}

				let schedule = input.schedule ?? null;
				if (!schedule) {
					const slots = await provider.listSchedules();
					schedule = slots.find((slot) => !slot.expired && !slot.libur)?.clock ?? null;
				}
				if (!schedule) {
					throw new ConflictError('No pickup slot is available right now', {
						messageKey: 'shipment_no_schedule'
					});
				}

				// KiriminAja needs a unique order_id per package, so a re-booking after a cancel gets a suffix.
				const previous = shipments.filter((shipment) => shipment.provider === provider.name).length;
				const externalId =
					previous === 0 ? order.orderNumber : `${order.orderNumber}-${previous + 1}`;

				const pickup = await provider.requestPickup({
					orderNumber: externalId,
					schedule,
					shipping: snapshot,
					destination,
					itemValue: snapshot.itemValue,
					note: order.notes
				});

				const shipmentId = await insertShipment(
					order.id,
					order,
					{
						carrier: snapshot.serviceName,
						trackingNumber: externalId,
						status: 'processing',
						provider: provider.name,
						externalId,
						eventsJson: [
							{
								at: clock.now(),
								status: 'pickup_requested',
								pickupNumber: pickup.pickupNumber,
								schedule
							}
						]
					},
					admin.id
				);

				return {
					shipmentId,
					pickupNumber: pickup.pickupNumber,
					order: await adminDetail(await requireOrder(id))
				};
			}),

		cancelKiriminAjaShipment: (id, reason, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const provider = requireShipping();
				const order = await requireOrder(id);

				const shipment = (await repository.listShipments(order.id)).find((candidate) =>
					isActiveProviderShipment(candidate, provider.name)
				);
				if (!shipment) {
					throw new NotFoundError('No active courier shipment for this order', {
						messageKey: 'shipment_not_found'
					});
				}
				// Until the courier issues an AWB the placeholder equals the external id, and the
				// cancel endpoint needs the AWB.
				if (shipment.trackingNumber === shipment.externalId) {
					throw new ConflictError(
						'The courier has not issued an AWB yet, so the pickup cannot be cancelled',
						{
							messageKey: 'shipment_awb_pending'
						}
					);
				}

				await provider.cancel(shipment.trackingNumber, reason);

				const now = clock.now();
				await repository.updateShipment(
					order.id,
					shipment.id,
					{
						status: 'cancelled',
						eventsJson: [...(shipment.eventsJson ?? []), { at: now, status: 'cancelled', reason }],
						updatedAt: now
					},
					{ updatedAt: now },
					[event(order.id, 'shipment', `Shipment cancelled: ${reason}`, admin.id, now)]
				);

				return adminDetail(await requireOrder(id));
			}),

		listShippingSchedules: (actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				return requireShipping().listSchedules();
			}),

		getMyTracking: (numberOrId, actor) =>
			run(async () => {
				const userId = assertActor(actor).id;
				const order = await repository.findOrderForUser(userId, numberOrId);
				if (!order) throw new NotFoundError('Order not found', { messageKey: 'order_not_found' });

				const shipments = await repository.listShipments(order.id);
				const stored = shipments.map((shipment) => ({
					id: shipment.id,
					carrier: shipment.carrier,
					trackingNumber: shipment.trackingNumber,
					status: shipment.status,
					shippedAt: shipment.shippedAt,
					deliveredAt: shipment.deliveredAt
				}));

				const provider = shipping;
				const active = provider
					? shipments.find((shipment) => isActiveProviderShipment(shipment, provider.name))
					: undefined;

				if (provider && active?.externalId) {
					try {
						const tracking = await provider.track(active.externalId);
						return {
							live: true,
							awb: tracking.awb,
							courier: tracking.courier,
							status: tracking.status,
							statusCode: tracking.statusCode,
							histories: tracking.histories,
							shipments: stored
						};
					} catch (cause) {
						console.error('[orders] live tracking failed, showing stored shipments', cause);
					}
				}

				// Manual shipments have no courier to query: show the newest one's own history.
				const manual = shipments
					.filter(
						(shipment) => shipment.provider === MANUAL_PROVIDER && shipment.status !== 'cancelled'
					)
					.sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime())[0];

				if (manual) {
					return {
						live: false,
						awb: manual.trackingNumber || null,
						courier: manual.carrier,
						status: manual.status,
						statusCode: null,
						histories: readShipmentEvents(manual.eventsJson),
						shipments: stored
					};
				}

				return {
					live: false,
					awb: null,
					courier: null,
					status: null,
					statusCode: null,
					histories: [],
					shipments: stored
				};
			}),

		applyShipmentUpdate: (input) =>
			run(async () => {
				let shipment = input.externalId
					? await repository.findShipmentByExternalId(input.externalId)
					: null;
				const awb = input.awb?.trim() || null;
				if (!shipment && awb) shipment = await repository.findShipmentByTrackingNumber(awb);
				if (!shipment) return { applied: false, orderId: null };

				const order = await requireOrder(shipment.orderId);
				const awbChanged = awb !== null && awb !== shipment.trackingNumber;
				if (shipment.status === input.status && !awbChanged) {
					return { applied: false, orderId: order.id };
				}

				const now = clock.now();
				await applyStatus(
					order,
					shipment,
					{
						status: input.status,
						at: input.at ?? now,
						awb,
						note: input.note ?? null,
						location: null,
						actorId: null,
						source: 'courier'
					},
					now
				);
				return { applied: true, orderId: order.id };
			}),

		listMyOrders: (page, actor) =>
			run(async () => {
				const userId = assertActor(actor).id;
				const { data, total } = await repository.listOrdersForUser(userId, page);
				const counts = await repository.countItemsByOrder(data.map((order) => order.id));
				return {
					data: data.map((order) => ({
						id: order.id,
						orderNumber: order.orderNumber,
						status: order.status,
						paymentStatus: order.paymentStatus,
						fulfillmentStatus: order.fulfillmentStatus,
						grandTotal: order.grandTotal,
						currency: order.currency,
						placedAt: order.placedAt,
						itemCount: counts.get(order.id) ?? 0
					})),
					page: page.page,
					pageSize: page.pageSize,
					total
				};
			}),

		getMyOrder: (numberOrId, actor) =>
			run(async () => {
				const userId = assertActor(actor).id;
				const order = await repository.findOrderForUser(userId, numberOrId);
				if (!order) throw new NotFoundError('Order not found', { messageKey: 'order_not_found' });

				const [items, events, shipments, payments] = await Promise.all([
					repository.listItems(order.id),
					repository.listEvents(order.id),
					repository.listShipments(order.id),
					repository.listPayments(order.id)
				]);
				const payment = payments[0] ?? null;

				return {
					id: order.id,
					orderNumber: order.orderNumber,
					status: order.status,
					paymentStatus: order.paymentStatus,
					fulfillmentStatus: order.fulfillmentStatus,
					subtotal: order.subtotal,
					discount: order.discount,
					shipping: order.shipping,
					tax: order.tax,
					grandTotal: order.grandTotal,
					currency: order.currency,
					placedAt: order.placedAt,
					shippingAddress: order.shippingAddressJson ?? null,
					billingAddress: order.billingAddressJson ?? null,
					trackingNumber: order.trackingNumber ?? null,
					carrier: order.carrier ?? null,
					estimatedDeliveryAt: order.estimatedDeliveryAt ?? null,
					paymentProvider: payment?.provider ?? null,
					paymentUrl: payment?.checkoutUrl ?? null,
					items: items.map((item) => ({
						id: item.id,
						productId: item.productId,
						variantId: item.variantId,
						productName: item.productNameSnapshot,
						sku: item.skuSnapshot,
						imageUrl: item.imageUrlSnapshot,
						quantity: item.quantity,
						unitPrice: item.unitPrice,
						total: item.total,
						status: item.status
					})),
					events: events.map((entry) => ({
						id: entry.id,
						type: entry.type,
						message: entry.message,
						createdAt: entry.createdAt
					})),
					shipments: shipments.map((shipment) => ({
						id: shipment.id,
						carrier: shipment.carrier,
						trackingNumber: shipment.trackingNumber,
						status: shipment.status,
						shippedAt: shipment.shippedAt,
						deliveredAt: shipment.deliveredAt
					}))
				};
			}),

		getSalesData: (range, topLimit, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				const [salesOrders, topProducts] = await Promise.all([
					repository.listSalesOrders(range),
					repository.topProducts(range, topLimit)
				]);
				return { orders: salesOrders, topProducts };
			}),

		getUserTotals: (userIds, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				if (!userIds.length) return [];
				return repository.totalsForUsers(userIds);
			}),

		listUserOrders: (userId, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				return repository.listAllForUser(userId);
			}),

		getUserOrderCount: (userId, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				return repository.countForUser(userId);
			}),

		getProductIdsWithItems: (productIds, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				if (!productIds.length) return [];
				return repository.productIdsWithItems(productIds);
			}),

		getTotals: (actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				return repository.totals();
			}),

		createOrder: (input) =>
			run(async () => {
				const now = clock.now();
				const orderId = input.orderId ?? newId();
				const orderNumber = generateOrderNumber(now, newId());

				await repository.insertOrder({
					order: {
						id: orderId,
						orderNumber,
						userId: input.userId,
						status: input.status,
						paymentStatus: input.paymentStatus,
						fulfillmentStatus: 'unfulfilled',
						subtotal: input.subtotal,
						discount: input.discount,
						shipping: input.shipping,
						tax: input.tax,
						grandTotal: input.grandTotal,
						currency: input.currency,
						couponId: input.couponId,
						shippingAddressJson: input.shippingAddress,
						billingAddressJson: input.billingAddress,
						trackingNumber: null,
						carrier: null,
						estimatedDeliveryAt: null,
						placedAt: now,
						notes: input.notes,
						createdAt: now,
						updatedAt: now
					},
					items: input.items.map((item) => ({
						id: newId(),
						orderId,
						...item,
						status: 'pending',
						createdAt: now,
						updatedAt: now
					})),
					events: [event(orderId, 'placed', 'Order placed', input.userId, now)],
					payment: {
						id: input.payment.id ?? newId(),
						orderId,
						provider: input.payment.provider,
						providerRef: null,
						amount: input.grandTotal,
						status: input.payment.status,
						paidAt: input.payment.status === 'succeeded' ? now : null,
						failureReason: null,
						method: input.payment.method ?? null,
						providerSessionId: null,
						checkoutUrl: null,
						note: null,
						createdAt: now,
						updatedAt: now
					}
				});

				return { orderId, orderNumber };
			}),

		markPaid: (orderId, actorUserId, note) =>
			run(async () => {
				const order = await requireOrder(orderId);
				if (order.status !== 'pending') {
					if (order.status === 'cancelled') {
						throw new UnprocessableError('Cannot mark a cancelled order as paid', {
							messageKey: 'order_cancelled_not_payable'
						});
					}
					return;
				}

				const pending = (await repository.listPayments(orderId)).find(
					(payment) => payment.status === 'pending'
				);
				if (pending) {
					// Same compare-and-set path as manual settlement, so a concurrent settle wins quietly.
					await settleLoaded(order, pending, { note, actorUserId });
					return;
				}

				const now = clock.now();
				await repository.updateOrder(
					orderId,
					{ status: 'paid', paymentStatus: 'paid', updatedAt: now },
					[event(orderId, 'payment_verified', note ?? 'Payment verified', actorUserId, now)]
				);
			}),
		attachPaymentSession: (paymentId, session) =>
			run(async () => {
				await requirePayment(paymentId);
				await repository.updatePayment(paymentId, {
					providerSessionId: session.sessionId,
					checkoutUrl: session.checkoutUrl,
					updatedAt: clock.now()
				});
			}),

		cancelOrder: (orderId, reason) =>
			run(async () => {
				const order = await requireOrder(orderId);
				if (order.status === 'cancelled') return;
				await cancelRecord(order, reason, null);
			}),

		listPaymentsForOrder: (orderId, actor) =>
			run(async () => {
				assertPermission(actor, 'admin:access');
				await requireOrder(orderId);
				return repository.listPayments(orderId);
			}),

		getPaymentById: (paymentId, actor) =>
			run(async () => {
				assertPaymentOperator(actor);
				return requirePayment(paymentId);
			}),

		settlePayment: (paymentId, input) =>
			run(async () => {
				assertPaymentOperator(input.actor);
				const payment = await requirePayment(paymentId);
				const order = await requireOrder(payment.orderId);

				if (payment.status === 'succeeded') return adminDetail(order);
				if (payment.provider === 'qris') {
					throw new UnprocessableError('QRIS payments are verified from the payments queue');
				}
				if (payment.status !== 'pending') {
					throw new UnprocessableError(`Cannot settle a payment that is ${payment.status}`);
				}

				await settleLoaded(order, payment, { ...input, actorUserId: input.actor?.id ?? null });
				return adminDetail(await requireOrder(order.id));
			}),

		failPayment: (paymentId, input) =>
			run(async () => {
				assertPaymentOperator(input.actor);
				const payment = await requirePayment(paymentId);
				if (payment.status === 'succeeded') {
					throw new UnprocessableError('Cannot fail a payment that already succeeded');
				}

				const order = await requireOrder(payment.orderId);
				if (order.status === 'cancelled') return adminDetail(order);
				if (order.status !== 'pending') {
					throw new UnprocessableError(`Cannot fail a payment on a ${order.status} order`);
				}

				await cancelRecord(order, input.reason, input.actor?.id ?? null);

				if (stock) {
					const items = await repository.listItems(order.id);
					const lines: Array<{ variantId: string; quantity: number }> = [];
					for (const item of items) {
						if (item.variantId) lines.push({ variantId: item.variantId, quantity: item.quantity });
					}
					try {
						await stock.releaseForOrder(order.id, lines);
					} catch (error) {
						// The order is already cancelled and the payment failed; a stock mismatch
						// is recorded for reconciliation rather than undoing the cancellation.
						console.error('[orders] stock release failed after payment failure', error);
					}
				}

				return adminDetail(await requireOrder(order.id));
			})
	};
}
