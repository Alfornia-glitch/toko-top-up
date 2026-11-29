import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { kiriminajaCancelSchema } from '#lib/server/http/shipping-validation.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { unwrap } from '#shared';

/** Cancels the courier pickup of the order's active KiriminAja shipment. Body: `{ reason }`. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
	const denied = requireAdmin(locals.user);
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

	const parsed = kiriminajaCancelSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{ error: 'Invalid cancellation', code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
			{ status: 422 }
		);
	}

	try {
		const order = unwrap(
			await locals.services.orders.orders.cancelKiriminAjaShipment(
				params.id,
				parsed.data.reason,
				locals.actor
			)
		);
		return Response.json({ data: order });
	} catch (error) {
		return apiErrorResponse(error, 'cancel kiriminaja shipment');
	}
};
