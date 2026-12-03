// @vitest-environment node
import { describe, expect, test, vi } from 'vitest';
import { ok, unwrap, type Actor } from '#shared';
import { createCheckoutService, type CheckoutDependencies } from '#modules/checkout/server.ts';
import { defaultPaymentMethods } from '#shared/payment-methods.ts';
import type {
	ShippingDestination,
	ShippingQuotes,
	ShippingRate
} from '#modules/checkout/server.ts';
import { createForbiddenActor } from '../../contracts/support/actor.ts';

const buyer: Actor = createForbiddenActor('user-ada');

const COURIER_RATE: ShippingRate = {
	id: 'kiriminaja:jne:REG',
	carrier: 'JNE',
	serviceName: 'JNE REG',
	service: 'jne',
	serviceType: 'REG',
	price: 15000,
	etd: '2-3',
	group: null
};

interface Fixture {
	variants: Array<{
		variantId: string;
		productName: string;
		price: number;
		weightGrams: number | null;
		stock: number;
	}>;
	address: { districtId: number | null; subdistrictId: number | null };
	cartItems: Array<{ variantId: string; quantity: number }>;
}

function fakeShipping(overrides: Partial<ShippingQuotes> = {}) {
	const quote = vi.fn(async (_destination: ShippingDestination, id: string) =>
		id === COURIER_RATE.id ? COURIER_RATE : null
	);
	const listRates = vi.fn(async () => [COURIER_RATE]);
	const port: ShippingQuotes = {
		provider: 'kiriminaja',
		owns: (id) => id.startsWith('kiriminaja:'),
		listRates,
		quote,
		...overrides
	};
	return { port, quote, listRates };
}

function build(fixture: Fixture, shipping?: ShippingQuotes) {
	const createOrder = vi.fn(async (_input: Record<string, unknown>) =>
		ok({ orderId: 'order-1', orderNumber: 'SX-1' })
	);
	const dependencies = {
		cart: {
			cart: {
				getCart: async () =>
					ok({
						id: 'cart-1',
						items: fixture.cartItems,
						subtotal: 0,
						discount: 0,
						shipping: 0,
						total: 0,
						currency: 'IDR',
						itemCount: fixture.cartItems.length,
						coupon: null
					}),
				markConverted: async () => ok(undefined)
			}
		},
		catalog: {
			products: {
				getVariantSnapshots: async () =>
					ok(
						fixture.variants.map((variant) => ({
							variantId: variant.variantId,
							sku: `${variant.variantId}-SKU`,
							name: variant.productName,
							status: 'active' as const,
							price: variant.price,
							compareAtPrice: null,
							stock: variant.stock,
							weightGrams: variant.weightGrams,
							productId: `product-${variant.variantId}`,
							productSlug: variant.variantId,
							productName: variant.productName,
							productCurrency: 'IDR',
							brandName: null,
							imageUrl: null
						}))
					),
				getProductForms: async () => ok(new Map())
			},
			inventory: {
				reserve: async () => ok(undefined),
				release: async () => ok(undefined)
			}
		},
		customers: {
			customers: {
				getAddress: async (id: string) =>
					ok({
						id,
						userId: 'user-ada',
						label: 'Rumah',
						recipientName: 'Ada',
						phone: '0812',
						line1: 'Jl. Mawar 2',
						line2: null,
						city: 'Jakarta',
						region: null,
						postalCode: '10110',
						country: 'ID',
						districtId: fixture.address.districtId,
						subdistrictId: fixture.address.subdistrictId,
						isDefaultShipping: true,
						isDefaultBilling: false,
						createdAt: new Date(0),
						updatedAt: new Date(0)
					})
			}
		},
		marketing: {
			marketing: { getCouponByCode: async () => ok(null), redeemCoupon: async () => ok(undefined) }
		},
		orders: {
			orders: {
				createOrder,
				cancelOrder: async () => ok(undefined)
			}
		},
		settings: {
			getShippingMethod: async () => null,
			getCurrency: async () => 'IDR',
			getStorefrontLayout: async () => 'regular',
			getPaymentMethods: async () => defaultPaymentMethods()
		},
		gateway: {
			isAvailable: () => false,
			createRedirect: async () => {
				throw new Error('no gateway in shipping tests');
			}
		},
		publicBaseUrl: 'https://shop.test',
		shipping
	} as unknown as CheckoutDependencies;

	return { checkout: createCheckoutService(dependencies), createOrder };
}

const fixture = (overrides: Partial<Fixture> = {}): Fixture => ({
	variants: [
		{ variantId: 'v-kopi', productName: 'Kopi', price: 100000, weightGrams: 500, stock: 10 },
		{ variantId: 'v-gelas', productName: 'Gelas', price: 25000, weightGrams: null, stock: 10 }
	],
	address: { districtId: 1101010, subdistrictId: 110102 },
	cartItems: [
		{ variantId: 'v-kopi', quantity: 2 },
		{ variantId: 'v-gelas', quantity: 1 }
	],
	...overrides
});

