import type { AccountDetail } from '#shared/account-form.ts';
import type {
	PaymentAvailability,
	PaymentMethodsSettings,
	PaymentOffers
} from '#shared/payment-methods.ts';

export { validateAccountDetails } from '#shared/account-form.ts';
export type { AccountDetail, AccountFieldType, AccountFormField } from '#shared/account-form.ts';

/** How a manual order is settled offline. The admin confirms it on the order page. */
export type ManualPaymentMethod = 'cash' | 'bank_transfer' | 'other';

/**
 * `manual` settles offline (an admin marks it paid), `ipaymu` redirects the buyer to the
 * iPaymu checkout page, and `qris` shows the merchant QR and waits for a transfer proof.
 */
export interface CheckoutPaymentInput {
	method: 'manual' | 'ipaymu' | 'qris';
	manualMethod?: ManualPaymentMethod | undefined;
}

/**
 * The buyer's choice for one product that has account forms: exactly one form per product,
 * with its values keyed by field id.
 */
export interface CheckoutFormInput {
	productId: string;
	productFormId: string;
	values: Record<string, string>;
}

export interface CheckoutInput {
	/** Required unless every cart product has account forms in a top-up store. */
	addressId?: string | null | undefined;
	shippingId?: string | null | undefined;
	/** One entry per cart product that has account forms. */
	forms?: CheckoutFormInput[] | null | undefined;
	note?: string | null | undefined;
	/** Omitted by internal callers means a manual (cash) order; the route always sends it. */
	payment?: CheckoutPaymentInput | undefined;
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
	/** Buyer name for the gateway when the order has no delivery address (top-up stores). */
	buyerName?: string | undefined;
}

/**
 * What the buyer may pick right now: enabled by the superadmin and available. The same data drives
 * `/checkout/payment` and the top-up product page.
 */
export interface PaymentOptions extends PaymentOffers {
	/** Provider availability behind the offers (the admin page shows it next to each toggle). */
	availability: PaymentAvailability;
}

export interface ShippingMethod {
	id: string;
	price: number;
}

/** Where and how heavy the cart is, as a courier needs it to quote a rate. */
export interface ShippingDestination {
	districtId: number;
	subdistrictId: number | null;
	weightGrams: number;
	itemValue: number;
}

/** One courier service quoted for a destination. `id` is the shipping id the buyer selects. */
export interface ShippingRate {
	id: string;
	/** Courier brand shown to the buyer and printed on the shipment. */
	carrier: string;
	/** Courier service name shown to the buyer (for example "JNE REG"). */
	serviceName: string;
	/** Provider's service code and type, needed to book the pickup later. */
	service: string;
	serviceType: string;
	price: number;
	etd: string | null;
	group: string | null;
}

/**
 * Port over a live courier integration. Checkout only sees rates through it, so the
 * platform client stays out of the module. Without an adapter, checkout falls back to the
 * flat shipping methods.
 */
export interface ShippingQuotes {
	/** Provider name, written onto the order's shipping snapshot (for example `kiriminaja`). */
	readonly provider: string;
	/** True for shipping ids this provider issued, so checkout knows to quote them live. */
	owns(shippingId: string): boolean;
	listRates(destination: ShippingDestination): Promise<ShippingRate[]>;
	/** Re-quotes one rate server-side; `null` when the courier no longer offers it. */
	quote(destination: ShippingDestination, shippingId: string): Promise<ShippingRate | null>;
}

export type CheckoutStorefrontLayout = 'regular' | 'topup';

/**
 * Port over the storefront settings checkout depends on (shipping methods, the default
 * currency and the storefront layout). Those live in site settings, so the runtime supplies the adapter.
 */
export interface CheckoutSettings {
	getShippingMethod(id: string): Promise<ShippingMethod | null>;
	getCurrency(): Promise<string>;
	getStorefrontLayout(): Promise<CheckoutStorefrontLayout>;
	getPaymentMethods(): Promise<PaymentMethodsSettings>;
}

/** One product's chosen account form, frozen onto the order (snapshot version 2). */
export type AccountSnapshotForm = {
	productId: string;
	productName: string;
	productFormId: string;
	templateId: string | null;
	/** The form's name on the product at placement. */
	name: string;
	details: AccountDetail[];
};

/**
 * What an order stores for account forms. Without a delivery address it sits in
 * `shippingAddressJson` / `billingAddressJson`; with one it sits under the `accountDetails` key.
 */
export type AccountSnapshot = {
	type: 'account';
	version: 2;
	forms: AccountSnapshotForm[];
};

/** Whole rupiah for IDR stores, matching the order grand total. */
export interface PaymentRedirectInput {
	/** The payment row the gateway reports back on (its `reference_id`). */
	paymentId: string;
	orderNumber: string;
	amount: number;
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
	unitPrice: number;
	total: number;
}
