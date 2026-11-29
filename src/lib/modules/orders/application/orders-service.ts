import {
	ConflictError,
	NotFoundError,
	UnprocessableError,
	assertActor,
	assertPermission,
	err,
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
	progressedOrderStatus,
	readShipmentDestination,
	readShippingSnapshot,
	toAdminListItem,
	type AdminOrderDetail,
	type AdminOrderListItem,
	type CreateOrderInput,
	type CreatedOrder,
	type DateRange,
	type CustomerOrderDetail,
	type CustomerOrderSummary,
	type Order,
	type OrderEvent,
	type OrderStatus,
	type OrderTotals,
	type OrderListQuery,
	type OrdersRepository,
	type OrdersUserDirectory,
	type OrderUpdateInput,
	type PickupScheduleSlot,
	type SalesData,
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
	delivered: 'delivered'
};

const SHIPMENT_LABEL: Record<ShipmentStatus, string> = {
	pending: 'pending',
	processing: 'processing',
	shipped: 'shipped',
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

	/** Service-to-service, used by checkout. Creates the order, items, placed event and payment atomically. */
	createOrder(input: CreateOrderInput): Outcome<CreatedOrder>;
	/** Service-to-service compensation: cancels an order and refunds its payment record. Idempotent. */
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
	shipping?: ShipmentProvider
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
		trackingNumber: string;
		status: 'pending' | 'processing' | 'shipped';
		provider: string;
		externalId: string | null;
		eventsJson?: unknown[];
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
					trackingNumber: input.trackingNumber,
					updatedAt: now
				}
			: {
					status: order.status === 'paid' ? 'processing' : order.status,
					carrier: input.carrier,
					updatedAt: now
				};

		const message = shipped
			? `Shipped with ${input.carrier} (${input.trackingNumber})`
			: `Pickup requested with ${input.carrier}`;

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

				const now = clock.now();
				const patch: Partial<Order> = { updatedAt: now };
				if (input.status) patch.status = input.status;
				if (input.paymentStatus) patch.paymentStatus = input.paymentStatus;
				if (input.fulfillmentStatus) patch.fulfillmentStatus = input.fulfillmentStatus;
				if (input.trackingNumber !== undefined) patch.trackingNumber = input.trackingNumber;
				if (input.carrier !== undefined) patch.carrier = input.carrier;
				if (input.estimatedDeliveryAt !== undefined) {
					patch.estimatedDeliveryAt = input.estimatedDeliveryAt
						? new Date(input.estimatedDeliveryAt)
						: null;
				}
				if (input.status === 'paid' && !input.paymentStatus) patch.paymentStatus = 'paid';
				if (input.status === 'refunded' && !input.paymentStatus) patch.paymentStatus = 'refunded';

				const events: OrderEvent[] = [];
				if (input.status && input.status !== existing.status) {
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

				await repository.updateOrder(id, patch, events);
				return adminDetail(await requireOrder(id));
			}),

		createShipment: (id, input, actor) =>
			run(async () => {
				const admin = assertPermission(actor, 'admin:access');
				const existing = await requireOrder(id);
				assertShippable(existing);

				const shipmentId = await insertShipment(
					id,
					existing,
					{
						carrier: input.carrier,
						trackingNumber: input.trackingNumber,
						status: input.status ?? 'shipped',
						provider: input.provider ?? 'manual',
						externalId: input.externalId ?? null
					},
					admin.id
				);

				return { shipmentId, order: await adminDetail(await requireOrder(id)) };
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
				const at = input.at ?? now;
				const shipmentPatch: Partial<Shipment> = {
					status: input.status,
					eventsJson: [
						...(shipment.eventsJson ?? []),
						{ at, status: input.status, awb, note: input.note ?? null }
					],
					updatedAt: now
				};
				if (awb) shipmentPatch.trackingNumber = awb;
				if (input.status === 'shipped' && !shipment.shippedAt) shipmentPatch.shippedAt = at;
				if (input.status === 'delivered') shipmentPatch.deliveredAt = at;

				const orderPatch: Partial<Order> = { updatedAt: now };
				const step = ORDER_STEP_FOR_SHIPMENT[input.status];
				const nextStatus: OrderStatus = step
					? progressedOrderStatus(order.status, step)
					: order.status;
				if (nextStatus !== order.status) orderPatch.status = nextStatus;
				if (step === 'shipped' || step === 'delivered') orderPatch.fulfillmentStatus = 'fulfilled';
				if (awb) orderPatch.trackingNumber = awb;

				const detail = [awb ? `AWB ${awb}` : null, input.note ?? null].filter(Boolean).join(', ');
				const events = [
					event(
						order.id,
						'shipment',
						`Courier update: ${SHIPMENT_LABEL[input.status]}${detail ? ` (${detail})` : ''}`,
						null,
						now
					)
				];
				if (nextStatus !== order.status) {
					events.push(
						event(
							order.id,
							'status_change',
							`Status changed from ${order.status} to ${nextStatus}`,
							null,
							now
						)
					);
				}

				await repository.updateShipment(order.id, shipment.id, shipmentPatch, orderPatch, events);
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
						id: newId(),
						orderId,
						provider: input.payment.provider,
						providerRef: null,
						amount: input.grandTotal,
						status: input.payment.status,
						paidAt: input.payment.status === 'succeeded' ? now : null,
						failureReason: null,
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

				const now = clock.now();
				await repository.updateOrder(
					orderId,
					{ status: 'paid', paymentStatus: 'paid', updatedAt: now },
					[event(orderId, 'payment_verified', note ?? 'Payment verified', actorUserId, now)]
				);
				await repository.updatePayments(orderId, {
					status: 'succeeded',
					paidAt: now,
					updatedAt: now
				});
			}),

		cancelOrder: (orderId, reason) =>
			run(async () => {
				const order = await requireOrder(orderId);
				if (order.status === 'cancelled') return;

				const now = clock.now();
				await repository.updateOrder(
					orderId,
					{ status: 'cancelled', paymentStatus: 'refunded', updatedAt: now },
					[event(orderId, 'status_change', `Order cancelled: ${reason}`, null, now)]
				);
				await repository.updatePayments(orderId, {
					status: 'refunded',
					failureReason: reason,
					updatedAt: now
				});
			})
	};
}
