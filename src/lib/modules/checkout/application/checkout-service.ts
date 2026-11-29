import {
	ConflictError,
	UnprocessableError,
	assertActor,
	err,
	newId,
	ok,
	toAppError,
	unwrap,
	type Actor,
	type AppError,
	type Result
} from '#shared';
import type { Cart } from '#modules/cart/index.ts';
import type { CartServices } from '#modules/cart/server.ts';
import type { CatalogServices } from '#modules/catalog/server.ts';
import type { Address } from '#modules/customers/index.ts';
import type { CustomersServices } from '#modules/customers/server.ts';
import type { MarketingServices } from '#modules/marketing/server.ts';
import type { OrdersServices, ShippingSnapshot } from '#modules/orders/server.ts';
import {
	validateAccountDetails,
	type AccountDetail,
	type CheckoutInput,
	type CheckoutSettings,
	type OrderLine,
	type PlacedOrder,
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
	 * Turns the cart into a paid order:
	 *
	 * 1. validate the cart and either the address and shipping method or, for
	 *    a top-up store, the account details form;
	 * 2. reserve stock (guarded, so it cannot oversell);
	 * 3. create the order, its items and payment;
	 * 4. redeem the coupon, when one applies;
	 * 5. mark the cart converted.
	 *
	 * A failure in step 3 or 4 releases the reserved stock and cancels the
	 * order, so no step is left half-done.
	 *
	 * A live courier id is re-quoted here, so the price always comes from the
	 * courier and never from the client.
	 */
	placeOrder(
		cartId: string,
		input: CheckoutInput,
		actor: Actor | null
	): Promise<Result<PlacedOrder, AppError>>;
	/** Live courier rates for the cart delivered to one of the buyer's addresses. */
	listShippingRates(
		cartId: string,
		addressId: string,
		actor: Actor | null
	): Promise<Result<ShippingOptions, AppError>>;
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

/** Top-up orders store the account details where a delivery address would go. */
function accountSnapshot(details: AccountDetail[]): Record<string, unknown> {
	return { type: 'account', accountDetails: details };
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

export function createCheckoutService(dependencies: CheckoutDependencies): CheckoutService {
	const { cart, catalog, customers, marketing, orders, settings, shipping } = dependencies;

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
		async placeOrder(cartId, input, actor) {
			try {
				const buyer = assertActor(actor);
				const current = unwrap(await cart.cart.getCart(cartId));
				if (current.items.length === 0)
					throw new ConflictError('Your cart is empty', { messageKey: 'cart_empty' });

				let destination: Record<string, unknown>;
				let flatShipping = 0;
				let liveAddress: Address | null = null;
				const accountForm = await settings.getAccountForm();

				if (accountForm) {
					destination = accountSnapshot(validateAccountDetails(accountForm, input.accountDetails));
				} else {
					if (!input.addressId)
						throw new UnprocessableError('A delivery address is required', {
							messageKey: 'address_required'
						});
					const address = unwrap(await customers.customers.getAddress(input.addressId, buyer));
					destination = addressSnapshot(address);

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
				}

				const snapshots = await snapshotsFor(current);
				const { lines, subtotal } = resolveLines(current, snapshots);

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

				let couponId: string | null = null;
				if (discount > 0 && current.coupon) {
					const coupon = unwrap(await marketing.marketing.getCouponByCode(current.coupon.code));
					couponId = coupon?.id ?? null;
				}

				const orderId = newId();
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

				const manual = input.paymentMode === 'qris';
				let placed: PlacedOrder;
				try {
					placed = unwrap(
						await orders.orders.createOrder({
							orderId,
							userId: buyer.id,
							status: manual ? 'pending' : 'paid',
							paymentStatus: manual ? 'pending' : 'paid',
							subtotal,
							discount,
							shipping: shippingCost,
							tax: 0,
							grandTotal,
							currency: current.currency ?? (await settings.getCurrency()),
							couponId,
							shippingAddress: destination,
							billingAddress: destination,
							notes: input.note ?? null,
							items: lines,
							payment: manual
								? { provider: 'qris', status: 'pending' }
								: { provider: 'mock', status: 'succeeded' }
						})
					);
				} catch (error) {
					return await undo(error, false);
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
				return ok(placed);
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
