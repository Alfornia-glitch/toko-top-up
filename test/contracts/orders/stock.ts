import type { OrderStock, OrderStockLine } from '#modules/orders/server.ts';

export interface FakeOrderStock extends OrderStock {
	/** Every release the orders service asked for, in order. */
	readonly releases: Array<{ orderId: string; lines: OrderStockLine[] }>;
}

/** Records stock releases instead of touching inventory. */
export function createFakeOrderStock(): FakeOrderStock {
	const releases: Array<{ orderId: string; lines: OrderStockLine[] }> = [];
	return {
		releases,
		async releaseForOrder(orderId, lines) {
			releases.push({ orderId, lines: [...lines] });
		}
	};
}
