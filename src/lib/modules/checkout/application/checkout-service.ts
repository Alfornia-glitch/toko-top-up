import {
	AppError,
	ConflictError,
	UnprocessableError,
	assertActor,
	err,
	newId,
	ok,
	toAppError,
	unwrap,
	type Actor,
	type Result
} from '#shared';
import type { Cart } from '#modules/cart/index.ts';
import type { CartServices } from '#modules/cart/server.ts';
import type { ResolvedProductForm } from '#modules/catalog/index.ts';
import type { CatalogServices } from '#modules/catalog/server.ts';
import type { Address } from '#modules/customers/index.ts';
import type { CustomersServices } from '#modules/customers/server.ts';
import type { MarketingServices } from '#modules/marketing/server.ts';
import type { OrdersServices, ShippingSnapshot } from '#modules/orders/server.ts';
import { resolvePaymentOffers } from '#shared/payment-methods.ts';
import {
	validateAccountDetails,
	type AccountDetail,
	type AccountSnapshot,
	type AccountSnapshotForm,
	type CheckoutFormInput,
	type CheckoutInput,
	type CheckoutPaymentInput,
	type CheckoutSettings,
	type OrderLine,
	type PaymentGateway,
	type PaymentOptions,
	type PlacedOrder,
	type PlaceOrderOptions,
	type ShippingQuotes,
	type ShippingRate
} from '../domain/checkout.ts';

export interface CheckoutDependencies {
	cart: Pick<CartServices, 'cart'>;
	catalog: Pick<CatalogServices, 'products' | 'inventory'>;
	customers: Pick<CustomersServices, 'customers'>;
	marketing: Pick<MarketingServices, 'marketing'>;
	orders: Pick<OrdersServices, 'orders'>;
	settings: CheckoutSettings;
	gateway: PaymentGateway;
	/** Public origin the gateway redirects to and calls back, e.g. `https://shop.example`. */
	publicBaseUrl: string;
	/** Live courier rates. Omitted when the integration is not configured. */
	shipping?: ShippingQuotes | undefined;
}

export interface ShippingOptions {
	/** False when live rates do not apply: no courier integration, or the address has no district. */
	enabled: boolean;
	/** Why live rates are off: no courier integration, or the address has no district yet. */
	reason: 'unconfigured' | 'address_incomplete' | null;
	rates: ShippingRate[];
}

export interface CheckoutService {
	/**
	 * Turns the cart into an order:
	 *
	 * 1. validate the cart, the address and shipping method (or, for a top-up
	 *    store, the account details form) and the payment method;
	 * 2. reserve stock (guarded, so it cannot oversell);
	 * 3. create the order (always `pending`) with its items and a pending payment;
	 * 4. for a gateway payment, open the gateway session and store it on the payment;
	 * 5. redeem the coupon, when one applies;
	 * 6. mark the cart converted.
	 *
	 * Steps 3 to 5 undo what came before on failure: the order is cancelled, the
	 * stock released, and the cart and coupon are left untouched.
	 *
	 * A live courier id is re-quoted here, so the price always comes from the
	 * courier and never from the client.
	 */
	placeOrder(
		cartId: string,
		input: CheckoutInput,
		actor: Actor | null,
		options?: PlaceOrderOptions
	): Promise<Result<PlacedOrder, AppError>>;
	/** Live courier rates for the cart delivered to one of the buyer's addresses. */
	listShippingRates(
		cartId: string,
		addressId: string,
		actor: Actor | null
	): Promise<Result<ShippingOptions, AppError>>;
	/**
	 * Which payment methods the buyer may pick right now (enabled by the superadmin and available).
	 * `placeOrder` enforces the same list.
	 */
	getPaymentOptions(): Promise<Result<PaymentOptions, AppError>>;
}

/** Used when a variant has no weight set, so couriers still get a sensible parcel weight. */
export const DEFAULT_WEIGHT_GRAMS = 1000;

interface Snapshot {
	variantId: string;
	productId: string;
	sku: string;
	price: number;
	stock: number;
	productName: string;
	imageUrl: string | null;
	weightGrams: number | null;
}

function resolveLines(cart: Cart, snapshots: Map<string, Snapshot>) {
	const lines: OrderLine[] = [];
	let subtotal = 0;

	for (const item of cart.items) {
		const variant = snapshots.get(item.variantId);
		if (!variant)
			throw new ConflictError('A product in your cart is no longer available', {
				messageKey: 'cart_item_unavailable'
			});
		if (variant.stock < item.quantity) {
			throw new ConflictError(`Insufficient stock for ${variant.productName}`, {
				messageKey: 'insufficient_stock_product',
				params: { product: variant.productName }
			});
		}

		const total = variant.price * item.quantity;
		subtotal += total;
		lines.push({
			productId: variant.productId,
			variantId: variant.variantId,
			productNameSnapshot: variant.productName,
			skuSnapshot: variant.sku,
			imageUrlSnapshot: variant.imageUrl,
			quantity: item.quantity,
			unitPrice: variant.price,
			total
		});
	}

	return { lines, subtotal };
}

