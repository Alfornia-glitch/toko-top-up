// @vitest-environment node
import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, test } from 'vitest';
import { createSqliteDb } from '#db/sqlite.ts';
import { handleIpaymuNotify } from '#lib/server/platform/payments/ipaymu-notify.ts';
import { createOrdersServices, type OrdersService } from '#modules/orders/server.ts';
import {
	orderEvents,
	orderItems,
	orders,
	payments,
	returnRequestImages,
	returnRequests,
	shipments
} from '#modules/orders/infra/sqlite/schema.ts';
import { unwrap, type Actor } from '#shared';
import { createAdminActor } from '../support/actor.ts';
import { createTestClock } from '../support/clock.ts';
import { createFakeOrderStock, type FakeOrderStock } from '../orders/stock.ts';
import { createFakeOrdersUsers } from '../orders/users.ts';

const sqlitePath = process.env.TEST_SQLITE_PATH;

if (!sqlitePath) {
	throw new Error('TEST_SQLITE_PATH is missing; run tests through pnpm run test');
}

const VA = '1234567890';
const PAYMENT_ID = 'pay-ipaymu-1';
const GRAND_TOTAL_CENTS = 1_500_000; // IDR 15,000
const admin: Actor = createAdminActor('user-admin');

const clock = createTestClock(new Date('2026-01-01T00:00:00.000Z'));
const { db } = createSqliteDb(sqlitePath);
const stock: FakeOrderStock = createFakeOrderStock();
const services = createOrdersServices({
	provider: 'sqlite',
	db,
	clock,
	users: createFakeOrdersUsers(),
	stock
});
const orderService: OrdersService = services.orders;

async function reset() {
	for (const table of [
		returnRequestImages,
		returnRequests,
		orderEvents,
		payments,
		shipments,
		orderItems,
		orders
	]) {
		await db.delete(table);
	}
	stock.releases.length = 0;
}

/** Places a pending iPaymu order, as checkout does, and returns its payment id. */
async function pendingIpaymuOrder(): Promise<{ orderId: string }> {
	const created = unwrap(
		await orderService.createOrder({
			userId: 'user-ada',
			status: 'pending',
			paymentStatus: 'pending',
			subtotalCents: GRAND_TOTAL_CENTS,
			discountCents: 0,
			shippingCents: 0,
			taxCents: 0,
			grandTotalCents: GRAND_TOTAL_CENTS,
			currency: 'IDR',
			couponId: null,
			shippingAddress: { line1: 'Jl. Sudirman 1', city: 'Jakarta' },
			billingAddress: { line1: 'Jl. Sudirman 1', city: 'Jakarta' },
			notes: null,
			items: [
				{
					productId: 'p1',
					variantId: 'v1',
					productNameSnapshot: 'Widget',
					skuSnapshot: 'W-1',
					imageUrlSnapshot: null,
					quantity: 2,
					unitPriceCents: GRAND_TOTAL_CENTS / 2,
					totalCents: GRAND_TOTAL_CENTS
				}
			],
			payment: { id: PAYMENT_ID, provider: 'ipaymu', status: 'pending' }
		})
	);
	return { orderId: created.orderId };
}

/**
 * Signs a callback the way iPaymu does: normalised fields, sorted keys, `/` escaped, HMAC keyed by VA.
 * Payloads here already use canonical types, so only the key order and escaping need reproducing.
 */
