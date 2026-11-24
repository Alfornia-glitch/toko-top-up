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
import type { OrdersServices } from '#modules/orders/server.ts';
import type {
	CheckoutInput,
	CheckoutSettings,
	OrderLine,
	PaymentGateway,
	PaymentOptions,
	PlacedOrder,
	PlaceOrderOptions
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
}

export interface CheckoutService {
	/**
	 * Turns the cart into an order:
	 *
	 * 1. validate the cart, address, shipping method and payment method;
	 * 2. reserve stock (guarded, so it cannot oversell);
	 * 3. create the order (pending) with its items and a pending payment;
	 * 4. for a gateway payment, open the gateway session and store it on the payment;
	 * 5. redeem the coupon, when one applies;
	 * 6. mark the cart converted.
	 *
	 * Steps 3 to 5 undo what came before on failure: the order is cancelled, the
	 * stock released, and the cart and coupon are left untouched.
	 */
	placeOrder(
		cartId: string,
		input: CheckoutInput,
		actor: Actor | null,
		options?: PlaceOrderOptions
	): Promise<Result<PlacedOrder, AppError>>;

	/** Which payment methods the storefront can offer right now. */
	getPaymentOptions(): Promise<Result<PaymentOptions, AppError>>;
}

interface Snapshot {
	variantId: string;
	productId: string;
	sku: string;
	priceCents: number;
	stock: number;
	productName: string;
	imageUrl: string | null;
}

function resolveLines(cart: Cart, snapshots: Map<string, Snapshot>) {
	const lines: OrderLine[] = [];
	let subtotalCents = 0;

	for (const item of cart.items) {
		const variant = snapshots.get(item.variantId);
		if (!variant) throw new ConflictError('A product in your cart is no longer available');
		if (variant.stock < item.quantity) {
			throw new ConflictError(`Insufficient stock for ${variant.productName}`);
		}

		const totalCents = variant.priceCents * item.quantity;
		subtotalCents += totalCents;
		lines.push({
			productId: variant.productId,
			variantId: variant.variantId,
			productNameSnapshot: variant.productName,
			skuSnapshot: variant.sku,
			imageUrlSnapshot: variant.imageUrl,
			quantity: item.quantity,
			unitPriceCents: variant.priceCents,
			totalCents
		});
	}

	return { lines, subtotalCents };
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
		country: address.country
	};
}

export function createCheckoutService(dependencies: CheckoutDependencies): CheckoutService {
	const { cart, catalog, customers, marketing, orders, settings, gateway } = dependencies;
	const publicBaseUrl = dependencies.publicBaseUrl.replace(/\/$/, '');

	function callbackUrls(orderNumber: string) {
		const order = encodeURIComponent(orderNumber);
		return {
			returnUrl: `${publicBaseUrl}/checkout/return?order=${order}`,
			cancelUrl: `${publicBaseUrl}/checkout/return?order=${order}&status=cancelled`,
			notifyUrl: `${publicBaseUrl}/api/payments/ipaymu/notify`
		};
	}

	return {
		async getPaymentOptions() {
			try {
				const currency = await settings.getCurrency();
				return ok({ ipaymuAvailable: gateway.isAvailable(currency) });
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async placeOrder(cartId, input, actor, options = {}) {
			try {
				const buyer = assertActor(actor);
				const current = unwrap(await cart.cart.getCart(cartId));
				if (current.items.length === 0) throw new ConflictError('Your cart is empty');

				const address = unwrap(await customers.customers.getAddress(input.addressId, buyer));

				const shipping = await settings.getShippingMethod(input.shippingId);
				if (!shipping) throw new UnprocessableError('Unknown shipping method');

				const variantIds = [...new Set(current.items.map((item) => item.variantId))];
				const rows = unwrap(await catalog.products.getVariantSnapshots(variantIds));
				const snapshots = new Map<string, Snapshot>(
					rows.map((row) => [
						row.variantId,
						{
							variantId: row.variantId,
							productId: row.productId,
							sku: row.sku,
							priceCents: row.priceCents,
							stock: row.stock,
							productName: row.productName,
							imageUrl: row.imageUrl
						}
					])
				);
				const { lines, subtotalCents } = resolveLines(current, snapshots);

				const discountCents = Math.max(0, Math.min(current.discountCents, subtotalCents));
				const shippingCents = shipping.priceCents;
				const grandTotalCents = subtotalCents - discountCents + shippingCents;
				const currency = current.currency ?? (await settings.getCurrency());

				const method = input.payment.method;
				if (method === 'ipaymu' && !gateway.isAvailable(currency)) {
					throw new UnprocessableError('iPaymu is not available for this store');
				}

				let couponId: string | null = null;
				if (discountCents > 0 && current.coupon) {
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
							subtotalCents,
							discountCents,
							shippingCents,
							taxCents: 0,
							grandTotalCents,
							currency,
							couponId,
							shippingAddress: addressSnapshot(address),
							billingAddress: addressSnapshot(address),
							notes: input.note ?? null,
							items: lines,
							payment: {
								id: paymentId,
								provider: method === 'ipaymu' ? 'ipaymu' : 'manual',
								status: 'pending',
								method: method === 'manual' ? (input.payment.manualMethod ?? null) : null
							}
						})
					);
				} catch (error) {
					return await undo(error, false);
				}

				// Outside any sqlite transaction: this is a network call to the gateway.
				let redirectUrl: string | undefined;
				if (method === 'ipaymu') {
					try {
						const redirect = await gateway.createRedirect({
							paymentId,
							orderNumber: created.orderNumber,
							amountCents: grandTotalCents,
							currency,
							buyer: {
								name: address.recipientName,
								email: options.buyerEmail ?? '',
								phone: address.phone ?? undefined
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
								amountCents: discountCents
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
		}
	};
}