describe('checkout with a live courier rate', () => {
	test('re-quotes the chosen rate server-side and stores the courier snapshot on the order', async () => {
		const shipping = fakeShipping();
		const { checkout, createOrder } = build(fixture(), shipping.port);

		const placed = await checkout.placeOrder(
			'cart-1',
			{ addressId: 'addr-1', shippingId: 'kiriminaja:jne:REG' },
			buyer
		);

		expect(placed.ok).toBe(true);
		// The client cannot set the price: the courier quote (15000) replaces anything it sent.
		expect(shipping.quote).toHaveBeenCalledWith(
			{
				districtId: 1101010,
				subdistrictId: 110102,
				weightGrams: 2 * 500 + 1000,
				itemValue: 225000
			},
			'kiriminaja:jne:REG'
		);

		const order = createOrder.mock.calls[0]![0] as unknown as {
			shipping: number;
			grandTotal: number;
			subtotal: number;
			shippingAddress: Record<string, unknown>;
		};
		expect(order).toMatchObject({ subtotal: 225000, shipping: 15000, grandTotal: 240000 });
		expect(order.shippingAddress).toMatchObject({
			districtId: 1101010,
			subdistrictId: 110102,
			shipping: {
				provider: 'kiriminaja',
				rateId: 'kiriminaja:jne:REG',
				service: 'jne',
				serviceType: 'REG',
				carrier: 'JNE',
				serviceName: 'JNE REG',
				etd: '2-3',
				cost: 15000,
				weightGrams: 2000,
				itemValue: 225000,
				items: [
					{ name: 'Kopi', quantity: 2, price: 100000, weightGrams: 500 },
					{ name: 'Gelas', quantity: 1, price: 25000, weightGrams: 1000 }
				]
			}
		});
	});

	test('refuses a live rate for an address without a district', async () => {
		const shipping = fakeShipping();
		const { checkout, createOrder } = build(
			fixture({ address: { districtId: null, subdistrictId: null } }),
			shipping.port
		);

		const result = await checkout.placeOrder(
			'cart-1',
			{ addressId: 'addr-1', shippingId: 'kiriminaja:jne:REG' },
			buyer
		);

		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({
				status: 422,
				messageKey: 'shipping_address_incomplete'
			});
		expect(createOrder).not.toHaveBeenCalled();
		expect(shipping.quote).not.toHaveBeenCalled();
	});

	test('refuses when the courier no longer offers the rate', async () => {
		const shipping = fakeShipping();
		const { checkout, createOrder } = build(fixture(), shipping.port);

		const result = await checkout.placeOrder(
			'cart-1',
			{ addressId: 'addr-1', shippingId: 'kiriminaja:sicepat:BEST' },
			buyer
		);

		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 422, messageKey: 'shipping_rate_unavailable' });
		expect(createOrder).not.toHaveBeenCalled();
	});

	test('treats a courier id as unknown when no courier integration is configured', async () => {
		const { checkout, createOrder } = build(fixture(), undefined);

		const result = await checkout.placeOrder(
			'cart-1',
			{ addressId: 'addr-1', shippingId: 'kiriminaja:jne:REG' },
			buyer
		);

		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 422, messageKey: 'shipping_method_unknown' });
		expect(createOrder).not.toHaveBeenCalled();
	});
});

describe('shipping rates for the checkout step', () => {
	test('lists rates for the cart weight and goods value', async () => {
		const shipping = fakeShipping();
		const { checkout } = build(fixture(), shipping.port);

		const options = unwrap(await checkout.listShippingRates('cart-1', 'addr-1', buyer));

		expect(options).toEqual({ enabled: true, reason: null, rates: [COURIER_RATE] });
		expect(shipping.listRates).toHaveBeenCalledWith({
			districtId: 1101010,
			subdistrictId: 110102,
			weightGrams: 2000,
			itemValue: 225000
		});
	});

	test('is disabled without an integration or without an address district', async () => {
		const withoutPort = build(fixture(), undefined);
		expect(unwrap(await withoutPort.checkout.listShippingRates('cart-1', 'addr-1', buyer))).toEqual(
			{
				enabled: false,
				reason: 'unconfigured',
				rates: []
			}
		);

		const shipping = fakeShipping();
		const noDistrict = build(
			fixture({ address: { districtId: null, subdistrictId: null } }),
			shipping.port
		);
		expect(unwrap(await noDistrict.checkout.listShippingRates('cart-1', 'addr-1', buyer))).toEqual({
			enabled: false,
			reason: 'address_incomplete',
			rates: []
		});
		expect(shipping.listRates).not.toHaveBeenCalled();
	});
});
