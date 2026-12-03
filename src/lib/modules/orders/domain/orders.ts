import type { Actor } from '#shared';

export type OrderStatus =
	'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';

export const ORDER_TRANSITIONS: Record<string, string[]> = {
	pending: ['paid', 'cancelled'],
	paid: ['processing', 'cancelled', 'refunded'],
	processing: ['shipped', 'cancelled', 'refunded'],
	shipped: ['delivered', 'refunded'],
	delivered: ['refunded'],
	cancelled: [],
	refunded: []
};

export interface Order {
	id: string;
	orderNumber: string;
	userId: string | null;
	status: OrderStatus;
	paymentStatus: string;
	fulfillmentStatus: string;
	subtotal: number;
	discount: number;
	shipping: number;
	tax: number;
	grandTotal: number;
	currency: string;
	couponId: string | null;
	shippingAddressJson: Record<string, unknown> | null;
	billingAddressJson: Record<string, unknown> | null;
	trackingNumber: string | null;
	carrier: string | null;
	estimatedDeliveryAt: Date | null;
	placedAt: Date;
	notes: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface OrderItem {
	id: string;
	orderId: string;
	productId: string | null;
	variantId: string | null;
	productNameSnapshot: string;
	skuSnapshot: string;
	imageUrlSnapshot: string | null;
	quantity: number;
	unitPrice: number;
	total: number;
	status: string;
	createdAt: Date;
	updatedAt: Date;
}

export interface OrderEvent {
	id: string;
	orderId: string;
	type: string;
	message: string | null;
	actorUserId: string | null;
	createdAt: Date;
}

/**
 * Shipment statuses. Courier webhooks drive provider shipments; admins move manual shipments
 * through the same statuses by hand.
 */
export type ShipmentStatus =
	| 'pending'
	| 'processing'
	| 'shipped'
	| 'in_transit'
	| 'out_for_delivery'
	| 'delivered'
	| 'returned'
	| 'problem'
	| 'cancelled';

/** Provider value for shipments the store handles itself (own courier, pickup at the store, any other courier). */
export const MANUAL_PROVIDER = 'manual';

/** A shipment in one of these statuses takes no more updates. */
export const FINAL_SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
	'delivered',
	'returned',
	'cancelled'
];

/** Statuses that mean the parcel has left the store. */
export const SHIPPED_SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
	'shipped',
	'in_transit',
	'out_for_delivery'
];

