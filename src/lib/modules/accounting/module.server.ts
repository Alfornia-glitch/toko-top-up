import {
	systemClock,
	unwrap,
	type Actor,
	type Clock,
	type EventBus,
	type Permission
} from '#shared';
import type { PostgresDb, SqliteDb } from '#db/core.ts';
import type { CatalogServices } from '#modules/catalog/server.ts';
import {
	ORDER_EVENTS,
	type AdminOrderDetail,
	type OrderCancelledPayload,
	type OrderRefundedPayload,
	type PaymentSettledPayload,
	type ReturnUpdatedPayload
} from '#modules/orders/index.ts';
import type { OrdersServices } from '#modules/orders/server.ts';
import {
	createAccountingService,
	type AccountingService
} from './application/accounting-service.ts';
import { createPostingEngine, type PostingEngine } from './application/posting-service.ts';
import {
	createReportsService,
	type AccountingReportsService
} from './application/reports-service.ts';
import { createSeeder } from './application/seed.ts';
import type {
	AccountingOrderSnapshot,
	AccountingOrderSource,
	AccountingRepository,
	AccountingReturnSource,
	CatalogVariantReader
} from './domain/accounting.ts';
import { createPostgresAccountingRepository } from './infra/pg/accounting-repository.ts';
import { createSqliteAccountingRepository } from './infra/sqlite/accounting-repository.ts';

export interface AccountingServices {
	readonly accounting: AccountingService;
	readonly reports: AccountingReportsService;
}

interface AccountingOptionsCommon {
	orders: Pick<OrdersServices, 'orders' | 'returns'>;
	catalog: Pick<CatalogServices, 'inventory'>;
	eventBus: EventBus;
	clock?: Clock;
}

export type AccountingOptions =
	| (AccountingOptionsCommon & { provider: 'postgres'; db: PostgresDb })
	| (AccountingOptionsCommon & { provider: 'sqlite'; db: SqliteDb });

/**
 * Internal actor for the module's reads of orders, returns and catalog variants. It is only used
 * after the caller's own `accounting:*` permission has been checked, and is never exposed.
 */
const SYSTEM_ACTOR: Actor = {
	id: 'system:accounting',
	role: 'system',
	permissions: new Set<Permission>(['admin:access', 'catalog:inventory:read'])
};

const SOURCE_PAGE_SIZE = 100;

/** Order facts from the order detail: the earliest money received and the provider that brought it in. */
export function toOrderSnapshot(order: AdminOrderDetail): AccountingOrderSnapshot {
	const received = order.payments
		.filter(
			(payment) =>
				payment.paidAt !== null && (payment.status === 'succeeded' || payment.status === 'refunded')
		)
		.sort((a, b) => (a.paidAt?.getTime() ?? 0) - (b.paidAt?.getTime() ?? 0));
	const first = received[0];

	return {
		orderId: order.id,
		orderNumber: order.orderNumber,
		status: order.status,
		paymentProvider: first?.provider ?? 'manual',
		subtotal: order.subtotal,
		discount: order.discount,
		shipping: order.shipping,
		tax: order.tax,
		grandTotal: order.grandTotal,
		paidAt: first?.paidAt ?? null,
		placedAt: order.placedAt,
		items: order.items.map((item) => ({
			variantId: item.variantId,
			quantity: item.quantity,
			name: item.productNameSnapshot
		}))
	};
}

export function createAccountingServices(options: AccountingOptions): AccountingServices {
	const clock = options.clock ?? systemClock;
	const repository: AccountingRepository =
		options.provider === 'postgres'
			? createPostgresAccountingRepository(options.db)
			: createSqliteAccountingRepository(options.db);
	const ensureSeeded = createSeeder(repository, clock);

	const orders: AccountingOrderSource = {
		async getOrder(orderId) {
			const result = await options.orders.orders.getOrder(orderId, SYSTEM_ACTOR);
			if (!result.ok) {
				if (result.error.code === 'NOT_FOUND') return null;
				throw result.error;
			}
			return toOrderSnapshot(result.value);
		},
		async listOrderIds(page, pageSize) {
			const value = unwrap(
				await options.orders.orders.listOrders({ page, pageSize }, SYSTEM_ACTOR)
			);
			return { ids: value.data.map((order) => order.id), total: value.total };
		}
	};

	const returns: AccountingReturnSource = {
		async listReturns(page, pageSize) {
			const value = unwrap(
				await options.orders.returns.listReturns({ page, pageSize }, SYSTEM_ACTOR)
			);
			return {
				data: value.data.map((row) => ({
					returnId: row.id,
					orderId: row.orderId,
					status: row.status,
					refundAmount: row.refundAmount,
					resolution: row.resolution
				})),
				total: value.total
			};
		}
	};

	const catalog: CatalogVariantReader = {
		async listVariants() {
			const report = unwrap(await options.catalog.inventory.getReportData(SYSTEM_ACTOR));
			return report.variants.map((variant) => ({
				variantId: variant.id,
				sku: variant.sku,
				name: variant.name,
				productName: variant.productName,
				price: variant.price,
				status: variant.status
			}));
		}
	};

	const posting = createPostingEngine({ repository, orders, clock, ensureSeeded });
	const accounting = createAccountingService({
		repository,
		orders,
		returns,
		catalog,
		posting,
		ensureSeeded,
		clock
	});
	const reports = createReportsService({ repository, clock, ensureSeeded });

	subscribeAccountingEvents(options.eventBus, posting);

	return { accounting, reports };
}

/**
 * Posts the automatic journals as orders and returns change. Handlers run after the orders write
 * has committed; a failure is logged by the event bus and never reaches the order request.
 * Turning `auto_post` off in settings stops event-driven posting; the backfill still works.
 */
export function subscribeAccountingEvents(eventBus: EventBus, posting: PostingEngine): void {
	async function whenAutoPosting(work: () => Promise<unknown>): Promise<void> {
		if (!(await posting.isAutoPostEnabled())) return;
		await work();
	}

	eventBus.subscribe<PaymentSettledPayload>(ORDER_EVENTS.paymentSettled, (event) =>
		whenAutoPosting(() => posting.postSale(event.payload.orderId, new Date(event.payload.paidAt)))
	);

	eventBus.subscribe<OrderCancelledPayload>(ORDER_EVENTS.orderCancelled, (event) => {
		if (!event.payload.wasPaid) return undefined;
		return whenAutoPosting(() => posting.reverseSale(event.payload.orderId));
	});

	eventBus.subscribe<OrderRefundedPayload>(ORDER_EVENTS.orderRefunded, (event) =>
		whenAutoPosting(() => posting.postOrderRefund(event.payload.orderId))
	);

	eventBus.subscribe<ReturnUpdatedPayload>(ORDER_EVENTS.returnUpdated, (event) =>
		whenAutoPosting(() =>
			posting.postReturnRefund({
				returnId: event.payload.returnId,
				orderId: event.payload.orderId,
				status: event.payload.status,
				refundAmount: event.payload.refundAmount,
				resolution: event.payload.resolution
			})
		)
	);
}
