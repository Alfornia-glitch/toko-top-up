// @vitest-environment node
import { beforeEach, describe, expect, test } from 'vitest';
import { createEventBus, unwrap } from '#shared';
import { createSqliteDb } from '#db/sqlite.ts';
import { createSqliteAccountingRepository } from '#modules/accounting/infra/sqlite/accounting-repository.ts';
import {
	accountingAccounts,
	accountingJournalLines,
	accountingJournals,
	accountingSequences,
	accountingSettings,
	accountingVariantCosts
} from '#modules/accounting/infra/sqlite/schema.ts';
import { createAccountingServices } from '#modules/accounting/server.ts';
import { createOrdersServices } from '#modules/orders/server.ts';
import {
	orderEvents,
	orderItems,
	orders,
	payments,
	returnRequestImages,
	returnRequests,
	shipments
} from '#modules/orders/infra/sqlite/schema.ts';
import { createFakeOrdersUsers } from '../orders/users.ts';
import { createTestClock } from '../support/clock.ts';
import { runAccountingContract } from './accounting.contract.ts';

const sqlitePath = process.env.TEST_SQLITE_PATH;

if (!sqlitePath) {
	throw new Error('TEST_SQLITE_PATH is missing; run tests through pnpm run test');
}

const clock = createTestClock(new Date('2026-03-15T03:00:00.000Z'));
const { db } = createSqliteDb(sqlitePath);
const repository = createSqliteAccountingRepository(db);

async function reset() {
	for (const table of [
		accountingJournalLines,
		accountingJournals,
		accountingSequences,
		accountingVariantCosts,
		accountingSettings,
		accountingAccounts
	]) {
		await db.delete(table);
	}
}

runAccountingContract({ repository, clock, reset });

describe('accounting wired to real orders (sqlite)', () => {
	async function resetOrders() {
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
	}

	test('settling a payment posts the sale through the event bus, once', async () => {
		await resetOrders();
		await reset();

		const eventBus = createEventBus();
		const orderServices = createOrdersServices({
			provider: 'sqlite',
			db,
			clock,
			users: createFakeOrdersUsers(),
			events: eventBus
		});
		const accounting = createAccountingServices({
			provider: 'sqlite',
			db,
			orders: orderServices,
			catalog: {
				inventory: {
					async getReportData() {
						return { ok: true, value: { variants: [], recentMovements: [] } };
					}
				}
			} as never,
			eventBus,
			clock
		});
		const admin = {
			id: 'user-admin',
			role: 'admin' as const,
			permissions: new Set(['admin:access', 'accounting:read', 'accounting:write'] as const)
		};

		const created = unwrap(
			await orderServices.orders.createOrder({
				userId: 'user-ada',
				status: 'pending',
				paymentStatus: 'pending',
				subtotal: 3000,
				discount: 0,
				shipping: 500,
				tax: 0,
				grandTotal: 3500,
				currency: 'IDR',
				couponId: null,
				shippingAddress: {},
				billingAddress: {},
				notes: null,
				items: [
					{
						productId: 'p1',
						variantId: null,
						productNameSnapshot: 'Widget',
						skuSnapshot: 'W-1',
						imageUrlSnapshot: null,
						quantity: 2,
						unitPrice: 1500,
						total: 3000
					}
				],
				payment: { provider: 'manual', status: 'pending' }
			})
		);
		const detail = unwrap(await orderServices.orders.getOrder(created.orderId, admin));
		const paymentId = detail.payments[0]?.id ?? '';

		unwrap(await orderServices.orders.settlePayment(paymentId, { actor: admin }));
		unwrap(await orderServices.orders.settlePayment(paymentId, { actor: admin }));

		const sales = unwrap(
			await accounting.accounting.listJournals({ page: 1, pageSize: 10, kind: 'sale' }, admin)
		);
		expect(sales.total).toBe(1);
		expect(sales.data[0]).toMatchObject({ sourceId: created.orderId, amount: 3500 });

		const backfill = unwrap(await accounting.accounting.syncFromOrders(admin));
		expect(backfill.posted).toBe(0);
	});
});
