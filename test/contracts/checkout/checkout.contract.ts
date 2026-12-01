import { beforeEach, describe, expect, test } from 'vitest';
import { err, unwrap, ConflictError, type Actor } from '#shared';
import type { CartService } from '#modules/cart/server.ts';
import type { CatalogServices } from '#modules/catalog/server.ts';
import type {
	AccountFormField,
	CheckoutService,
	CheckoutStorefrontLayout,
	PaymentGateway
} from '#modules/checkout/server.ts';
import type { CustomersServices } from '#modules/customers/server.ts';
import type { MarketingService } from '#modules/marketing/server.ts';
import type { OrdersService } from '#modules/orders/server.ts';
import type {
	ProductFormFixtureOptions,
	ProductVariantFixture,
	ProductVariantFixtureOptions
} from '../support/database.ts';
import type { TestClock } from '../support/clock.ts';
import { createAdminActor, createForbiddenActor } from '../support/actor.ts';
import { createFakePaymentGateway, type FakePaymentGateway } from './gateway.ts';
import {
	defaultPaymentMethods,
	mergePaymentMethods,
	type PaymentMethodsPatch,
	type PaymentMethodsSettings
} from '#shared/payment-methods.ts';

const START = new Date('2026-01-01T00:00:00.000Z');

export interface CheckoutContractContext {
	/** Builds the checkout service; overrides let a test make a dependency fail. */
	createCheckout(overrides?: {
		orders?: Partial<OrdersService>;
		marketing?: Partial<MarketingService>;
		layout?: CheckoutStorefrontLayout;
		gateway?: PaymentGateway;
		paymentMethods?: PaymentMethodsSettings;
	}): CheckoutService;
	cart: CartService;
	catalog: CatalogServices;
	customers: CustomersServices['customers'];
	marketing: MarketingService;
	orders: OrdersService;
	clock: TestClock;
	reset(): Promise<void>;
	createProductWithVariant(options?: ProductVariantFixtureOptions): Promise<ProductVariantFixture>;
	createProductForm(productId: string, options: ProductFormFixtureOptions): Promise<string>;
}

