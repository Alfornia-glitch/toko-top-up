import { systemClock, type Clock, type EventBus } from '#shared';
import type { PostgresDb, SqliteDb } from '#db/core.ts';
import { createOrdersService, type OrdersService } from './application/orders-service.ts';
import { createReturnsService, type ReturnsService } from './application/returns-service.ts';
import type { OrderStock, OrdersUserDirectory, ShipmentProvider } from './domain/orders.ts';
import { createPostgresOrdersRepository } from './infra/pg/orders-repository.ts';
import { createPostgresReturnsRepository } from './infra/pg/returns-repository.ts';
import { createSqliteOrdersRepository } from './infra/sqlite/orders-repository.ts';
import { createSqliteReturnsRepository } from './infra/sqlite/returns-repository.ts';

export interface OrdersServices {
	readonly orders: OrdersService;
	readonly returns: ReturnsService;
}

interface OrdersServiceCommon {
	users: OrdersUserDirectory;
	clock?: Clock;
	/** Courier integration; without it the live shipping actions report "not configured". */
	shipping?: ShipmentProvider;
	/** Releases reserved stock when a payment fails. Optional for callers that never fail payments. */
	stock?: OrderStock;
	/** Publishes payment, cancellation, refund and return events after their writes commit. */
	events?: EventBus;
}

type OrdersServiceOptions =
	| (OrdersServiceCommon & { provider: 'postgres'; db: PostgresDb })
	| (OrdersServiceCommon & { provider: 'sqlite'; db: SqliteDb });

export function createOrdersServices(options: OrdersServiceOptions): OrdersServices {
	const clock = options.clock ?? systemClock;
	const repository =
		options.provider === 'postgres'
			? createPostgresOrdersRepository(options.db)
			: createSqliteOrdersRepository(options.db);

	const returnsRepository =
		options.provider === 'postgres'
			? createPostgresReturnsRepository(options.db)
			: createSqliteReturnsRepository(options.db);

	return {
		orders: createOrdersService(
			repository,
			options.users,
			clock,
			options.shipping,
			options.stock,
			options.events
		),
		returns: createReturnsService(returnsRepository, options.users, clock, options.events)
	};
}
