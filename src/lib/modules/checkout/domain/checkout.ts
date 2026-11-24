/** How a manual order is settled offline. The admin confirms it on the order page. */
export type ManualPaymentMethod = 'cash' | 'bank_transfer' | 'other';

export interface CheckoutPaymentInput {
	/** `manual` settles offline; `ipaymu` redirects the buyer to the iPaymu checkout page. */
	method: 'manual' | 'ipaymu';
	manualMethod?: ManualPaymentMethod | undefined;
}

export interface CheckoutInput {
	addressId: string;
	shippingId: string;
	note?: string | null | undefined;
	payment: CheckoutPaymentInput;
}

export interface PlacedOrder {
	orderId: string;
	orderNumber: string;
	/** Gateway page to send the buyer to. Present only for gateway payments. */
	redirectUrl?: string | undefined;
}

export interface PlaceOrderOptions {
	/** Buyer email for the gateway. Taken from the signed-in account by the route. */
	buyerEmail?: string | undefined;
}

export interface PaymentOptions {
	/** Whether the iPaymu gateway can take this store's orders. */
	ipaymuAvailable: boolean;
}

export interface ShippingMethod {
	id: string;
	priceCents: number;
}

/**
 * Port over the storefront settings checkout depends on (shipping methods and
 * the default currency). Those live in site settings, so the runtime supplies the adapter.
 */
export interface CheckoutSettings {
	getShippingMethod(id: string): Promise<ShippingMethod | null>;
	getCurrency(): Promise<string>;
}

export interface PaymentRedirectInput {
	/** The payment row the gateway reports back on (its `reference_id`). */
	paymentId: string;
	orderNumber: string;
	amountCents: number;
	currency: string;
	buyer: { name: string; email: string; phone?: string | undefined };
	returnUrl: string;
	cancelUrl: string;
	notifyUrl: string;
}

export interface PaymentRedirect {
	sessionId: string;
	url: string;
}

/**
 * Port over an online payment gateway. The iPaymu client implements it; the runtime
 * supplies an adapter that reports unavailable until the gateway is configured.
 */
export interface PaymentGateway {
	/** Whether the gateway can take orders in this currency. */
	isAvailable(currency: string): boolean;
	/** Opens a payment session. Throws when the gateway refuses or cannot be reached. */
	createRedirect(input: PaymentRedirectInput): Promise<PaymentRedirect>;
}

export interface OrderLine {
	productId: string;
	variantId: string;
	productNameSnapshot: string;
	skuSnapshot: string;
	imageUrlSnapshot: string | null;
	quantity: number;
	unitPriceCents: number;
	totalCents: number;
}
