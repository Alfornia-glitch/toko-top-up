import {
	ConflictError,
	ForbiddenError,
	NotFoundError,
	UnprocessableError,
	assertActor,
	assertPermission,
	err,
	hasPermission,
	newId,
	ok,
	systemClock,
	toAppError,
	type Actor,
	type AppError,
	type Clock,
	type Result
} from '#shared';
import {
	assertTransitionAllowed,
	generateOrderNumber,
	toAdminListItem,
	type AdminOrderDetail,
	type AdminOrderListItem,
	type CreateOrderInput,
	type CreatedOrder,
	type DateRange,
	type CustomerOrderDetail,
	type CustomerOrderSummary,
	type FailPaymentInput,
	type Order,
	type OrderEvent,
	type OrderStock,
	type OrderTotals,
	type OrderListQuery,
	type OrdersRepository,
	type OrdersUserDirectory,
	type OrderUpdateInput,
	type Payment,
	type PaymentSession,
	type SalesData,
	type SettlePaymentInput,
	type Shipment,
	type UserOrderTotals,
	type ShipmentCreateInput
} from '../domain/orders.ts';

type Outcome<T> = Promise<Result<T, AppError>>;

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
}

export function createOrdersService(
	repository: OrdersRepository,
	users: OrdersUserDirectory,
	clock: Clock = systemClock,
	stock?: OrderStock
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
		if (!order) throw new NotFoundError('Order not found');
		return order;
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
		input: SettlePaymentInput
	): Promise<boolean> {
		if (order.status === 'cancelled' || order.status === 'refunded') {
			throw new UnprocessableError(`Cannot settle a payment on a ${order.status} order`);
		}

		const now = clock.now();
		const actorUserId = input.actor?.id ?? null;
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

		return repository.settlePayment(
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
						`Cannot move an order from "${existing.status}" to "${nextStatus}"`
					);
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
					const settled = await settleLoaded(existing, pending, { actor: admin });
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
				return adminDetail(await requireOrder(id));
			}),

		createShipment: (id, input, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const existing = await requireOrder(id);

				if (['pending', 'cancelled', 'refunded'].includes(existing.status)) {
					throw new UnprocessableError(`Cannot ship an order with status "${existing.status}"`);
				}

				const now = clock.now();
				const shipment: Shipment = {
					id: newId(),
					orderId: id,
					carrier: input.carrier,
					trackingNumber: input.trackingNumber,
					status: 'shipped',
					shippedAt: now,
					deliveredAt: null,
					eventsJson: [],
					createdAt: now,
					updatedAt: now
				};

				await repository.insertShipment(
					shipment,
					{
						status: existing.status === 'delivered' ? 'delivered' : 'shipped',
						fulfillmentStatus: 'fulfilled',
						carrier: input.carrier,
						trackingNumber: input.trackingNumber,
						updatedAt: now
					},
					event(
						id,
						'shipment',
						`Shipped with ${input.carrier} (${input.trackingNumber})`,
						admin.id,
						now
					)
				);

				return { shipmentId: shipment.id, order: await adminDetail(await requireOrder(id)) };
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
						grandTotalCents: order.grandTotalCents,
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
				if (!order) throw new NotFoundError('Order not found');

				const [items, events, shipments] = await Promise.all([
					repository.listItems(order.id),
					repository.listEvents(order.id),
					repository.listShipments(order.id)
				]);

				return {
					id: order.id,
					orderNumber: order.orderNumber,
					status: order.status,
					paymentStatus: order.paymentStatus,
					fulfillmentStatus: order.fulfillmentStatus,
					subtotalCents: order.subtotalCents,
					discountCents: order.discountCents,
					shippingCents: order.shippingCents,
					taxCents: order.taxCents,
					grandTotalCents: order.grandTotalCents,
					currency: order.currency,
					placedAt: order.placedAt,
					shippingAddress: order.shippingAddressJson ?? null,
					billingAddress: order.billingAddressJson ?? null,
					trackingNumber: order.trackingNumber ?? null,
					carrier: order.carrier ?? null,
					estimatedDeliveryAt: order.estimatedDeliveryAt ?? null,
					items: items.map((item) => ({
						id: item.id,
						productId: item.productId,
						variantId: item.variantId,
						productName: item.productNameSnapshot,
						sku: item.skuSnapshot,
						imageUrl: item.imageUrlSnapshot,
						quantity: item.quantity,
						unitPriceCents: item.unitPriceCents,
						totalCents: item.totalCents,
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
						subtotalCents: input.subtotalCents,
						discountCents: input.discountCents,
						shippingCents: input.shippingCents,
						taxCents: input.taxCents,
						grandTotalCents: input.grandTotalCents,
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
						amountCents: input.grandTotalCents,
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
				if (payment.status !== 'pending') {
					throw new UnprocessableError(`Cannot settle a payment that is ${payment.status}`);
				}

				await settleLoaded(order, payment, input);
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
