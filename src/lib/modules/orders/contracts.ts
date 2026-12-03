export const ORDER_EVENTS = {
	paymentSettled: 'orders.payment.settled',
	orderCancelled: 'orders.order.cancelled',
	orderRefunded: 'orders.order.refunded',
	returnUpdated: 'orders.return.updated'
} as const;

export interface PaymentSettledPayload {
	orderId: string;
	paidAt: string;
}

export interface OrderCancelledPayload {
	orderId: string;
	/** True when money had been received, so the sale must be reversed. */
	wasPaid: boolean;
}

export interface OrderRefundedPayload {
	orderId: string;
}

export interface ReturnUpdatedPayload {
	returnId: string;
	orderId: string;
	status: string;
	refundAmount: number | null;
	resolution: string | null;
}

export interface OrdersEventMap {
	'orders.payment.settled': PaymentSettledPayload;
	'orders.order.cancelled': OrderCancelledPayload;
	'orders.order.refunded': OrderRefundedPayload;
	'orders.return.updated': ReturnUpdatedPayload;
}