export interface Shipment {
	id: string;
	orderId: string;
	carrier: string;
	/**
	 * The courier's AWB once issued. Until then a provider booking stores the order number here,
	 * the same value as `externalId`, so the column stays non-null and the record is still findable.
	 */
	trackingNumber: string;
	status: string;
	/** `manual` for shipments entered by hand, or the provider name (`kiriminaja`). */
	provider: string;
	/** Reference sent to the provider (the order number for KiriminAja). Used to match webhooks. */
	externalId: string | null;
	shippedAt: Date | null;
	deliveredAt: Date | null;
	eventsJson: unknown[] | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface Payment {
	id: string;
	orderId: string;
	/** `manual` (cash / bank transfer, settled by an admin) or a gateway such as `ipaymu`. */
	provider: string;
	/** Manual reference (bank transfer ref) or the gateway transaction id. */
	providerRef: string | null;
	amount: number;
	status: PaymentStatus;
	paidAt: Date | null;
	failureReason: string | null;
	/** How the buyer chose to pay: `cash`, `bank_transfer`, `other`, or a gateway channel. */
	method: string | null;
	/** Gateway session id, set when a redirect session is created. */
	providerSessionId: string | null;
	/** Gateway page the buyer is sent to. */
	checkoutUrl: string | null;
	/** Internal note, usually the admin's remark when settling. */
	note: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface UserSummary {
	name: string;
	email: string;
}

/** Admin list row: the order headline plus the customer's name and email. */
export interface AdminOrderListItem {
	id: string;
	orderNumber: string;
	status: OrderStatus;
	paymentStatus: string;
	fulfillmentStatus: string;
	grandTotal: number;
	currency: string;
	placedAt: Date;
	updatedAt: Date;
	customerName: string | null;
	customerEmail: string | null;
}

export interface AdminOrderDetail extends Order {
	customerName: string | null;
	customerEmail: string | null;
	customer: { id: string; name: string | null; email: string | null } | null;
	items: OrderItem[];
	events: OrderEvent[];
	shipments: Shipment[];
	payments: Payment[];
}

export interface CustomerOrderSummary {
	id: string;
	orderNumber: string;
	status: OrderStatus;
	paymentStatus: string;
	fulfillmentStatus: string;
	grandTotal: number;
	currency: string;
	placedAt: Date;
	itemCount: number;
}

export interface CustomerOrderDetail {
	id: string;
	orderNumber: string;
	status: OrderStatus;
	paymentStatus: string;
	fulfillmentStatus: string;
	subtotal: number;
	discount: number;
	shipping: number;
	tax: number;
	grandTotal: number;
	currency: string;
	placedAt: Date;
	shippingAddress: Record<string, unknown> | null;
	billingAddress: Record<string, unknown> | null;
	trackingNumber: string | null;
	carrier: string | null;
	estimatedDeliveryAt: Date | null;
	/** Provider of the order's payment (`manual`, `qris`, `ipaymu`), or null when none was recorded. */
	paymentProvider: string | null;
	/** Gateway page for a pending gateway payment (iPaymu). Null for other payments. */
	paymentUrl: string | null;
	items: Array<{
		id: string;
		productId: string | null;
		variantId: string | null;
		productName: string;
		sku: string;
		imageUrl: string | null;
		quantity: number;
		unitPrice: number;
		total: number;
		status: string;
	}>;
	events: Array<{ id: string; type: string; message: string | null; createdAt: Date }>;
	shipments: Array<{
		id: string;
		carrier: string;
		trackingNumber: string;
		status: string;
		shippedAt: Date | null;
		deliveredAt: Date | null;
	}>;
}

export interface OrderListQuery {
	q?: string | undefined;
	status?: string | undefined;
	paymentStatus?: string | undefined;
	fulfillmentStatus?: string | undefined;
	sort?: string | undefined;
	page: number;
	pageSize: number;
}

export interface OrderUpdateInput {
	status?: OrderStatus | undefined;
	paymentStatus?: string | undefined;
	fulfillmentStatus?: string | undefined;
	trackingNumber?: string | null | undefined;
	carrier?: string | null | undefined;
	estimatedDeliveryAt?: string | null | undefined;
	note?: string | null | undefined;
}

export interface ShipmentCreateInput {
	carrier: string;
	/** Optional for self delivery, which has no tracking number. Stored as an empty string. */
	trackingNumber?: string | null | undefined;
	/**
	 * Defaults to `shipped`. `processing` records a parcel that is packed but not handed over yet. A
	 * provider booking starts as `processing`, without marking the order shipped.
	 */
	status?: 'pending' | 'processing' | 'shipped' | undefined;
	/** Defaults to `manual`. */
	provider?: string | undefined;
	externalId?: string | null | undefined;
}

/** Admin update to a manual shipment: its next status, plus optional details recorded with it. */
export interface ManualShipmentUpdateInput {
	status: ShipmentStatus;
	/** When it happened. Defaults to now. */
	at?: Date | null | undefined;
	location?: string | null | undefined;
	note?: string | null | undefined;
	/** Tracking number issued after hand over, when it was not known at creation. */
	trackingNumber?: string | null | undefined;
}

export interface ShipmentUpdateInput {
	/** Provider reference (our order number for KiriminAja). Preferred lookup. */
	externalId?: string | null | undefined;
	/** Fallback lookup when the reference is unknown. */
	awb?: string | null | undefined;
	status: ShipmentStatus;
	/** When the courier reported the change. Defaults to now. */
	at?: Date | null | undefined;
	note?: string | null | undefined;
}

export const KIRIMINAJA_PROVIDER = 'kiriminaja';

/**
 * Reads a shipment's stored events (`events_json`, oldest first) into history rows.
 * Entries without a status are skipped. Unknown or malformed fields fall back to null.
 */
export function readShipmentEvents(
	eventsJson: unknown[] | null | undefined
): ShipmentTrackingEntry[] {
	if (!Array.isArray(eventsJson)) return [];

	const text = (value: unknown) =>
		typeof value === 'string' && value.trim() ? value.trim() : null;

	return eventsJson.filter(isRecord).flatMap((entry) => {
		const status = text(entry.status);
		if (!status) return [];

		const at =
			entry.at instanceof Date
				? entry.at.toISOString()
				: typeof entry.at === 'string' && !Number.isNaN(Date.parse(entry.at))
					? entry.at
					: null;

		return [
			{
				at,
				status,
				code: null,
				note: text(entry.note),
				location: text(entry.location)
			}
		];
	});
}

/** What checkout froze onto the order when a live courier rate was chosen (stored at `shippingAddressJson.shipping`). */
export interface ShippingSnapshot {
	provider: string;
	rateId: string;
	service: string;
	serviceType: string;
	carrier: string;
	serviceName: string;
	etd: string | null;
	cost: number;
	weightGrams: number;
	itemValue: number;
	items: Array<{ name: string; quantity: number; price: number; weightGrams: number }>;
}

/** Where a parcel goes, read from the address snapshot on the order. */
export interface ShipmentDestination {
	name: string;
	phone: string;
	address: string;
	districtId: number;
	subdistrictId: number | null;
	zipcode: string | null;
}

export interface PickupScheduleSlot {
	clock: string;
	until: string | null;
	expired: boolean;
	libur: boolean;
}

export interface ShipmentPickupRequest {
	orderNumber: string;
	schedule: string;
	shipping: ShippingSnapshot;
	destination: ShipmentDestination;
	itemValue: number;
	note: string | null;
}

export interface ShipmentTrackingEntry {
	at: string | null;
	status: string;
	code: string | null;
	/** Set on manual shipment history entries. */
	note?: string | null;
	location?: string | null;
}

export interface ShipmentTracking {
	awb: string | null;
	courier: string | null;
	status: string;
	statusCode: string | null;
	histories: ShipmentTrackingEntry[];
}

/**
 * Port over a courier integration. The runtime supplies the adapter, so the orders module never
 * imports the platform client. `name` must match the provider written on shipments.
 */
export interface ShipmentProvider {
	readonly name: string;
	listSchedules(): Promise<PickupScheduleSlot[]>;
	requestPickup(request: ShipmentPickupRequest): Promise<{ pickupNumber: string | null }>;
	track(orderNumber: string): Promise<ShipmentTracking>;
	cancel(awb: string, reason: string): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads the provider snapshot back from an order's shipping address json, or `null` when absent or malformed. */
export function readShippingSnapshot(
	address: Record<string, unknown> | null | undefined
): ShippingSnapshot | null {
	const raw = address?.shipping;
	if (!isRecord(raw)) return null;

	const text = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string) : null);
	const number = (key: string) => (typeof raw[key] === 'number' ? (raw[key] as number) : null);

	const provider = text('provider');
	const rateId = text('rateId');
	const service = text('service');
	const serviceType = text('serviceType');
	const carrier = text('carrier');
	const serviceName = text('serviceName');
	const cost = number('cost');
	const weightGrams = number('weightGrams');
	const itemValue = number('itemValue');
	if (
		!provider ||
		!rateId ||
		service === null ||
		serviceType === null ||
		!carrier ||
		!serviceName ||
		cost === null ||
		weightGrams === null ||
		itemValue === null
	) {
		return null;
	}

	const items = Array.isArray(raw.items)
		? raw.items.filter(isRecord).map((item) => ({
				name: typeof item.name === 'string' ? item.name : '',
				quantity: typeof item.quantity === 'number' ? item.quantity : 1,
				price: typeof item.price === 'number' ? item.price : 0,
				weightGrams: typeof item.weightGrams === 'number' ? item.weightGrams : 0
			}))
		: [];

	return {
		provider,
		rateId,
		service,
		serviceType,
		carrier,
		serviceName,
		etd: text('etd'),
		cost,
		weightGrams,
		itemValue,
		items
	};
}

/** Reads the delivery destination from the address snapshot; `null` when the district is missing. */
export function readShipmentDestination(
	address: Record<string, unknown> | null | undefined
): ShipmentDestination | null {
	if (!address) return null;
	const districtId = address.districtId;
	if (typeof districtId !== 'number' || !Number.isInteger(districtId)) return null;

	const subdistrictId = typeof address.subdistrictId === 'number' ? address.subdistrictId : null;
	const line1 = typeof address.line1 === 'string' ? address.line1 : '';
	const line2 = typeof address.line2 === 'string' ? address.line2 : '';

	return {
		name: typeof address.recipientName === 'string' ? address.recipientName : '',
		phone: typeof address.phone === 'string' ? address.phone : '',
		address: [line1, line2].filter(Boolean).join(', '),
		districtId,
		subdistrictId,
		zipcode: typeof address.postalCode === 'string' ? address.postalCode : null
	};
}

/**
 * Where a courier-reported order goes next. The courier is the source of truth for progress, so a
 * report may jump ahead (a parcel can be reported shipped before anyone saw it processing) and the
 * order is set straight to the target. Reports never move an order backwards, and orders that are
 * pending, cancelled or refunded are left alone.
 */
export function progressedOrderStatus(
	current: OrderStatus,
	target: 'processing' | 'shipped' | 'delivered'
): OrderStatus {
	const path: string[] = ['paid', 'processing', 'shipped', 'delivered'];
	const from = path.indexOf(current);
	const to = path.indexOf(target);
	if (from === -1 || to <= from) return current;
	return target;
}

export interface NewOrderItem {
	productId: string | null;
	variantId: string | null;
	productNameSnapshot: string;
	skuSnapshot: string;
	imageUrlSnapshot: string | null;
	quantity: number;
	unitPrice: number;
	total: number;
}

/** Everything checkout decides about an order; the module assigns ids, number and timestamps. */
export interface CreateOrderInput {
	/** Optional caller-chosen id, so stock movements can reference the order before it exists. */
	orderId?: string | undefined;
	userId: string;
	status: OrderStatus;
	paymentStatus: string;
	subtotal: number;
	discount: number;
	shipping: number;
	tax: number;
	grandTotal: number;
	currency: string;
	couponId: string | null;
	shippingAddress: Record<string, unknown>;
	billingAddress: Record<string, unknown>;
	notes: string | null;
	items: NewOrderItem[];
	payment: {
		/** Optional caller-chosen id, so a gateway can reference the payment before it is read back. */
		id?: string | undefined;
		provider: string;
		status: PaymentStatus;
		method?: string | null | undefined;
	};
}

export interface CreatedOrder {
	orderId: string;
	orderNumber: string;
}

export interface SettlePaymentInput {
	/** Manual reference, or the gateway transaction id. Kept when omitted. */
	providerRef?: string | null | undefined;
	/** Overrides the method recorded at checkout. Kept when omitted. */
	method?: string | null | undefined;
	note?: string | null | undefined;
	/** Defaults to now. */
	paidAt?: Date | undefined;
	actor: Actor | null;
}

export interface FailPaymentInput {
	reason: string;
	actor: Actor | null;
}

export interface PaymentSession {
	sessionId: string;
	checkoutUrl: string;
}

export interface OrderStockLine {
	variantId: string;
	quantity: number;
}

/**
 * Port over stock, which the orders module does not own. Cancelling an order whose
 * payment failed releases the stock its checkout reserved. The runtime supplies the
 * adapter over catalog inventory (`src/lib/server/adapters/order-stock.ts`).
 */
export interface OrderStock {
	releaseForOrder(orderId: string, lines: OrderStockLine[]): Promise<void>;
}

/**
 * Read-only port over user accounts, which the orders module does not own.
 * The runtime supplies the adapter.
 */
export interface OrdersUserDirectory {
	findUsers(ids: string[]): Promise<Map<string, UserSummary>>;
	/** Ids of users whose name or email contains the term. */
	findUserIdsMatching(term: string): Promise<string[]>;
}

export interface OrderFilter {
	q?: string | undefined;
	/** Ids of users matching `q`, so searches also match the customer's name and email. */
	matchingUserIds: string[];
	status?: string | undefined;
	paymentStatus?: string | undefined;
	fulfillmentStatus?: string | undefined;
	sort?: string | undefined;
}

export interface OrderBundle {
	order: Order;
	items: OrderItem[];
	events: OrderEvent[];
	payment: Payment;
}

/** Statuses that count as revenue in reports. */
export const REVENUE_STATUSES = ['paid', 'processing', 'shipped', 'delivered'] as const;

export interface DateRange {
	start: Date;
	end: Date;
}

export interface SalesOrderRow {
	id: string;
	status: OrderStatus;
	grandTotal: number;
	placedAt: Date;
}

export interface TopProductRow {
	name: string;
	sku: string;
	quantity: number;
	total: number;
}

export interface SalesData {
	orders: SalesOrderRow[];
	topProducts: TopProductRow[];
}

export interface OrderTotals {
	orderCount: number;
	pendingCount: number;
	/** Orders in a revenue status (paid, processing, shipped, delivered). */
	paidCount: number;
	revenue: number;
}

export interface UserOrderTotals {
	userId: string;
	orderCount: number;
	spent: number;
}

export interface OrdersRepository {
	listOrders(
		filter: OrderFilter,
		page: { page: number; pageSize: number }
	): Promise<{ data: Order[]; total: number }>;
	findOrder(id: string): Promise<Order | null>;
	findOrderForUser(userId: string, numberOrId: string): Promise<Order | null>;
	listOrdersForUser(
		userId: string,
		page: { page: number; pageSize: number }
	): Promise<{ data: Order[]; total: number }>;
	countItemsByOrder(orderIds: string[]): Promise<Map<string, number>>;
	listItems(orderId: string): Promise<OrderItem[]>;
	listEvents(orderId: string): Promise<OrderEvent[]>;
	listShipments(orderId: string): Promise<Shipment[]>;
	listPayments(orderId: string): Promise<Payment[]>;
	findPayment(id: string): Promise<Payment | null>;

