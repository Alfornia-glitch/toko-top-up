import { api } from '#lib/frontend/modules/shared/http.ts';
import type {
	DataEnvelope,
	OrderDetail,
	OrderSummary,
	OrderTracking,
	PagedEnvelope
} from '#lib/frontend/modules/account/models/index.ts';

export function listOrders(page: number, pageSize: number): Promise<PagedEnvelope<OrderSummary>> {
	return api.get<PagedEnvelope<OrderSummary>>(`/api/orders?page=${page}&pageSize=${pageSize}`);
}

export async function getOrder(orderNumber: string): Promise<OrderDetail> {
	const payload = await api.get<DataEnvelope<OrderDetail>>(
		`/api/orders/${encodeURIComponent(orderNumber)}`
	);
	return payload.data;
}

/** Live courier tracking for the buyer's order, or the stored shipments when the courier cannot be reached. */
export async function getOrderTracking(orderNumber: string): Promise<OrderTracking> {
	const payload = await api.get<DataEnvelope<OrderTracking>>(
		`/api/orders/${encodeURIComponent(orderNumber)}/tracking`
	);
	return payload.data;
}
