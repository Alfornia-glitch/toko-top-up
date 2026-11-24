import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export type ReturnPaymentState = 'paid' | 'pending' | 'failed' | 'refunded';

/**
 * Where the order's payment stands. The iPaymu callback settles or fails the payment; this page
 * only reads what the callback recorded, so a visit never changes an order.
 */
function paymentState(status: string, paymentStatus: string): ReturnPaymentState {
	if (paymentStatus === 'paid') return 'paid';
	if (paymentStatus === 'refunded') return 'refunded';
	if (status === 'cancelled' || paymentStatus === 'failed') return 'failed';
	return 'pending';
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user || !locals.actor) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(`${url.pathname}${url.search}`)}`);
	}

	const orderNumber = url.searchParams.get('order')?.trim() ?? '';
	if (!orderNumber) error(404, 'Order not found');

	// getMyOrder only returns the caller's own orders, so another user's number is a 404.
	const result = await locals.services.orders.orders.getMyOrder(orderNumber, locals.actor);
	if (!result.ok) {
		error(result.error.status, result.error.message);
	}

	const order = result.value;
	return {
		order: {
			orderNumber: order.orderNumber,
			grandTotalCents: order.grandTotalCents,
			currency: order.currency,
			placedAt: order.placedAt
		},
		state: paymentState(order.status, order.paymentStatus),
		// iPaymu sends the buyer here with status=cancelled when they leave its payment page.
		leftPaymentPage: url.searchParams.get('status') === 'cancelled'
	};
};