export function runCheckoutContract(context: CheckoutContractContext): void {
	const { createCheckout, cart, catalog, customers, marketing, orders, clock, reset } = context;
	const admin = createAdminActor('user-admin');
	const ada: Actor = createForbiddenActor('user-ada');
	const bob: Actor = createForbiddenActor('user-bob');

	beforeEach(async () => {
		await reset();
		clock.set(START);
	});

	function product(sku: string, stock: number, price = 1000) {
		return context.createProductWithVariant({
			product: { sku, slug: sku.toLowerCase(), name: `Product ${sku}`, status: 'active' },
			variant: { sku: `${sku}-V`, stock, price }
		});
	}

	async function stockOf(variantId: string): Promise<number> {
		const result = await catalog.inventory.list(
			{ page: 1, pageSize: 10, variantId, lowStock: false },
			admin
		);
		if (!result.ok) throw result.error;
		return result.value.data[0]?.stock ?? -1;
	}

	async function addressFor(actor: Actor): Promise<string> {
		return unwrap(
			await customers.createAddress(
				{
					recipientName: 'Ada',
					line1: '1 Main St',
					city: 'Jakarta',
					country: 'ID',
					isDefaultShipping: true
				},
				actor
			)
		).id;
	}

	async function cartWith(actor: Actor, variantId: string, quantity: number): Promise<string> {
		const cartId = unwrap(await cart.resolveCart({ userId: actor.id, cookieCartId: null }));
		unwrap(await cart.addItem(cartId, { variantId, quantity }));
		return cartId;
	}

	const manual = { method: 'manual' as const, manualMethod: 'cash' as const };
	const input = (addressId: string, shippingId = 'standard') => ({
		addressId,
		shippingId,
		payment: manual
	});

	describe('placing an order', () => {
		test('creates the order, takes stock, converts the cart and snapshots the address', async () => {
			const p = await product('CHK-A', 5, 1500);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 2);

			const placed = unwrap(
				await createCheckout().placeOrder(
					cartId,
					{ ...input(addressId), note: 'Leave at door' },
					ada
				)
			);

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(placed.redirectUrl).toBeUndefined();
			expect(order).toMatchObject({
				orderNumber: placed.orderNumber,
				userId: 'user-ada',
				status: 'pending',
				paymentStatus: 'pending',
				subtotal: 3000,
				discount: 0,
				shipping: 500,
				grandTotal: 3500,
				notes: 'Leave at door',
				shippingAddressJson: { id: addressId, line1: '1 Main St', city: 'Jakarta' }
			});
			expect(order.items[0]).toMatchObject({
				productNameSnapshot: 'Product CHK-A',
				skuSnapshot: 'CHK-A-V',
				quantity: 2,
				unitPrice: 1500,
				total: 3000
			});
			expect(order.payments[0]).toMatchObject({
				provider: 'manual',
				status: 'pending',
				method: 'cash',
				paidAt: null
			});

			expect(await stockOf(p.variantId)).toBe(3);
			const movements = await catalog.inventory.listMovements(
				{ page: 1, pageSize: 10, variantId: p.variantId },
				admin
			);
			expect(movements.ok && movements.value.data[0]).toMatchObject({
				delta: -2,
				reason: 'order',
				referenceType: 'order',
				referenceId: placed.orderId
			});

			expect(unwrap(await cart.resolveCart({ userId: 'user-ada', cookieCartId: cartId }))).not.toBe(
				cartId
			);
		});

		test('applies and redeems a coupon', async () => {
			const p = await product('CHK-B', 5, 2000);
			const addressId = await addressFor(ada);
			const couponId = unwrap(
				await marketing.createCoupon(
					{ code: 'SAVE10', type: 'percentage', value: 10, minSubtotal: 0, status: 'active' },
					admin
				)
			);
			const cartId = await cartWith(ada, p.variantId, 1);
			unwrap(await cart.applyCoupon(cartId, 'SAVE10'));

			const placed = unwrap(await createCheckout().placeOrder(cartId, input(addressId), ada));

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order).toMatchObject({ discount: 200, couponId, grandTotal: 2300 });
			expect(unwrap(await marketing.getCouponById(couponId))?.usedCount).toBe(1);
		});
	});

	describe('product account forms', () => {
		const userIdFields: AccountFormField[] = [
			{
				id: 'user_id',
				label: 'User ID',
				type: 'number',
				required: true,
				placeholder: '',
				helpText: '',
				options: []
			},
			{
				id: 'server',
				label: 'Server',
				type: 'select',
				required: false,
				placeholder: '',
				helpText: '',
				options: ['Asia', 'EU']
			}
		];
		const emailFields: AccountFormField[] = [
			{
				id: 'email',
				label: 'Email',
				type: 'email',
				required: true,
				placeholder: '',
				helpText: '',
				options: []
			}
		];

		/** A top-up product with two alternative forms: `userId` (default) and `email`. */
		async function topupProduct(sku: string) {
			const p = await product(sku, 5, 1500);
			const userId = await context.createProductForm(p.productId, {
				name: 'User ID',
				fields: userIdFields,
				isDefault: true,
				position: 0
			});
			const email = await context.createProductForm(p.productId, {
				name: 'Email login',
				fields: emailFields,
				position: 1
			});
			return { ...p, userId, email };
		}

		/** A top-up store cart holding one product that has forms and one that has none. */
		async function mixedCart(withForm: string, plainVariantId: string): Promise<string> {
			const cartId = await cartWith(ada, withForm, 1);
			await cartWith(ada, plainVariantId, 1);
			return cartId;
		}

		const userIdChoice = (
			productId: string,
			productFormId: string,
			values: Record<string, string>
		) => ({
			productId,
			productFormId,
			values
		});

		test('a top-up cart stores the chosen form as a v2 snapshot and charges no shipping', async () => {
			const p = await topupProduct('CHK-T');
			const cartId = await cartWith(ada, p.variantId, 2);

			const placed = unwrap(
				await createCheckout({ layout: 'topup' }).placeOrder(
					cartId,
					{
						forms: [
							userIdChoice(p.productId, p.userId, {
								user_id: ' 12345 ',
								server: 'Asia',
								extra: 'ignored'
							})
						]
					},
					ada
				)
			);

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order).toMatchObject({ subtotal: 3000, shipping: 0, grandTotal: 3000 });
			const snapshot = {
				type: 'account',
				version: 2,
				forms: [
					{
						productId: p.productId,
						productName: 'Product CHK-T',
						productFormId: p.userId,
						templateId: null,
						name: 'User ID',
						details: [
							{ id: 'user_id', label: 'User ID', value: '12345' },
							{ id: 'server', label: 'Server', value: 'Asia' }
						]
					}
				]
			};
			expect(order.shippingAddressJson).toEqual(snapshot);
			expect(order.billingAddressJson).toEqual(snapshot);
			expect(await stockOf(p.variantId)).toBe(3);
		});

		test('the buyer can choose the other form of the same product', async () => {
			const p = await topupProduct('CHK-E');
			const cartId = await cartWith(ada, p.variantId, 1);

			const placed = unwrap(
				await createCheckout({ layout: 'topup' }).placeOrder(
					cartId,
					{ forms: [userIdChoice(p.productId, p.email, { email: 'ada@example.test' })] },
					ada
				)
			);

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order.shippingAddressJson).toMatchObject({
				type: 'account',
				version: 2,
				forms: [
					{
						productFormId: p.email,
						name: 'Email login',
						details: [{ id: 'email', label: 'Email', value: 'ada@example.test' }]
					}
				]
			});
		});

		test('a product without forms needs no entry and the address is kept beside the account details', async () => {
			const withForm = await topupProduct('CHK-W');
			const plain = await product('CHK-P', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await mixedCart(withForm.variantId, plain.variantId);

			const placed = unwrap(
				await createCheckout().placeOrder(
					cartId,
					{
						...input(addressId),
						forms: [userIdChoice(withForm.productId, withForm.userId, { user_id: '99' })]
					},
					ada
				)
			);

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order).toMatchObject({ subtotal: 2500, shipping: 500, grandTotal: 3000 });
			expect(order.shippingAddressJson).toMatchObject({
				id: addressId,
				line1: '1 Main St',
				accountDetails: {
					type: 'account',
					version: 2,
					forms: [
						{
							productId: withForm.productId,
							productFormId: withForm.userId,
							details: [{ id: 'user_id', label: 'User ID', value: '99' }]
						}
					]
				}
			});
		});

		test('a top-up cart never asks for an address, even with a product that has no form', async () => {
			const withForm = await topupProduct('CHK-X');
			const plain = await product('CHK-Y', 5);
			const cartId = await mixedCart(withForm.variantId, plain.variantId);

			const result = await createCheckout({ layout: 'topup' }).placeOrder(
				cartId,
				{ forms: [userIdChoice(withForm.productId, withForm.userId, { user_id: '1' })] },
				ada
			);

			expect(result.ok).toBe(true);
		});

		test('a regular store asks for an address even when products have forms', async () => {
			const withForm = await topupProduct('CHK-Z');
			const cartId = await cartWith(ada, withForm.variantId, 1);

			const result = await createCheckout({ layout: 'regular' }).placeOrder(
				cartId,
				{ forms: [userIdChoice(withForm.productId, withForm.userId, { user_id: '1' })] },
				ada
			);

			expect(result.ok).toBe(false);
			if (!result.ok)
				expect(result.error).toMatchObject({ status: 422, messageKey: 'address_required' });
		});

		test('requires exactly one choice per product that has forms', async () => {
			const p = await topupProduct('CHK-C1');
			const cartId = await cartWith(ada, p.variantId, 1);
			const checkout = createCheckout({ layout: 'topup' });

			const none = await checkout.placeOrder(cartId, {}, ada);
			expect(none.ok).toBe(false);
			if (!none.ok) {
				expect(none.error).toMatchObject({
					status: 422,
					messageKey: 'account_form_choice_required',
					details: { productId: p.productId }
				});
			}

			const two = await checkout.placeOrder(
				cartId,
				{
					forms: [
						userIdChoice(p.productId, p.userId, { user_id: '1' }),
						userIdChoice(p.productId, p.email, { email: 'ada@example.test' })
					]
				},
				ada
			);
			expect(two.ok).toBe(false);
			if (!two.ok) {
				expect(two.error).toMatchObject({
					status: 422,
					messageKey: 'account_form_choice_multiple',
					details: { productId: p.productId }
				});
			}

			expect(await stockOf(p.variantId)).toBe(5);
			expect(unwrap(await orders.listOrders({ page: 1, pageSize: 10 }, admin)).total).toBe(0);
		});

		test('rejects a form that belongs to another product, or an entry for a product without forms', async () => {
			const p = await topupProduct('CHK-C2');
			const other = await topupProduct('CHK-C3');
			const plain = await product('CHK-C4', 5);
			const cartId = await cartWith(ada, p.variantId, 1);
			await cartWith(ada, plain.variantId, 1);
			const checkout = createCheckout({ layout: 'topup' });

			const foreign = await checkout.placeOrder(
				cartId,
				{ forms: [userIdChoice(p.productId, other.userId, { user_id: '1' })] },
				ada
			);
			expect(foreign.ok).toBe(false);
			if (!foreign.ok) {
				expect(foreign.error).toMatchObject({ status: 422, messageKey: 'account_form_unknown' });
			}

			const noForms = await checkout.placeOrder(
				cartId,
				{
					forms: [
						userIdChoice(p.productId, p.userId, { user_id: '1' }),
						userIdChoice(plain.productId, 'anything', {})
					]
				},
				ada
			);
			expect(noForms.ok).toBe(false);
			if (!noForms.ok) {
				expect(noForms.error).toMatchObject({ status: 422, messageKey: 'account_form_unknown' });
			}

			expect(await stockOf(p.variantId)).toBe(5);
		});

		test('rejects missing required and invalid values without side effects', async () => {
			const p = await topupProduct('CHK-U');
			const cartId = await cartWith(ada, p.variantId, 1);
			const checkout = createCheckout({ layout: 'topup' });

			const cases: Array<[Record<string, string>, string, string]> = [
				[{ server: 'Asia' }, 'User ID is required', 'account_detail_required'],
				[{ user_id: 'abc' }, 'Invalid value for User ID', 'account_detail_invalid'],
				[{ user_id: '1', server: 'Mars' }, 'Invalid value for Server', 'account_detail_invalid']
			];
			for (const [values, message, messageKey] of cases) {
				const result = await checkout.placeOrder(
					cartId,
					{ forms: [userIdChoice(p.productId, p.userId, values)] },
					ada
				);
				expect(result.ok).toBe(false);
				if (!result.ok)
					expect(result.error).toMatchObject({
						status: 422,
						message,
						messageKey,
						details: { productId: p.productId, productFormId: p.userId }
					});
			}
			expect(await stockOf(p.variantId)).toBe(5);
			expect(unwrap(await orders.listOrders({ page: 1, pageSize: 10 }, admin)).total).toBe(0);
		});

		test('the address flow still requires an address', async () => {
			const p = await product('CHK-V', 5);
			const cartId = await cartWith(ada, p.variantId, 1);

			const result = await createCheckout().placeOrder(cartId, { shippingId: 'standard' }, ada);
			expect(result.ok).toBe(false);
			if (!result.ok) expect(result.error.status).toBe(422);
		});
	});

	describe('validation', () => {
		test('rejects an empty cart, unknown address and unknown shipping without side effects', async () => {
			const p = await product('CHK-C', 5);
			const addressId = await addressFor(ada);
			const emptyCart = unwrap(await cart.resolveCart({ userId: 'user-ada', cookieCartId: null }));
			const cartId = await cartWith(bob, p.variantId, 1);

			const cases: Array<[Promise<unknown>, number, string]> = [
				[createCheckout().placeOrder(emptyCart, input(addressId), ada), 409, 'Your cart is empty'],
				[createCheckout().placeOrder(cartId, input(addressId), bob), 404, 'Address not found'],
				[
					createCheckout().placeOrder(cartId, input(await addressFor(bob), 'teleport'), bob),
					422,
					'Unknown shipping method'
				]
			];
			for (const [pending, status, message] of cases) {
				const result = (await pending) as {
					ok: boolean;
					error?: { status: number; message: string };
				};
				expect(result.ok).toBe(false);
				expect(result.error).toMatchObject({ status, message });
			}
			expect(await stockOf(p.variantId)).toBe(5);
			expect(unwrap(await orders.listOrders({ page: 1, pageSize: 10 }, admin)).total).toBe(0);
		});

		test('requires a signed-in buyer', async () => {
			const result = await createCheckout().placeOrder('any', input('any'), null);
			expect(result.ok).toBe(false);
			if (!result.ok) expect(result.error.status).toBe(401);
		});

		test('refuses when stock fell below the cart quantity', async () => {
			const p = await product('CHK-D', 3);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 3);
			unwrap(
				await catalog.inventory.adjust(
					{ variantId: p.variantId, delta: -2, reason: 'Sold elsewhere' },
					admin
				)
			);

			const result = await createCheckout().placeOrder(cartId, input(addressId), ada);
			expect(result.ok).toBe(false);
			if (!result.ok) {
				expect(result.error).toMatchObject({
					status: 409,
					message: 'Insufficient stock for Product CHK-D'
				});
			}
			expect(await stockOf(p.variantId)).toBe(1);
		});
	});

	describe('payment methods', () => {
		test('a manual order is placed pending and keeps its stock until it is settled', async () => {
			const p = await product('CHK-M', 4, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);

			const placed = unwrap(
				await createCheckout().placeOrder(
					cartId,
					{ ...input(addressId), payment: { method: 'manual', manualMethod: 'bank_transfer' } },
					ada
				)
			);

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order).toMatchObject({ status: 'pending', paymentStatus: 'pending' });
			expect(order.payments[0]).toMatchObject({
				provider: 'manual',
				status: 'pending',
				method: 'bank_transfer'
			});
			expect(await stockOf(p.variantId)).toBe(3);
		});

		test('an iPaymu order stores the gateway session and returns the redirect', async () => {
			const p = await product('CHK-I', 5, 1500);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 2);
			const gateway: FakePaymentGateway = createFakePaymentGateway();

			const placed = unwrap(
				await createCheckout({ gateway }).placeOrder(
					cartId,
					{ ...input(addressId), payment: { method: 'ipaymu' } },
					ada,
					{ buyerEmail: 'ada@example.test' }
				)
			);

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			const [payment] = order.payments;
			expect(order).toMatchObject({
				status: 'pending',
				paymentStatus: 'pending',
				grandTotal: 3500
			});
			expect(payment).toMatchObject({
				provider: 'ipaymu',
				status: 'pending',
				providerSessionId: `SESSION-${payment?.id}`,
				checkoutUrl: `https://pay.test/${payment?.id}`
			});

			expect(placed.redirectUrl).toBe(`https://pay.test/${payment?.id}`);
			expect(gateway.requests).toEqual([
				{
					paymentId: payment?.id,
					orderNumber: placed.orderNumber,
					amount: 3500,
					currency: 'USD',
					buyer: { name: 'Ada', email: 'ada@example.test', phone: undefined },
					returnUrl: `https://shop.test/checkout/return?order=${encodeURIComponent(placed.orderNumber)}`,
					cancelUrl: `https://shop.test/checkout/return?order=${encodeURIComponent(placed.orderNumber)}&status=cancelled`,
					notifyUrl: 'https://shop.test/api/payments/ipaymu/notify'
				}
			]);

			expect(unwrap(await cart.resolveCart({ userId: 'user-ada', cookieCartId: cartId }))).not.toBe(
				cartId
			);
		});

		test('iPaymu is refused before anything is reserved when the gateway is unavailable', async () => {
			const p = await product('CHK-N', 5);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);

			const result = await createCheckout({
				gateway: createFakePaymentGateway({ available: false })
			}).placeOrder(cartId, { ...input(addressId), payment: { method: 'ipaymu' } }, ada);

			expect(result.ok).toBe(false);
			if (!result.ok) expect(result.error).toMatchObject({ status: 422 });
			expect(await stockOf(p.variantId)).toBe(5);
			expect(unwrap(await orders.listOrders({ page: 1, pageSize: 10 }, admin)).total).toBe(0);
		});

		test('a gateway failure cancels the order, releases stock, and leaves the cart and coupon alone', async () => {
			const p = await product('CHK-O', 10, 2000);
			const couponId = unwrap(
				await marketing.createCoupon(
					{ code: 'GATEWAY', type: 'fixed', value: 500, minSubtotal: 0, status: 'active' },
					admin
				)
			);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 2);
			unwrap(await cart.applyCoupon(cartId, 'GATEWAY'));

			const result = await createCheckout({
				gateway: createFakePaymentGateway({ failure: new Error('gateway unreachable') })
			}).placeOrder(cartId, { ...input(addressId), payment: { method: 'ipaymu' } }, ada);

			expect(result.ok).toBe(false);
			expect(await stockOf(p.variantId)).toBe(10);
			expect(unwrap(await marketing.getCouponById(couponId))?.usedCount).toBe(0);

			const mine = unwrap(await orders.listMyOrders({ page: 1, pageSize: 10 }, ada));
			expect(mine.data).toHaveLength(1);
			expect(mine.data[0]).toMatchObject({ status: 'cancelled', paymentStatus: 'failed' });

			const cancelled = unwrap(await orders.getOrder(mine.data[0]!.id, admin));
			expect(cancelled.payments[0]).toMatchObject({ status: 'failed' });

			expect(unwrap(await cart.getCart(cartId)).items).toHaveLength(1);
			expect(unwrap(await cart.resolveCart({ userId: 'user-ada', cookieCartId: cartId }))).toBe(
				cartId
			);
		});
	});

	describe('payment method toggles', () => {
		/** The stored toggles with `patch` applied over the defaults (everything on). */
		const toggles = (patch: PaymentMethodsPatch) =>
			mergePaymentMethods(defaultPaymentMethods(), patch);

		test('a disabled manual method is refused before anything is reserved', async () => {
			const p = await product('CHK-TM', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);

			const result = await createCheckout({
				paymentMethods: toggles({ manual: { enabled: false } })
			}).placeOrder(cartId, input(addressId), ada);

			expect(result.ok).toBe(false);
			if (!result.ok) {
				expect(result.error).toMatchObject({
					status: 422,
					messageKey: 'payment_method_unavailable'
				});
			}
			expect(await stockOf(p.variantId)).toBe(5);
			expect(unwrap(await orders.listOrders({ page: 1, pageSize: 10 }, admin)).total).toBe(0);
		});

		test('a disabled QRIS method is refused for a new order', async () => {
			const p = await product('CHK-TQ', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);

			const result = await createCheckout({
				paymentMethods: toggles({ qris: { enabled: false } })
			}).placeOrder(cartId, { ...input(addressId), payment: { method: 'qris' } }, ada);

			expect(result.ok).toBe(false);
			if (!result.ok)
				expect(result.error).toMatchObject({ messageKey: 'payment_method_unavailable' });
			expect(await stockOf(p.variantId)).toBe(5);
		});

		test('a disabled iPaymu method is refused even when the gateway is available', async () => {
			const p = await product('CHK-TI', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);
			const gateway = createFakePaymentGateway({ available: true });

			const result = await createCheckout({
				gateway,
				paymentMethods: toggles({ ipaymu: { enabled: false } })
			}).placeOrder(cartId, { ...input(addressId), payment: { method: 'ipaymu' } }, ada);

			expect(result.ok).toBe(false);
			if (!result.ok)
				expect(result.error).toMatchObject({ messageKey: 'payment_method_unavailable' });
			expect(gateway.requests).toHaveLength(0);
			expect(await stockOf(p.variantId)).toBe(5);
		});

		test('a disabled manual sub-option is refused, and the other sub-options still work', async () => {
			const p = await product('CHK-TS', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);
			const checkout = createCheckout({
				paymentMethods: toggles({ manual: { options: { cash: false } } })
			});

			const refused = await checkout.placeOrder(
				cartId,
				{ ...input(addressId), payment: { method: 'manual', manualMethod: 'cash' } },
				ada
			);
			expect(refused.ok).toBe(false);
			if (!refused.ok)
				expect(refused.error).toMatchObject({ messageKey: 'payment_method_unavailable' });
			expect(await stockOf(p.variantId)).toBe(5);

			const placed = unwrap(
				await checkout.placeOrder(
					cartId,
					{ ...input(addressId), payment: { method: 'manual', manualMethod: 'bank_transfer' } },
					ada
				)
			);
			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order.payments[0]).toMatchObject({ provider: 'manual', method: 'bank_transfer' });
		});

		test('with nothing offered, no method can be placed and the buyer sees no options', async () => {
			const p = await product('CHK-TN', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);
			const checkout = createCheckout({
				paymentMethods: toggles({
					manual: { enabled: false },
					qris: { enabled: false },
					ipaymu: { enabled: false }
				})
			});

			const options = unwrap(await checkout.getPaymentOptions());
			expect(options).toMatchObject({ methods: [], manualOptions: [] });

			for (const method of ['manual', 'qris', 'ipaymu'] as const) {
				const result = await checkout.placeOrder(
					cartId,
					{ ...input(addressId), payment: { method } },
					ada
				);
				expect(result.ok, method).toBe(false);
			}
			expect(await stockOf(p.variantId)).toBe(5);
		});

		test('a disabled manual method also refuses an order that sends no payment (internal default)', async () => {
			const p = await product('CHK-TD', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);
			const { payment: _unused, ...withoutPayment } = input(addressId);

			const result = await createCheckout({
				paymentMethods: toggles({ manual: { enabled: false } })
			}).placeOrder(cartId, withoutPayment, ada);

			expect(result.ok).toBe(false);
			expect(await stockOf(p.variantId)).toBe(5);
		});

		test('the options offered to the buyer follow the toggles and the gateway', async () => {
			const everything = unwrap(await createCheckout().getPaymentOptions());
			expect(everything).toMatchObject({
				methods: ['manual', 'qris', 'ipaymu'],
				manualOptions: ['cash', 'bank_transfer', 'other'],
				availability: { ipaymu: true }
			});

			const noGateway = unwrap(
				await createCheckout({
					gateway: createFakePaymentGateway({ available: false })
				}).getPaymentOptions()
			);
			expect(noGateway.methods).toEqual(['manual', 'qris']);
			expect(noGateway.availability).toEqual({ ipaymu: false });

			const subset = unwrap(
				await createCheckout({
					paymentMethods: toggles({
						manual: { options: { bank_transfer: false, other: false } },
						qris: { enabled: false }
					})
				}).getPaymentOptions()
			);
			expect(subset).toMatchObject({ methods: ['manual', 'ipaymu'], manualOptions: ['cash'] });
		});

		test('the customer order reports how it was paid, and the gateway page for iPaymu', async () => {
			const p = await product('CHK-TR', 5, 1000);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 1);

			const placed = unwrap(
				await createCheckout().placeOrder(
					cartId,
					{ ...input(addressId), payment: { method: 'ipaymu' } },
					ada
				)
			);
			const mine = unwrap(await orders.getMyOrder(placed.orderNumber, ada));
			expect(mine).toMatchObject({
				paymentProvider: 'ipaymu',
				paymentUrl: placed.redirectUrl
			});
		});
	});

	describe('compensation', () => {
		test('releases the reserved stock when the order cannot be created', async () => {
			const p = await product('CHK-E', 5);
			const addressId = await addressFor(ada);
			const cartId = await cartWith(ada, p.variantId, 2);

			const result = await createCheckout({
				orders: { createOrder: async () => err(new ConflictError('Orders unavailable')) }
			}).placeOrder(cartId, input(addressId), ada);

			expect(result.ok).toBe(false);
			if (!result.ok) expect(result.error.message).toBe('Orders unavailable');
			expect(await stockOf(p.variantId)).toBe(5);

			const movements = await catalog.inventory.listMovements(
				{ page: 1, pageSize: 10, variantId: p.variantId },
				admin
			);
			expect(movements.ok && movements.value.data.map((m) => m.reason).sort()).toEqual([
				'order',
				'order_cancelled'
			]);
			expect(unwrap(await cart.getCart(cartId)).items).toHaveLength(1);
		});

		test('cancels the order and releases stock when redemption loses a race', async () => {
			const p = await product('CHK-F', 10, 2000);
			const couponId = unwrap(
				await marketing.createCoupon(
					{ code: 'ONCE', type: 'fixed', value: 500, minSubtotal: 0, status: 'active' },
					admin
				)
			);
			const addressId = await addressFor(bob);
			const cartId = await cartWith(bob, p.variantId, 2);
			unwrap(await cart.applyCoupon(cartId, 'ONCE'));

			// Another buyer takes the last use between validation and redemption.
			const failed = await createCheckout({
				marketing: {
					redeemCoupon: async () => err(new ConflictError('Coupon usage limit reached'))
				}
			}).placeOrder(cartId, input(addressId), bob);

			expect(failed.ok).toBe(false);
			if (!failed.ok) {
				expect(failed.error).toMatchObject({ status: 409, message: 'Coupon usage limit reached' });
			}

			expect(await stockOf(p.variantId)).toBe(10);
			expect(unwrap(await marketing.getCouponById(couponId))?.usedCount).toBe(0);

			const mine = unwrap(await orders.listMyOrders({ page: 1, pageSize: 10 }, bob));
			expect(mine.data).toHaveLength(1);
			expect(mine.data[0]).toMatchObject({ status: 'cancelled', paymentStatus: 'failed' });
			expect(unwrap(await cart.getCart(cartId)).items).toHaveLength(1);
			expect(unwrap(await cart.resolveCart({ userId: 'user-bob', cookieCartId: cartId }))).toBe(
				cartId
			);
		});

		test('a coupon used up before checkout simply drops its discount', async () => {
			const p = await product('CHK-H', 10, 2000);
			unwrap(
				await marketing.createCoupon(
					{
						code: 'ONCE',
						type: 'fixed',
						value: 500,
						minSubtotal: 0,
						maxUses: 1,
						status: 'active'
					},
					admin
				)
			);
			const adaAddress = await addressFor(ada);
			const bobAddress = await addressFor(bob);
			const adaCart = await cartWith(ada, p.variantId, 1);
			const bobCart = await cartWith(bob, p.variantId, 1);
			unwrap(await cart.applyCoupon(adaCart, 'ONCE'));
			unwrap(await cart.applyCoupon(bobCart, 'ONCE'));

			unwrap(await createCheckout().placeOrder(adaCart, input(adaAddress), ada));
			const placed = unwrap(await createCheckout().placeOrder(bobCart, input(bobAddress), bob));

			const order = unwrap(await orders.getOrder(placed.orderId, admin));
			expect(order).toMatchObject({ discount: 0, couponId: null, grandTotal: 2500 });
		});
	});

	describe('concurrency', () => {
		test('two buyers of the last unit cannot both succeed', async () => {
			const p = await product('CHK-G', 1);
			const adaAddress = await addressFor(ada);
			const bobAddress = await addressFor(bob);
			const adaCart = await cartWith(ada, p.variantId, 1);
			const bobCart = await cartWith(bob, p.variantId, 1);

			const outcomes = await Promise.all([
				createCheckout().placeOrder(adaCart, input(adaAddress), ada),
				createCheckout().placeOrder(bobCart, input(bobAddress), bob)
			]);

			expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1);
			expect(await stockOf(p.variantId)).toBe(0);
		});
	});
}
