import { unwrap } from '#shared';
import type { CatalogServices } from '#modules/catalog/server.ts';
import type { OrderStock } from '#modules/orders/server.ts';

/** Releases a cancelled order's reserved stock through catalog inventory. */
export function createOrderStock(catalog: Pick<CatalogServices, 'inventory'>): OrderStock {
	return {
		async releaseForOrder(orderId, lines) {
			if (!lines.length) return;
			unwrap(await catalog.inventory.release(lines, { type: 'order', id: orderId }));
		}
	};
}