	/** Inserts the order, its items, its events and its payment atomically. */
	insertOrder(bundle: OrderBundle): Promise<void>;
	/** Applies the patch and appends the events atomically. */
	updateOrder(id: string, patch: Partial<Order>, events: OrderEvent[]): Promise<void>;
	/** Inserts the shipment, patches the order and appends the event atomically. */
	insertShipment(shipment: Shipment, orderPatch: Partial<Order>, event: OrderEvent): Promise<void>;
	/** Patches the shipment and its order and appends the events atomically. */
	updateShipment(
		orderId: string,
		shipmentId: string,
		shipmentPatch: Partial<Shipment>,
		orderPatch: Partial<Order>,
		events: OrderEvent[]
	): Promise<void>;
	findShipmentByExternalId(externalId: string): Promise<Shipment | null>;
	findShipmentByTrackingNumber(trackingNumber: string): Promise<Shipment | null>;
	listSalesOrders(range: DateRange): Promise<SalesOrderRow[]>;
	topProducts(range: DateRange, limit: number): Promise<TopProductRow[]>;
	totals(): Promise<OrderTotals>;
	productIdsWithItems(productIds: string[]): Promise<string[]>;
	countForUser(userId: string): Promise<number>;
	totalsForUsers(userIds: string[]): Promise<UserOrderTotals[]>;
	listAllForUser(userId: string): Promise<Order[]>;
	/** Patches one payment row (used to store a gateway session). */
	updatePayment(id: string, patch: Partial<Payment>): Promise<void>;
	/**
	 * Settles a payment atomically: the payment moves to succeeded only while it is still
	 * pending, and only then are the order patch and events written. Returns false when the
	 * payment was not pending (already settled by a concurrent call).
	 */
	settlePayment(
		paymentId: string,
		orderId: string,
		paymentPatch: Partial<Payment>,
		orderPatch: Partial<Order>,
		events: OrderEvent[]
	): Promise<boolean>;
	/** Cancels an order and patches its payments atomically. */
	cancelOrderRecord(
		orderId: string,
		orderPatch: Partial<Order>,
		events: OrderEvent[],
		paymentPatches: Array<{ id: string; patch: Partial<Payment> }>
	): Promise<void>;
}

export function assertTransitionAllowed(from: string, to: string): boolean {
	if (from === to) return true;
	return (ORDER_TRANSITIONS[from] ?? []).includes(to);
}

export function generateOrderNumber(now: Date, random: string): string {
	return `SX-${now.getTime().toString(36).toUpperCase()}-${random.slice(0, 4).toUpperCase()}`;
}

export function toAdminListItem(
	order: Order,
	customer: UserSummary | undefined
): AdminOrderListItem {
	return {
		id: order.id,
		orderNumber: order.orderNumber,
		status: order.status,
		paymentStatus: order.paymentStatus,
		fulfillmentStatus: order.fulfillmentStatus,
		grandTotal: order.grandTotal,
		currency: order.currency,
		placedAt: order.placedAt,
		updatedAt: order.updatedAt,
		customerName: customer?.name ?? null,
		customerEmail: customer?.email ?? null
	};
}
