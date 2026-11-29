import { UnprocessableError } from '#shared';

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

export interface CheckoutInput {
	/** Required for the address flow; ignored when the store asks for account details. */
	addressId?: string | null | undefined;
	shippingId?: string | null | undefined;
	/** Values for the admin-configured account form, keyed by field id (top-up flow). */
	accountDetails?: Record<string, string> | null | undefined;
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

export interface PaymentOptions {
	/** Whether the iPaymu gateway can take this store's orders. */
	ipaymuAvailable: boolean;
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

/**
 * Port over the storefront settings checkout depends on (shipping methods and
 * the default currency). Those live in site settings, so the runtime supplies the adapter.
 */
export interface CheckoutSettings {
	getShippingMethod(id: string): Promise<ShippingMethod | null>;
	getCurrency(): Promise<string>;
	/**
	 * The account details form when the store sells top-ups (no delivery address
	 * or shipping), or `null` for the regular address + shipping flow.
	 */
	getAccountForm(): Promise<AccountFormField[] | null>;
}

export type AccountFieldType = 'text' | 'number' | 'email' | 'tel' | 'select' | 'textarea';

export interface AccountFormField {
	id: string;
	label: string;
	type: AccountFieldType;
	required: boolean;
	options: string[];
}

export interface AccountDetail {
	id: string;
	label: string;
	value: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]{4,30}$/;
const NUMBER = /^-?\d+(\.\d+)?$/;

function invalid(field: AccountFormField): never {
	throw new UnprocessableError(`Invalid value for ${field.label}`, {
		messageKey: 'account_detail_invalid',
		params: { field: field.label }
	});
}

/**
 * Checks submitted values against the configured form and returns the
 * snapshot to store on the order, in form order. Unknown keys are dropped and
 * empty optional fields are left out.
 */
export function validateAccountDetails(
	fields: AccountFormField[],
	values: Record<string, string> | null | undefined
): AccountDetail[] {
	const details: AccountDetail[] = [];

	for (const field of fields) {
		const raw = values?.[field.id];
		const value = typeof raw === 'string' ? raw.trim() : '';

		if (!value) {
			if (field.required) {
				throw new UnprocessableError(`${field.label} is required`, {
					messageKey: 'account_detail_required',
					params: { field: field.label }
				});
			}
			continue;
		}

		if (value.length > (field.type === 'textarea' ? 1000 : 200)) invalid(field);
		if (field.type === 'email' && !EMAIL.test(value)) invalid(field);
		if (field.type === 'tel' && !PHONE.test(value)) invalid(field);
		if (field.type === 'number' && !NUMBER.test(value)) invalid(field);
		if (field.type === 'select' && !field.options.includes(value)) invalid(field);

		details.push({ id: field.id, label: field.label, value });
	}

	return details;
}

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
