import type { RequestHandler } from './$types';
import { resolveCartId } from '#lib/server/http/session-cart.ts';
import { customerErrorResponse, requireUser } from '#lib/server/http/customer-response.ts';
import { checkoutSchema } from '#lib/server/http/customer-validation.ts';
import { ConflictError, unwrap } from '#shared';

export const POST: RequestHandler = async ({ locals, request, cookies }) => {
	const denied = requireUser(locals.user);
	if (denied) return denied;

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const parsed = checkoutSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{
				error: 'Invalid checkout details',
				code: 'VALIDATION_ERROR',
				details: parsed.error.flatten()
			},
			{ status: 422 }
		);
	}

	try {
		const cartId = await resolveCartId(cookies, locals.user!.id);
		if (!cartId) throw new ConflictError('Your cart is empty', { messageKey: 'cart_empty' });

		// Every order starts pending. The response carries `redirectUrl` only for iPaymu.
		const placed = unwrap(
			await locals.services.checkout.checkout.placeOrder(cartId, parsed.data, locals.actor, {
				buyerEmail: locals.user!.email,
				buyerName: locals.user!.name
			})
		);

		// QRIS orders stay pending: open the payment so the client can show the QR and exact total.
		if (parsed.data.payment.method === 'qris') {
			const payment = unwrap(
				await locals.services.payments.payments.createPayment(placed.orderId, locals.actor)
			);
			return Response.json({ data: { ...placed, payment } }, { status: 201 });
		}

		return Response.json({ data: placed }, { status: 201 });
	} catch (error) {
		return customerErrorResponse(error, 'place order');
	}
};
