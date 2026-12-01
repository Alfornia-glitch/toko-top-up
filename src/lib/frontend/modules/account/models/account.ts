import type { ShippingRate } from '#lib/frontend/modules/commerce/models.ts';

export type {
	Address,
	ShippingRate,
	GiftCardSummary,
	NewsletterSubscription,
	OrderDetail,
	OrderSummary,
	PaymentMethod,
	ReturnDetail,
	ReturnSummary,
	SupportTicketDetail,
	SupportTicketSummary,
	WishlistItem
} from '#lib/frontend/modules/commerce/models.ts';

export interface DataEnvelope<T> {
	data: T;
}

export interface PagedEnvelope<T> extends DataEnvelope<T[]> {
	page: number;
	pageSize: number;
	total: number;
}

/** One kecamatan / kelurahan match from `GET /api/shipping/addresses`. */
export interface ShippingArea {
	districtId: number;
	subdistrictId: number | null;
	label: string;
	postalCode: string | null;
}

/** `GET /api/shipping/rates`. `enabled` is false when live shipping is off or the address has no district. */
export interface ShippingRatesPayload {
	enabled: boolean;
	reason: 'unconfigured' | 'address_incomplete' | null;
	rates: ShippingRate[];
}

export interface OrderTrackingEntry {
	at: string | null;
	/** Courier text for live tracking, or a shipment status code (`in_transit`, …) for manual shipments. */
	status: string;
	code: string | null;
	/** Manual shipments only. */
	note?: string | null;
	location?: string | null;
}

export interface OrderTrackingShipment {
	id: string;
	carrier: string;
	trackingNumber: string;
	status: string;
	shippedAt: string | null;
	deliveredAt: string | null;
}

/** `GET /api/orders/[number]/tracking`. Live fields are null when `live` is false. */
export interface OrderTracking {
	live: boolean;
	awb: string | null;
	courier: string | null;
	status: string | null;
	statusCode: string | null;
	histories: OrderTrackingEntry[];
	shipments: OrderTrackingShipment[];
}

export interface AddressInput {
	label: string | null;
	recipientName: string;
	phone: string | null;
	line1: string;
	line2: string | null;
	city: string;
	region: string | null;
	postalCode: string | null;
	country: string;
	districtId: number | null;
	subdistrictId: number | null;
	isDefaultShipping: boolean;
	isDefaultBilling: boolean;
}

export interface PaymentMethodInput {
	brand: string;
	last4: string;
	expMonth: number;
	expYear: number;
	isDefault: boolean;
}

export interface PaymentForm {
	brand: string;
	last4: string;
	expMonth: string;
	expYear: string;
	isDefault: boolean;
}

export interface ReturnItemForm {
	orderItemId: string;
	reason: string;
	note: string;
	resolution: string;
}

export interface ReturnRequestForm extends ReturnItemForm {
	type: 'return' | 'exchange';
}

export interface ReturnInput {
	orderItemId: string;
	type: 'return' | 'exchange';
	reason: string;
	note: string | null;
	resolution: string | null;
}

export interface TicketForm {
	subject: string;
	category: string;
	priority: string;
	message: string;
	orderId: string;
}

export interface TicketInput {
	subject: string;
	category: string;
	priority: string;
	message: string;
	orderId: string | null;
}

export interface TimelineEntry {
	id: string;
	label: string;
	date: string | null;
}
