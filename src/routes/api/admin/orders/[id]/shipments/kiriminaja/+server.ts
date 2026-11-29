import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { kiriminajaBookSchema } from '#lib/server/http/shipping-validation.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { unwrap } from '#shared';

/** Books a KiriminAja pickup for an order that chose a live courier rate. Body: optional `{ schedule }`. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	const body: unknown = await request.json().catch(() => ({}));
	const parsed = kiriminajaBookSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{ error: 'Invalid pickup data', code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
			{ status: 422 }
		);
	}

	try {
		const result = unwrap(
			await locals.services.orders.orders.bookKiriminAjaShipment(
				params.id,
				parsed.data,
				locals.actor
			)
		);
		return Response.json({ data: result }, { status: 201 });
	} catch (error) {
		return apiErrorResponse(error, 'book kiriminaja pickup');
	}
};
