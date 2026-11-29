import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { orderSettleSchema } from '#lib/server/http/admin-validation.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { unwrap } from '#shared';

/**
 * Marks an order's payment as received. Without `paymentId` the order's pending
 * payment is settled; a `paymentId` must belong to the order.
 */
export const POST: RequestHandler = async ({ locals, params, request }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		return Response.json({ error: 'Expected a JSON body' }, { status: 400 });
	}

	const parsed = orderSettleSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{ error: 'Invalid settlement details', details: parsed.error.flatten() },
			{ status: 422 }
		);
	}

	try {
		const orders = locals.services.orders.orders;
		const payments = unwrap(await orders.listPaymentsForOrder(params.id, locals.actor));

		let paymentId = parsed.data.paymentId;
		if (paymentId) {
			if (!payments.some((payment) => payment.id === paymentId)) {
				return Response.json({ error: 'Payment not found on this order' }, { status: 404 });
			}
		} else {
			paymentId = payments.find(
				(payment) => payment.status === 'pending' && payment.provider !== 'qris'
			)?.id;
			if (!paymentId) {
				return Response.json(
					{ error: 'This order has no pending payment to settle' },
					{ status: 422 }
				);
			}
		}

		const order = unwrap(
			await orders.settlePayment(paymentId, {
				providerRef: parsed.data.reference ?? null,
				method: parsed.data.method,
				note: parsed.data.note ?? null,
				actor: locals.actor
			})
		);

		return Response.json({ data: order });
	} catch (error) {
		return apiErrorResponse(error, 'settle payment');
	}
};