/** Parcel weight and goods value for the cart. Unknown variants are skipped; stock is not checked here. */
function parcelOf(cart: Cart, snapshots: Map<string, Snapshot>) {
	let weightGrams = 0;
	let itemValue = 0;
	const items: ShippingSnapshot['items'] = [];

	for (const item of cart.items) {
		const variant = snapshots.get(item.variantId);
		if (!variant) continue;
		const unitWeight = variant.weightGrams ?? DEFAULT_WEIGHT_GRAMS;
		weightGrams += unitWeight * item.quantity;
		itemValue += variant.price * item.quantity;
		items.push({
			name: variant.productName,
			quantity: item.quantity,
			price: variant.price,
			weightGrams: unitWeight
		});
	}

	return { weightGrams, itemValue, items };
}

/**
 * Checks the buyer's form choices against the cart. Every product with forms needs exactly one
 * entry naming one of its forms, and that form's values must validate. Returns one group per
 * product, in cart order.
 */
function accountFormsFor(
	lines: OrderLine[],
	formsByProduct: Map<string, ResolvedProductForm[]>,
	submitted: CheckoutFormInput[] | null | undefined
): AccountSnapshotForm[] {
	const entries = submitted ?? [];
	const inCart = new Set(lines.map((line) => line.productId));

	// An entry for a product outside the cart, or one with no forms, has nothing to match.
	for (const entry of entries) {
		if (!inCart.has(entry.productId) || !formsByProduct.get(entry.productId)?.length) {
			throw new UnprocessableError('This product has no account form', {
				messageKey: 'account_form_unknown',
				details: { productId: entry.productId }
			});
		}
	}

	const groups: AccountSnapshotForm[] = [];
	const seen = new Set<string>();

	for (const line of lines) {
		const { productId } = line;
		const forms = formsByProduct.get(productId);
		if (!forms?.length || seen.has(productId)) continue;
		seen.add(productId);

		const [entry, ...extra] = entries.filter((candidate) => candidate.productId === productId);
		if (!entry)
			throw new UnprocessableError('Choose a form for this product', {
				messageKey: 'account_form_choice_required',
				details: { productId }
			});
		if (extra.length > 0)
			throw new UnprocessableError('Choose only one form for this product', {
				messageKey: 'account_form_choice_multiple',
				details: { productId }
			});

		const form = forms.find((candidate) => candidate.id === entry.productFormId);
		if (!form)
			throw new UnprocessableError('This form does not belong to the product', {
				messageKey: 'account_form_unknown',
				details: { productId, productFormId: entry.productFormId }
			});

		let details: AccountDetail[];
		try {
			details = validateAccountDetails(form.fields, entry.values);
		} catch (error) {
			if (!(error instanceof AppError)) throw error;
			throw new UnprocessableError(error.message, {
				messageKey: error.messageKey,
				params: error.params,
				details: { productId, productFormId: form.id }
			});
		}

		groups.push({
			productId,
			productName: line.productNameSnapshot,
			productFormId: form.id,
			templateId: form.templateId,
			name: form.name,
			details
		});
	}

	return groups;
}

/** Account forms snapshot (version 2) for the chosen forms. */
function accountSnapshot(forms: AccountSnapshotForm[]): AccountSnapshot {
	return { type: 'account', version: 2, forms };
}

function addressSnapshot(address: Address): Record<string, unknown> {
	return {
		id: address.id,
		label: address.label,
		recipientName: address.recipientName,
		phone: address.phone,
		line1: address.line1,
		line2: address.line2,
		city: address.city,
		region: address.region,
		postalCode: address.postalCode,
		country: address.country,
		districtId: address.districtId,
		subdistrictId: address.subdistrictId
	};
}

/** How the order's payment row is recorded. QRIS is opened by the payments module after placement. */
function paymentProviderOf(payment: CheckoutPaymentInput): string {
	if (payment.method === 'ipaymu') return 'ipaymu';
	if (payment.method === 'qris') return 'qris';
	return 'manual';
}