function sign(payload: Record<string, unknown>): string {
	const ordered = Object.fromEntries(Object.entries(payload).sort(([a], [b]) => (a < b ? -1 : 1)));
	return createHmac('sha256', VA)
		.update(JSON.stringify(ordered).replace(/\//g, '\\/'))
		.digest('hex');
}

function callback(overrides: Record<string, unknown> = {}) {
	const payload: Record<string, unknown> = {
		additional_info: [],
		reference_id: PAYMENT_ID,
		status_code: 1,
		trx_id: 98765,
		total: 15000,
		via: 'va',
		paid_at: '2026-01-02 10:00:00',
		...overrides
	};
	const body = JSON.stringify(payload);
	const headers = new Headers({
		'content-type': 'application/json',
		'x-signature': sign(payload)
	});
	return { body, headers };
}

async function deliver(overrides: Record<string, unknown> = {}, signature?: string) {
	const sent = callback(overrides);
	if (signature !== undefined) sent.headers.set('x-signature', signature);
	return handleIpaymuNotify({ va: VA, orders: orderService }, sent.body, sent.headers);
}

async function paymentOf(orderId: string) {
	const detail = unwrap(await orderService.getOrder(orderId, admin));
	return { detail, payment: detail.payments.find((row) => row.id === PAYMENT_ID)! };
}

describe('iPaymu notify handling', () => {
	beforeEach(async () => {
		await reset();
		clock.set(new Date('2026-01-01T00:00:00.000Z'));
	});

	test('a paid callback settles the order once, even when delivered twice', async () => {
		const { orderId } = await pendingIpaymuOrder();

		const first = await deliver();
		const second = await deliver();

		expect(first.status).toBe(200);
		expect(second.status).toBe(200);
		expect(await second.json()).toEqual({ ok: true });

		const { detail, payment } = await paymentOf(orderId);
		expect(detail).toMatchObject({ status: 'paid', paymentStatus: 'paid' });
		expect(payment).toMatchObject({
			status: 'succeeded',
			providerRef: '98765',
			method: 'va',
			paidAt: new Date('2026-01-02T03:00:00.000Z') // 10:00 WIB
		});
		expect(detail.events.filter((event) => event.type === 'payment')).toHaveLength(1);
		expect(stock.releases).toHaveLength(0);
	});

	test('a callback with a bad signature is refused and changes nothing', async () => {
		const { orderId } = await pendingIpaymuOrder();

		const response = await deliver({}, 'f'.repeat(64));

		expect(response.status).toBe(401);
		expect((await paymentOf(orderId)).payment.status).toBe('pending');
	});

	test('a callback for a different amount is rejected and the payment stays pending', async () => {
		const { orderId } = await pendingIpaymuOrder();

		const response = await deliver({ total: 14999 });

		expect(response.status).toBe(400);
		expect((await paymentOf(orderId)).payment.status).toBe('pending');
	});

	test('a status 0 callback is acknowledged without changing the payment', async () => {
		const { orderId } = await pendingIpaymuOrder();

		const response = await deliver({ status_code: 0 });

		expect(response.status).toBe(200);
		expect((await paymentOf(orderId)).payment.status).toBe('pending');
	});

	test('an expired callback fails the payment, cancels the order and releases stock once', async () => {
		const { orderId } = await pendingIpaymuOrder();

		const first = await deliver({ status_code: -2 });
		const second = await deliver({ status_code: -2 });

		expect(first.status).toBe(200);
		expect(second.status).toBe(200);

		const { detail, payment } = await paymentOf(orderId);
		expect(detail).toMatchObject({ status: 'cancelled', paymentStatus: 'failed' });
		expect(payment).toMatchObject({ status: 'failed', failureReason: 'Payment expired at iPaymu' });
		expect(stock.releases).toHaveLength(1);
		expect(stock.releases[0]).toEqual({
			orderId,
			lines: [{ variantId: 'v1', quantity: 2 }]
		});
	});

	test('a paid callback arriving after expiry is acknowledged and not applied', async () => {
		const { orderId } = await pendingIpaymuOrder();
		await deliver({ status_code: -2 });

		const response = await deliver({ status_code: 1 });

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ ignored: true });
		expect((await paymentOf(orderId)).payment.status).toBe('failed');
	});

	test('a callback for an unknown payment is acknowledged so iPaymu stops retrying', async () => {
		await pendingIpaymuOrder();

		const response = await deliver({ reference_id: 'no-such-payment' });

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ ignored: true });
	});

	test('a payment that was not created by iPaymu is refused', async () => {
		const created = unwrap(
			await orderService.createOrder({
				userId: 'user-ada',
				status: 'pending',
				paymentStatus: 'pending',
				subtotalCents: GRAND_TOTAL_CENTS,
				discountCents: 0,
				shippingCents: 0,
				taxCents: 0,
				grandTotalCents: GRAND_TOTAL_CENTS,
				currency: 'IDR',
				couponId: null,
				shippingAddress: { line1: 'Jl. Sudirman 1', city: 'Jakarta' },
				billingAddress: { line1: 'Jl. Sudirman 1', city: 'Jakarta' },
				notes: null,
				items: [],
				payment: { id: PAYMENT_ID, provider: 'manual', status: 'pending', method: 'cash' }
			})
		);

		const response = await deliver();

		expect(response.status).toBe(400);
		expect((await paymentOf(created.orderId)).payment.status).toBe('pending');
	});
});