export function createCheckoutService(dependencies: CheckoutDependencies): CheckoutService {
	const { cart, catalog, customers, marketing, orders, settings, gateway, shipping } = dependencies;
	const publicBaseUrl = dependencies.publicBaseUrl.replace(/\/$/, '');

	/** The offered methods for an order in `currency`: the superadmin's toggles and the gateway's availability. */
	async function paymentOptionsFor(currency: string): Promise<PaymentOptions> {
		const availability = { ipaymu: gateway.isAvailable(currency) };
		const offers = resolvePaymentOffers(await settings.getPaymentMethods(), availability);
		return { ...offers, availability };
	}

	function callbackUrls(orderNumber: string) {
		const order = encodeURIComponent(orderNumber);
		return {
			returnUrl: `${publicBaseUrl}/checkout/return?order=${order}`,
			cancelUrl: `${publicBaseUrl}/checkout/return?order=${order}&status=cancelled`,
			notifyUrl: `${publicBaseUrl}/api/payments/ipaymu/notify`
		};
	}

	async function snapshotsFor(current: Cart): Promise<Map<string, Snapshot>> {
		const variantIds = [...new Set(current.items.map((item) => item.variantId))];
		const rows = unwrap(await catalog.products.getVariantSnapshots(variantIds));
		return new Map<string, Snapshot>(
			rows.map((row) => [
				row.variantId,
				{
					variantId: row.variantId,
					productId: row.productId,
					sku: row.sku,
					price: row.price,
					stock: row.stock,
					productName: row.productName,
					imageUrl: row.imageUrl,
					weightGrams: row.weightGrams
				}
			])
		);
	}

	/** True when the id was issued by the live courier integration (and it is configured). */
	function isLiveShipping(shippingId: string | null | undefined): shippingId is string {
		return !!shippingId && shipping !== undefined && shipping.owns(shippingId);
	}

	return {
		async getPaymentOptions() {
			try {
				return ok(await paymentOptionsFor(await settings.getCurrency()));
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async placeOrder(cartId, input, actor, options = {}) {
			try {
				const buyer = assertActor(actor);
				const current = unwrap(await cart.cart.getCart(cartId));
				if (current.items.length === 0)
					throw new ConflictError('Your cart is empty', { messageKey: 'cart_empty' });

				const snapshots = await snapshotsFor(current);
				const { lines, subtotal } = resolveLines(current, snapshots);

				const productIds = [...new Set(lines.map((line) => line.productId))];
				const formsByProduct = unwrap(await catalog.products.getProductForms(productIds));
				const accountForms = accountFormsFor(lines, formsByProduct, input.forms);
				const account = accountForms.length ? accountSnapshot(accountForms) : null;
				// A top-up store never takes a delivery address (digital goods); a regular store always does.
				const addressless = (await settings.getStorefrontLayout()) === 'topup';

				let destination: Record<string, unknown>;
				let flatShipping = 0;
				let liveAddress: Address | null = null;
				let buyerName = options.buyerName || 'Customer';
				let buyerPhone: string | undefined;

				if (addressless) {
					destination = account ?? accountSnapshot([]);
				} else {
					if (!input.addressId)
						throw new UnprocessableError('A delivery address is required', {
							messageKey: 'address_required'
						});
					const address = unwrap(await customers.customers.getAddress(input.addressId, buyer));
					destination = addressSnapshot(address);
					buyerName = address.recipientName;
					buyerPhone = address.phone ?? undefined;

					if (isLiveShipping(input.shippingId)) {
						liveAddress = address;
					} else {
						const method = input.shippingId
							? await settings.getShippingMethod(input.shippingId)
							: null;
						if (!method)
							throw new UnprocessableError('Unknown shipping method', {
								messageKey: 'shipping_method_unknown'
							});
						flatShipping = method.price;
					}

					// Products with forms alongside an address: the snapshot sits beside the address.
					if (account) destination = { ...destination, accountDetails: account };
				}

				let shippingCost = flatShipping;
				if (liveAddress && shipping && isLiveShipping(input.shippingId)) {
					if (liveAddress.districtId === null)
						throw new UnprocessableError(
							'The delivery address needs a district for courier shipping',
							{ messageKey: 'shipping_address_incomplete' }
						);

					const parcel = parcelOf(current, snapshots);
					const destinationQuery = {
						districtId: liveAddress.districtId,
						subdistrictId: liveAddress.subdistrictId,
						weightGrams: parcel.weightGrams,
						itemValue: subtotal
					};
					const rate = await shipping.quote(destinationQuery, input.shippingId);
					if (!rate)
						throw new UnprocessableError('That courier is no longer available for this address', {
							messageKey: 'shipping_rate_unavailable'
						});

					const snapshot: ShippingSnapshot = {
						provider: shipping.provider,
						rateId: rate.id,
						service: rate.service,
						serviceType: rate.serviceType,
						carrier: rate.carrier,
						serviceName: rate.serviceName,
						etd: rate.etd,
						cost: rate.price,
						weightGrams: parcel.weightGrams,
						itemValue: subtotal,
						items: parcel.items
					};
					shippingCost = rate.price;
					destination = { ...destination, shipping: snapshot };
				}

				const discount = Math.max(0, Math.min(current.discount, subtotal));
				const grandTotal = subtotal - discount + shippingCost;
				const currency = current.currency ?? (await settings.getCurrency());

				// Checked on the resolved payment (after the manual default), before anything is reserved.
				const payment: CheckoutPaymentInput = input.payment ?? { method: 'manual' };
				const offers = await paymentOptionsFor(currency);
				if (!offers.methods.includes(payment.method)) {
					throw new UnprocessableError('This payment method is not available', {
						messageKey: 'payment_method_unavailable',
						details: { method: payment.method }
					});
				}
				if (
					payment.method === 'manual' &&
					payment.manualMethod &&
					!offers.manualOptions.includes(payment.manualMethod)
				) {
					throw new UnprocessableError('This manual payment option is not available', {
						messageKey: 'payment_method_unavailable',
						details: { method: payment.method, manualMethod: payment.manualMethod }
					});
				}

				let couponId: string | null = null;
				if (discount > 0 && current.coupon) {
					const coupon = unwrap(await marketing.marketing.getCouponByCode(current.coupon.code));
					couponId = coupon?.id ?? null;
				}

				const orderId = newId();
				const paymentId = newId();
				const stockLines = lines.map((line) => ({
					variantId: line.variantId,
					quantity: line.quantity
				}));
				const reference = { type: 'order', id: orderId };

				unwrap(await catalog.inventory.reserve(stockLines, reference));

				async function undo(cause: unknown, orderCreated: boolean): Promise<never> {
					if (orderCreated) {
						const cancelled = await orders.orders.cancelOrder(orderId, 'Checkout failed');
						if (!cancelled.ok) console.error('[checkout] order cancel failed', cancelled.error);
					}
					const released = await catalog.inventory.release(stockLines, reference);
					if (!released.ok) console.error('[checkout] stock release failed', released.error);
					throw cause;
				}

				let created: { orderId: string; orderNumber: string };
				try {
					created = unwrap(
						await orders.orders.createOrder({
							orderId,
							userId: buyer.id,
							status: 'pending',
							paymentStatus: 'pending',
							subtotal,
							discount,
							shipping: shippingCost,
							tax: 0,
							grandTotal,
							currency,
							couponId,
							shippingAddress: destination,
							billingAddress: destination,
							notes: input.note ?? null,
							items: lines,
							payment: {
								id: paymentId,
								provider: paymentProviderOf(payment),
								status: 'pending',
								method: payment.method === 'manual' ? (payment.manualMethod ?? null) : null
							}
						})
					);
				} catch (error) {
					return await undo(error, false);
				}

				// Outside any sqlite transaction: this is a network call to the gateway.
				let redirectUrl: string | undefined;
				if (payment.method === 'ipaymu') {
					try {
						const redirect = await gateway.createRedirect({
							paymentId,
							orderNumber: created.orderNumber,
							amount: grandTotal,
							currency,
							buyer: {
								name: buyerName,
								email: options.buyerEmail ?? '',
								phone: buyerPhone
							},
							...callbackUrls(created.orderNumber)
						});
						unwrap(
							await orders.orders.attachPaymentSession(paymentId, {
								sessionId: redirect.sessionId,
								checkoutUrl: redirect.url
							})
						);
						redirectUrl = redirect.url;
					} catch (error) {
						return await undo(error, true);
					}
				}

				if (couponId) {
					try {
						unwrap(
							await marketing.marketing.redeemCoupon({
								couponId,
								orderId,
								userId: buyer.id,
								amount: discount
							})
						);
					} catch (error) {
						return await undo(error, true);
					}
				}

				unwrap(await cart.cart.markConverted(cartId));
				return ok({
					orderId: created.orderId,
					orderNumber: created.orderNumber,
					...(redirectUrl ? { redirectUrl } : {})
				});
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async listShippingRates(cartId, addressId, actor) {
			try {
				const buyer = assertActor(actor);
				const current = unwrap(await cart.cart.getCart(cartId));
				const address = unwrap(await customers.customers.getAddress(addressId, buyer));

				if (!shipping) return ok({ enabled: false, reason: 'unconfigured', rates: [] });
				if (address.districtId === null)
					return ok({ enabled: false, reason: 'address_incomplete', rates: [] });
				if (current.items.length === 0) return ok({ enabled: true, reason: null, rates: [] });

				const parcel = parcelOf(current, await snapshotsFor(current));
				const rates = await shipping.listRates({
					districtId: address.districtId,
					subdistrictId: address.subdistrictId,
					weightGrams: parcel.weightGrams,
					itemValue: parcel.itemValue
				});
				return ok({ enabled: true, reason: null, rates });
			} catch (error) {
				return err(toAppError(error));
			}
		}
	};
}
